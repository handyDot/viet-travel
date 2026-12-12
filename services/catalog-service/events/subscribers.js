import { eventBus, EVENT_TYPES } from '../../shared/index.js';
import { stores } from '../data/index.js';
import { getMongoDb, isDbConnected } from '../db.js';

const RESERVATION_COLLECTION = 'inventory_reservations';

// In-memory state (cung cấp dự phòng khi thiếu MongoDB và khóa chống race condition)
const inMemoryReservations = new Map();
const pendingReleaseOrders = new Set();

function resolveReservationSpec(item = {}) {
  const itemType = String(item.itemType || '').toUpperCase();
  const rawItemId = String(item.itemId || item.id || '').trim();
  const metadata = item.metadata || {};

  if (!rawItemId) return null;

  if (itemType === 'TOUR') {
    return {
      collection: 'tours',
      field: 'availableSeats',
      itemId: rawItemId,
      delta: Math.max(1, Number(item.quantity) || 1),
    };
  }

  if (itemType === 'FLIGHT') {
    const paxObj = metadata.passengers || {};
    const seatedPax =
      Number(paxObj.adults || 0) + Number(paxObj.children || 0);
    const paxFallback = Number(metadata.totalPassengers) || Number(item.quantity) || 1;
    return {
      collection: 'flights',
      field: 'availableSeats',
      itemId: rawItemId,
      delta: Math.max(1, seatedPax > 0 ? seatedPax : paxFallback),
    };
  }

  if (itemType === 'COMBO') {
    return {
      collection: 'combos',
      field: 'availableSeats',
      itemId: rawItemId,
      delta: Math.max(1, Number(item.quantity) || 1),
    };
  }

  if (itemType === 'HOTEL') {
    return {
      collection: 'hotels',
      field: 'availableRooms',
      itemId: rawItemId,
      delta: Math.max(1, Number(metadata.rooms) || Number(item.quantity) || 1),
    };
  }

  return null;
}

function buildIdCandidates(itemType, rawItemId) {
  const candidates = [rawItemId];
  const numeric = Number(rawItemId);
  if (Number.isFinite(numeric) && String(numeric) === rawItemId) {
    candidates.push(numeric);
  }
  // BookingPage ghép hotelId_roomId (vd: htl_imperial_vt_r1) -> tách lấy hotelId gốc
  if (itemType === 'hotels' && rawItemId.includes('_')) {
    const lastIdx = rawItemId.lastIndexOf('_');
    if (lastIdx > 0) {
      candidates.push(rawItemId.slice(0, lastIdx));
    }
  }
  return [...new Set(candidates)];
}

async function findTargetRecord(collection, rawItemId) {
  const candidates = buildIdCandidates(collection, rawItemId);

  if (isDbConnected()) {
    const db = getMongoDb();
    const doc = await db.collection(collection).findOne({ id: { $in: candidates } });
    if (doc) return { source: 'mongo', id: doc.id, doc };
  }

  const list = stores[collection] || [];
  const memDoc = list.find((entry) => candidates.includes(entry.id));
  if (memDoc) return { source: 'memory', id: memDoc.id, doc: memDoc };

  return null;
}

async function adjustCatalogInventory({ collection, id, field, delta }) {
  // delta < 0: trừ chỗ khi tạo đơn; delta > 0: hoàn trả chỗ khi hủy/hết hạn
  let actualDelta = 0;

  if (isDbConnected()) {
    const db = getMongoDb();
    const coll = db.collection(collection);
    const current = await coll.findOne({ id });
    if (current && typeof current[field] === 'number') {
      const nextValue = Math.max(0, current[field] + delta);
      actualDelta = nextValue - current[field];
      if (actualDelta !== 0) {
        await coll.updateOne({ id }, { $set: { [field]: nextValue } });
      }
    }
  }

  const list = stores[collection] || [];
  const memDoc = list.find((entry) => entry.id === id);
  if (memDoc && typeof memDoc[field] === 'number') {
    const prevVal = memDoc[field];
    const nextVal = Math.max(0, prevVal + delta);
    memDoc[field] = nextVal;
    if (actualDelta === 0) {
      actualDelta = nextVal - prevVal;
    }
  }

  return actualDelta;
}

