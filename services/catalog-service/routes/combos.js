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
import {
  AIRPORTS,
  AIRLINES,
  resolveAirportCode,
} from '../utils/flightPricing.js';
import {
  enrichComboWithDbPricing,
  extractNightsFromDuration,
} from '../utils/comboPricing.js';

const router = express.Router();
const DEFAULT_COMBO_IMG =
  'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80';

async function loadComboPricingDependencies() {
  const [{ records: hotelsList }, { records: flightsList }] = await Promise.all([
    fetchCollectionRecords('hotels', stores.hotels),
    fetchCollectionRecords('flights', stores.flights),
  ]);
  return { hotelsList, flightsList };
}

function applyComboFilters(sourceCombos, query) {
  const {
    departure,
    destination,
    location,
    comboType,
    stars,
    minPrice,
    maxPrice,
    vehicle,
    search,
    sortBy,
  } = query;

  const includeAll = isAdminIncludeAll(query);
  const flightOnlyRecords = sourceCombos.filter(
    (c) => c.vehicle !== 'Xe' && !/^xe\s*\+/i.test(String(c.comboType || '')),
  );
  let results = includeAll
    ? [...flightOnlyRecords]
    : flightOnlyRecords.filter((c) => c.isActive !== false);

  if (departure && departure !== 'all' && departure !== 'Tất cả') {
    const dep = normalizeVietnameseText(departure);
    results = results.filter(
      (c) => c.departure && normalizeVietnameseText(c.departure).includes(dep),
    );
  }

  const destFilter = destination || location;
  if (
    destFilter &&
    destFilter !== 'all' &&
    destFilter !== 'Tất cả' &&
    destFilter !== 'Tất cả điểm đến'
  ) {
    const dest = normalizeVietnameseText(destFilter);
    results = results.filter(
      (c) =>
        (c.destination && normalizeVietnameseText(c.destination).includes(dest)) ||
        (c.location && normalizeVietnameseText(c.location).includes(dest)) ||
        (c.title && normalizeVietnameseText(c.title).includes(dest)),
    );
  }

  if (comboType && comboType !== 'all' && comboType !== 'Tất cả') {
    results = results.filter(
      (c) =>
        c.comboType &&
        c.comboType.toLowerCase().includes(comboType.toLowerCase()),
    );
  }

  if (stars && stars !== 'all') {
    results = results.filter((c) => Number(c.hotelStars) >= Number(stars));
  }
  if (vehicle && vehicle !== 'all') {
    results = results.filter(
      (c) => c.vehicle && c.vehicle.toLowerCase() === vehicle.toLowerCase(),
    );
  }
  if (minPrice) {
    results = results.filter((c) => c.price >= Number(minPrice));
  }
  if (maxPrice) {
    results = results.filter((c) => c.price <= Number(maxPrice));
  }

  if (search) {
    const s = search.toLowerCase();
    results = results.filter(
      (c) =>
        (c.title && c.title.toLowerCase().includes(s)) ||
        (c.destination && c.destination.toLowerCase().includes(s)) ||
        (c.hotel && c.hotel.toLowerCase().includes(s)) ||
        (c.code && c.code.toLowerCase().includes(s)),
    );
  }

  if (sortBy === 'price_asc') {
    results.sort((a, b) => a.price - b.price);
  } else if (sortBy === 'price_desc') {
    results.sort((a, b) => b.price - a.price);
  } else if (sortBy === 'savings_desc') {
    results.sort((a, b) => b.savings - a.savings);
  } else if (sortBy === 'rating_desc') {
    results.sort((a, b) => b.rating - a.rating);
  }

  return results;
}

