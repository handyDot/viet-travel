import express from 'express';
import { stores } from '../data/index.js';
import {
  fetchCollectionRecords,
  findCollectionRecord,
  getCollectionCount,
  insertCollectionRecord,
  updateCollectionRecord,
  deleteCollectionRecord,
} from '../db.js';
import {
  isAdminIncludeAll,
  normalizeVietnameseText,
  pickPrimaryAndGallery,
  sanitizeUpdateBody,
} from '../utils.js';

const router = express.Router();
const DEFAULT_HOTEL_IMG =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800';

export function normalizeHotelRecord(h) {
  return {
    id: h.id,
    name: h.name,
    city: h.city || h.destination || 'Việt Nam',
    destination: h.destination || h.city || 'Việt Nam',
    address: h.address,
    shortAddress: h.shortAddress || h.city || 'Việt Nam',
    type: h.type || 'hotel',
    stars: h.stars || 4,
    rating: h.rating || 8.5,
    ratingText:
      h.ratingText ||
      (h.rating >= 9 ? 'Xuất sắc' : h.rating >= 8.5 ? 'Rất tốt' : 'Tuyệt vời'),
    reviewsCount:
      h.reviewsCount || (h.reviews ? h.reviews.length * 50 + 120 : 350),
    pricePerNight: h.pricePerNight,
    image: h.image || (h.images && h.images[0]) || DEFAULT_HOTEL_IMG,
    images: h.images || [h.image || DEFAULT_HOTEL_IMG],
    tags: h.tags || ['Bữa sáng miễn phí', 'Điều hòa', 'Wifi tốc độ cao'],
    amenities: h.amenities || [
      'Bữa sáng miễn phí',
      'Điều hòa',
      'Wifi miễn phí',
      'Hồ bơi ngoài trời',
    ],
    description:
      h.description || `Khách sạn nghỉ dưỡng cao cấp tại ${h.city || 'Việt Nam'}.`,
    featured: Boolean(h.featured),
    isActive: h.isActive !== false,
    availableRooms: h.availableRooms ?? 10,
    roomsAvailable: h.roomsAvailable || [
      {
        id: `${h.id}_r1`,
        name: 'Phòng Deluxe Hướng Biển / Phố',
        bed: '1 giường đôi lớn',
        capacity: '2 người lớn',
        price: h.pricePerNight,
      },
      {
        id: `${h.id}_r2`,
        name: 'Phòng Suite Sang Trọng',
        bed: '1 giường King siêu rộng',
        capacity: '2 người lớn + 1 trẻ em',
        price: Math.round((h.pricePerNight || 0) * 1.5),
      },
    ],
    reviews: h.reviews || [],
  };
}

