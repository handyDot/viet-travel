import express from 'express';
import { stores } from '../data/index.js';
import {
  fetchCollectionRecords,
  findCollectionRecord,
  insertCollectionRecord,
  updateCollectionRecord,
  deleteCollectionRecord,
} from '../db.js';
import {
  normalizeVietnameseText,
  toVietnameseSlug,
  buildEntityFilterQuery,
  matchEntityInMemory,
  sanitizeUpdateBody,
  isAdminIncludeAll,
  pickPrimaryAndGallery,
} from '../utils.js';

const router = express.Router();
const DEFAULT_TOUR_IMG =
  'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&q=80';

const MARKETING_PREFIXES = [
  'dao ngoc',
  'thanh pho mong mo',
  'thanh pho ngan hoa',
  'pho co',
];

const ADMIN_PREFIXES = ['thanh pho ', 'tinh ', 'tp. ', 'tp '];

/**
 * Bản đồ 63 tỉnh thành Việt Nam -> các địa danh du lịch phổ biến thuộc tỉnh/thành đó
 * để tìm kiếm theo tên tỉnh thành (vd: "Quảng Ninh", "Quảng Nam", "Lâm Đồng") vẫn ra đúng tour.
 */
const VIETNAM_PROVINCE_ALIASES = {
  'ha noi': ['ha noi', 'ba vi', 'chua huong', 'duong lam'],
  'tp ho chi minh': ['tp ho chi minh', 'ho chi minh', 'sai gon', 'cu chi', 'can gio'],
  'ho chi minh': ['ho chi minh', 'tp ho chi minh', 'sai gon', 'cu chi', 'can gio'],
  'sai gon': ['sai gon', 'ho chi minh', 'tp ho chi minh'],
  'hai phong': ['hai phong', 'cat ba', 'do son', 'lan ha'],
  'da nang': ['da nang', 'ba na', 'cau vang', 'my khe', 'son tra', 'ngu hanh son'],
  'can tho': ['can tho', 'cai rang', 'ninh kieu', 'mien tay'],
  'ha giang': ['ha giang', 'dong van', 'meo vac', 'lung cu', 'nho que', 'ma pi leng'],
  'cao bang': ['cao bang', 'ban gioc', 'pac bo', 'nguom ngao'],
  'bac kan': ['bac kan', 'ho ba be', 'ba be'],
  'tuyen quang': ['tuyen quang', 'na hang', 'tan trao'],
  'lao cai': ['lao cai', 'sa pa', 'sapa', 'fansipan', 'bac ha', 'o quy ho'],
  'dien bien': ['dien bien', 'dien bien phu', 'pa khoang'],
  'lai chau': ['lai chau', 'sin ho'],
  'son la': ['son la', 'moc chau', 'ta xua'],
  'yen bai': ['yen bai', 'mu cang chai', 'thac ba'],
  'hoa binh': ['hoa binh', 'mai chau', 'thung nai'],
  'thai nguyen': ['thai nguyen', 'ho nui coc'],
  'lang son': ['lang son', 'mau son'],
  'quang ninh': ['quang ninh', 'ha long', 'vinh ha long', 'tuan chau', 'bai chay', 'yen tu', 'co to', 'van don'],
  'bac giang': ['bac giang', 'tay yen tu'],
  'phu tho': ['phu tho', 'den hung', 'thanh thuy'],
  'vinh phuc': ['vinh phuc', 'tam dao', 'tay thien'],
  'bac ninh': ['bac ninh', 'chua dau', 'den do'],
  'hai duong': ['hai duong', 'con son', 'kiep bac'],
  'hung yen': ['hung yen', 'pho hien'],
  'thai binh': ['thai binh', 'chua keo'],
  'ha nam': ['ha nam', 'tam chuc'],
  'nam dinh': ['nam dinh', 'thinh long', 'den tran'],
  'ninh binh': ['ninh binh', 'trang an', 'tam coc', 'hoa lu', 'bai dinh', 'hang mua', 'cuc phuong'],
  'thanh hoa': ['thanh hoa', 'pu luong', 'sam son', 'lam kinh'],
  'nghe an': ['nghe an', 'vinh', 'cua lo', 'lang sen', 'kim lien'],
  'ha tinh': ['ha tinh', 'thien cam', 'huong tich'],
  'quang binh': ['quang binh', 'phong nha', 'ke bang', 'dong hoi', 'nhat le', 'son doong'],
  'quang tri': ['quang tri', 'con co', 'khe sanh', 'cua tung'],
  'thua thien hue': ['thua thien hue', 'hue', 'lang co', 'bach ma'],
  hue: ['hue', 'thua thien hue', 'lang co', 'bach ma'],
  'quang nam': ['quang nam', 'hoi an', 'pho co hoi an', 'cu lao cham', 'my son', 'tam ky'],
  'quang ngai': ['quang ngai', 'ly son', 'my khe quang ngai'],
  'binh dinh': ['binh dinh', 'quy nhon', 'ky co', 'eo gio', 'phu cat'],
  'phu yen': ['phu yen', 'tuy hoa', 'ghenh da dia', 'bai xep'],
  'khanh hoa': ['khanh hoa', 'nha trang', 'cam ranh', 'hon tre', 'doc let'],
  'ninh thuan': ['ninh thuan', 'phan rang', 'vinh hy', 'hang rai'],
  'binh thuan': ['binh thuan', 'phan thiet', 'mui ne', 'phu quy'],
  'kon tum': ['kon tum', 'mang den', 'bo y'],
  'gia lai': ['gia lai', 'pleiku', 'bien ho'],
  'dak lak': ['dak lak', 'buon ma thuot', 'ho lak', 'tay nguyen'],
  'dak nong': ['dak nong', 'ta dung'],
  'lam dong': ['lam dong', 'da lat', 'dalat', 'ho tuyen lam', 'cau dat', 'langbiang', 'bao loc'],
  'binh phuoc': ['binh phuoc', 'bu gia map'],
  'tay ninh': ['tay ninh', 'nui ba den'],
  'binh duong': ['binh duong', 'dai nam'],
  'dong nai': ['dong nai', 'nam cat tien', 'tri an'],
  'ba ria vung tau': ['ba ria', 'vung tau', 'con dao', 'ho tram', 'long hai'],
  'vung tau': ['vung tau', 'ba ria', 'con dao', 'ho tram'],
  'long an': ['long an', 'tan lap', 'mien tay'],
  'tien giang': ['tien giang', 'my tho', 'cai be', 'mien tay'],
  'ben tre': ['ben tre', 'con phung', 'mien tay'],
  'tra vinh': ['tra vinh', 'ao ba om', 'mien tay'],
  'vinh long': ['vinh long', 'cu lao an binh', 'mien tay'],
  'dong thap': ['dong thap', 'sa dec', 'tram chim', 'mien tay'],
  'an giang': ['an giang', 'chau doc', 'tra su', 'nui cam', 'mien tay'],
  'kien giang': ['kien giang', 'phu quoc', 'hon thom', 'ha tien', 'rach gia', 'nam du'],
  'hau giang': ['hau giang', 'lung ngoc hoang', 'mien tay'],
  'soc trang': ['soc trang', 'chua doi', 'mien tay'],
  'bac lieu': ['bac lieu', 'tac say', 'mien tay'],
  'ca mau': ['ca mau', 'dat mui', 'nam can', 'mien tay'],
};

