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
  buildEntityFilterQuery,
  matchEntityInMemory,
  sanitizeUpdateBody,
  isAdminIncludeAll,
} from '../utils.js';
import {
  AIRPORTS,
  AIRLINES,
  resolveAirportCode,
  getAirportMeta,
  classifyTimeSlot,
  formatDuration,
  calculateDynamicFlightPrice,
} from '../utils/flightPricing.js';

const router = express.Router();

/** Định giá động từng chuyến bay theo ngày khởi hành và số hành khách. */
function enrichFlightWithPricing(flight, queryParams = {}) {
  const { departDate, adults, children, infants } = queryParams;
  const pricing = calculateDynamicFlightPrice(flight, {
    departDate,
    adults: adults ?? 1,
    children: children ?? 0,
    infants: infants ?? 0,
  });

  return {
    ...flight,
    durationMinutes: Number(flight.durationMinutes) || 90,
    duration: flight.duration || formatDuration(flight.durationMinutes),
    timeSlot: flight.timeSlot || classifyTimeSlot(flight.departureTime),
    departDate: departDate || null,
    price: pricing.price,
    childUnitPrice: pricing.childUnitPrice,
    infantUnitPrice: pricing.infantUnitPrice,
    estimatedGroupTotal: pricing.estimatedGroupTotal,
    pricingBreakdown: pricing.pricingBreakdown,
  };
}

function applyFlightFilters(records, query) {
  const {
    origin,
    from,
    destination,
    to,
    departDate,
    airline,
    timeSlot,
    isDirect,
    cabinClass,
    minPrice,
    maxPrice,
    search,
    sortBy,
    adults,
    children,
    infants,
  } = query;

  const includeAll = isAdminIncludeAll(query);
  let results = includeAll
    ? [...records]
    : records.filter((f) => f.isActive !== false);

  const origCode = resolveAirportCode(origin || from);
  if (origCode && origCode !== 'ALL') {
    results = results.filter(
      (f) => String(f.departureAirport || '').toUpperCase() === origCode,
    );
  }

  const destCode = resolveAirportCode(destination || to);
  if (destCode && destCode !== 'ALL') {
    results = results.filter(
      (f) => String(f.arrivalAirport || '').toUpperCase() === destCode,
    );
  }

  if (airline && airline !== 'all') {
    const reqAirlines = String(airline)
      .split(',')
      .map((a) => normalizeVietnameseText(a))
      .filter(Boolean);
    results = results.filter((f) => {
      const fName = normalizeVietnameseText(f.airline || '');
      const fCode = normalizeVietnameseText(f.airlineCode || '');
      return reqAirlines.some((reqA) => fName.includes(reqA) || fCode === reqA);
    });
  }

  if (timeSlot && timeSlot !== 'all') {
    const slots = String(timeSlot)
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    results = results.filter((f) =>
      slots.includes(String(f.timeSlot || classifyTimeSlot(f.departureTime)).toLowerCase()),
    );
  }

  if (isDirect === 'true' || isDirect === 'false') {
    const directFlag = isDirect === 'true';
    results = results.filter((f) => Boolean(f.isDirect) === directFlag);
  }

  if (cabinClass) {
    const key = normalizeVietnameseText(cabinClass);
    results = results.filter((f) =>
      normalizeVietnameseText(f.cabinClass || '').includes(key),
    );
  }

  if (search) {
    const key = normalizeVietnameseText(search);
    results = results.filter(
      (f) =>
        normalizeVietnameseText(f.flightNumber || '').includes(key) ||
        normalizeVietnameseText(f.airline || '').includes(key) ||
        normalizeVietnameseText(f.departureCity || '').includes(key) ||
        normalizeVietnameseText(f.arrivalCity || '').includes(key),
    );
  }

  // Áp dụng công thức tính giá động theo ngày bay & hành khách
  let priced = results.map((f) =>
    enrichFlightWithPricing(f, { departDate, adults, children, infants }),
  );

  if (minPrice) {
    priced = priced.filter((f) => f.price >= Number(minPrice));
  }
  if (maxPrice) {
    priced = priced.filter((f) => f.price <= Number(maxPrice));
  }

  // Sắp xếp
  if (sortBy === 'price_desc') {
    priced.sort((a, b) => b.price - a.price);
  } else if (sortBy === 'duration_asc') {
    priced.sort((a, b) => a.durationMinutes - b.durationMinutes);
  } else if (sortBy === 'depart_early') {
    priced.sort((a, b) =>
      String(a.departureTime || '').localeCompare(String(b.departureTime || '')),
    );
  } else if (sortBy === 'newest') {
    priced.sort((a, b) =>
      String(a.departureTime || '').localeCompare(String(b.departureTime || '')),
    );
  } else {
    // Mặc định ưu tiên giá tốt nhất tăng dần
    priced.sort((a, b) => a.price - b.price);
  }

  // Đánh dấu chuyến giá thấp nhất và lựa chọn tối ưu trong tập kết quả
  if (priced.length > 0) {
    const minP = Math.min(...priced.map((f) => f.price));
    let bestId = priced[0].id;
    const directBest = [...priced]
      .filter((f) => f.isDirect)
      .sort((a, b) => a.price - b.price)[0];
    if (directBest) bestId = directBest.id;

    priced = priced.map((f) => ({
      ...f,
      isLowestPrice: f.price === minP,
      isBestChoice: f.id === bestId,
    }));
  }

  return priced;
}

