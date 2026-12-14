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

// Các tiêu đề seed cũ trước khi đồng bộ sang Tour thật trong Catalog
const LEGACY_SEED_TITLES = new Set([
  'Du Thuyền Vịnh Hạ Long – Huyền Bí Miền Di Sản Kỳ Quan',
  'Phú Quốc Sunset Sanato & Grand World Không Ngủ',
  'Sa Pa – Chinh Phục Đỉnh Fansipan – Săn Mây Tây Bắc',
]);

function stripMongoId(doc) {
  if (!doc || typeof doc !== 'object') return doc;
  const { _id, ...rest } = doc;
  return rest;
}

function formatPriceDisplay(price) {
  const num = Number(price) || 0;
  return num > 0 ? `${num.toLocaleString('vi-VN')} ₫` : 'Liên hệ';
}

async function loadTourMap() {
  const { records } = await fetchCollectionRecords('tours', stores.tours, {});
  const map = new Map();
  for (const tour of records || []) {
    if (tour?.id !== undefined && tour?.id !== null) {
      map.set(String(tour.id), stripMongoId(tour));
    }
  }
  return map;
}

function syncBannerWithTour(banner, tourMap) {
  if (!banner) return banner;
  const cleanBanner = stripMongoId(banner);
  const targetTourId = cleanBanner.tourId ?? cleanBanner.tour?.id;
  const linkedTour =
    targetTourId !== undefined && targetTourId !== null
      ? tourMap.get(String(targetTourId))
      : null;

  if (!linkedTour) return cleanBanner;

  const isLegacySeed = LEGACY_SEED_TITLES.has(cleanBanner.title);
  const price = Number(linkedTour.price) || 0;
  const originalPrice = Number(linkedTour.originalPrice) || 0;

  return {
    ...cleanBanner,
    tourId: linkedTour.id,
    tour: linkedTour,
    title: linkedTour.title,
    subtitle: isLegacySeed
      ? linkedTour.description || cleanBanner.subtitle || ''
      : cleanBanner.subtitle || linkedTour.description || '',
    price,
    originalPrice,
    priceDisplay: formatPriceDisplay(price),
    image:
      cleanBanner.image ||
      linkedTour.image ||
      linkedTour.images?.[0] ||
      DEFAULT_BANNER_IMG,
  };
}

async function findDuplicateTourBanner(tourId, excludeBannerId = null) {
  if (tourId === undefined || tourId === null || String(tourId).trim() === '') {
    return null;
  }
  const { records } = await fetchCollectionRecords('banners', stores.banners, {});
  const targetStr = String(tourId);
  return (
    (records || []).find((b) => {
      if (excludeBannerId && String(b.id) === String(excludeBannerId)) {
        return false;
      }
      const existingTourId = b.tourId ?? b.tour?.id;
      return (
        existingTourId !== undefined &&
        existingTourId !== null &&
        String(existingTourId) === targetStr
      );
    }) || null
  );
}

router.get('/', async (req, res) => {
  const includeAll = isAdminIncludeAll(req.query);
  const query = includeAll ? {} : { isActive: { $ne: false } };

  const [{ records }, tourMap] = await Promise.all([
    fetchCollectionRecords('banners', stores.banners, query, { sortOrder: 1 }),
    loadTourMap(),
  ]);

  const filtered = includeAll
    ? records
    : records.filter((b) => b.isActive !== false);
  const result = filtered
    .slice()
    .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999))
    .map((banner) => syncBannerWithTour(banner, tourMap));

  res.json({ success: true, count: result.length, data: result });
});

router.get('/:id', async (req, res) => {
  const { id } = req.params;
  const [{ record }, tourMap] = await Promise.all([
    findCollectionRecord('banners', { id }, stores.banners, (b) => b.id === id),
    loadTourMap(),
  ]);
  if (!record) {
    return res
      .status(404)
      .json({ success: false, message: 'Không tìm thấy banner' });
  }
  res.json({ success: true, data: syncBannerWithTour(record, tourMap) });
});

