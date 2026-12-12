import { GoogleGenAI } from '@google/genai';

const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';
const FAST_CHAT_MODEL = process.env.GEMINI_CHAT_MODEL || 'gemini-3.5-flash-lite';
const AI_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS || 15000);

let geminiClient = null;

function getGeminiClient() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({ apiKey });
  }
  return geminiClient;
}

export function isGeminiConfigured() {
  return Boolean((process.env.GEMINI_API_KEY || '').trim());
}

function withTimeout(promise, ms, label = 'Gemini API') {
  let timerId = null;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      reject(new Error(`${label} timeout after ${ms}ms`));
    }, ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timerId) clearTimeout(timerId);
  });
}

async function runStructuredInteraction({
  systemInstruction,
  input,
  schema,
  models = [FAST_CHAT_MODEL, DEFAULT_MODEL],
}) {
  const ai = getGeminiClient();
  if (!ai) return null;

  const modelsToTry = Array.from(new Set(models.filter(Boolean)));

  let lastError = null;
  for (const model of modelsToTry) {
    try {
      const interaction = await withTimeout(
        ai.interactions.create({
          model,
          input,
          system_instruction: systemInstruction,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema,
          },
          store: false,
        }),
        AI_TIMEOUT_MS,
        `Gemini (${model})`,
      );

      const rawText = interaction?.output_text;
      if (!rawText) {
        throw new Error('Gemini trả về output_text rỗng');
      }
      const parsed = JSON.parse(rawText);
      return { data: parsed, model };
    } catch (err) {
      lastError = err;
      console.warn(
        `[Gemini Planner] Gọi model "${model}" thất bại:`,
        err.message,
      );
    }
  }

  throw lastError || new Error('Không thể kết nối Google Gemini API');
}

function getCatalogBaseUrl() {
  if (process.env.CATALOG_SERVICE_URL) {
    return process.env.CATALOG_SERVICE_URL.endsWith('/catalog')
      ? process.env.CATALOG_SERVICE_URL.replace(/\/catalog$/, '')
      : process.env.CATALOG_SERVICE_URL.replace(/\/+$/, '');
  }
  const isStandaloneItinerary =
    process.env.STANDALONE === 'true' || String(process.env.PORT) === '5003';
  const gatewayPort = isStandaloneItinerary ? 5000 : process.env.PORT || 5000;
  return `http://127.0.0.1:${gatewayPort}/api/v1`;
}

/** Lấy dữ liệu thật (Tours, Hotels, Combos, Destinations) từ Catalog Service để cung cấp ngữ cảnh cho Gemini. */
export async function fetchCatalogSnapshot() {
  const baseUrl = getCatalogBaseUrl();
  const safeFetchList = async (path, limit = 8) => {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 3000);
      const res = await fetch(`${baseUrl}${path}`, { signal: controller.signal });
      clearTimeout(t);
      if (!res.ok) return [];
      const json = await res.json();
      return Array.isArray(json.data) ? json.data.slice(0, limit) : [];
    } catch {
      return [];
    }
  };

  const [tours, hotels, combos, destinations] = await Promise.all([
    safeFetchList('/catalog/tours', 10),
    safeFetchList('/catalog/hotels', 10),
    safeFetchList('/catalog/combos', 8),
    safeFetchList('/catalog/destinations', 8),
  ]);

  return {
    tours: tours.map((t) => ({
      id: t.id,
      title: t.title || t.name,
      destination: t.destination || t.city || '',
      duration: t.duration || '',
      price: Number(t.price || 0),
    })),
    hotels: hotels.map((h) => ({
      id: h.id,
      name: h.name,
      city: h.city || '',
      stars: Number(h.stars || 4),
      pricePerNight: Number(h.pricePerNight || 0),
    })),
    combos: combos.map((c) => ({
      id: c.id,
      title: c.title || c.name,
      destination: c.destination || c.city || '',
      price: Number(c.price || 0),
    })),
    destinations: destinations.map((d) => ({
      id: d.id,
      name: d.name,
      city: d.city || '',
      region: d.region || '',
    })),
  };
}

