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
    const destKey = normalizeVietnameseText(destFilter);
    results = results.filter(
      (t) =>
        (t.destination &&
          normalizeVietnameseText(t.destination).includes(destKey)) ||
        (t.location && normalizeVietnameseText(t.location).includes(destKey)) ||
        (t.title && normalizeVietnameseText(t.title).includes(destKey)) ||
        (t.region && normalizeVietnameseText(t.region).includes(destKey)),
    );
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