router.post('/', async (req, res) => {
  const tourMap = await loadTourMap();
  const requestedTourId = req.body.tourId ?? req.body.tour?.id ?? null;
  const duplicateBanner = await findDuplicateTourBanner(requestedTourId);
  if (duplicateBanner) {
    return res.status(409).json({
      success: false,
      message: `Tour này đã được liên kết ở banner "${duplicateBanner.title || duplicateBanner.id}". Mỗi tour chỉ nên gắn tối đa 1 banner.`,
    });
  }
  const linkedTour =
    requestedTourId !== null && requestedTourId !== undefined
      ? tourMap.get(String(requestedTourId))
      : null;

  const numericPrice = linkedTour
    ? Number(linkedTour.price) || 0
    : Number(req.body.price) || 0;
  const originalPrice = linkedTour
    ? Number(linkedTour.originalPrice) || 0
    : Number(req.body.originalPrice) || 0;

  const newBanner = {
    id: req.body.id || `banner-${Date.now()}`,
    title: linkedTour?.title || req.body.title || 'Tour Khuyến Mãi Mới',
    subtitle:
      req.body.subtitle ||
      linkedTour?.description ||
      'Khám phá hành trình tuyệt vời',
    badge: req.body.badge || 'Ưu Đãi Đặc Biệt',
    badgeIcon: req.body.badgeIcon || 'fa-bolt',
    secondaryBadge: req.body.secondaryBadge || '',
    dealBadge: req.body.dealBadge || '',
    discountNote: req.body.discountNote || '',
    countdownSeconds: Number(req.body.countdownSeconds) || 0,
    accentTone: req.body.accentTone || 'amber',
    bgGradient: req.body.bgGradient || 'from-slate-900 via-amber-950 to-slate-900',
    price: numericPrice,
    priceDisplay: formatPriceDisplay(numericPrice),
    priceLabel: req.body.priceLabel || 'Giá trọn gói chỉ từ',
    originalPrice,
    buttonText: req.body.buttonText || 'Khám phá ngay',
    hotline: req.body.hotline || '1800 646 888',
    image:
      req.body.image ||
      linkedTour?.image ||
      linkedTour?.images?.[0] ||
      DEFAULT_BANNER_IMG,
    watermarkIcon: req.body.watermarkIcon || 'fa-plane',
    isActive: req.body.isActive !== false,
    sortOrder:
      req.body.sortOrder !== undefined &&
      req.body.sortOrder !== null &&
      req.body.sortOrder !== ''
        ? Number(req.body.sortOrder)
        : stores.banners.length + 1,
    tourId: linkedTour ? linkedTour.id : requestedTourId,
    tour: linkedTour || req.body.tour || null,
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
  const tourMap = await loadTourMap();

  const requestedTourId = updateData.tourId ?? updateData.tour?.id;
  if (requestedTourId !== undefined && requestedTourId !== null) {
    const duplicateBanner = await findDuplicateTourBanner(requestedTourId, id);
    if (duplicateBanner) {
      return res.status(409).json({
        success: false,
        message: `Tour này đã được liên kết ở banner "${duplicateBanner.title || duplicateBanner.id}". Vui lòng chọn tour khác.`,
      });
    }
    const linkedTour = tourMap.get(String(requestedTourId));
    if (linkedTour) {
      const price = Number(linkedTour.price) || 0;
      updateData.tourId = linkedTour.id;
      updateData.tour = linkedTour;
      updateData.title = linkedTour.title;
      updateData.price = price;
      updateData.originalPrice = Number(linkedTour.originalPrice) || 0;
      updateData.priceDisplay = formatPriceDisplay(price);
      if (!updateData.subtitle && linkedTour.description) {
        updateData.subtitle = linkedTour.description;
      }
      if (!updateData.image) {
        updateData.image =
          linkedTour.image || linkedTour.images?.[0] || DEFAULT_BANNER_IMG;
      }
    }
  }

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
    data: syncBannerWithTour(updated || updateData, tourMap),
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