/** Dùng Google Gemini sinh lịch trình có cấu trúc theo dữ liệu Catalog thật. Trả về null nếu fallback. */
export async function generateAiItineraryPlan({
  destinationCity,
  daysCount,
  budget,
  budgetCategory,
  preferences = [],
  catalogData = {},
}) {
  if (!isGeminiConfigured()) return null;

  const schema = {
    type: 'object',
    properties: {
      title: { type: 'string' },
      summary: { type: 'string' },
      estimatedCost: { type: 'number' },
      days: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            dayNumber: { type: 'integer' },
            theme: { type: 'string' },
            activities: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  timeSlot: { type: 'string' },
                  activityType: { type: 'string' },
                  name: { type: 'string' },
                  cost: { type: 'number' },
                },
                required: ['timeSlot', 'activityType', 'name', 'cost'],
              },
            },
          },
          required: ['dayNumber', 'theme', 'activities'],
        },
      },
    },
    required: ['title', 'summary', 'estimatedCost', 'days'],
  };

  const systemInstruction = [
    'Bạn là chuyên gia thiết kế lịch trình du lịch Việt Nam của BambooTravel.',
    'Hãy lập lịch trình thực tế, hợp lý về di chuyển và chi phí bằng tiếng Việt (VND).',
    'Ưu tiên gợi ý đúng khách sạn từ dữ liệu BambooTravel được cung cấp nếu phù hợp.',
    'activityType chỉ dùng một trong các giá trị: arrival, hotel, restaurant, tour, attraction, entertainment, departure.',
  ].join(' ');

  const input = JSON.stringify({
    request: {
      destinationCity,
      daysCount,
      budgetVnd: budget ? Number(budget) : null,
      budgetTier: budgetCategory,
      preferences,
    },
    availableCatalog: {
      hotel: catalogData.hotel || null,
      attractions: (catalogData.attractions || []).slice(0, 5),
    },
  });

  try {
    const result = await runStructuredInteraction({
      systemInstruction,
      input,
      schema,
      models: [DEFAULT_MODEL, FAST_CHAT_MODEL],
    });
    if (!result?.data?.days?.length) return null;
    return {
      title: result.data.title,
      summary: result.data.summary,
      estimatedCost: Number(result.data.estimatedCost || 0),
      days: result.data.days,
      modelUsed: result.model,
    };
  } catch (err) {
    console.warn(
      '🛡️ [Gemini Itinerary Fallback] Chuyển về planner rule-based:',
      err.message,
    );
    return null;
  }
}

