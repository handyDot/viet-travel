import express from 'express';
import { stores } from '../data/index.js';
import {
  fetchCollectionRecords,
  findCollectionRecord,
  insertCollectionRecord,
  updateCollectionRecord,
  deleteCollectionRecord,
} from '../db.js';
import { isAdminIncludeAll, sanitizeUpdateBody } from '../utils.js';

const router = express.Router();
const DEFAULT_BANNER_IMG =
  'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1600&q=85';

router.get('/', async (req, res) => {
  const includeAll = isAdminIncludeAll(req.query);
  const query = includeAll ? {} : { isActive: { $ne: false } };

  const { records } = await fetchCollectionRecords(
    'banners',
    stores.banners,
    query,
    { sortOrder: 1 },
  );

  const filtered = includeAll
    ? records
    : records.filter((b) => b.isActive !== false);
  const result = filtered
    .slice()
    .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));

  res.json({ success: true, count: result.length, data: result });
});

router.get('/:id', async (req, res) => {
  const { id } = req.params;
  const { record } = await findCollectionRecord(
    'banners',
    { id },
    stores.banners,
    (b) => b.id === id,
  );
  if (!record) {
    return res
      .status(404)
      .json({ success: false, message: 'Không tìm thấy banner' });
  }
  res.json({ success: true, data: record });
});

router.post('/', async (req, res) => {
  const numericPrice = Number(req.body.price) || 0;
  const newBanner = {
    id: req.body.id || `banner-${Date.now()}`,
    title: req.body.title || 'Tour Khuyến Mãi Mới',
    subtitle: req.body.subtitle || 'Khám phá hành trình tuyệt vời',
    badge: req.body.badge || 'Ưu Đãi Đặc Biệt',
    badgeIcon: req.body.badgeIcon || 'fa-bolt',
    secondaryBadge: req.body.secondaryBadge || '',
    dealBadge: req.body.dealBadge || '',
    discountNote: req.body.discountNote || '',
    countdownSeconds: Number(req.body.countdownSeconds) || 0,
    accentTone: req.body.accentTone || 'amber',
    bgGradient: req.body.bgGradient || 'from-slate-900 via-amber-950 to-slate-900',
    price: numericPrice,
    priceDisplay:
      req.body.priceDisplay ||
      (numericPrice ? `${numericPrice.toLocaleString('vi-VN')} ₫` : 'Liên hệ'),
    priceLabel: req.body.priceLabel || 'Giá trọn gói chỉ từ',
    originalPrice: Number(req.body.originalPrice) || 0,
    buttonText: req.body.buttonText || 'Khám phá ngay',
    hotline: req.body.hotline || '1800 646 888',
    image: req.body.image || DEFAULT_BANNER_IMG,
    watermarkIcon: req.body.watermarkIcon || 'fa-plane',
    isActive: req.body.isActive !== false,
    sortOrder:
      req.body.sortOrder !== undefined &&
      req.body.sortOrder !== null &&
      req.body.sortOrder !== ''
        ? Number(req.body.sortOrder)
        : stores.banners.length + 1,
    tourId: req.body.tourId || (req.body.tour ? req.body.tour.id : null),
    tour: req.body.tour || null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await insertCollectionRecord('banners', newBanner, stores.banners, {
    prepend: false,
  });
  res.status(201).json({
    success: true,
    message: 'Đã tạo banner quảng cáo thành công',
    data: newBanner,
  });
});

router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const updateData = sanitizeUpdateBody(req.body);
  const updated = await updateCollectionRecord(
    'banners',
    { id },
    updateData,
    stores.banners,
    (b) => b.id === id,
    { upsert: true },
  );

  res.json({
    success: true,
    message: 'Cập nhật banner thành công',
    data: updated || updateData,
  });
});

router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  await deleteCollectionRecord(
    'banners',
    { id },
    stores.banners,
    (b) => b.id === id,
  );
  res.json({ success: true, message: 'Đã xóa banner thành công' });
});

export default router;
