import { GoogleGenAI } from '@google/genai';
import {
  normalizeViText,
  getCatalogBaseUrl,
  buildItineraryPlan,
} from './planner.js';

let geminiClient = null;

function getGeminiConfig() {
  return {
    apiKey: process.env.GEMINI_API_KEY ? process.env.GEMINI_API_KEY.trim() : '',
    defaultModel: process.env.GEMINI_MODEL,
    fastChatModel: process.env.GEMINI_CHAT_MODEL,
    timeoutMs: Number(process.env.GEMINI_TIMEOUT_MS),
    thinkingLevel: process.env.GEMINI_THINKING_LEVEL,
  };
}

function getGeminiClient() {
  const { apiKey } = getGeminiConfig();
  if (!apiKey) return null;
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({ apiKey });
  }
  return geminiClient;
}

export function isGeminiConfigured() {
  return Boolean(getGeminiConfig().apiKey);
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
  models,
}) {
  const ai = getGeminiClient();
  if (!ai) return null;

  const { fastChatModel, defaultModel, timeoutMs, thinkingLevel } =
    getGeminiConfig();
  const candidateModels =
    Array.isArray(models) && models.length > 0
      ? models
      : [fastChatModel, defaultModel];
  const modelsToTry = Array.from(new Set(candidateModels.filter(Boolean)));
  if (modelsToTry.length === 0) {
    throw new Error('Thiếu cấu hình GEMINI_MODEL / GEMINI_CHAT_MODEL trong .env');
  }

  let lastError = null;
  for (const model of modelsToTry) {
    try {
      const requestPayload = {
        model,
        input,
        system_instruction: systemInstruction,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
        store: false,
        ...(thinkingLevel
          ? { generation_config: { thinking_level: thinkingLevel } }
          : {}),
      };

      const interaction = await withTimeout(
        ai.interactions.create(requestPayload),
        timeoutMs,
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

/** Lấy toàn bộ dữ liệu thật đang mở bán (Tours, Hotels, Combos, Destinations) từ Catalog Service trước khi lọc theo câu hỏi. */
export async function fetchCatalogSnapshot() {
  const baseUrl = getCatalogBaseUrl();
  const safeFetchList = async (path, limit = 200) => {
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
    safeFetchList('/catalog/tours', 200),
    safeFetchList('/catalog/hotels', 200),
    safeFetchList('/catalog/combos', 200),
    safeFetchList('/catalog/destinations', 200),
  ]);

  return {
    tours: tours.map((t) => ({
      id: t.id,
      title: t.title || t.name,
      location: t.location || '',
      destination: t.destination || '',
      region: t.region || '',
      duration: t.duration || '',
      price: Number(t.price || 0),
    })),
    hotels: hotels.map((h) => ({
      id: h.id,
      name: h.name,
      city: h.city || '',
      destination: h.destination || '',
      shortAddress: h.shortAddress || '',
      stars: Number(h.stars || 4),
      pricePerNight: Number(h.pricePerNight || 0),
    })),
    combos: combos.map((c) => ({
      id: c.id,
      title: c.title || c.name,
      destination: c.destination || c.location || '',
      departure: c.departure || '',
      duration: c.duration || '',
      price: Number(c.price || 0),
    })),
    destinations: destinations.map((d) => ({
      id: d.id,
      name: d.name,
      province: d.province || d.city || '',
      region: d.region || '',
      popularAttractions: Array.isArray(d.popularAttractions)
        ? d.popularAttractions.slice(0, 6)
        : [],
      bestSeason: d.bestSeason || '',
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

  const { defaultModel, fastChatModel } = getGeminiConfig();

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
    'Hãy lập lịch trình thực tế theo đúng điểm đến, nêu rõ địa danh cụ thể, quán ăn đặc sản bản địa và thời gian di chuyển hợp lý bằng tiếng Việt (VND).',
    'Mỗi ngày cần có đủ các khung giờ Sáng, Trưa, Chiều, Tối tự nhiên (tránh rập khuôn).',
    'Ưu tiên gợi ý đúng khách sạn và điểm tham quan tại địa phương được cung cấp.',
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
      attractions: (catalogData.attractions || []).slice(0, 3),
    },
  });

  try {
    const result = await runStructuredInteraction({
      systemInstruction,
      input,
      schema,
      models: [defaultModel, fastChatModel],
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
      '[Gemini Itinerary Fallback] Chuyển về planner rule-based:',
      err.message,
    );
    return null;
  }
}

const STOP_WORDS = new Set([
  'goi', 'y', 'tour', 'du', 'lich', 'ngay', 'dem', 'cho', 'di', 'den', 'o', 'tai',
  'va', 'voi', 'cua', 'nam', 'tu', 'khach', 'san', 'combo', 've', 'may', 'bay',
  'cuoi', 'tuan', 'cap', 'doi', 'tiet', 'kiem', 'noi', 'bat', 'gia', 're', 'muon',
  'can', 'tim', 'xem', 'trinh', '3n2d', '4n3d', '2n1d', '5n4d', 'nguoi', 'gia', 'dinh',
  'ban', 'be', 'tu', 'tuc', 'an', 'uong', 'choi', 'gi', 'nao', 'tot', 'nhat', 'phuong',
]);

function extractDaysFromMessage(message = '') {
  const norm = normalizeViText(message);
  const ndMatch = norm.match(/\b(\d+)\s*n\s*\d*\s*d\b/) || norm.match(/\b(\d+)\s*ngay\b/);
  if (ndMatch) {
    return Math.max(1, Math.min(7, Number(ndMatch[1])));
  }
  if (norm.includes('cuoi tuan')) return 2;
  return 3;
}

function matchCatalogForQuery(message, catalog) {
  const normMsg = normalizeViText(message);
  const meaningfulTokens = normMsg
    .split(' ')
    .filter((tok) => tok.length >= 2 && !STOP_WORDS.has(tok) && !/^\d+$/.test(tok));

  const bigrams = [];
  for (let i = 0; i < meaningfulTokens.length - 1; i += 1) {
    bigrams.push(`${meaningfulTokens[i]} ${meaningfulTokens[i + 1]}`);
  }

  const scoreItem = (item, fields) => {
    const rawValues = fields
      .map((f) => {
        const v = item[f];
        return Array.isArray(v) ? v.join(' ') : v || '';
      })
      .join(' ');
    const haystack = normalizeViText(rawValues);
    if (!haystack) return 0;

    let bigramScore = 0;
    for (const bg of bigrams) {
      if (haystack.includes(bg)) bigramScore += 10;
    }
    if (bigramScore > 0) return bigramScore;

    // Tránh gộp nhầm 1 từ chung (vd "phu" trong "Phú Quốc" khớp nhầm "Phú Yên") khi đã có cụm 2 từ.
    if (bigrams.length > 0) return 0;

    let tokenScore = 0;
    const words = new Set(haystack.split(' '));
    for (const tok of meaningfulTokens) {
      if (words.has(tok)) tokenScore += 2;
    }
    return tokenScore;
  };

  const rankMatches = (list, fields) =>
    (list || [])
      .map((item) => ({ item, score: scoreItem(item, fields) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.item);

  const matchedDestinations = rankMatches(catalog.destinations, [
    'name',
    'province',
    'region',
    'popularAttractions',
  ]);
  const matchedTours = rankMatches(catalog.tours, [
    'title',
    'location',
    'destination',
    'region',
  ]);
  const matchedHotels = rankMatches(catalog.hotels, [
    'name',
    'city',
    'destination',
    'shortAddress',
  ]);
  const matchedCombos = rankMatches(catalog.combos, [
    'title',
    'destination',
    'departure',
  ]);

  return {
    matchedDestinations,
    matchedTours,
    matchedHotels,
    matchedCombos,
  };
}

/** Fallback cục bộ khi offline hoặc quá tải — vẫn cố gắng sinh khung lịch trình theo địa danh & dữ liệu thật. */
function buildCatalogFallbackReply(message, catalog) {
  const normMsg = normalizeViText(message);
  const daysCount = extractDaysFromMessage(message);
  const { matchedDestinations, matchedTours, matchedHotels, matchedCombos } =
    matchCatalogForQuery(message, catalog);

  const asksFlight = normMsg.includes('may bay') || normMsg.includes('chuyen bay');
  const asksCombo = normMsg.includes('combo');
  const asksHotel = normMsg.includes('khach san') || normMsg.includes('resort');

  const detectedDestObj = matchedDestinations[0] || null;
  const detectedDestination =
    detectedDestObj?.name ||
    matchedHotels[0]?.city ||
    matchedTours[0]?.destination ||
    matchedCombos[0]?.destination ||
    '';

  const suggestedItems = [
    ...matchedTours.slice(0, 1).map((t) => ({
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

  if (detectedDestination) {
    const plan = buildItineraryPlan({
      destinationCity: detectedDestination,
      daysCount,
      budgetCategory: 'medium',
      selectedHotel: matchedHotels[0] || null,
      attractions: detectedDestObj ? [detectedDestObj] : [],
    });

    const dayLines = plan.days
      .map((d) => {
        const items = d.activities
          .slice(0, 3)
          .map((a) => `  • ${a.timeSlot}: ${a.name}`)
          .join('\n');
        return `**${d.theme}**\n${items}`;
      })
      .join('\n\n');

    return {
      reply: `Gợi ý lịch trình **${detectedDestination} ${daysCount} ngày** tham khảo:\n\n${dayLines}\n\nƯớc tính chi phí tham khảo: khoảng **${plan.estimatedCost.toLocaleString('vi-VN')} ₫/người** (tùy hạng phòng và mùa du lịch).`,
      detectedDestination,
      detectedDays: daysCount,
      suggestedItems,
      ctaLabel: defaultCta.label,
      ctaPath: defaultCta.path,
    };
  }

  return {
    reply: asksFlight
      ? 'Bạn muốn bay từ đâu đến đâu và dự kiến ngày nào? Mình có thể gợi ý khung giờ bay đẹp, hoặc bạn bấm nút bên dưới để tra cứu giá vé theo ngày thực tế nhé!'
      : 'Bạn muốn đi đâu, mấy ngày và theo phong cách nào (nghỉ dưỡng, khám phá ẩm thực, đi cùng gia đình hay cặp đôi)? Nhắn kèm điểm đến (ví dụ **Phú Quốc 3N2Đ**, **Đà Lạt 3 ngày**) để mình thiết kế lịch trình chi tiết từng buổi cho bạn!',
    detectedDestination: '',
    detectedDays: daysCount,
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
        : [],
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

  const { fastChatModel, defaultModel } = getGeminiConfig();
  const matched = matchCatalogForQuery(message, catalog);
  const hasSpecificMatch =
    matched.matchedDestinations.length > 0 ||
    matched.matchedTours.length > 0 ||
    matched.matchedHotels.length > 0 ||
    matched.matchedCombos.length > 0;

  const focusedCatalog = hasSpecificMatch
    ? {
        destinations: matched.matchedDestinations.slice(0, 2),
        tours: matched.matchedTours.slice(0, 3),
        hotels: matched.matchedHotels.slice(0, 3),
        combos: matched.matchedCombos.slice(0, 3),
      }
    : {
        destinations: catalog.destinations.slice(0, 4),
        tours: catalog.tours.slice(0, 3),
        hotels: catalog.hotels.slice(0, 3),
        combos: catalog.combos.slice(0, 2),
      };

  const schema = {
    type: 'object',
    properties: {
      reply: {
        type: 'string',
        description:
          'Câu trả lời tiếng Việt tự nhiên, chi tiết theo từng ngày và từng buổi (Sáng/Trưa/Chiều/Tối) với địa danh thật, món ngon bản địa và mẹo di chuyển. Dùng **in đậm** và bullet •.',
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
    'Bạn là AI Trợ lý Lập Lịch Trình Du Lịch thực tế của BambooTravel tại Việt Nam.',
    'Nguyên tắc trả lời:',
    '1. Khi khách hỏi lịch trình hoặc đi chơi tại điểm đến cụ thể: TRỌNG TÂM là tự thiết kế lịch trình chi tiết từng ngày (**Ngày 1: ...**, **Ngày 2: ...**) chia theo Sáng / Trưa / Chiều / Tối, nêu rõ tên địa danh tham quan nổi bật, gợi ý món ăn đặc sản địa phương, mẹo giờ đẹp / di chuyển và khoảng chi phí dự kiến (VND).',
    '2. KHÔNG viết văn mẫu quảng cáo tour, KHÔNG sao chép nguyên văn tour trọn gói làm lịch trình, hãy tùy biến theo đúng ngữ cảnh khách hỏi (cặp đôi, gia đình, tiết kiệm, cuối tuần...).',
    '3. Trong `suggestedIds`, CHỈ chèn tối đa 2 mục từ `focusedCatalog` NẾU mục đó thực sự nằm cùng điểm đến khách đang hỏi (để tham khảo thêm phòng/combo/tour). Nếu không có dịch vụ đúng điểm đến đó, để `suggestedIds: []`, tuyệt đối không gợi ý tour ở tỉnh khác.',
    '4. Ngắn gọn, súc tích, dễ đọc (khoảng 180–300 từ), dùng **in đậm** và ký tự •.',
    '5. `ctaPath` chỉ dùng: /tours/search, /hotels/search, /flights/search, /combos/search, hoặc /tours/<id>, /hotels/<id>, /combos/<id>.',
  ].join('\n');

  const recentHistory = Array.isArray(history)
    ? history
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'Khách' : 'Trợ lý'}: ${String(m.text || '').slice(0, 400)}`)
        .join('\n')
    : '';

  const input = [
    recentHistory ? `Lịch sử hội thoại gần đây:\n${recentHistory}\n` : '',
    `Yêu cầu của khách: "${message}"`,
    `\nDữ liệu điểm đến & dịch vụ tham khảo trên BambooTravel (JSON):\n${JSON.stringify(focusedCatalog)}`,
  ].join('\n');

  try {
    const result = await runStructuredInteraction({
      systemInstruction,
      input,
      schema,
      models: [fastChatModel, defaultModel],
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
      reply: data.reply || 'Mình đã chuẩn bị lịch trình gợi ý dành cho bạn!',
      detectedDestination: data.detectedDestination || '',
      detectedDays: Number(data.detectedDays || extractDaysFromMessage(message)),
      suggestedItems: validItems.slice(0, 2),
      ctaLabel: data.ctaLabel || 'Xem thêm gợi ý',
      ctaPath: safeCtaPath,
    };
  } catch (err) {
    console.warn(
      '[Gemini Chat Fallback] Chuyển về tư vấn Catalog cục bộ:',
      err.message,
    );
    return {
      aiPowered: false,
      modelUsed: 'catalog-fallback',
      ...buildCatalogFallbackReply(message, catalog),
    };
  }
}