function applyHotelFilters(records, queryParams) {
  const {
    targetLocation,
    type,
    stars,
    minStars,
    minPrice,
    maxPrice,
    minRating,
    amenities,
    q,
    sortBy,
    includeAll,
  } = queryParams;

  let results = includeAll
    ? [...records]
    : records.filter((h) => h.isActive !== false);

  if (targetLocation && targetLocation !== 'Tất cả' && targetLocation.trim() !== '') {
    const loc = normalizeVietnameseText(targetLocation);
    results = results.filter(
      (h) =>
        (h.city && normalizeVietnameseText(h.city).includes(loc)) ||
        (h.destination && normalizeVietnameseText(h.destination).includes(loc)) ||
        (h.address && normalizeVietnameseText(h.address).includes(loc)) ||
        (h.name && normalizeVietnameseText(h.name).includes(loc)),
    );
  }

  if (type) {
    const types = String(type).split(',').map((t) => t.trim().toLowerCase());
    results = results.filter((h) =>
      types.includes((h.type || 'hotel').toLowerCase()),
    );
  }

  if (stars) {
    const starList = String(stars).split(',').map((s) => Number(s.trim()));
    results = results.filter((h) => starList.includes(h.stars));
  }
  if (minStars) {
    results = results.filter((h) => h.stars >= Number(minStars));
  }
  if (minPrice) {
    results = results.filter((h) => h.pricePerNight >= Number(minPrice));
  }
  if (maxPrice) {
    results = results.filter((h) => h.pricePerNight <= Number(maxPrice));
  }
  if (minRating) {
    results = results.filter((h) => (h.rating || 5) >= Number(minRating));
  }

  if (amenities) {
    const reqAmenities = String(amenities)
      .split(',')
      .map((a) => a.trim().toLowerCase());
    results = results.filter((h) => {
      const hotelAmenities = (h.amenities || []).map((a) => a.toLowerCase());
      return reqAmenities.every((reqA) =>
        hotelAmenities.some((ha) => ha.includes(reqA)),
      );
    });
  }

  if (q) {
    const keyword = q.toLowerCase();
    results = results.filter(
      (h) =>
        (h.name && h.name.toLowerCase().includes(keyword)) ||
        (h.address && h.address.toLowerCase().includes(keyword)) ||
        (h.amenities &&
          h.amenities.some((a) => a.toLowerCase().includes(keyword))),
    );
  }

  if (sortBy === 'price_asc') {
    results.sort((a, b) => a.pricePerNight - b.pricePerNight);
  } else if (sortBy === 'price_desc') {
    results.sort((a, b) => b.pricePerNight - a.pricePerNight);
  } else if (sortBy === 'stars_desc') {
    results.sort((a, b) => b.stars - a.stars);
  } else if (sortBy === 'rating_desc') {
    results.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  }

  return results;
}

router.get('/', async (req, res) => {
  const {
    city,
    destination,
    type,
    stars,
    minStars,
    minPrice,
    maxPrice,
    minRating,
    q,
    sortBy,
    amenities,
  } = req.query;
  const includeAll = isAdminIncludeAll(req.query);
  const targetLocation = destination || city;

  const { records, source } = await fetchCollectionRecords(
    'hotels',
    stores.hotels,
  );
  const filtered = applyHotelFilters(records, {
    targetLocation,
    type,
    stars,
    minStars,
    minPrice,
    maxPrice,
    minRating,
    amenities,
    q,
    sortBy,
    includeAll,
  });
  const normalizedData = filtered.map(normalizeHotelRecord);
  const total = await getCollectionCount('hotels', stores.hotels);

  res.json({
    success: true,
    source,
    count: normalizedData.length,
    total,
    filters: {
      city: targetLocation,
      type,
      stars,
      minPrice,
      maxPrice,
      minRating,
      q,
      sortBy,
      amenities,
    },
    data: normalizedData,
  });
});

