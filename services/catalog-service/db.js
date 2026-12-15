import { MongoClient } from 'mongodb';
import { requireEnv } from '../shared/index.js';
import { stores } from './data/index.js';

const MONGO_URI = requireEnv('MONGO_URI', 'CATALOG_MONGO_URI');
const MONGO_DB_NAME = requireEnv('MONGO_DB_NAME', 'CATALOG_MONGO_DB_NAME');

let mongoClient = null;
let mongoDb = null;
let mongoConnected = false;

export const isDbConnected = () => mongoConnected && Boolean(mongoDb);
export const getMongoDb = () => mongoDb;

const SEED_COLLECTIONS = [
  ['hotels', stores.hotels],
  ['destinations', stores.destinations],
  ['tours', stores.tours],
  ['combos', stores.combos],
  ['banners', stores.banners],
  ['flights', stores.flights],
];

async function seedMongoCollections() {
  if (!isDbConnected()) return;
  try {
    for (const [name, list] of SEED_COLLECTIONS) {
      const coll = mongoDb.collection(name);
      if ((await coll.countDocuments()) === 0) {
        for (const item of list) {
          await coll.updateOne({ id: item.id }, { $set: { ...item } }, { upsert: true });
        }
      }
    }
    const toursColl = mongoDb.collection('tours');
    for (const item of stores.tours) {
      await toursColl.updateOne(
        { id: item.id, isFlashSale: { $exists: false } },
        { $set: { isFlashSale: Boolean(item.isFlashSale) } },
      );
    }
    await toursColl.updateMany(
      { isFlashSale: { $exists: false } },
      { $set: { isFlashSale: false } },
    );

    // Loại bỏ hoàn toàn combo đường bộ (Xe) & đồng bộ 1 lần liên kết Hotel + Flight cho Combo vé máy bay
    const combosColl = mongoDb.collection('combos');
    await combosColl.deleteMany({
      $or: [
        { vehicle: 'Xe' },
        { comboType: { $regex: /^xe\s*\+/i } },
        { id: { $in: [403, 406, 407, 408] } },
      ],
    });
    const unlinkedSeedComboCount = await combosColl.countDocuments({
      id: { $in: stores.combos.map((c) => c.id) },
      hotelId: { $exists: false },
    });
    if (unlinkedSeedComboCount > 0) {
      const hotelsColl = mongoDb.collection('hotels');
      const requiredHotelIds = new Set(
        stores.combos.map((c) => c.hotelId).filter(Boolean),
      );
      for (const h of stores.hotels) {
        if (requiredHotelIds.has(h.id)) {
          await hotelsColl.updateOne(
            { id: h.id },
            { $setOnInsert: { ...h } },
            { upsert: true },
          );
        }
      }
      for (const item of stores.combos) {
        await combosColl.updateOne(
          { id: item.id, hotelId: { $exists: false } },
          {
            $set: {
              hotelId: item.hotelId || null,
              roomId: item.roomId || null,
              hotel: item.hotel,
              roomType: item.roomType,
              nights: item.nights,
              guestsPerRoom: item.guestsPerRoom || 2,
              originAirport: item.originAirport || null,
              destinationAirport: item.destinationAirport || null,
              airlineCode: item.airlineCode || null,
              airline: item.airline || null,
              comboDiscountPercent: item.comboDiscountPercent ?? item.discountPercent ?? 20,
              extraAddonPrice: item.extraAddonPrice || 0,
            },
          },
        );
      }
    }
    console.log(
      `[Catalog Service] Đã đồng bộ đầy đủ dữ liệu CSDL MongoDB (Hotels: ${stores.hotels.length}, Destinations: ${stores.destinations.length}, Tours: ${stores.tours.length}, Combos: ${stores.combos.length}, Banners: ${stores.banners.length}, Flights: ${stores.flights.length})!`,
    );
  } catch (seedErr) {
    console.warn('[Catalog Service] Seed MongoDB error:', seedErr.message);
  }
}

export async function initMongoDb() {
  try {
    mongoClient = new MongoClient(MONGO_URI, {
      serverSelectionTimeoutMS: 2000,
      connectTimeoutMS: 2000,
    });
    await mongoClient.connect();
    mongoDb = mongoClient.db(MONGO_DB_NAME);
    mongoConnected = true;
    console.log(
      `[Catalog Service] Kết nối thành công tới MongoDB (${MONGO_DB_NAME})! Sẵn sàng truy vấn Collections.`,
    );
    await seedMongoCollections();
  } catch (err) {
    mongoConnected = false;
    console.warn(
      `[Catalog Service] Chưa thể kết nối MongoDB (${err.message}). Tự động kích hoạt In-Memory Fallback.`,
    );
  }
}

