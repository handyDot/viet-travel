import { GoogleGenAI } from '@google/genai';
import { expandProvinceKeywords } from '../../shared/index.js';
import {
  normalizeViText,
  getCatalogBaseUrl,
  buildItineraryPlan,
  getBudgetTierConfig,
  resolveBudgetCategory,
  computeBudgetAllocation,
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

/**
 * Lấy toàn bộ dữ liệu thật đang mở bán (Tours, Hotels, Combos, Destinations, Flights) từ Catalog Service.
 */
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

  const [tours, hotels, combos, destinations, flights] = await Promise.all([
    safeFetchList('/catalog/tours', 200),
    safeFetchList('/catalog/hotels', 200),
    safeFetchList('/catalog/combos', 200),
    safeFetchList('/catalog/destinations', 200),
    safeFetchList('/catalog/flights?limit=250', 250),
  ]);

  // Tổng hợp chặng bay gọn theo cặp thành phố đi -> đến để tiết kiệm token và giữ đủ thông tin giá/hãng
  const routeMap = new Map();
  for (const f of flights) {
    if (f.isActive === false) continue;
    const orig = String(f.departureCity || '').trim();
    const dest = String(f.arrivalCity || '').trim();
    if (!orig || !dest) continue;
    const routeKey = `${normalizeViText(orig)}->${normalizeViText(dest)}`;
    const price = Number(f.price || f.basePrice || 0);
    const existing = routeMap.get(routeKey);
    if (!existing) {
      routeMap.set(routeKey, {
        id: `${f.departureAirport || orig}-${f.arrivalAirport || dest}`,
        departureCity: orig,
        arrivalCity: dest,
        departureAirport: f.departureAirport || '',
        arrivalAirport: f.arrivalAirport || '',
        airlines: f.airline ? [f.airline] : [],
        minPrice: price > 0 ? price : Infinity,
        duration: f.duration || '',
        flightCount: 1,
      });
    } else {
      existing.flightCount += 1;
      if (f.airline && !existing.airlines.includes(f.airline)) {
        existing.airlines.push(f.airline);
      }
      if (price > 0 && price < existing.minPrice) {
        existing.minPrice = price;
      }
    }
  }

  const flightRoutes = Array.from(routeMap.values()).map((r) => ({
    ...r,
    minPrice: Number.isFinite(r.minPrice) ? r.minPrice : 0,
  }));

  return {
    tours: tours.map((t) => ({
      id: t.id,
      title: t.title || t.name,
      location: t.location || '',
      destination: t.destination || '',
      departure: t.departure || '',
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
    flightRoutes,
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
  'can', 'tim', 'xem', 'trinh', '3n2d', '4n3d', '2n1d', '5n4d', 'nguoi', 'dinh',
  'ban', 'be', 'tu', 'tuc', 'an', 'uong', 'choi', 'gi', 'nao', 'tot', 'nhat',
  'tam', 'khoang', 'trieu', 'cu', 'ngan', 'sach', 'chi', 'phi', 'rut', 'gon', 'day',
  'trung', 'binh', 'tieu', 'chuan', 'cao', 'cap', 'sang', 'chanh', 'luxury', 'muc',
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

/** Tách ngân sách (VD: "5 triệu", "800k"), hạng mức (tiết kiệm/trung bình/cao cấp) và số khách. */
export function extractBudgetAndTravelers(message = '', explicitContextTier = '') {
  const rawLower = String(message || '').toLowerCase();
  const norm = normalizeViText(message);

  let budgetVnd = 0;
  const trMatch = rawLower.match(/(\d+(?:[.,]\d+)?)\s*(?:trieu|triệu|tr|cu|củ)\b/);
  const kMatch = rawLower.match(/(\d+(?:[.,]\d+)?)\s*(?:k|nghin|nghìn)\b/);
  if (trMatch) {
    budgetVnd = Math.round(Number(trMatch[1].replace(',', '.')) * 1_000_000);
  } else if (kMatch) {
    budgetVnd = Math.round(Number(kMatch[1].replace(',', '.')) * 1_000);
  }

  let travelersCount = 0;
  const peopleMatch = norm.match(/(\d+)\s*(?:nguoi|khach|pax)\b/);
  if (peopleMatch) {
    travelersCount = Math.max(1, Math.min(20, Number(peopleMatch[1])));
  } else if (norm.includes('cap doi') || norm.includes('hai dua') || norm.includes('2 dua')) {
    travelersCount = 2;
  } else if (norm.includes('gia dinh')) {
    travelersCount = 4;
  }

  let keywordTier = '';
  if (/\b(?:tiet kiem|binh dan|gia re|sinh vien|bui|phuot)\b/.test(norm)) {
    keywordTier = 'economy';
  } else if (/\b(?:cao cap|sang chanh|luxury|vip|5 sao|resort cao cap)\b/.test(norm)) {
    keywordTier = 'luxury';
  } else if (/\b(?:trung binh|tieu chuan|tam trung|vua phai)\b/.test(norm)) {
    keywordTier = 'medium';
  }

  const tierKey = explicitContextTier || keywordTier || '';
  return { budgetVnd, travelersCount, explicitTierKey: tierKey };
}

/** Suy diễn ngữ cảnh điểm đến/dịch vụ từ đường dẫn khách đang xem trên web (ví dụ /tours/105). */
function resolveContextEntity(currentPath = '', catalog = {}) {
  const cleanPath = String(currentPath || '').split('?')[0].replace(/\/+$/, '');
  const parts = cleanPath.split('/').filter(Boolean);
  if (parts.length < 2) return null;

  const [section, rawId] = parts;
  const id = decodeURIComponent(rawId);
  if (section === 'tours') {
    const tour = (catalog.tours || []).find((t) => String(t.id) === id);
    if (tour) {
      return {
        type: 'tour',
        item: tour,
        destinationLabel: tour.location || tour.destination || tour.title,
      };
    }
  } else if (section === 'hotels') {
    const hotel = (catalog.hotels || []).find((h) => String(h.id) === id);
    if (hotel) {
      return {
        type: 'hotel',
        item: hotel,
        destinationLabel: hotel.city || hotel.destination || hotel.name,
      };
    }
  } else if (section === 'combos') {
    const combo = (catalog.combos || []).find((c) => String(c.id) === id);
    if (combo) {
      return {
        type: 'combo',
        item: combo,
        destinationLabel: combo.destination || combo.title,
      };
    }
  } else if (section === 'destinations') {
    const dest = (catalog.destinations || []).find((d) => String(d.id) === id);
    if (dest) {
      return {
        type: 'destination',
        item: dest,
        destinationLabel: dest.name || dest.province,
      };
    }
  }
  return null;
}

function matchCatalogForQuery(message, catalog, context = {}, history = []) {
  // Nếu câu hỏi nối tiếp ("rút gọn 2 ngày", "đi đây") thiếu tên địa danh, bổ sung từ ngữ cảnh trang hoặc tin nhắn trước
  let querySource = String(message || '');
  const normRaw = normalizeViText(querySource);
  const directAliases = expandProvinceKeywords(normRaw);
  const contextEntity = resolveContextEntity(context?.currentPath, catalog);

  let directTokens = normRaw
    .split(' ')
    .filter((tok) => tok.length >= 2 && !STOP_WORDS.has(tok) && !/^\d+$/.test(tok));

  if (directTokens.length === 0 && directAliases.length === 0) {
    if (contextEntity?.destinationLabel) {
      querySource = `${querySource} ${contextEntity.destinationLabel}`;
    } else if (Array.isArray(history) && history.length > 0) {
      const lastTexts = history
        .slice(-2)
        .map((h) => String(h.text || ''))
        .join(' ');
      querySource = `${querySource} ${lastTexts}`;
    }
  }

  const normMsg = normalizeViText(querySource);
  const expandedAliases = expandProvinceKeywords(normMsg);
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

    // Khớp từ khóa tỉnh thành mở rộng (vd: "quang ninh" -> "ha long", "lam dong" -> "da lat")
    let aliasScore = 0;
    for (const alias of expandedAliases) {
      if (haystack.includes(alias)) aliasScore += 8;
    }
    if (aliasScore > 0) return aliasScore;

    // Tránh gộp nhầm 1 từ chung (vd "phu" trong "Phú Quốc" khớp nhầm "Phú Yên") khi đã có cụm 2 từ.
    if (bigrams.length > 0) return 0;

    let tokenScore = 0;
    const words = new Set(haystack.split(' '));
    for (const tok of meaningfulTokens) {
      if (words.has(tok)) tokenScore += 2;
    }
    return tokenScore;
  };

  const rankMatches = (list, fields, maxBudgetVnd = 0, priceKey = 'price') => {
    const matched = (list || [])
      .map((item) => ({ item, score: scoreItem(item, fields) }))
      .filter((entry) => entry.score > 0);
    matched.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (maxBudgetVnd > 0) {
        const pA = Number(a.item[priceKey] || 0);
        const pB = Number(b.item[priceKey] || 0);
        const aOk = pA > 0 && pA <= maxBudgetVnd ? 1 : 0;
        const bOk = pB > 0 && pB <= maxBudgetVnd ? 1 : 0;
        if (bOk !== aOk) return bOk - aOk;
      }
      return 0;
    });
    return matched.map((entry) => entry.item);
  };

  const daysCount = extractDaysFromMessage(message);
  const { budgetVnd, travelersCount, explicitTierKey } =
    extractBudgetAndTravelers(message, context?.budgetTier || '');
  const resolvedTierKey = resolveBudgetCategory(
    budgetVnd > 0 ? Math.round(budgetVnd / Math.max(1, travelersCount || 1)) : 0,
    daysCount,
    explicitTierKey,
  );
  const tierConfig = getBudgetTierConfig(resolvedTierKey);

  // Lọc tuyến bay ưu tiên chiều đi từ điểm khởi hành (selectedCity) tới điểm đến khớp
  const normalizeCitySynonym = (cityText = '') => {
    const n = normalizeViText(cityText);
    if (n === 'tp hcm' || n === 'ho chi minh' || n === 'tp ho chi minh' || n === 'sai gon') {
      return 'tp ho chi minh';
    }
    return n;
  };
  const selectedCityCanon = normalizeCitySynonym(context?.selectedCity || '');

  const matchedFlightRoutes = (catalog.flightRoutes || [])
    .map((r) => {
      const destScore = scoreItem(r, ['arrivalCity']);
      if (destScore <= 0) return null;
      const depCanon = normalizeCitySynonym(r.departureCity);
      const origScore =
        selectedCityCanon && depCanon === selectedCityCanon
          ? 20
          : scoreItem(r, ['departureCity']) > 0
            ? 8
            : 0;
      return { item: r, score: destScore + origScore };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);

  const prelimBudget = computeBudgetAllocation({
    daysCount,
    travelersCount: travelersCount || 1,
    budgetVnd,
    budgetTier: resolvedTierKey,
    matchedFlightRoute: matchedFlightRoutes[0] || null,
  });

  const targetBudgetTotal = budgetVnd > 0 ? budgetVnd : prelimBudget.estimatedTotalVnd;

  const matchedDestinations = rankMatches(catalog.destinations, [
    'name',
    'province',
    'region',
    'popularAttractions',
  ]);
  const matchedTours = rankMatches(
    catalog.tours,
    ['title', 'location', 'destination', 'region'],
    Math.round(targetBudgetTotal / Math.max(1, travelersCount || 1)),
    'price',
  );

  // Lọc khách sạn theo ngân sách tối đa mỗi đêm (thay vì tổng ngân sách) và hạng sao khớp mức đã chọn
  const matchedHotels = (catalog.hotels || [])
    .map((h) => ({ item: h, score: scoreItem(h, ['name', 'city', 'destination', 'shortAddress']) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const maxNight = prelimBudget.maxHotelPerNight;
      const pA = Number(a.item.pricePerNight || 0);
      const pB = Number(b.item.pricePerNight || 0);
      const aFits = maxNight > 0 && pA > 0 && pA <= maxNight * 1.2 ? 1 : 0;
      const bFits = maxNight > 0 && pB > 0 && pB <= maxNight * 1.2 ? 1 : 0;
      if (bFits !== aFits) return bFits - aFits;
      const aStar = tierConfig.preferredStars.includes(Number(a.item.stars)) ? 1 : 0;
      const bStar = tierConfig.preferredStars.includes(Number(b.item.stars)) ? 1 : 0;
      if (bStar !== aStar) return bStar - aStar;
      return resolvedTierKey === 'luxury' ? pB - pA : pA - pB;
    })
    .map((entry) => entry.item);

  const matchedCombos = rankMatches(
    catalog.combos,
    ['title', 'destination', 'departure'],
    Math.round(targetBudgetTotal / Math.max(1, travelersCount || 1)),
    'price',
  );

  const budgetAllocation = computeBudgetAllocation({
    daysCount,
    travelersCount: travelersCount || 1,
    budgetVnd,
    budgetTier: resolvedTierKey,
    matchedHotel: matchedHotels[0] || null,
    matchedFlightRoute: matchedFlightRoutes[0] || null,
  });

  return {
    contextEntity,
    daysCount,
    budgetVnd,
    travelersCount,
    explicitTierKey,
    budgetAllocation,
    matchedDestinations,
    matchedTours,
    matchedHotels,
    matchedCombos,
    matchedFlightRoutes,
  };
}

function buildSmartFollowUps({ detectedDestination, daysCount, asksFlight, matchedFlightRoutes }) {
  if (!detectedDestination) {
    return [
      'Gợi ý lịch trình Phú Quốc 3N2Đ',
      'Đà Lạt cuối tuần tầm 4 triệu',
      'Tìm vé bay đi Đà Nẵng',
    ];
  }
  const chips = [];
  if (daysCount >= 3) {
    chips.push(`Rút gọn lịch trình ${detectedDestination} còn 2N1Đ`);
  } else {
    chips.push(`Mở rộng ${detectedDestination} lên 3N2Đ`);
  }
  chips.push(`Tính chi phí ${detectedDestination} cho 2 người`);
  if (!asksFlight && matchedFlightRoutes?.length > 0) {
    chips.push(`Xem giá vé bay đi ${detectedDestination}`);
  } else {
    chips.push(`Gợi ý Combo tiết kiệm ${detectedDestination}`);
  }
  return chips.slice(0, 3);
}

function buildFlightSearchPath(route) {
  const params = new URLSearchParams();
  if (route.departureAirport) params.set('origin', route.departureAirport);
  if (route.arrivalAirport) params.set('destination', route.arrivalAirport);
  return `/flights/search?${params.toString()}`;
}

function collectValidSuggestedItems(refs, catalog) {
  const validItems = [];
  const seen = new Set();
  const pushUnique = (obj) => {
    const key = `${obj.type}:${obj.id}`;
    if (seen.has(key)) return;
    seen.add(key);
    validItems.push(obj);
  };

  for (const ref of refs || []) {
    if (!ref || !ref.type || !ref.id) continue;
    if (ref.type === 'tour') {
      const found = (catalog.tours || []).find((t) => String(t.id) === String(ref.id));
      if (found) {
        pushUnique({
          type: 'tour',
          id: found.id,
          title: found.title,
          price: found.price,
          path: `/tours/${found.id}`,
        });
      }
    } else if (ref.type === 'hotel') {
      const found = (catalog.hotels || []).find((h) => String(h.id) === String(ref.id));
      if (found) {
        pushUnique({
          type: 'hotel',
          id: found.id,
          title: found.name,
          price: found.pricePerNight,
          path: `/hotels/${found.id}`,
        });
      }
    } else if (ref.type === 'combo') {
      const found = (catalog.combos || []).find((c) => String(c.id) === String(ref.id));
      if (found) {
        pushUnique({
          type: 'combo',
          id: found.id,
          title: found.title,
          price: found.price,
          path: `/combos/${found.id}`,
        });
      }
    } else if (ref.type === 'flight') {
      const found = (catalog.flightRoutes || []).find((r) => String(r.id) === String(ref.id));
      if (found) {
        pushUnique({
          type: 'flight',
          id: found.id,
          title: `Vé bay ${found.departureCity} → ${found.arrivalCity}`,
          price: found.minPrice,
          path: buildFlightSearchPath(found),
        });
      }
    }
  }
  return validItems.slice(0, 3);
}

/** Chuyển nội dung markdown có cấu trúc "**Ngày X: ...**" thành mảng thẻ ngày dùng cho UI. */
export function parseDaysFromMarkdown(markdownText = '') {
  const lines = String(markdownText || '').split(/\r?\n/);
  const days = [];
  let currentDay = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const cleanHeading = line.replace(/^#+\s*/, '').replace(/\*\*/g, '').trim();
    const dayMatch = cleanHeading.match(/^Ngày\s+(\d+)\s*[:\-–.]?\s*(.*)$/i);
    if (dayMatch) {
      currentDay = {
        dayNumber: Number(dayMatch[1]),
        title: (dayMatch[2] || `Ngày ${dayMatch[1]}`).trim(),
        activities: [],
      };
      days.push(currentDay);
      continue;
    }

    if (currentDay && /^[•\-*]/.test(line)) {
      const cleanItem = line.replace(/^[•\-*]\s*/, '').replace(/\*\*/g, '').trim();
      const slotMatch = cleanItem.match(/^(Sáng|Trưa|Chiều|Tối|Đêm|\d{1,2}h(?:\d{2})?(?:\s*-\s*\d{1,2}h(?:\d{2})?)?)\s*[:\-–]\s*(.+)$/i);
      if (slotMatch) {
        currentDay.activities.push({
          period: slotMatch[1].trim(),
          activity: slotMatch[2].trim(),
        });
      } else if (cleanItem) {
        currentDay.activities.push({
          period: 'Hoạt động',
          activity: cleanItem,
        });
      }
    }
  }

  return days.filter((d) => d.activities.length > 0);
}

function buildBudgetSummaryFields(matched, hasDestination = false) {
  const alloc = matched?.budgetAllocation;
  if (!alloc) {
    return {
      budgetTier: '',
      budgetTierLabel: '',
      budgetBreakdown: null,
      estimatedBudgetVnd: 0,
      budgetNote: '',
    };
  }
  const hasExplicitBudget = Boolean(
    matched.budgetVnd > 0 || matched.explicitTierKey || hasDestination,
  );
  if (!hasExplicitBudget) {
    return {
      budgetTier: '',
      budgetTierLabel: '',
      budgetBreakdown: null,
      estimatedBudgetVnd: 0,
      budgetNote: '',
    };
  }
  const groupText = alloc.groupSize > 1 ? ` cho ${alloc.groupSize} người` : '';
  const budgetNote = `${alloc.tierLabel} (${alloc.rangeLabel}) • ~${alloc.estimatedTotalVnd.toLocaleString('vi-VN')} ₫${groupText}`;
  return {
    budgetTier: alloc.tierKey,
    budgetTierLabel: alloc.tierLabel,
    budgetBreakdown: alloc.breakdown,
    estimatedBudgetVnd: alloc.estimatedTotalVnd,
    budgetNote,
  };
}

function buildContextPromptHints(context = {}, matched) {
  const hints = [];
  if (context?.selectedCity) {
    hints.push(`Điểm khởi hành khách chọn trên web: ${context.selectedCity}`);
  }
  if (matched.contextEntity?.destinationLabel) {
    hints.push(`Trang dịch vụ khách đang xem: ${matched.contextEntity.destinationLabel} (${context.currentPath})`);
  }
  if (matched.travelersCount > 0) {
    hints.push(`Số lượng khách: ${matched.travelersCount} người`);
  }
  const alloc = matched.budgetAllocation;
  if (alloc) {
    const b = alloc.breakdown;
    hints.push(
      `Mức ngân sách chuẩn: Hạng ${alloc.tierLabel} (${alloc.rangeLabel}) — từ lúc xuất phát đến khi trả phòng (${alloc.daysCount} ngày ${alloc.nights} đêm, ${alloc.groupSize} khách).`,
    );
    hints.push(
      `Gợi ý cân đối chi phí trần (VND): Di chuyển khứ hồi ~${b.transportVnd.toLocaleString('vi-VN')} đ | Lưu trú ${alloc.nights} đêm ~${b.accommodationVnd.toLocaleString('vi-VN')} đ${alloc.maxHotelPerNight > 0 ? ` (phòng tối đa ~${alloc.maxHotelPerNight.toLocaleString('vi-VN')} đ/đêm)` : ''} | Ăn uống ~${b.foodVnd.toLocaleString('vi-VN')} đ | Tham quan & vui chơi ~${b.activityVnd.toLocaleString('vi-VN')} đ | Tổng ~${alloc.estimatedTotalVnd.toLocaleString('vi-VN')} đ.`,
    );
  }
  return hints;
}

/** Fallback cục bộ khi offline hoặc quá tải — vẫn tạo được thẻ ngày, ngân sách, gợi ý chuyến bay & follow-up. */
function buildCatalogFallbackReply(message, catalog, context = {}, history = []) {
  const normMsg = normalizeViText(message);
  const daysCount = extractDaysFromMessage(message);
  const matched = matchCatalogForQuery(message, catalog, context, history);
  const {
    matchedDestinations,
    matchedTours,
    matchedHotels,
    matchedCombos,
    matchedFlightRoutes,
    contextEntity,
    budgetVnd,
    travelersCount,
  } = matched;

  const asksFlight = normMsg.includes('may bay') || normMsg.includes('chuyen bay') || normMsg.includes('ve bay');
  const asksCombo = normMsg.includes('combo');
  const asksHotel = normMsg.includes('khach san') || normMsg.includes('resort');

  const detectedDestObj = matchedDestinations[0] || null;
  const detectedDestination =
    detectedDestObj?.name ||
    matchedHotels[0]?.city ||
    matchedTours[0]?.location ||
    matchedTours[0]?.destination ||
    matchedCombos[0]?.destination ||
    matchedFlightRoutes[0]?.arrivalCity ||
    contextEntity?.destinationLabel ||
    '';

  const suggestedRefs = [
    matchedTours[0] ? { type: 'tour', id: matchedTours[0].id } : null,
    matchedHotels[0] ? { type: 'hotel', id: matchedHotels[0].id } : null,
    matchedFlightRoutes[0] ? { type: 'flight', id: matchedFlightRoutes[0].id } : null,
    matchedCombos[0] ? { type: 'combo', id: matchedCombos[0].id } : null,
  ].filter(Boolean);

  const suggestedItems = collectValidSuggestedItems(suggestedRefs, catalog);

  const defaultCta = asksFlight
    ? {
        label: matchedFlightRoutes[0]
          ? `Tìm vé bay đi ${matchedFlightRoutes[0].arrivalCity}`
          : 'Tìm vé máy bay',
        path: matchedFlightRoutes[0]
          ? buildFlightSearchPath(matchedFlightRoutes[0])
          : '/flights/search',
      }
    : asksCombo
      ? { label: 'Xem thêm Combo', path: '/combos/search' }
      : asksHotel
        ? { label: 'Tìm Khách sạn', path: '/hotels/search' }
        : { label: 'Khám phá thêm Tour', path: '/tours/search' };

  const followUps = buildSmartFollowUps({
    detectedDestination,
    daysCount,
    asksFlight,
    matchedFlightRoutes,
  });

  if (detectedDestination) {
    const alloc = matched.budgetAllocation;
    const plan = buildItineraryPlan({
      destinationCity: detectedDestination,
      daysCount,
      budgetCategory: alloc?.tierKey || 'medium',
      selectedHotel: matchedHotels[0] || null,
      attractions: detectedDestObj ? [detectedDestObj] : [],
    });

    const structuredDays = plan.days.map((d) => ({
      dayNumber: d.dayNumber,
      title: d.theme.replace(/^Ngày\s+\d+\s*[:\-–.]?\s*/i, '') || d.theme,
      activities: d.activities.slice(0, 4).map((a) => ({
        period: a.timeSlot,
        activity: a.name,
        costVnd: Number(a.cost || 0),
      })),
    }));

    const dayLines = plan.days
      .map((d) => {
        const items = d.activities
          .slice(0, 3)
          .map((a) => `• **${a.timeSlot}:** ${a.name}`)
          .join('\n');
        return `**${d.theme}**\n${items}`;
      })
      .join('\n\n');

    const budgetFields = buildBudgetSummaryFields(matched, true);
    const breakdownText = budgetFields.budgetBreakdown
      ? `\n\n**Dự trù cân đối (${budgetFields.budgetTierLabel}):** Di chuyển ~${budgetFields.budgetBreakdown.transportVnd.toLocaleString('vi-VN')} ₫ • Lưu trú ~${budgetFields.budgetBreakdown.accommodationVnd.toLocaleString('vi-VN')} ₫ • Ăn uống ~${budgetFields.budgetBreakdown.foodVnd.toLocaleString('vi-VN')} ₫ • Tham quan ~${budgetFields.budgetBreakdown.activityVnd.toLocaleString('vi-VN')} ₫.`
      : '';

    return {
      reply: `Gợi ý lịch trình **${detectedDestination} ${daysCount} ngày**${context?.selectedCity ? ` (xuất phát từ **${context.selectedCity}**)` : ''}:\n\n${dayLines}${breakdownText}`,
      detectedDestination,
      detectedDays: daysCount,
      ...budgetFields,
      days: structuredDays,
      followUps,
      suggestedItems,
      ctaLabel: defaultCta.label,
      ctaPath: defaultCta.path,
    };
  }

  return {
    reply: asksFlight
      ? 'Bạn muốn bay từ đâu đến đâu và dự kiến ngày nào? Mình có thể gợi ý đường bay phù hợp hoặc bạn bấm nút bên dưới để tra cứu giá vé theo ngày thực tế nhé!'
      : 'Bạn muốn đi đâu, mấy ngày và theo mức ngân sách nào (Tiết kiệm <1,5tr/ngày, Trung bình 1,5–3,5tr/ngày hay Cao cấp >3,5tr/ngày)? Nhắn kèm điểm đến để mình cân đối từ lúc xuất phát đến khi trả phòng cho bạn nhé!',
    detectedDestination: '',
    detectedDays: daysCount,
    ...buildBudgetSummaryFields(matched, false),
    days: [],
    followUps,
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

function buildChatContextBundle(message, catalog, context = {}, history = []) {
  const matched = matchCatalogForQuery(message, catalog, context, history);
  const daysCount = extractDaysFromMessage(message);
  const normMsg = normalizeViText(message);
  const asksFlight = normMsg.includes('may bay') || normMsg.includes('chuyen bay') || normMsg.includes('ve bay');

  const hasSpecificMatch =
    matched.matchedDestinations.length > 0 ||
    matched.matchedTours.length > 0 ||
    matched.matchedHotels.length > 0 ||
    matched.matchedCombos.length > 0 ||
    matched.matchedFlightRoutes.length > 0;

  const focusedCatalog = hasSpecificMatch
    ? {
        destinations: matched.matchedDestinations.slice(0, 2),
        tours: matched.matchedTours.slice(0, 3),
        hotels: matched.matchedHotels.slice(0, 3),
        combos: matched.matchedCombos.slice(0, 2),
        flights: matched.matchedFlightRoutes.slice(0, 3),
      }
    : {
        destinations: catalog.destinations.slice(0, 4),
        tours: catalog.tours.slice(0, 3),
        hotels: catalog.hotels.slice(0, 3),
        combos: catalog.combos.slice(0, 2),
        flights: (catalog.flightRoutes || []).slice(0, 3),
      };

  const detectedDestFallback =
    matched.matchedDestinations[0]?.name ||
    matched.matchedHotels[0]?.city ||
    matched.matchedTours[0]?.location ||
    matched.matchedCombos[0]?.destination ||
    matched.matchedFlightRoutes[0]?.arrivalCity ||
    matched.contextEntity?.destinationLabel ||
    '';

  const defaultSuggestedRefs = [
    matched.matchedTours[0] ? { type: 'tour', id: matched.matchedTours[0].id } : null,
    matched.matchedHotels[0] ? { type: 'hotel', id: matched.matchedHotels[0].id } : null,
    matched.matchedFlightRoutes[0] ? { type: 'flight', id: matched.matchedFlightRoutes[0].id } : null,
    matched.matchedCombos[0] ? { type: 'combo', id: matched.matchedCombos[0].id } : null,
  ].filter(Boolean);

  const defaultSuggestedItems = hasSpecificMatch
    ? collectValidSuggestedItems(defaultSuggestedRefs, catalog)
    : [];

  const hints = buildContextPromptHints(context, matched);
  const recentHistory = Array.isArray(history)
    ? history
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'Khách' : 'Trợ lý'}: ${String(m.text || '').slice(0, 400)}`)
        .join('\n')
    : '';

  return {
    matched,
    daysCount,
    asksFlight,
    hasSpecificMatch,
    focusedCatalog,
    detectedDestFallback,
    defaultSuggestedItems,
    hints,
    recentHistory,
  };
}

/** Chat tư vấn du lịch & gợi ý lịch trình JSON có cấu trúc bằng Google Gemini (dùng cho POST /chat & tests). */
export async function chatWithTravelAssistant({
  message,
  history = [],
  context = {},
}) {
  const catalog = await fetchCatalogSnapshot();

  if (!isGeminiConfigured()) {
    return {
      aiPowered: false,
      modelUsed: 'catalog-fallback',
      ...buildCatalogFallbackReply(message, catalog, context, history),
    };
  }

  const { fastChatModel, defaultModel } = getGeminiConfig();
  const {
    matched,
    daysCount,
    asksFlight,
    focusedCatalog,
    detectedDestFallback,
    hints,
    recentHistory,
  } = buildChatContextBundle(message, catalog, context, history);

  const schema = {
    type: 'object',
    properties: {
      reply: {
        type: 'string',
        description:
          'Câu trả lời tiếng Việt ngắn gọn (~150–250 từ), tự nhiên, nêu mẹo giờ đẹp, món ngon bản địa và lưu ý di chuyển/chi phí. Nếu có lịch trình theo ngày, có thể trình bày tóm tắt rõ ràng.',
      },
      detectedDestination: { type: 'string' },
      detectedDays: { type: 'integer' },
      estimatedBudgetVnd: { type: 'number' },
      budgetNote: { type: 'string' },
      days: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            dayNumber: { type: 'integer' },
            title: { type: 'string' },
            activities: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  period: { type: 'string' },
                  activity: { type: 'string' },
                  costVnd: { type: 'number' },
                },
                required: ['period', 'activity'],
              },
            },
          },
          required: ['dayNumber', 'title', 'activities'],
        },
      },
      followUps: {
        type: 'array',
        items: { type: 'string' },
      },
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
    'Hệ thống chia 3 mức ngân sách: Tiết kiệm (< 1,5tr/ngày), Trung bình (1,5–3,5tr/ngày), Cao cấp (> 3,5tr/ngày).',
    'Nguyên tắc trả lời:',
    '1. Khi khách hỏi lịch trình hoặc đi chơi tại điểm đến cụ thể: thiết kế trọn vẹn từ lúc xuất phát (Ngày 1: di chuyển, nhận phòng) đến lúc trả phòng về lại điểm xuất phát (Ngày cuối), cân đối chi phí Di chuyển, Lưu trú, Ăn uống, Tham quan khớp mức ngân sách trong ngữ cảnh.',
    '2. Trả cả `reply` súc tích VÀ mảng `days` chi tiết từng ngày chia theo Sáng / Trưa / Chiều / Tối, nêu rõ tên địa danh thật, món ăn đặc sản bản địa và ước tính chi phí (VND).',
    '3. KHÔNG viết văn mẫu quảng cáo tour, KHÔNG sao chép nguyên văn tour trọn gói làm lịch trình.',
    '4. Trong `suggestedIds`, chọn tối đa 3 mục từ `focusedCatalog` (type: tour, hotel, combo, flight) khớp hạng ngân sách, điểm đến và đường bay từ điểm khởi hành của khách. Không bịa ID.',
    '5. Điền `followUps` gồm 2–3 câu hỏi gợi ý tiếp theo ngắn gọn (~4–8 từ/câu) khớp đúng hành trình đang tư vấn.',
    '6. `ctaPath` chỉ dùng: /tours/search, /hotels/search, /flights/search, /combos/search, hoặc /tours/<id>, /hotels/<id>, /combos/<id>.',
  ].join('\n');

  const input = [
    hints.length ? `Ngữ cảnh hiện tại:\n- ${hints.join('\n- ')}\n` : '',
    recentHistory ? `Lịch sử hội thoại gần đây:\n${recentHistory}\n` : '',
    `Yêu cầu của khách: "${message}"`,
    `\nDữ liệu Catalog tham khảo (JSON):\n${JSON.stringify(focusedCatalog)}`,
  ].join('\n');

  try {
    const result = await runStructuredInteraction({
      systemInstruction,
      input,
      schema,
      models: [fastChatModel, defaultModel],
    });

    const data = result?.data || {};
    const detectedDestination = data.detectedDestination || detectedDestFallback;
    const finalDays = Number(data.detectedDays || daysCount);
    const validItems = collectValidSuggestedItems(data.suggestedIds, catalog);
    const safeFollowUps =
      Array.isArray(data.followUps) && data.followUps.length > 0
        ? data.followUps.map((s) => String(s).trim()).filter(Boolean).slice(0, 3)
        : buildSmartFollowUps({
            detectedDestination,
            daysCount: finalDays,
            asksFlight,
            matchedFlightRoutes: matched.matchedFlightRoutes,
          });

    const safeCtaPath =
      typeof data.ctaPath === 'string' && data.ctaPath.startsWith('/')
        ? data.ctaPath
        : '/tours/search';

    const budgetFields = buildBudgetSummaryFields(
      matched,
      Boolean(detectedDestination),
    );

    return {
      aiPowered: true,
      modelUsed: result.model,
      reply: data.reply || 'Mình đã chuẩn bị lịch trình gợi ý dành cho bạn!',
      detectedDestination,
      detectedDays: finalDays,
      ...budgetFields,
      estimatedBudgetVnd: Number(
        data.estimatedBudgetVnd || budgetFields.estimatedBudgetVnd || 0,
      ),
      budgetNote: budgetFields.budgetNote || data.budgetNote || '',
      days: Array.isArray(data.days) ? data.days : [],
      followUps: safeFollowUps,
      suggestedItems: validItems,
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
      ...buildCatalogFallbackReply(message, catalog, context, history),
    };
  }
}

/**
 * Streaming SSE cho hộp chat Web: stream từng đoạn markdown từ Gemini (step.delta -> text)
 * để giao diện hiện chữ tức thì, sau đó trả cấu trúc ngày/dịch vụ/follow-up khi kết thúc.
 */
export async function streamTravelAssistantChat({
  message,
  history = [],
  context = {},
  onDelta,
}) {
  const catalog = await fetchCatalogSnapshot();
  const {
    matched,
    daysCount,
    asksFlight,
    focusedCatalog,
    detectedDestFallback,
    defaultSuggestedItems,
    hints,
    recentHistory,
  } = buildChatContextBundle(message, catalog, context, history);

  const defaultCta = asksFlight
    ? {
        label: matched.matchedFlightRoutes[0]
          ? `Tìm vé bay đi ${matched.matchedFlightRoutes[0].arrivalCity}`
          : 'Tìm vé máy bay',
        path: matched.matchedFlightRoutes[0]
          ? buildFlightSearchPath(matched.matchedFlightRoutes[0])
          : '/flights/search',
      }
    : defaultSuggestedItems[0]
      ? {
          label: `Xem ${defaultSuggestedItems[0].type === 'hotel' ? 'Khách sạn' : defaultSuggestedItems[0].type === 'combo' ? 'Combo' : defaultSuggestedItems[0].type === 'flight' ? 'Vé bay' : 'Tour'} gợi ý`,
          path: defaultSuggestedItems[0].path,
        }
      : { label: 'Khám phá Tour nổi bật', path: '/tours/search' };

  const ai = getGeminiClient();
  if (!ai) {
    const fallback = buildCatalogFallbackReply(message, catalog, context, history);
    if (onDelta && fallback.reply) onDelta(fallback.reply);
    return {
      aiPowered: false,
      modelUsed: 'catalog-fallback',
      ...fallback,
    };
  }

  const { fastChatModel, defaultModel, timeoutMs, thinkingLevel } =
    getGeminiConfig();
  const modelsToTry = Array.from(new Set([fastChatModel, defaultModel].filter(Boolean)));

  const streamInstruction = [
    'Bạn là AI Trợ lý Lập Lịch Trình Du Lịch BambooTravel tại Việt Nam.',
    'Hệ thống áp dụng 3 mức ngân sách: Tiết kiệm (< 1,5tr/ngày), Trung bình (1,5–3,5tr/ngày), Cao cấp (> 3,5tr/ngày).',
    'Khi khách hỏi về điểm đến/lịch trình: tự động cân đối chi phí ăn chơi từ lúc xuất phát (di chuyển -> nhận phòng) đến khi trả phòng theo đúng mức ngân sách trong ngữ cảnh và trình bày ngay theo cấu trúc:',
    '**Ngày 1: <Xuất phát & chủ đề ngắn>**',
    '• **Sáng:** <xuất phát/đến nơi, gửi đồ/nhận phòng hoặc điểm đầu tiên, chi phí ước tính>',
    '• **Trưa:** <món đặc sản / quán gợi ý hợp tầm giá>',
    '• **Chiều:** <tham quan / trải nghiệm>',
    '• **Tối:** <ẩm thực tối / dạo chơi>',
    'Lặp lại đủ số ngày (Ngày cuối nêu giờ trả phòng & ra sân bay/bến xe, tổng ~200–300 từ).',
    'Cuối lịch trình thêm đúng 1 dòng ngắn: **Dự trù chi phí:** Di chuyển ... • Lưu trú ... • Ăn uống ... • Tham quan ... (Tổng ...).',
    'Nếu khách hỏi chuyện chung chưa nêu điểm đến, trả lời thân thiện và hỏi rõ điểm đến, số ngày và mức ngân sách mong muốn.',
    'Ưu tiên gợi ý tên khách sạn, combo, vé bay hoặc tour có trong Catalog đính kèm khớp hạng ngân sách (không bịa giá).',
  ].join('\n');

  const input = [
    hints.length ? `Ngữ cảnh hiện tại:\n- ${hints.join('\n- ')}\n` : '',
    recentHistory ? `Lịch sử hội thoại gần đây:\n${recentHistory}\n` : '',
    `Yêu cầu của khách: "${message}"`,
    `\nDữ liệu điểm đến & dịch vụ tham khảo (JSON):\n${JSON.stringify(focusedCatalog)}`,
  ].join('\n');

  for (const model of modelsToTry) {
    let accumulated = '';
    try {
      const stream = await withTimeout(
        ai.interactions.create({
          model,
          input,
          system_instruction: streamInstruction,
          stream: true,
          store: false,
          ...(thinkingLevel
            ? { generation_config: { thinking_level: thinkingLevel } }
            : {}),
        }),
        timeoutMs,
        `Gemini Stream (${model})`,
      );

      for await (const event of stream) {
        if (
          event?.event_type === 'step.delta' &&
          event?.delta?.type === 'text' &&
          event?.delta?.text
        ) {
          accumulated += event.delta.text;
          if (onDelta) onDelta(event.delta.text);
        }
      }

      if (accumulated.trim()) {
        const parsedDays = parseDaysFromMarkdown(accumulated);
        const budgetFields = buildBudgetSummaryFields(
          matched,
          Boolean(detectedDestFallback),
        );

        return {
          aiPowered: true,
          modelUsed: model,
          reply: accumulated.trim(),
          detectedDestination: detectedDestFallback,
          detectedDays: daysCount,
          ...budgetFields,
          days: parsedDays,
          followUps: buildSmartFollowUps({
            detectedDestination: detectedDestFallback,
            daysCount,
            asksFlight,
            matchedFlightRoutes: matched.matchedFlightRoutes,
          }),
          suggestedItems: defaultSuggestedItems,
          ctaLabel: defaultCta.label,
          ctaPath: defaultCta.path,
        };
      }
    } catch (err) {
      console.warn(
        `[Gemini Stream Fallback] Model "${model}" lỗi:`,
        err.message,
      );
      if (accumulated.trim()) {
        const budgetFields = buildBudgetSummaryFields(
          matched,
          Boolean(detectedDestFallback),
        );
        return {
          aiPowered: true,
          modelUsed: model,
          reply: accumulated.trim(),
          detectedDestination: detectedDestFallback,
          detectedDays: daysCount,
          ...budgetFields,
          days: parseDaysFromMarkdown(accumulated),
          followUps: buildSmartFollowUps({
            detectedDestination: detectedDestFallback,
            daysCount,
            asksFlight,
            matchedFlightRoutes: matched.matchedFlightRoutes,
          }),
          suggestedItems: defaultSuggestedItems,
          ctaLabel: defaultCta.label,
          ctaPath: defaultCta.path,
        };
      }
    }
  }

  const fallback = buildCatalogFallbackReply(message, catalog, context, history);
  if (onDelta && fallback.reply) onDelta(fallback.reply);
  return {
    aiPowered: false,
    modelUsed: 'catalog-fallback',
    ...fallback,
  };
}
