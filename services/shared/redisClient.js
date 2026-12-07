/**
 * =========================================================================
 * REDIS CLIENT & DISTRIBUTED LOCK / CACHING UTILITIES
 * Hỗ trợ:
 *   1. Kết nối Redis tập trung (ioredis)
 *   2. Caching với TTL (Itinerary Caching)
 *   3. Distributed Lock với TTL 15 phút (Booking Room/Flight Lock)
 *   4. Tự động chuyển đổi In-Memory Fallback khi chưa có Redis
 * =========================================================================
 */

import Redis from 'ioredis';

class SharedRedisManager {
  constructor() {
    this.client = null;
    this.isConnected = false;
    this.inMemoryStore = new Map(); // Fallback key-value store
    this.inMemoryLocks = new Map(); // Fallback distributed locks store

    this.init();
  }

  async init() {
    const redisHost = process.env.REDIS_HOST || '127.0.0.1';
    const redisPort = Number(process.env.REDIS_PORT || 6379);

    try {
      this.client = new Redis({
        host: redisHost,
        port: redisPort,
        lazyConnect: true,
        connectTimeout: 2000,
        maxRetriesPerRequest: 1,
        retryStrategy: (times) => (times > 2 ? null : 1500)
      });

      await this.client.connect();
      this.isConnected = true;
      console.log(`⚡ [Redis Manager] Đã kết nối Redis tập trung thành công tại ${redisHost}:${redisPort}`);
    } catch (err) {
      console.warn(`⚠️ [Redis Manager] Chưa thể kết nối Redis Server (${err.message}). Tự động kích hoạt In-Memory Caching & Lock Fallback.`);
      this.isConnected = false;
      this.client = null;
    }
  }

  // =======================================================================
  // 1. CACHING UTILITIES (Dành cho Itinerary & Catalog Caching)
  // =======================================================================

  /**
   * Lấy dữ liệu cache từ Redis
   */
  async getCache(key) {
    if (this.isConnected && this.client) {
      try {
        const data = await this.client.get(key);
        if (!data) return null;
        return JSON.parse(data);
      } catch (err) {
        console.warn(`⚠️ [Redis Cache] Lỗi đọc cache (${key}):`, err.message);
      }
    }

    // Fallback In-Memory
    const cached = this.inMemoryStore.get(key);
    if (!cached) return null;
    if (Date.now() > cached.expiresAt) {
      this.inMemoryStore.delete(key);
      return null;
    }
    return cached.value;
  }

  /**
   * Lưu dữ liệu vào cache với thời hạn TTL (mặc định 600s = 10 phút)
   */
  async setCache(key, value, ttlSeconds = 600) {
    const serialized = JSON.stringify(value);

    if (this.isConnected && this.client) {
      try {
        await this.client.set(key, serialized, 'EX', ttlSeconds);
        return true;
      } catch (err) {
        console.warn(`⚠️ [Redis Cache] Lỗi ghi cache (${key}):`, err.message);
      }
    }

    // Fallback In-Memory
    this.inMemoryStore.set(key, {
      value,
      expiresAt: Date.now() + (ttlSeconds * 1000)
    });
    return true;
  }

  /**
   * Xóa một hoặc nhiều khóa cache
   */
  async deleteCache(key) {
    if (this.isConnected && this.client) {
      try {
        await this.client.del(key);
      } catch (err) {
        console.warn(`⚠️ [Redis Cache] Lỗi xóa cache (${key}):`, err.message);
      }
    }
    this.inMemoryStore.delete(key);
  }

  // =======================================================================
  // 2. DISTRIBUTED LOCK UTILITIES (Khóa Phân Tán phòng/vé 15 phút)
  // =======================================================================