function stripAdminPrefix(normStr) {
  let clean = normStr.replace(/\./g, ' ').replace(/\s+/g, ' ').trim();
  for (const prefix of ADMIN_PREFIXES) {
    if (clean.startsWith(prefix) && clean.length > prefix.length) {
      clean = clean.slice(prefix.length).trim();
    }
  }
  return clean;
}

/**
 * Tách chuỗi tìm kiếm (tên tour, điểm đến, hoặc tên tỉnh thành Việt Nam)
 * thành các từ khóa địa danh sạch để khớp linh hoạt với Tour trong CSDL.
 */
function extractDestinationTokens(rawDest) {
  const full = normalizeVietnameseText(rawDest || '');
  if (!full) return [];

  const tokens = new Set([full]);
  const cleanFull = stripAdminPrefix(full);
  if (cleanFull) tokens.add(cleanFull);

  const provinceAliases = VIETNAM_PROVINCE_ALIASES[cleanFull] || VIETNAM_PROVINCE_ALIASES[full];
  if (provinceAliases) {
    provinceAliases.forEach((alias) => tokens.add(alias));
  }

  full
    .split(/[-–—,/|]+/)
    .map((part) => stripAdminPrefix(part.trim()))
    .filter((part) => part.length >= 3)
    .forEach((part) => {
      tokens.add(part);
      const partAliases = VIETNAM_PROVINCE_ALIASES[part];
      if (partAliases) {
        partAliases.forEach((alias) => tokens.add(alias));
      }
      for (const prefix of MARKETING_PREFIXES) {
        if (part.startsWith(`${prefix} `) && part.length - prefix.length - 1 >= 4) {
          tokens.add(part.slice(prefix.length + 1).trim());
        }
      }
    });

  for (const prefix of MARKETING_PREFIXES) {
    if (full.startsWith(`${prefix} `) && full.length - prefix.length - 1 >= 4) {
      tokens.add(full.slice(prefix.length + 1).trim());
    }
  }

  return Array.from(tokens).filter(Boolean);
}

