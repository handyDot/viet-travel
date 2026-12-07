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
  toVietnameseSlug,
  buildEntityFilterQuery,
  matchEntityInMemory,
  sanitizeUpdateBody,
  isAdminIncludeAll,
  pickPrimaryAndGallery,
} from '../utils.js';

const router = express.Router();
const DEFAULT_COMBO_IMG =
  'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80';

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
  let results = includeAll
    ? [...sourceCombos]
    : sourceCombos.filter((c) => c.isActive !== false);

  if (departure && departure !== 'all' && departure !== 'Tất cả') {
    const dep = departure.toLowerCase().trim();
    results = results.filter(
      (c) => c.departure && c.departure.toLowerCase().includes(dep),
    );
  }

  const destFilter = destination || location;
  if (
    destFilter &&
    destFilter !== 'all' &&
    destFilter !== 'Tất cả' &&
    destFilter !== 'Tất cả điểm đến'
  ) {
    const dest = destFilter.toLowerCase().trim();
    results = results.filter(
      (c) =>
        (c.destination && c.destination.toLowerCase().includes(dest)) ||
        (c.location && c.location.toLowerCase().includes(dest)) ||
        (c.title && c.title.toLowerCase().includes(dest)),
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
        c.title.toLowerCase().includes(s) ||
        c.destination.toLowerCase().includes(s) ||
        c.hotel.toLowerCase().includes(s) ||
        c.code.toLowerCase().includes(s),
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

router.get('/', async (req, res) => {
  const { records } = await fetchCollectionRecords('combos', stores.combos);
  const results = applyComboFilters(records, req.query);
  res.json({ success: true, count: results.length, data: results });
});

router.get('/:id', async (req, res) => {
  const { id } = req.params;
  const { record } = await findCollectionRecord(
    'combos',
    buildEntityFilterQuery(id),
    stores.combos,
    (c) => matchEntityInMemory(c, id),
  );
  if (!record) {
    return res
      .status(404)
      .json({ success: false, message: 'Không tìm thấy gói combo tiết kiệm' });
  }
  res.json({ success: true, data: record });
});

router.post('/', async (req, res) => {
  const title = (req.body.title || '').trim();
  if (!title) {
    return res
      .status(400)
      .json({ success: false, message: 'Vui lòng nhập tiêu đề gói combo' });
  }

  const price = Number(req.body.price) || 0;
  const originalPrice = Number(req.body.originalPrice) || 0;
  const savings =
    originalPrice > price
      ? originalPrice - price
      : Number(req.body.savings) || 0;
  const discountPercent =
    originalPrice > price && originalPrice > 0
      ? Math.round((savings / originalPrice) * 100)
      : Number(req.body.discountPercent) || 0;

  const { primaryImage, gallery } = pickPrimaryAndGallery(
    req.body.image,
    req.body.images,
    DEFAULT_COMBO_IMG,
  );
  const newId = req.body.id ? Number(req.body.id) || req.body.id : Date.now();

  const newCombo = {
    id: newId,
    code: (req.body.code || `CB-VN-${String(Date.now()).slice(-4)}`)
      .trim()
      .toUpperCase(),
    title,
    slug: req.body.slug || toVietnameseSlug(title) || `combo-${newId}`,
    departure: req.body.departure || 'TP. Hồ Chí Minh',
    destination: req.body.destination || req.body.location || 'Phú Quốc',
    location: req.body.location || req.body.destination || 'Phú Quốc',
    duration: req.body.duration || '3 ngày 2 đêm',
    hotel: req.body.hotel || 'Khách sạn / Resort 5 sao',
    hotelStars: Number(req.body.hotelStars) || 5,
    vehicle: req.body.vehicle || 'Máy bay',
    airline: req.body.airline || null,
    comboType: req.body.comboType || 'Máy bay + Khách sạn',
    originalPrice,
    price,
    discountPercent,
    savings,
    rating: Number(req.body.rating) || 4.9,
    reviewsCount: Number(req.body.reviewsCount) || 120,
    image: primaryImage,
    images: gallery,
    roomType: req.body.roomType || 'Phòng Deluxe Tiêu chuẩn',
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
  res.status(201).json({
    success: true,
    message: 'Đã thêm gói combo thành công',
    data: newCombo,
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
  if (updateData.hotelStars !== undefined)
    updateData.hotelStars = Number(updateData.hotelStars) || 5;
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
  res.json({
    success: true,
    message: 'Cập nhật gói combo thành công',
    data: updated,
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
