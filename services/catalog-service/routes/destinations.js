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
import { isAdminIncludeAll, sanitizeUpdateBody } from '../utils.js';

const router = express.Router();

function applyDestinationFilters(records, params) {
  const { region, province, tag, minRating, maxCost, q, includeAll } = params;
  let results = includeAll
    ? [...records]
    : records.filter((d) => d.isActive !== false);

  if (region && region !== 'Tất cả') {
    const reg = region.toLowerCase();
    results = results.filter((d) => d.region && d.region.toLowerCase().includes(reg));
  }
  if (province) {
    const prov = province.toLowerCase();
    results = results.filter(
      (d) => d.province && d.province.toLowerCase().includes(prov),
    );
  }
  if (tag) {
    const tKey = tag.toLowerCase();
    results = results.filter(
      (d) => Array.isArray(d.tags) && d.tags.some((t) => t.toLowerCase().includes(tKey)),
    );
  }
  if (minRating) {
    results = results.filter((d) => Number(d.rating) >= Number(minRating));
  }
  if (maxCost) {
    results = results.filter((d) => Number(d.estimatedCost) <= Number(maxCost));
  }
  if (q) {
    const kw = q.toLowerCase();
    results = results.filter(
      (d) =>
        (d.name && d.name.toLowerCase().includes(kw)) ||
        (d.description && d.description.toLowerCase().includes(kw)) ||
        (d.province && d.province.toLowerCase().includes(kw)) ||
        (Array.isArray(d.popularAttractions) &&
          d.popularAttractions.some((a) => a.toLowerCase().includes(kw))),
    );
  }

  return results.map((d) => ({
    ...d,
    popularAttractions: Array.isArray(d.popularAttractions)
      ? d.popularAttractions
      : [],
    tags: Array.isArray(d.tags) ? d.tags : [],
  }));
}

router.get('/', async (req, res) => {
  const { region, province, tag, minRating, maxCost, q } = req.query;
  const includeAll = isAdminIncludeAll(req.query);

  const { records, source } = await fetchCollectionRecords(
    'destinations',
    stores.destinations,
  );
  const data = applyDestinationFilters(records, {
    region,
    province,
    tag,
    minRating,
    maxCost,
    q,
    includeAll,
  });
  const total = await getCollectionCount('destinations', stores.destinations);

  res.json({
    success: true,
    source,
    count: data.length,
    total,
    filters: { region, province, tag, minRating, maxCost, q },
    data,
  });
});

router.get('/:id', async (req, res) => {
  const { record, source } = await findCollectionRecord(
    'destinations',
    { id: req.params.id },
    stores.destinations,
    (d) => d.id === req.params.id,
  );
  if (!record) {
    return res
      .status(404)
      .json({ success: false, message: 'Không tìm thấy địa điểm du lịch' });
  }
  res.json({ success: true, source, data: record });
});

router.post('/', async (req, res) => {
  const {
    name,
    province,
    region = 'Miền Trung',
    description,
    popularAttractions = [],
    estimatedCost = 3000000,
    bestSeason = 'Quanh năm',
    rating = 4.9,
    imageUrl,
    tags = [],
    isActive = true,
  } = req.body;

  if (!name || !province) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng cung cấp đủ tên và tỉnh/thành của điểm đến',
    });
  }

  const newDest = {
    id: `dest_${Date.now()}`,
    name: name.trim(),
    province: province.trim(),
    region,
    rating: Number(rating) || 4.9,
    imageUrl:
      imageUrl ||
      'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800',
    description: description || `Khám phá vẻ đẹp kỳ thú tại ${name}`,
    popularAttractions: Array.isArray(popularAttractions)
      ? popularAttractions
      : ['Điểm tham quan trung tâm'],
    bestSeason: bestSeason || 'Quanh năm',
    estimatedCost: Number(estimatedCost) || 0,
    tags: Array.isArray(tags) ? tags : ['Du lịch', 'Khám phá'],
    isActive: isActive !== false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await insertCollectionRecord('destinations', newDest, stores.destinations);
  res.status(201).json({
    success: true,
    message: 'Thêm địa điểm du lịch thành công!',
    data: newDest,
  });
});

router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const updateData = sanitizeUpdateBody(req.body, { preserveId: true });

  if (updateData.estimatedCost !== undefined)
    updateData.estimatedCost = Number(updateData.estimatedCost) || 0;
  if (updateData.rating !== undefined)
    updateData.rating = Number(updateData.rating) || 4.9;

  const updated = await updateCollectionRecord(
    'destinations',
    { id },
    updateData,
    stores.destinations,
    (d) => d.id === id,
  );

  if (!updated) {
    return res.status(404).json({
      success: false,
      message: 'Không tìm thấy địa điểm du lịch để cập nhật',
    });
  }
  res.json({
    success: true,
    message: 'Cập nhật địa điểm du lịch thành công!',
    data: updated,
  });
});

router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  const { deletedCount, removed } = await deleteCollectionRecord(
    'destinations',
    { id },
    stores.destinations,
    (d) => d.id === id,
  );

  if (deletedCount === 0) {
    return res.status(404).json({
      success: false,
      message: 'Không tìm thấy địa điểm du lịch để xóa',
    });
  }
  res.json({
    success: true,
    message: `Đã xóa địa điểm ${removed?.name || id}`,
    deletedId: id,
  });
});

export default router;