function normalizeViText(str = '') {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOP_WORDS = new Set([
  'goi', 'y', 'tour', 'du', 'lich', 'ngay', 'dem', 'cho', 'di', 'den', 'o', 'tai',
  'va', 'voi', 'cua', 'nam', 'tu', 'khach', 'san', 'combo', 've', 'may', 'bay',
  'cuoi', 'tuan', 'cap', 'doi', 'tiet', 'kiem', 'noi', 'bat', 'gia', 're', 'muon',
  'can', 'tim', 'xem', 'trinh', 'lich', '3n2d', '4n3d', '2n1d', '5n4d',
]);

/** Fallback cục bộ vẫn dùng Catalog thật khi offline hoặc hết quota Gemini. */
function buildCatalogFallbackReply(message, catalog) {
  const normMsg = normalizeViText(message);
  const meaningfulTokens = normMsg
    .split(' ')
    .filter((tok) => tok.length >= 2 && !STOP_WORDS.has(tok) && !/^\d+$/.test(tok));

  const scoreItem = (item, fields) => {
    const haystack = normalizeViText(fields.map((f) => item[f] || '').join(' '));
    if (!haystack) return 0;
    if (haystack.includes(normMsg) || normMsg.includes(haystack)) return 10;

    let score = 0;
    // Khớp cụm 2 từ liên tiếp (ví dụ: "da nang", "phu quoc", "da lat", "ha long", "vung tau")
    for (let i = 0; i < meaningfulTokens.length - 1; i += 1) {
      const bigram = `${meaningfulTokens[i]} ${meaningfulTokens[i + 1]}`;
      if (haystack.includes(bigram)) score += 4;
    }
    for (const tok of meaningfulTokens) {
      if (haystack.includes(tok)) score += 1;
    }
    return score;
  };

  const rankMatches = (list, fields) =>
    (list || [])
      .map((item) => ({ item, score: scoreItem(item, fields) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.item);

  const matchedTours = rankMatches(catalog.tours, ['destination', 'title']);
  const matchedHotels = rankMatches(catalog.hotels, ['city', 'name']);
  const matchedCombos = rankMatches(catalog.combos, ['destination', 'title']);

  const asksFlight = normMsg.includes('may bay') || normMsg.includes('chuyen bay');
  const asksCombo = normMsg.includes('combo');
  const asksHotel = normMsg.includes('khach san') || normMsg.includes('resort');

  const suggestedItems = [
    ...matchedTours.slice(0, 2).map((t) => ({
      type: 'tour',
      id: t.id,
      title: t.title,
      price: t.price,
      path: `/tours/${t.id}`,
    })),
    ...matchedHotels.slice(0, 1).map((h) => ({
      type: 'hotel',
      id: h.id,
      title: h.name,
      price: h.pricePerNight,
      path: `/hotels/${h.id}`,
    })),
    ...matchedCombos.slice(0, 1).map((c) => ({
      type: 'combo',
      id: c.id,
      title: c.title,
      price: c.price,
      path: `/combos/${c.id}`,
    })),
  ].slice(0, 3);

  const defaultCta = asksFlight
    ? { label: 'Tìm vé máy bay', path: '/flights/search' }
    : asksCombo
      ? { label: 'Xem thêm Combo', path: '/combos/search' }
      : asksHotel
        ? { label: 'Tìm Khách sạn', path: '/hotels/search' }
        : { label: 'Khám phá thêm Tour', path: '/tours/search' };

  if (suggestedItems.length > 0) {
    const lines = suggestedItems
      .map((item) => `• **${item.title}** (${Number(item.price || 0).toLocaleString('vi-VN')} ₫)`)
      .join('\n');
    return {
      reply: `Dựa trên yêu cầu "${message}", mình tìm thấy các lựa chọn phù hợp đang mở bán trên BambooTravel:\n\n${lines}\n\nBạn có thể bấm trực tiếp vào thẻ gợi ý bên dưới để xem chi tiết lịch trình và đặt chỗ nhé!`,
      detectedDestination: matchedTours[0]?.destination || matchedHotels[0]?.city || '',
      detectedDays: 3,
      suggestedItems,
      ctaLabel: defaultCta.label,
      ctaPath: defaultCta.path,
    };
  }

  return {
    reply: asksFlight
      ? 'Bạn có thể tra cứu lịch bay nội địa & quốc tế theo ngày bay và hạng vé trực tiếp trên công cụ tìm vé máy bay của BambooTravel nhé!'
      : 'Bạn hãy thử nhắn kèm tên điểm đến cụ thể (ví dụ: **Đà Nẵng**, **Phú Quốc**, **Đà Lạt**, **Hạ Long**, **Sa Pa**) hoặc tham khảo các gói nổi bật bên dưới của BambooTravel nhé!',
    detectedDestination: '',
    detectedDays: 3,
    suggestedItems: asksCombo
      ? (catalog.combos || []).slice(0, 2).map((c) => ({
          type: 'combo',
          id: c.id,
          title: c.title,
          price: c.price,
          path: `/combos/${c.id}`,
        }))
      : asksHotel
        ? (catalog.hotels || []).slice(0, 2).map((h) => ({
            type: 'hotel',
            id: h.id,
            title: h.name,
            price: h.pricePerNight,
            path: `/hotels/${h.id}`,
          }))
        : (catalog.tours || []).slice(0, 2).map((t) => ({
            type: 'tour',
            id: t.id,
            title: t.title,
            price: t.price,
            path: `/tours/${t.id}`,
          })),
    ctaLabel: defaultCta.label,
    ctaPath: defaultCta.path,
  };
}

/** Chat tư vấn du lịch & gợi ý lịch trình bằng Google Gemini gắn với Catalog BambooTravel. */
export async function chatWithTravelAssistant({ message, history = [] }) {
  const catalog = await fetchCatalogSnapshot();

  if (!isGeminiConfigured()) {
    return {
      aiPowered: false,
      modelUsed: 'catalog-fallback',
      ...buildCatalogFallbackReply(message, catalog),
    };
  }

  const schema = {
    type: 'object',
    properties: {
      reply: {
        type: 'string',
        description:
          'Câu trả lời tiếng Việt tự nhiên, hữu ích. Dùng **in đậm** cho tiêu đề hoặc điểm nhấn và gạch đầu dòng • khi gợi ý lịch trình theo từng ngày.',
      },
      detectedDestination: { type: 'string' },
      detectedDays: { type: 'integer' },
      suggestedIds: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            type: { type: 'string' },
            id: { type: 'string' },
          },
          required: ['type', 'id'],
        },
      },
      ctaLabel: { type: 'string' },
      ctaPath: { type: 'string' },
    },
    required: ['reply', 'suggestedIds', 'ctaLabel', 'ctaPath'],
  };

  const systemInstruction = [
    'Bạn là AI Trợ lý Du lịch thông minh của BambooTravel tại Việt Nam.',
    'Nhiệm vụ: tư vấn điểm đến, gợi ý lịch trình chi tiết theo từng ngày, ước tính ngân sách và đề xuất đúng các Tour / Khách sạn / Combo có thật trong danh sách BambooTravel được cung cấp.',
    'Quy tắc bắt buộc:',
    '1. Trả lời bằng tiếng Việt ngắn gọn, rõ ràng, thân thiện (tối đa ~250 từ), dùng **text** để in đậm ý chính.',
    '2. Chỉ đưa vào suggestedIds những id CÓ THẬT trong dữ liệu catalog được cung cấp (tối đa 3 mục liên quan nhất; type là tour, hotel, hoặc combo). Không tự bịa id.',
    '3. ctaPath chỉ dùng một trong các đường dẫn: /tours/search, /hotels/search, /flights/search, /combos/search, hoặc /tours/<id>, /hotels/<id>, /combos/<id>.',
  ].join('\n');

  const recentHistory = Array.isArray(history)
    ? history
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'Khách' : 'Trợ lý'}: ${String(m.text || '').slice(0, 400)}`)
        .join('\n')
    : '';

  const input = [
    recentHistory ? `Lịch sử hội thoại gần đây:\n${recentHistory}\n` : '',
    `Câu hỏi hiện tại của khách: "${message}"`,
    `\nDữ liệu dịch vụ đang có trên BambooTravel (JSON):\n${JSON.stringify(catalog)}`,
  ].join('\n');

  try {
    const result = await runStructuredInteraction({
      systemInstruction,
      input,
      schema,
      models: [FAST_CHAT_MODEL, DEFAULT_MODEL],
    });

    const data = result?.data || {};
    const validItems = [];
    for (const ref of data.suggestedIds || []) {
      if (ref.type === 'tour') {
        const found = catalog.tours.find((t) => String(t.id) === String(ref.id));
        if (found) {
          validItems.push({
            type: 'tour',
            id: found.id,
            title: found.title,
            price: found.price,
            path: `/tours/${found.id}`,
          });
        }
      } else if (ref.type === 'hotel') {
        const found = catalog.hotels.find((h) => String(h.id) === String(ref.id));
        if (found) {
          validItems.push({
            type: 'hotel',
            id: found.id,
            title: found.name,
            price: found.pricePerNight,
            path: `/hotels/${found.id}`,
          });
        }
      } else if (ref.type === 'combo') {
        const found = catalog.combos.find((c) => String(c.id) === String(ref.id));
        if (found) {
          validItems.push({
            type: 'combo',
            id: found.id,
            title: found.title,
            price: found.price,
            path: `/combos/${found.id}`,
          });
        }
      }
    }

    const safeCtaPath =
      typeof data.ctaPath === 'string' && data.ctaPath.startsWith('/')
        ? data.ctaPath
        : '/tours/search';

    return {
      aiPowered: true,
      modelUsed: result.model,
      reply: data.reply || 'Mình đã chuẩn bị gợi ý du lịch dành cho bạn!',
      detectedDestination: data.detectedDestination || '',
      detectedDays: Number(data.detectedDays || 3),
      suggestedItems: validItems.slice(0, 3),
      ctaLabel: data.ctaLabel || 'Xem thêm gợi ý',
      ctaPath: safeCtaPath,
    };
  } catch (err) {
    console.warn(
      '🛡️ [Gemini Chat Fallback] Chuyển về tư vấn Catalog cục bộ:',
      err.message,
    );
    return {
      aiPowered: false,
      modelUsed: 'catalog-fallback',
      ...buildCatalogFallbackReply(message, catalog),
    };
  }
}