async function loadReservation(orderId) {
  const mem = inMemoryReservations.get(orderId);
  if (mem) return mem;

  if (isDbConnected()) {
    const doc = await getMongoDb()
      .collection(RESERVATION_COLLECTION)
      .findOne({ orderId });
    if (doc) {
      inMemoryReservations.set(orderId, doc);
      return doc;
    }
  }
  return null;
}

async function saveReservation(record) {
  inMemoryReservations.set(record.orderId, record);
  if (isDbConnected()) {
    await getMongoDb()
      .collection(RESERVATION_COLLECTION)
      .updateOne(
        { orderId: record.orderId },
        { $set: record },
        { upsert: true },
      );
  }
}

export async function handleOrderCreatedInventory(data) {
  const orderId = data?.orderId;
  const items = Array.isArray(data?.items) ? data.items : [];
  if (!orderId || items.length === 0) return;

  const existing = await loadReservation(orderId);
  if (existing) return;

  const deductions = [];

  for (const item of items) {
    const spec = resolveReservationSpec(item);
    if (!spec) continue;

    const target = await findTargetRecord(spec.collection, spec.itemId);
    if (!target) continue;

    const applied = await adjustCatalogInventory({
      collection: spec.collection,
      id: target.id,
      field: spec.field,
      delta: -spec.delta,
    });

    const deductedCount = Math.abs(applied);
    if (deductedCount > 0) {
      deductions.push({
        collection: spec.collection,
        id: target.id,
        field: spec.field,
        quantity: deductedCount,
      });
    }
  }

  if (deductions.length > 0) {
    await saveReservation({
      orderId,
      status: 'RESERVED',
      deductions,
      reservedAt: new Date().toISOString(),
    });
    console.log(
      `🎫 [Catalog Service] Đã giữ ${deductions.map((d) => `${d.quantity} ${d.field} (${d.collection}:${d.id})`).join(', ')} cho đơn ${orderId}`,
    );
  }
}

export async function handleOrderInventoryRelease(data, reasonLabel) {
  const orderId = data?.orderId;
  if (!orderId || pendingReleaseOrders.has(orderId)) return;

  pendingReleaseOrders.add(orderId);
  try {
    const record = await loadReservation(orderId);
    if (!record || record.status !== 'RESERVED') return;

    record.status = 'RELEASED';
    record.releasedAt = new Date().toISOString();
    record.releaseReason = reasonLabel || data?.reason || 'cancelled';
    await saveReservation(record);

    for (const d of record.deductions || []) {
      await adjustCatalogInventory({
        collection: d.collection,
        id: d.id,
        field: d.field,
        delta: d.quantity,
      });
    }

    console.log(
      `♻️ [Catalog Service] Đã hoàn trả ${(record.deductions || []).map((d) => `${d.quantity} ${d.field} (${d.collection}:${d.id})`).join(', ')} cho đơn ${orderId} (${record.releaseReason})`,
    );
  } finally {
    pendingReleaseOrders.delete(orderId);
  }
}

/** Đăng ký lắng nghe sự kiện đặt chỗ & hủy/thanh toán thất bại để đồng bộ số chỗ/phòng. */
export function registerCatalogSubscribers() {
  eventBus.subscribe(
    EVENT_TYPES.ORDER_CREATED,
    (data) => handleOrderCreatedInventory(data),
    'CatalogService',
  );

  eventBus.subscribe(
    EVENT_TYPES.PAYMENT_FAILED,
    (data) => handleOrderInventoryRelease(data, data?.reason || 'PAYMENT_FAILED'),
    'CatalogService',
  );

  eventBus.subscribe(
    EVENT_TYPES.ORDER_CANCELLED,
    (data) => handleOrderInventoryRelease(data, data?.reason || 'ORDER_CANCELLED'),
    'CatalogService',
  );
}