// GET /api/v1/catalog/combos/options - Danh sách khách sạn, chặng bay & bộ lọc điểm đi/điểm đến thật để cấu hình & tìm Combo
router.get('/options', async (_req, res) => {
  const [{ records: combosList }, { hotelsList, flightsList }] = await Promise.all([
    fetchCollectionRecords('combos', stores.combos),
    loadComboPricingDependencies(),
  ]);
  const activeHotels = hotelsList
    .filter((h) => h.isActive !== false)
    .map((h) => ({
      id: h.id,
      name: h.name,
      city: h.city || h.destination,
      stars: h.stars || 5,
      pricePerNight: Number(h.pricePerNight) || 0,
      availableRooms: Number(h.availableRooms) || 10,
      roomsAvailable: Array.isArray(h.roomsAvailable) ? h.roomsAvailable : [],
    }));

  const activeFlights = flightsList.filter((f) => f.isActive !== false);
  const activeCombos = combosList.filter(
    (c) =>
      c.isActive !== false &&
      c.vehicle !== 'Xe' &&
      !/^xe\s*\+/i.test(String(c.comboType || '')),
  );

  const depMap = new Map();
  const destMap = new Map();
  const comboTypeSet = new Set();
  const durationSet = new Set();

  for (const c of activeCombos) {
    const depName = (c.departure || '').trim();
    if (depName) {
      const code = resolveAirportCode(c.originAirport || depName);
      const airport = AIRPORTS.find((a) => a.code === code);
      const key = normalizeVietnameseText(depName);
      const cur = depMap.get(key) || {
        id: code ? code.toLowerCase() : key,
        name: depName,
        code: code || '',
        desc: airport ? `${airport.name} (${airport.code})` : `${depName}`,
        count: 0,
      };
      cur.count += 1;
      depMap.set(key, cur);
    }

    const destName = (c.destination || c.location || '').trim();
    if (destName) {
      const key = normalizeVietnameseText(destName);
      const cur = destMap.get(key) || {
        name: destName,
        desc: c.hotel || c.title || destName,
        image: c.image || DEFAULT_COMBO_IMG,
        count: 0,
      };
      cur.count += 1;
      destMap.set(key, cur);
    }

    if (c.comboType) comboTypeSet.add(c.comboType);
    if (c.duration) durationSet.add(c.duration);
  }

  const departures = Array.from(depMap.values()).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi'),
  );
  const destinations = Array.from(destMap.values()).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi'),
  );

  res.json({
    success: true,
    hotelsCount: activeHotels.length,
    flightsCount: activeFlights.length,
    combosCount: activeCombos.length,
    hotels: activeHotels,
    airports: AIRPORTS,
    airlines: Object.values(AIRLINES),
    departures,
    destinations,
    comboTypes: Array.from(comboTypeSet),
    durations: Array.from(durationSet),
  });
});

router.get('/', async (req, res) => {
  const [{ records }, { hotelsList, flightsList }] = await Promise.all([
    fetchCollectionRecords('combos', stores.combos),
    loadComboPricingDependencies(),
  ]);

  const enriched = records.map((combo) =>
    enrichComboWithDbPricing(combo, {
      hotelsList,
      flightsList,
      departDate: req.query.departDate,
      guests: req.query.guests,
    }),
  );

  const results = applyComboFilters(enriched, req.query);
  res.json({
    success: true,
    count: results.length,
    departDate: req.query.departDate || null,
    data: results,
  });
});

router.get('/:id', async (req, res) => {
  const { id } = req.params;
  const [{ record }, { hotelsList, flightsList }] = await Promise.all([
    findCollectionRecord(
      'combos',
      buildEntityFilterQuery(id),
      stores.combos,
      (c) => matchEntityInMemory(c, id),
    ),
    loadComboPricingDependencies(),
  ]);

  if (!record) {
    return res
      .status(404)
      .json({ success: false, message: 'Không tìm thấy gói combo tiết kiệm' });
  }

  const overriddenRecord = {
    ...record,
    ...(req.query.roomId ? { roomId: req.query.roomId } : {}),
    ...(req.query.outboundFlightId
      ? { outboundFlightId: req.query.outboundFlightId }
      : {}),
    ...(req.query.returnFlightId
      ? { returnFlightId: req.query.returnFlightId }
      : {}),
  };

  const enriched = enrichComboWithDbPricing(overriddenRecord, {
    hotelsList,
    flightsList,
    departDate: req.query.departDate,
    guests: req.query.guests,
  });

  res.json({ success: true, data: enriched });
});