// GET /catalog/flights/airports -> Danh sách sân bay & hãng bay hỗ trợ
router.get('/airports', (req, res) => {
  res.json({
    success: true,
    count: AIRPORTS.length,
    airports: AIRPORTS,
    airlines: Object.values(AIRLINES),
  });
});

// GET /catalog/flights -> Tìm kiếm & lọc chuyến bay từ MongoDB / In-Memory + Giá động
router.get('/', async (req, res) => {
  const { records, source } = await fetchCollectionRecords(
    'flights',
    stores.flights,
  );
  const results = applyFlightFilters(records, req.query);

  res.json({
    success: true,
    source,
    count: results.length,
    data: results,
  });
});

// GET /catalog/flights/:id -> Chi tiết 1 chuyến bay (áp giá động nếu truyền ?departDate=...)
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  const { record, source } = await findCollectionRecord(
    'flights',
    buildEntityFilterQuery(id),
    stores.flights,
    (f) => matchEntityInMemory(f, id),
  );

  if (!record) {
    return res
      .status(404)
      .json({ success: false, message: 'Không tìm thấy chuyến bay' });
  }

  const enriched = enrichFlightWithPricing(record, req.query);
  res.json({ success: true, source, data: enriched });
});

// POST /catalog/flights -> Thêm lịch bay mới (Admin)
router.post('/', async (req, res) => {
  const origCode = resolveAirportCode(req.body.departureAirport || req.body.origin);
  const destCode = resolveAirportCode(req.body.arrivalAirport || req.body.destination);
  if (!origCode || !destCode || origCode === destCode) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng chọn điểm đi và điểm đến hợp lệ (khác nhau).',
    });
  }

  const origMeta = getAirportMeta(origCode);
  const destMeta = getAirportMeta(destCode);
  const airlineCode = String(req.body.airlineCode || 'VJ').toUpperCase();
  const airlineMeta = AIRLINES[airlineCode] || AIRLINES.VJ;
  const departureTime = req.body.departureTime || '08:00';
  const durationMinutes = Math.max(30, Number(req.body.durationMinutes) || 90);

  const [hh, mm] = String(departureTime).split(':').map(Number);
  const totalArr = (hh || 8) * 60 + (mm || 0) + durationMinutes;
  const isNextDay = totalArr >= 24 * 60;
  const wrapped = ((totalArr % (24 * 60)) + 24 * 60) % (24 * 60);
  const arrivalTime =
    req.body.arrivalTime ||
    `${String(Math.floor(wrapped / 60)).padStart(2, '0')}:${String(wrapped % 60).padStart(2, '0')}`;

  const id =
    req.body.id ||
    `flt_${origCode.toLowerCase()}_${destCode.toLowerCase()}_${Date.now()}`;
  const basePrice = Number(req.body.basePrice ?? req.body.price) || 1200000;

  const newFlight = {
    id,
    routeKey: `${origCode}-${destCode}`,
    airline: req.body.airline || airlineMeta.name,
    airlineCode: airlineMeta.code,
    airlineFactor: Number(req.body.airlineFactor || airlineMeta.priceFactor),
    flightNumber: (
      req.body.flightNumber || `${airlineMeta.code}${String(Date.now()).slice(-3)}`
    ).toUpperCase(),
    cabinClass: req.body.cabinClass || 'Phổ thông',
    departureTime,
    departureAirport: origCode,
    departureCity: req.body.departureCity || origMeta.city,
    arrivalTime,
    arrivalAirport: destCode,
    arrivalCity: req.body.arrivalCity || destMeta.city,
    isNextDay,
    durationMinutes,
    duration: req.body.duration || formatDuration(durationMinutes),
    isDirect: req.body.isDirect !== false,
    basePrice,
    baggage: req.body.baggage || airlineMeta.baggage,
    aircraft: req.body.aircraft || airlineMeta.aircrafts[0],
    timeSlot: classifyTimeSlot(departureTime),
    availableSeats: Math.max(0, Number(req.body.availableSeats ?? 20)),
    color: req.body.color || airlineMeta.color,
    logoText: req.body.logoText || airlineMeta.logoText,
    isActive: req.body.isActive !== false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const priced = calculateDynamicFlightPrice(newFlight);
  newFlight.price = priced.price;

  await insertCollectionRecord('flights', newFlight, stores.flights);
  res.status(201).json({
    success: true,
    message: 'Đã thêm lịch chuyến bay mới thành công',
    data: newFlight,
  });
});

