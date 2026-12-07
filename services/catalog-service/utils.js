export function normalizeVietnameseText(text = '') {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function toVietnameseSlug(text = '') {
  return normalizeVietnameseText(text)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function buildEntityFilterQuery(idParam) {
  const numId = Number(idParam);
  const orConditions = [{ code: idParam }, { slug: idParam }, { id: idParam }];
  if (!Number.isNaN(numId) && String(numId) === String(idParam)) {
    orConditions.push({ id: numId });
  }
  return { $or: orConditions };
}

export function matchEntityInMemory(item, idParam) {
  const numId = Number(idParam);
  return (
    item.id === idParam ||
    (!Number.isNaN(numId) && item.id === numId) ||
    item.code === idParam ||
    item.slug === idParam
  );
}

export function sanitizeUpdateBody(body, { preserveId = false } = {}) {
  const updateData = { ...body, updatedAt: new Date().toISOString() };
  delete updateData._id;
  if (preserveId) delete updateData.id;
  return updateData;
}

export const isAdminIncludeAll = (query) =>
  query.all === 'true' || query.scope === 'admin';

export const pickPrimaryAndGallery = (image, images, fallbackImage) => {
  const primaryImage =
    image || (Array.isArray(images) && images[0]) || fallbackImage;
  const gallery =
    Array.isArray(images) && images.length > 0
      ? images.filter(Boolean)
      : [primaryImage];
  return { primaryImage, gallery };
};