// GET /api/v1/catalog/hotels/options - Điểm đến & tùy chọn lọc thực tế có khách sạn trong DB
router.get('/options', async (_req, res) => {
  const { records } = await fetchCollectionRecords('hotels', stores.hotels);
  const activeHotels = records.filter((h) => h.isActive !== false);

  const destMap = new Map();
  const typeSet = new Set();
  const amenitySet = new Set();

  for (const h of activeHotels) {
    const cityName = (h.city || h.destination || '').trim();
    if (cityName) {
      const key = normalizeVietnameseText(cityName);
      const price = Number(h.pricePerNight) || 0;
      const cur = destMap.get(key) || {
        name: cityName,
        province: h.shortAddress || h.destination || cityName,
        count: 0,
        minPrice: price > 0 ? price : Infinity,
        image: h.image || (Array.isArray(h.images) && h.images[0]) || DEFAULT_HOTEL_IMG,
      };
      cur.count += 1;
      if (price > 0 && price < cur.minPrice) cur.minPrice = price;
      destMap.set(key, cur);
    }
    if (h.type) typeSet.add(String(h.type).toLowerCase());
    if (Array.isArray(h.amenities)) {
      h.amenities.forEach((a) => {
        if (a) amenitySet.add(a);
      });
    }
  }

  const destinations = Array.from(destMap.values())
    .map((d) => ({
      ...d,
      minPrice: Number.isFinite(d.minPrice) ? d.minPrice : 0,
      tag: `${d.count} chỗ ở`,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi'));

  res.json({
    success: true,
    totalActiveHotels: activeHotels.length,
    defaultDestination: destinations[0]?.name || '',
    destinations,
    types: Array.from(typeSet),
    amenities: Array.from(amenitySet),
  });
});

router.get('/:id', async (req, res) => {
  const { record, source } = await findCollectionRecord(
    'hotels',
    { id: req.params.id },
    stores.hotels,
    (h) => h.id === req.params.id,
  );
  if (!record) {
    return res
      .status(404)
      .json({ success: false, message: 'Không tìm thấy khách sạn' });
  }
  res.json({ success: true, source, data: normalizeHotelRecord(record) });
});

router.post('/', async (req, res) => {
  const {
    name,
    city,
    address,
    pricePerNight,
    stars = 4,
    type = 'hotel',
    availableRooms = 10,
    amenities = [],
    images = [],
    image = '',
    description = '',
    featured = false,
    isActive = true,
  } = req.body;

  if (!name || !city || !pricePerNight) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng cung cấp đủ tên, thành phố và giá phòng',
    });
  }

  const { primaryImage, gallery } = pickPrimaryAndGallery(
    image,
    images,
    DEFAULT_HOTEL_IMG,
  );

  const newHotel = {
    id: `htl_${Date.now()}`,
    name: name.trim(),
    city: city.trim(),
    destination: city.trim(),
    address: (address || `${city}, Việt Nam`).trim(),
    type,
    stars: Number(stars) || 4,
    pricePerNight: Number(pricePerNight) || 0,
    availableRooms: Number(availableRooms) || 10,
    rating: Number(req.body.rating) || 4.9,
    image: primaryImage,
    images: gallery,
    amenities: Array.isArray(amenities)
      ? amenities
      : ['Wifi miễn phí', 'Điều hoà', 'Bữa sáng miễn phí'],
    description: description || `Cơ sở lưu trú chất lượng tại ${city}.`,
    featured: Boolean(featured),
    isActive: isActive !== false,
    reviews: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await insertCollectionRecord('hotels', newHotel, stores.hotels);
  res.status(201).json({
    success: true,
    message: 'Thêm khách sạn / resort vào hệ thống thành công!',
    data: newHotel,
  });
});

router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const updateData = sanitizeUpdateBody(req.body, { preserveId: true });

  if (updateData.pricePerNight !== undefined)
    updateData.pricePerNight = Number(updateData.pricePerNight) || 0;
  if (updateData.stars !== undefined)
    updateData.stars = Number(updateData.stars) || 4;
  if (updateData.availableRooms !== undefined)
    updateData.availableRooms = Math.max(0, Number(updateData.availableRooms) || 0);
  if (updateData.city && !updateData.destination)
    updateData.destination = updateData.city;
  if (
    updateData.image &&
    (!Array.isArray(updateData.images) || updateData.images.length === 0)
  ) {
    updateData.images = [updateData.image];
  }

  const updated = await updateCollectionRecord(
    'hotels',
    { id },
    updateData,
    stores.hotels,
    (h) => h.id === id,
  );

  if (!updated) {
    return res
      .status(404)
      .json({ success: false, message: 'Không tìm thấy khách sạn để cập nhật' });
  }
  res.json({
    success: true,
    message: 'Cập nhật thông tin khách sạn thành công!',
    data: updated,
  });
});

router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  const { deletedCount, removed } = await deleteCollectionRecord(
    'hotels',
    { id },
    stores.hotels,
    (h) => h.id === id,
  );

  if (deletedCount === 0) {
    return res
      .status(404)
      .json({ success: false, message: 'Không tìm thấy khách sạn để xóa' });
  }
  res.json({
    success: true,
    message: `Đã xóa khách sạn ${removed?.name || id} khỏi hệ thống`,
    deletedId: id,
  });
});

export default router;