  /**
   * Cố gắng chiếm Khóa Phân Tán (Distributed Lock)
   * Lệnh Redis: SET lockKey holderId EX ttlSeconds NX
   * @param {string} lockKey - Ví dụ: 'lock:room:htl_dn_01:2026-11-20'
   * @param {string} holderId - ID đơn hàng hoặc người dùng chiếm khóa
   * @param {number} ttlSeconds - Mặc định 15 phút (900 giây)
   * @returns {Promise<{ success: boolean, holderId?: string, expiresAt: number }>}
   */
  async acquireLock(lockKey, holderId, ttlSeconds = 900) {
    const expiresAt = Date.now() + (ttlSeconds * 1000);

    if (this.isConnected && this.client) {
      try {
        // Atomic Lock: chỉ set nếu key chưa tồn tại (NX), kèm thời gian hết hạn (EX)
        const result = await this.client.set(lockKey, holderId, 'EX', ttlSeconds, 'NX');
        if (result === 'OK') {
          console.log(`🔐 [Redis Distributed Lock] LOCK ACQUIRED: ${lockKey} -> Holder: ${holderId} (TTL: ${ttlSeconds}s)`);
          return { success: true, holderId, expiresAt };
        } else {
          // Lock đã bị chiếm bởi đơn khác
          const currentHolder = await this.client.get(lockKey);
          console.warn(`🔒 [Redis Distributed Lock] LOCK REJECTED: ${lockKey} đang bị chiếm giữ bởi Holder: ${currentHolder}`);
          return { success: false, holderId: currentHolder, expiresAt: null };
        }
      } catch (err) {
        console.warn(`⚠️ [Redis Lock] Lỗi Redis Lock (${lockKey}):`, err.message);
      }
    }

    // Fallback In-Memory Distributed Lock
    const existing = this.inMemoryLocks.get(lockKey);
    if (existing && Date.now() < existing.expiresAt) {
      console.warn(`🔒 [In-Memory Lock] LOCK REJECTED: ${lockKey} đang bị giữ bởi: ${existing.holderId}`);
      return { success: false, holderId: existing.holderId, expiresAt: existing.expiresAt };
    }

    this.inMemoryLocks.set(lockKey, { holderId, expiresAt });
    console.log(`🔐 [In-Memory Lock] LOCK ACQUIRED: ${lockKey} -> Holder: ${holderId} (TTL: ${ttlSeconds}s)`);
    return { success: true, holderId, expiresAt };
  }

  /**
   * Giải phóng Khóa Phân Tán (Release Lock)
   * @param {string} lockKey
   * @param {string} holderId (Tùy chọn: chỉ xóa nếu đúng holder)
   */
  async releaseLock(lockKey, holderId = null) {
    if (this.isConnected && this.client) {
      try {
        if (holderId) {
          // Script Lua an toàn: Chỉ giải phóng nếu giá trị khớp với holderId
          const luaScript = `
            if redis.call("get", KEYS[1]) == ARGV[1] then
              return redis.call("del", KEYS[1])
            else
              return 0
            end
          `;
          await this.client.eval(luaScript, 1, lockKey, holderId);
        } else {
          await this.client.del(lockKey);
        }
        console.log(`🔓 [Redis Distributed Lock] LOCK RELEASED: ${lockKey}`);
      } catch (err) {
        console.warn(`⚠️ [Redis Lock] Lỗi giải phóng lock (${lockKey}):`, err.message);
      }
    }

    // Fallback In-Memory
    const existing = this.inMemoryLocks.get(lockKey);
    if (existing) {
      if (!holderId || existing.holderId === holderId) {
        this.inMemoryLocks.delete(lockKey);
        console.log(`🔓 [In-Memory Lock] LOCK RELEASED: ${lockKey}`);
      }
    }
  }

  /**
   * Lấy danh sách các Distributed Locks đang hoạt động
   */
  async getActiveLocks() {
    const locks = [];

    if (this.isConnected && this.client) {
      try {
        const keys = await this.client.keys('lock:*');
        for (const k of keys) {
          const val = await this.client.get(k);
          const ttl = await this.client.ttl(k);
          locks.push({
            lockKey: k,
            holderId: val,
            ttlSecondsRemaining: ttl,
            source: 'Redis'
          });
        }
        return locks;
      } catch (err) {
        console.warn('⚠️ [Redis Lock] Lỗi đọc active locks:', err.message);
      }
    }

    // Fallback In-Memory
    const now = Date.now();
    for (const [k, v] of this.inMemoryLocks.entries()) {
      if (now < v.expiresAt) {
        locks.push({
          lockKey: k,
          holderId: v.holderId,
          ttlSecondsRemaining: Math.round((v.expiresAt - now) / 1000),
          source: 'In-Memory'
        });
      } else {
        this.inMemoryLocks.delete(k);
      }
    }

    return locks;
  }
}

export const sharedRedis = new SharedRedisManager();