router.post('/', async (req, res) => {
  const title = (req.body.title || '').trim();
  if (!title) {
    return res
      .status(400)
      .json({ success: false, message: 'Vui lòng nhập tiêu đề gói combo' });
  }

  const { hotelsList, flightsList } = await loadComboPricingDependencies();
  const linkedHotel = req.body.hotelId
    ? hotelsList.find((h) => String(h.id) === String(req.body.hotelId))
    : null;

  if (req.body.vehicle === 'Xe' || /^xe\s*\+/i.test(String(req.body.comboType || ''))) {
    return res.status(400).json({
      success: false,
      message: 'Hệ thống hiện chỉ hỗ trợ gói Combo Vé máy bay + Khách sạn.',
    });
  }

  const departure = req.body.departure || 'TP. Hồ Chí Minh';
  const destination = req.body.destination || req.body.location || 'Phú Quốc';
  const duration = req.body.duration || '3 ngày 2 đêm';
  const nights =
    Number(req.body.nights) || extractNightsFromDuration(duration, 2);

  const price = Number(req.body.price) || 0;
  const originalPrice = Number(req.body.originalPrice) || 0;
  const savings =
    originalPrice > price
      ? originalPrice - price
      : Number(req.body.savings) || 0;
  const discountPercent =
    req.body.comboDiscountPercent !== undefined
      ? Number(req.body.comboDiscountPercent)
      : originalPrice > price && originalPrice > 0
        ? Math.round((savings / originalPrice) * 100)
        : Number(req.body.discountPercent) || 20;

  const { primaryImage, gallery } = pickPrimaryAndGallery(
    req.body.image,
    req.body.images,
    linkedHotel?.image || DEFAULT_COMBO_IMG,
  );
  const newId = req.body.id ? Number(req.body.id) || req.body.id : Date.now();

  const newCombo = {
    id: newId,
    code: (req.body.code || `CB-VN-${String(Date.now()).slice(-4)}`)
      .trim()
      .toUpperCase(),
    title,
    slug: req.body.slug || toVietnameseSlug(title) || `combo-${newId}`,
    departure,
    destination,
    location: req.body.location || destination,
    duration,
    nights,
    guestsPerRoom: Math.max(1, Number(req.body.guestsPerRoom) || 2),
    hotelId: linkedHotel?.id || req.body.hotelId || null,
    roomId: req.body.roomId || linkedHotel?.roomsAvailable?.[0]?.id || null,
    hotel: req.body.hotel || linkedHotel?.name || 'Khách sạn / Resort 5 sao',
    hotelStars: Number(req.body.hotelStars) || linkedHotel?.stars || 5,
    vehicle: 'Máy bay',
    originAirport: req.body.originAirport || resolveAirportCode(departure) || null,
    destinationAirport:
      req.body.destinationAirport || resolveAirportCode(destination) || null,
    outboundFlightId: req.body.outboundFlightId || null,
    returnFlightId: req.body.returnFlightId || null,
    airlineCode: req.body.airlineCode || null,
    airline: req.body.airline || null,
    extraAddonPrice: Number(req.body.extraAddonPrice) || 0,
    comboType: req.body.comboType || 'Máy bay + Khách sạn',
    comboDiscountPercent: discountPercent,
    useFixedPrice: Boolean(req.body.useFixedPrice),
    originalPrice,
    price,
    discountPercent,
    savings,
    rating: Number(req.body.rating) || 4.9,
    reviewsCount: Number(req.body.reviewsCount) || 120,
    image: primaryImage,
    images: gallery,
    roomType:
      req.body.roomType ||
      linkedHotel?.roomsAvailable?.[0]?.name ||
      'Phòng Deluxe Tiêu chuẩn',
    inclusions: Array.isArray(req.body.inclusions) ? req.body.inclusions : [],
    tags: Array.isArray(req.body.tags) ? req.body.tags : ['Combo Tiết Kiệm'],
    featured: req.body.featured !== false,
    isActive: req.body.isActive !== false,
    availableSeats:
      Number(req.body.availableSeats) >= 0
        ? Number(req.body.availableSeats)
        : 16,
    validDates: req.body.validDates || 'Khởi hành hàng ngày',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await insertCollectionRecord('combos', newCombo, stores.combos);
  const enriched = enrichComboWithDbPricing(newCombo, { hotelsList, flightsList });

  res.status(201).json({
    success: true,
    message: 'Đã thêm gói combo thành công',
    data: enriched,
  });
});

router.put('/:id', async (req, res) => {
  const { id } = req.params;
  if (req.body.vehicle === 'Xe' || /^xe\s*\+/i.test(String(req.body.comboType || ''))) {
    return res.status(400).json({
      success: false,
      message: 'Hệ thống hiện chỉ hỗ trợ gói Combo Vé máy bay + Khách sạn.',
    });
  }
  const updateData = sanitizeUpdateBody(req.body);
  updateData.vehicle = 'Máy bay';
  delete updateData.transportPrice;
  const { hotelsList, flightsList } = await loadComboPricingDependencies();

  if (updateData.title && !updateData.slug) {
    updateData.slug = toVietnameseSlug(updateData.title);
  }
  if (updateData.hotelId) {
    const linkedHotel = hotelsList.find(
      (h) => String(h.id) === String(updateData.hotelId),
    );
    if (linkedHotel) {
      if (!updateData.hotel) updateData.hotel = linkedHotel.name;
      if (updateData.hotelStars === undefined) {
        updateData.hotelStars = linkedHotel.stars || 5;
      }
    }
  }
  if (updateData.duration && updateData.nights === undefined) {
    updateData.nights = extractNightsFromDuration(updateData.duration, 2);
  }
  if (updateData.nights !== undefined) {
    updateData.nights = Math.max(1, Number(updateData.nights) || 1);
  }
  if (updateData.price !== undefined)
    updateData.price = Number(updateData.price) || 0;
  if (updateData.originalPrice !== undefined)
    updateData.originalPrice = Number(updateData.originalPrice) || 0;
  if (updateData.hotelStars !== undefined)
    updateData.hotelStars = Number(updateData.hotelStars) || 5;
  if (updateData.comboDiscountPercent !== undefined) {
    updateData.comboDiscountPercent = Number(updateData.comboDiscountPercent) || 0;
    updateData.discountPercent = updateData.comboDiscountPercent;
  }
  if (updateData.originalPrice > updateData.price) {
    updateData.savings = updateData.originalPrice - updateData.price;
    updateData.discountPercent = Math.round(
      (updateData.savings / updateData.originalPrice) * 100,
    );
  }
  if (
    updateData.image &&
    (!Array.isArray(updateData.images) || updateData.images.length === 0)
  ) {
    updateData.images = [updateData.image];
  }

  const updated = await updateCollectionRecord(
    'combos',
    buildEntityFilterQuery(id),
    updateData,
    stores.combos,
    (c) => matchEntityInMemory(c, id),
  );

  if (!updated) {
    return res
      .status(404)
      .json({ success: false, message: 'Không tìm thấy gói combo để cập nhật' });
  }

  const enriched = enrichComboWithDbPricing(updated, { hotelsList, flightsList });
  res.json({
    success: true,
    message: 'Cập nhật gói combo thành công',
    data: enriched,
  });
});

router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  const { deletedCount } = await deleteCollectionRecord(
    'combos',
    buildEntityFilterQuery(id),
    stores.combos,
    (c) => matchEntityInMemory(c, id),
  );

  if (deletedCount === 0) {
    return res
      .status(404)
      .json({ success: false, message: 'Không tìm thấy gói combo để xóa' });
  }
  res.json({
    success: true,
    message: 'Đã xóa gói combo thành công',
    deletedId: id,
  });
});

export default router;
