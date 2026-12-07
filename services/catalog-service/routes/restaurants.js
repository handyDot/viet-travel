import express from 'express';
import { stores } from '../data/index.js';

const router = express.Router();

router.get('/', (req, res) => {
  const { city, cuisineType, maxCost, minRating, q } = req.query;
  let results = [...stores.restaurants];

  if (city && city !== 'Tất cả') {
    results = results.filter((r) =>
      r.city.toLowerCase().includes(city.toLowerCase()),
    );
  }
  if (cuisineType) {
    results = results.filter((r) =>
      r.cuisineType.toLowerCase().includes(cuisineType.toLowerCase()),
    );
  }
  if (maxCost) {
    results = results.filter((r) => r.averageCostPerPerson <= Number(maxCost));
  }
  if (minRating) {
    results = results.filter((r) => (r.rating || 4.5) >= Number(minRating));
  }
  if (q) {
    const kw = q.toLowerCase();
    results = results.filter(
      (r) =>
        r.name.toLowerCase().includes(kw) ||
        r.specialties.some((s) => s.toLowerCase().includes(kw)),
    );
  }

  res.json({
    success: true,
    count: results.length,
    total: stores.restaurants.length,
    filters: { city, cuisineType, maxCost, minRating, q },
    data: results,
  });
});

router.get('/:id', (req, res) => {
  const item = stores.restaurants.find((r) => r.id === req.params.id);
  if (!item) {
    return res
      .status(404)
      .json({ success: false, message: 'Không tìm thấy nhà hàng' });
  }
  res.json({ success: true, data: item });
});

router.post('/', (req, res) => {
  const {
    name,
    city,
    address,
    cuisineType,
    averageCostPerPerson,
    specialties = [],
  } = req.body;

  if (!name || !city) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng cung cấp đủ tên và thành phố của nhà hàng',
    });
  }

  const newRestaurant = {
    id: `res_${Date.now()}`,
    name,
    city,
    address: address || `${city}, Việt Nam`,
    cuisineType: cuisineType || 'Đặc sản địa phương',
    averageCostPerPerson: Number(averageCostPerPerson || 150000),
    rating: 4.8,
    images: [
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800',
    ],
    specialties: Array.isArray(specialties)
      ? specialties
      : ['Đặc sản vùng miền'],
  };

  stores.restaurants.unshift(newRestaurant);
  res.status(201).json({
    success: true,
    message: 'Đăng tải nhà hàng thành công!',
    data: newRestaurant,
  });
});

router.put('/:id', (req, res) => {
  const index = stores.restaurants.findIndex((r) => r.id === req.params.id);
  if (index === -1) {
    return res
      .status(404)
      .json({ success: false, message: 'Không tìm thấy nhà hàng để cập nhật' });
  }

  stores.restaurants[index] = {
    ...stores.restaurants[index],
    ...req.body,
    id: stores.restaurants[index].id,
  };

  res.json({
    success: true,
    message: 'Cập nhật thông tin nhà hàng thành công!',
    data: stores.restaurants[index],
  });
});

router.delete('/:id', (req, res) => {
  const index = stores.restaurants.findIndex((r) => r.id === req.params.id);
  if (index === -1) {
    return res
      .status(404)
      .json({ success: false, message: 'Không tìm thấy nhà hàng để xóa' });
  }

  const [removed] = stores.restaurants.splice(index, 1);
  res.json({
    success: true,
    message: `Đã xóa nhà hàng ${removed.name}`,
    deletedId: req.params.id,
  });
});

export default router;
