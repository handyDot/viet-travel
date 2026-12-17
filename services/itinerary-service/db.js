import { MongoClient } from 'mongodb';
import { requireEnv } from '../shared/index.js';
import { itineraries } from './data/index.js';

const MONGO_URI = requireEnv('MONGO_URI', 'ITINERARY_MONGO_URI');
const MONGO_DB_NAME = requireEnv('MONGO_DB_NAME', 'ITINERARY_MONGO_DB_NAME');
const COLLECTION_NAME = 'itineraries';

let mongoClient = null;
let mongoDb = null;
let mongoConnected = false;

export const isItineraryDbConnected = () => mongoConnected && Boolean(mongoDb);
export const getItineraryMongoDb = () => mongoDb;

function stripMongoId(doc) {
  if (!doc || typeof doc !== 'object') return doc;
  const { _id, ...rest } = doc;
  return rest;
}

export async function initItineraryDb() {
  try {
    mongoClient = new MongoClient(MONGO_URI, {
      serverSelectionTimeoutMS: 2000,
      connectTimeoutMS: 2000,
    });
    await mongoClient.connect();
    mongoDb = mongoClient.db(MONGO_DB_NAME);
    mongoConnected = true;
    await mongoDb.collection(COLLECTION_NAME).createIndex({ id: 1 });
    console.log(
      `[Itinerary Service] Kết nối thành công tới MongoDB (${MONGO_DB_NAME})!`,
    );
  } catch (err) {
    mongoConnected = false;
    console.warn(
      `[Itinerary Service] Chưa thể kết nối MongoDB (${err.message}). Dùng In-Memory Fallback + Redis Cache.`,
    );
  }
}

export async function countItineraries() {
  if (isItineraryDbConnected()) {
    try {
      return await mongoDb.collection(COLLECTION_NAME).countDocuments();
    } catch {
      // fallback below
    }
  }
  return itineraries.length;
}

export async function listItineraries({ userId, status, city } = {}) {
  let records = [...itineraries];

  if (isItineraryDbConnected()) {
    try {
      const query = {};
      if (userId) query.userId = userId;
      if (status) query.status = status;
      const docs = await mongoDb
        .collection(COLLECTION_NAME)
        .find(query)
        .sort({ createdAt: -1 })
        .toArray();
      records = docs.map(stripMongoId);
    } catch (err) {
      console.warn(
        '[Itinerary Service] Lỗi truy vấn MongoDB itineraries:',
        err.message,
      );
    }
  } else {
    if (userId) records = records.filter((i) => i.userId === userId);
    if (status) records = records.filter((i) => i.status === status);
  }

  if (city) {
    const q = String(city).toLowerCase();
    records = records.filter((i) =>
      String(i.destinationCity || '').toLowerCase().includes(q),
    );
  }

  return records;
}

export async function findItineraryById(id) {
  if (isItineraryDbConnected()) {
    try {
      const doc = await mongoDb
        .collection(COLLECTION_NAME)
        .findOne({ $or: [{ id }, { itineraryId: id }] });
      if (doc) return stripMongoId(doc);
    } catch (err) {
      console.warn(
        '[Itinerary Service] Lỗi tìm lịch trình trong MongoDB:',
        err.message,
      );
    }
  }
  return (
    itineraries.find((i) => i.id === id || i.itineraryId === id) || null
  );
}

export async function saveItineraryRecord(record) {
  const clean = stripMongoId(record);
  const existingIdx = itineraries.findIndex((i) => i.id === clean.id);
  if (existingIdx !== -1) {
    itineraries[existingIdx] = clean;
  } else {
    itineraries.unshift(clean);
  }

  if (isItineraryDbConnected()) {
    try {
      await mongoDb
        .collection(COLLECTION_NAME)
        .updateOne({ id: clean.id }, { $set: clean }, { upsert: true });
    } catch (err) {
      console.warn(
        '[Itinerary Service] Lưu lịch trình vào MongoDB lỗi:',
        err.message,
      );
    }
  }
  return clean;
}

export async function confirmItineraryRecord(id) {
  const confirmedAt = new Date().toISOString();
  const localItem = itineraries.find(
    (i) => i.id === id || i.itineraryId === id,
  );
  if (localItem) {
    localItem.status = 'CONFIRMED';
    localItem.confirmedAt = confirmedAt;
  }

  if (isItineraryDbConnected()) {
    try {
      const filter = { $or: [{ id }, { itineraryId: id }] };
      const res = await mongoDb
        .collection(COLLECTION_NAME)
        .updateOne(filter, { $set: { status: 'CONFIRMED', confirmedAt } });
      if (res.matchedCount > 0) {
        const updated = await mongoDb.collection(COLLECTION_NAME).findOne(filter);
        return stripMongoId(updated);
      }
    } catch (err) {
      console.warn(
        '[Itinerary Service] Cập nhật xác nhận lịch trình vào MongoDB lỗi:',
        err.message,
      );
    }
  }

  return localItem || null;
}

export async function deleteItineraryRecord(id) {
  let deleted = false;
  const localIdx = itineraries.findIndex(
    (i) => i.id === id || i.itineraryId === id,
  );
  if (localIdx !== -1) {
    itineraries.splice(localIdx, 1);
    deleted = true;
  }

  if (isItineraryDbConnected()) {
    try {
      const res = await mongoDb
        .collection(COLLECTION_NAME)
        .deleteOne({ $or: [{ id }, { itineraryId: id }] });
      if (res.deletedCount > 0) deleted = true;
    } catch (err) {
      console.warn(
        '[Itinerary Service] Xóa lịch trình trong MongoDB lỗi:',
        err.message,
      );
    }
  }

  return deleted;
}