/** Truy vấn danh sách từ MongoDB nếu đang kết nối, ngược lại fallback về mảng In-Memory. */
export async function fetchCollectionRecords(
  collectionName,
  fallbackList,
  query = {},
  sortObj = null,
) {
  if (isDbConnected()) {
    try {
      let cursor = mongoDb.collection(collectionName).find(query);
      if (sortObj && Object.keys(sortObj).length > 0) {
        cursor = cursor.sort(sortObj);
      }
      const docs = await cursor.toArray();
      if (Array.isArray(docs)) {
        return { records: docs, source: 'MongoDB (catalog_db)' };
      }
    } catch (err) {
      console.warn(
        `[Catalog Service] Lỗi truy vấn MongoDB ${collectionName}, dùng in-memory fallback:`,
        err.message,
      );
    }
  }
  return { records: [...fallbackList], source: 'In-Memory Fallback' };
}

/** Đếm tổng số document trong collection (fallback về độ dài mảng In-Memory). */
export async function getCollectionCount(collectionName, fallbackList) {
  if (isDbConnected()) {
    try {
      return await mongoDb.collection(collectionName).countDocuments();
    } catch {
      // fallback below
    }
  }
  return fallbackList.length;
}

/** Tìm 1 bản ghi theo filter trên MongoDB, fallback về mảng In-Memory. */
export async function findCollectionRecord(
  collectionName,
  mongoFilter,
  fallbackList,
  matchFn,
) {
  if (isDbConnected()) {
    try {
      const doc = await mongoDb.collection(collectionName).findOne(mongoFilter);
      if (doc) return { record: doc, source: 'MongoDB (catalog_db)' };
    } catch {
      // fallback below
    }
  }
  return {
    record: fallbackList.find(matchFn) || null,
    source: 'In-Memory Fallback',
  };
}

/** Thêm bản ghi vào cả In-Memory store lẫn MongoDB. */
export async function insertCollectionRecord(
  collectionName,
  newRecord,
  fallbackList,
  { prepend = true } = {},
) {
  if (prepend) fallbackList.unshift(newRecord);
  else fallbackList.push(newRecord);

  if (isDbConnected()) {
    try {
      await mongoDb.collection(collectionName).insertOne({ ...newRecord });
    } catch (err) {
      console.warn(
        `Catalog Service] Lưu ${collectionName} vào MongoDB lỗi:`,
        err.message,
      );
    }
  }
}

/** Cập nhật bản ghi trên cả In-Memory store lẫn MongoDB. */
export async function updateCollectionRecord(
  collectionName,
  mongoFilter,
  updateData,
  fallbackList,
  matchFn,
  { upsert = false } = {},
) {
  const idx = fallbackList.findIndex(matchFn);
  if (idx !== -1) {
    fallbackList[idx] = {
      ...fallbackList[idx],
      ...updateData,
      id: fallbackList[idx].id,
    };
  }

  let updated = idx !== -1 ? fallbackList[idx] : null;
  if (isDbConnected()) {
    try {
      const coll = mongoDb.collection(collectionName);
      await coll.updateOne(mongoFilter, { $set: updateData }, { upsert });
      const dbUpdated = await coll.findOne(mongoFilter);
      if (dbUpdated) updated = dbUpdated;
    } catch (err) {
      console.warn(
        `[Catalog Service] Cập nhật MongoDB ${collectionName} lỗi:`,
        err.message,
      );
    }
  }
  return updated;
}

/** Xóa bản ghi khỏi cả In-Memory store lẫn MongoDB. */
export async function deleteCollectionRecord(
  collectionName,
  mongoFilter,
  fallbackList,
  matchFn,
) {
  let deletedCount = 0;
  let removed = null;
  for (let i = fallbackList.length - 1; i >= 0; i--) {
    if (matchFn(fallbackList[i])) {
      removed = fallbackList.splice(i, 1)[0];
      deletedCount += 1;
    }
  }

  if (isDbConnected()) {
    try {
      const delRes = await mongoDb.collection(collectionName).deleteOne(mongoFilter);
      deletedCount = Math.max(deletedCount, delRes.deletedCount || 0);
    } catch (err) {
      console.warn(
        `[Catalog Service] Xóa ${collectionName} trong MongoDB lỗi:`,
        err.message,
      );
    }
  }

  return { deletedCount, removed };
}