function matchesTourDestination(tour, destFilter) {
  const tokens = extractDestinationTokens(destFilter);
  if (tokens.length === 0) return true;
  const haystack = normalizeVietnameseText(
    [
      tour.title,
      tour.code,
      tour.destination,
      tour.location,
      tour.province,
      tour.region,
      tour.category,
      ...(Array.isArray(tour.highlights) ? tour.highlights : []),
    ]
      .filter(Boolean)
      .join(' '),
  );
  return tokens.some((tok) => haystack.includes(tok));
}

function parseTargetDate(dateFilter) {
  let targetDay = String(dateFilter).trim();
  if (targetDay.includes('/')) {
    const parts = targetDay.split('/');
    if (parts.length === 3) {
      targetDay = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
    } else if (parts.length === 2) {
      targetDay = `${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
    }
  }
  return targetDay;
}

function applyTourFilters(sourceTours, query) {
  const {
    location,
    destination,
    departure,
    departDate,
    date,
    category,
    region,
    search,
    minPrice,
    maxPrice,
    tier,
    transport,
    featured,
    isFlashSale,
    sortBy,
    exactDate,
  } = query;

  const includeAll = isAdminIncludeAll(query);
  let results = includeAll
    ? [...sourceTours]
    : sourceTours.filter((t) => t.isActive !== false);

  if (departure && departure !== 'all' && departure !== 'Tất cả') {
    const depKey = normalizeVietnameseText(departure);
    results = results.filter(
      (t) => t.departure && normalizeVietnameseText(t.departure).includes(depKey),
    );
  }

  const destFilter = destination || location;
  if (
    destFilter &&
    destFilter !== 'all' &&
    destFilter !== 'Tất cả' &&
    destFilter !== 'Tất cả điểm đến'
  ) {
    results = results.filter((t) => matchesTourDestination(t, destFilter));
  }

  if (region && region !== 'all' && region !== 'Tất cả') {
    const regKey = normalizeVietnameseText(region);
    results = results.filter(
      (t) => t.region && normalizeVietnameseText(t.region) === regKey,
    );
  }

  const dateFilter = departDate || date;
  let normalizedTargetDay = '';
  if (dateFilter && dateFilter !== 'all') {
    const targetDay = parseTargetDate(dateFilter);
    normalizedTargetDay = targetDay;
    const isExactOnly = exactDate === 'true' || exactDate === '1';

    results = results.filter((t) => {
      if (
        !t.departureDates ||
        !Array.isArray(t.departureDates) ||
        t.departureDates.length === 0
      ) {
        return true;
      }
      if (isExactOnly) {
        return t.departureDates.some(
          (d) => d === targetDay || d.includes(targetDay),
        );
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(targetDay)) {
        return t.departureDates.some((d) => d >= targetDay);
      }
      return t.departureDates.some(
        (d) => d.includes(targetDay) || targetDay.includes(d),
      );
    });
  }

  if (tier && tier !== 'all') {
    results = results.filter(
      (t) => t.tier && t.tier.toLowerCase() === tier.toLowerCase(),
    );
  }
  if (transport && transport !== 'all') {
    results = results.filter(
      (t) =>
        t.transport &&
        t.transport.toLowerCase().includes(transport.toLowerCase()),
    );
  }
  if (category) {
    results = results.filter(
      (t) => t.category && t.category.toLowerCase() === category.toLowerCase(),
    );
  }

  if (search) {
    const s = normalizeVietnameseText(search);
    results = results.filter(
      (t) =>
        (t.title && normalizeVietnameseText(t.title).includes(s)) ||
        (t.location && normalizeVietnameseText(t.location).includes(s)) ||
        (t.destination && normalizeVietnameseText(t.destination).includes(s)) ||
        (t.code && normalizeVietnameseText(t.code).includes(s)) ||
        (t.region && normalizeVietnameseText(t.region).includes(s)),
    );
  }

  if (minPrice) {
    results = results.filter((t) => t.price >= Number(minPrice));
  }
  if (maxPrice) {
    results = results.filter((t) => t.price <= Number(maxPrice));
  }
  if (featured === 'true') {
    results = results.filter((t) => t.featured === true);
  }
  if (isFlashSale === 'true') {
    results = results.filter((t) => Boolean(t.isFlashSale));
  } else if (isFlashSale === 'false') {
    results = results.filter((t) => !t.isFlashSale);
  }

  if (sortBy === 'price_asc') {
    results.sort((a, b) => a.price - b.price);
  } else if (sortBy === 'price_desc') {
    results.sort((a, b) => b.price - a.price);
  } else if (sortBy === 'rating_desc') {
    results.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  } else if (sortBy === 'newest') {
    results.sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
  } else if (sortBy === 'date_asc' || !sortBy) {
    const getSortDate = (t) => {
      if (!Array.isArray(t.departureDates) || t.departureDates.length === 0)
        return 0;
      const candidate =
        normalizedTargetDay && /^\d{4}-\d{2}-\d{2}$/.test(normalizedTargetDay)
          ? t.departureDates.find((d) => d >= normalizedTargetDay) ||
            t.departureDates[0]
          : t.departureDates[0];
      return new Date(candidate).getTime() || 0;
    };
    results.sort((a, b) => getSortDate(a) - getSortDate(b));
  }

  return results;
}

// GET /api/v1/catalog/tours/options - Điểm đi, điểm đến, ngày khởi hành thật từ DB Tour
router.get('/options', async (_req, res) => {
  const [{ records: tourRecords }, { records: destRecords }] = await Promise.all([
    fetchCollectionRecords('tours', stores.tours),
    fetchCollectionRecords('destinations', stores.destinations),
  ]);

  const activeTours = tourRecords.filter((t) => t.isActive !== false);

  const depMap = new Map();
  const destMap = new Map();
  const attractionMap = new Map();
  const transportSet = new Set();
  const tierSet = new Set();
  const dateSet = new Set();

  for (const t of activeTours) {
    const depName = (t.departure || '').trim();
    if (depName) {
      const existing = depMap.get(depName) || { name: depName, count: 0 };
      existing.count += 1;
      depMap.set(depName, existing);
    }

    const destLabel = (t.location || t.destination || '').trim();
    const matchedMeta = destRecords.find((d) =>
      matchesTourDestination(t, d.name),
    );
    if (destLabel) {
      const key = normalizeVietnameseText(destLabel);
      const existing = destMap.get(key) || {
        name: destLabel,
        province: matchedMeta?.province || t.destination || destLabel,
        region: t.region || matchedMeta?.region || 'Việt Nam',
        image: t.image || matchedMeta?.imageUrl || DEFAULT_TOUR_IMG,
        count: 0,
      };
      if (!existing.image) {
        existing.image = t.image || matchedMeta?.imageUrl || DEFAULT_TOUR_IMG;
      }
      existing.count += 1;
      destMap.set(key, existing);
    }

    if (t.destination) {
      const locKey = normalizeVietnameseText(t.location || '');
      const provKey = normalizeVietnameseText(matchedMeta?.province || '');
      String(t.destination)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((part, idx) => {
          const pKey = normalizeVietnameseText(part);
          if (!pKey || pKey === locKey || (idx === 0 && provKey && provKey.includes(pKey))) {
            return;
          }
          if (!attractionMap.has(pKey)) {
            attractionMap.set(pKey, { name: part, count: 0 });
          }
          attractionMap.get(pKey).count += 1;
        });
    }

    if (t.transport) transportSet.add(t.transport);
    if (t.tier) tierSet.add(t.tier);
    if (Array.isArray(t.departureDates)) {
      t.departureDates.forEach((d) => {
        if (d) dateSet.add(d);
      });
    }
  }

  const departures = Array.from(depMap.values()).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi'),
  );
  const destinations = Array.from(destMap.values()).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi'),
  );
  const attractions = Array.from(attractionMap.values()).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi'),
  );

  res.json({
    success: true,
    totalActiveTours: activeTours.length,
    departures,
    destinations,
    attractions,
    tours: activeTours.map((t) => ({
      id: t.id,
      title: t.title,
      code: t.code,
      location: t.location,
      destination: t.destination,
      province: t.province,
      region: t.region,
      category: t.category,
      highlights: t.highlights,
      image: t.image || DEFAULT_TOUR_IMG,
    })),
    transports: Array.from(transportSet),
    tiers: Array.from(tierSet),
    departureDates: Array.from(dateSet).sort(),
  });
});

router.get('/', async (req, res) => {
  const { records } = await fetchCollectionRecords('tours', stores.tours);
  const results = applyTourFilters(records, req.query);

  res.json({
    success: true,
    totalPrograms: results.length,
    scheduledDeparturesCount: results.reduce(
      (acc, curr) => acc + (curr.departureDates ? curr.departureDates.length : 1),
      0,
    ),
    count: results.length,
    data: results,
  });
});

router.get('/:id', async (req, res) => {
  const { id } = req.params;
  const { record } = await findCollectionRecord(
    'tours',
    buildEntityFilterQuery(id),
    stores.tours,
    (t) => matchEntityInMemory(t, id),
  );
  if (!record) {
    return res
      .status(404)
      .json({ success: false, message: 'Không tìm thấy tour du lịch' });
  }
  res.json({ success: true, data: record });
});

router.post('/', async (req, res) => {
  const title = (req.body.title || '').trim();
  if (!title) {
    return res
      .status(400)
      .json({ success: false, message: 'Vui lòng nhập tên tour du lịch' });
  }

  const { primaryImage, gallery } = pickPrimaryAndGallery(
    req.body.image,
    req.body.images,
    DEFAULT_TOUR_IMG,
  );
  const newId = req.body.id ? Number(req.body.id) || req.body.id : Date.now();

  const newTour = {
    id: newId,
    code: (req.body.code || `NDVN${String(Date.now()).slice(-4)}`)
      .trim()
      .toUpperCase(),
    title,
    slug: req.body.slug || toVietnameseSlug(title) || `tour-${newId}`,
    location: (req.body.location || req.body.destination || 'Việt Nam').trim(),
    destination: (
      req.body.destination ||
      req.body.location ||
      'Việt Nam'
    ).trim(),
    region: req.body.region || 'Miền Bắc',
    category: req.body.category || 'Khám phá Việt Nam',
    price: Number(req.body.price) || 0,
    originalPrice: Number(req.body.originalPrice) || 0,
    duration: req.body.duration || '3 ngày 2 đêm',
    tier: req.body.tier || 'Tiêu chuẩn',
    transport: req.body.transport || 'Xe',
    rating: Number(req.body.rating) || 4.9,
    reviewsCount: Number(req.body.reviewsCount) || 120,
    image: primaryImage,
    images: gallery,
    featured: req.body.featured !== false,
    isActive: req.body.isActive !== false,
    isFlashSale: Boolean(req.body.isFlashSale),
    availableSeats:
      Number(req.body.availableSeats) >= 0
        ? Number(req.body.availableSeats)
        : 15,
    departure: req.body.departure || 'TP. Hồ Chí Minh',
    departureDates:
      Array.isArray(req.body.departureDates) &&
      req.body.departureDates.length > 0
        ? req.body.departureDates
        : ['2026-12-15', '2026-12-22', '2027-01-05'],
    description:
      req.body.description ||
      'Hành trình khám phá vẻ đẹp thiên nhiên và văn hóa đặc sắc Việt Nam.',
    highlights:
      Array.isArray(req.body.highlights) && req.body.highlights.length > 0
        ? req.body.highlights
        : [
            'Khách sạn tiêu chuẩn chất lượng',
            'Hướng dẫn viên bản địa tận tâm',
            'Ẩm thực đặc sản vùng miền',
          ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await insertCollectionRecord('tours', newTour, stores.tours);
  res.status(201).json({
    success: true,
    message: 'Đã thêm tour du lịch Việt Nam thành công',
    data: newTour,
  });
});

router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const updateData = sanitizeUpdateBody(req.body);

  if (updateData.title && !updateData.slug) {
    updateData.slug = toVietnameseSlug(updateData.title);
  }
  if (updateData.price !== undefined)
    updateData.price = Number(updateData.price) || 0;
  if (updateData.originalPrice !== undefined)
    updateData.originalPrice = Number(updateData.originalPrice) || 0;
  if (updateData.availableSeats !== undefined)
    updateData.availableSeats = Math.max(0, Number(updateData.availableSeats) || 0);
  if (updateData.isFlashSale !== undefined)
    updateData.isFlashSale = Boolean(updateData.isFlashSale);
  if (
    updateData.image &&
    (!Array.isArray(updateData.images) || updateData.images.length === 0)
  ) {
    updateData.images = [updateData.image];
  }

  const updated = await updateCollectionRecord(
    'tours',
    buildEntityFilterQuery(id),
    updateData,
    stores.tours,
    (t) => matchEntityInMemory(t, id),
  );

  if (!updated) {
    return res.status(404).json({
      success: false,
      message: 'Không tìm thấy tour du lịch để cập nhật',
    });
  }
  res.json({
    success: true,
    message: 'Cập nhật tour du lịch thành công',
    data: updated,
  });
});

router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  const { deletedCount } = await deleteCollectionRecord(
    'tours',
    buildEntityFilterQuery(id),
    stores.tours,
    (t) => matchEntityInMemory(t, id),
  );

  if (deletedCount === 0) {
    return res
      .status(404)
      .json({ success: false, message: 'Không tìm thấy tour du lịch để xóa' });
  }
  res.json({
    success: true,
    message: 'Đã xóa tour du lịch thành công',
    deletedId: id,
  });
});

export default router;