// PUT /catalog/flights/:id -> Cập nhật chuyến bay (Admin)
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const updateData = sanitizeUpdateBody(req.body);

  if (updateData.basePrice !== undefined) {
    updateData.basePrice = Number(updateData.basePrice) || 0;
  }
  if (updateData.price !== undefined && updateData.basePrice === undefined) {
    updateData.basePrice = Number(updateData.price) || 0;
  }
  if (updateData.durationMinutes !== undefined) {
    updateData.durationMinutes = Math.max(30, Number(updateData.durationMinutes) || 90);
    updateData.duration = formatDuration(updateData.durationMinutes);
  }
  if (updateData.departureTime) {
    updateData.timeSlot = classifyTimeSlot(updateData.departureTime);
  }

  const updated = await updateCollectionRecord(
    'flights',
    buildEntityFilterQuery(id),
    updateData,
    stores.flights,
    (f) => matchEntityInMemory(f, id),
  );

  if (!updated) {
    return res
      .status(404)
      .json({ success: false, message: 'Không tìm thấy chuyến bay để cập nhật' });
  }

  res.json({
    success: true,
    message: 'Cập nhật chuyến bay thành công',
    data: enrichFlightWithPricing(updated, req.query),
  });
});

// DELETE /catalog/flights/:id -> Xóa chuyến bay (Admin)
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  const { deletedCount } = await deleteCollectionRecord(
    'flights',
    buildEntityFilterQuery(id),
    stores.flights,
    (f) => matchEntityInMemory(f, id),
  );

  if (deletedCount === 0) {
    return res
      .status(404)
      .json({ success: false, message: 'Không tìm thấy chuyến bay để xóa' });
  }

  res.json({
    success: true,
    message: 'Đã xóa chuyến bay thành công',
    deletedId: id,
  });
});

export default router;
