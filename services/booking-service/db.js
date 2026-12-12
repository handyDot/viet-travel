import pg from 'pg';
import crypto from 'crypto';
import { eventBus, EVENT_TYPES, sharedRedis } from '../shared/index.js';

export const DEFAULT_PAYMENT_TIMEOUT_MS = Number(
  process.env.PAYMENT_TIMEOUT_MS || 15 * 60 * 1000,
);

const { Pool } = pg;

export const pool = new Pool({
  host: process.env.POSTGRES_HOST || '127.0.0.1',
  port: Number(process.env.POSTGRES_PORT || 5432),
  user: process.env.POSTGRES_USER || 'postgres',
  password: process.env.POSTGRES_PASSWORD || 'password123',
  database: process.env.POSTGRES_DB || 'booking_db',
  connectionTimeoutMillis: 3000,
  idleTimeoutMillis: 10000,
});

pool.on('error', (err) => {
  console.warn('[Booking Service] PostgreSQL pool idle connection error:', err.message);
});

let postgresConnected = false;
export const isPostgresConnected = () => postgresConnected;

// In-memory PostgreSQL booking_db fallback (Tables: orders, order_items)
export const orders = [
  {
    id: 'ORD-202611-001',
    userId: 'usr_consumer_001',
    customerName: 'Nguyễn Văn An',
    customerEmail: 'khachhang@gmail.com',
    customerPhone: '0901234567',
    totalAmount: 2850000,
    currency: 'VND',
    status: 'CONFIRMED',
    items: [
      {
        itemType: 'HOTEL',
        itemId: 'htl_dn_01',
        itemName: 'Danang Marriott Resort & Spa',
        unitPrice: 2850000,
        quantity: 1,
        subtotal: 2850000,
        checkInDate: '2026-11-20',
      },
    ],
    lockKeys: ['lock:room:htl_dn_01:2026-11-20'],
    createdAt: '2026-11-01T10:00:00Z',
    updatedAt: '2026-11-01T10:05:00Z',
  },
];

export const ORDER_WITH_ITEMS_SELECT = `
  SELECT 
    o.id,
    o.order_code,
    o.user_id,
    o.customer_name,
    o.customer_email,
    o.customer_phone,
    o.total_amount,
    o.currency,
    o.status,
    o.notes,
    o.created_at,
    o.updated_at,
    COALESCE(
      json_agg(
        json_build_object(
          'id', oi.id,
          'itemType', oi.item_type,
          'itemId', oi.item_id,
          'itemName', oi.item_name,
          'unitPrice', oi.unit_price,
          'quantity', oi.quantity,
          'subtotal', oi.subtotal,
          'checkInDate', oi.check_in_date,
          'metadata', oi.metadata
        )
      ) FILTER (WHERE oi.id IS NOT NULL),
      '[]'::json
    ) AS items
  FROM orders o
  LEFT JOIN order_items oi ON o.id = oi.order_id
`;

/** Helper chuyển đổi userId hoặc email thành UUID chuẩn và duy nhất cho từng khách hàng. */
export const resolveUserUuid = (userId, customerEmail) => {
  const emailLower = (customerEmail || '').trim().toLowerCase();
  if (
    emailLower === 'khachhang@gmail.com' ||
    userId === 'usr_consumer_001'
  ) {
    return 'c0000000-0000-0000-0000-000000000001';
  }
  if (
    userId &&
    typeof userId === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      userId.trim(),
    )
  ) {
    return userId.trim().toLowerCase();
  }
  const seed =
    (userId ? String(userId).trim().toLowerCase() : '') ||
    emailLower ||
    `guest_${Date.now()}`;
  const hash = crypto.createHash('md5').update(seed).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
};

/** Tạo danh sách khóa phân tán Redis chuẩn hóa từ danh sách item trong đơn hàng. */
export function buildLockKeysFromItems(items = []) {
  if (!Array.isArray(items)) return [];
  const todayIso = new Date().toISOString().split('T')[0];
  return items.map((item) => {
    const checkDate = item?.checkInDate
      ? String(item.checkInDate).split('T')[0]
      : todayIso;
    const itemType = String(item?.itemType || 'ROOM').toUpperCase();
    return `lock:${itemType.toLowerCase()}:${item?.itemId || 'generic'}:${checkDate}`;
  });
}

/** Helper ánh xạ bản ghi PostgreSQL sang cấu trúc thống nhất cho Client. */
export const mapDbOrderToResponse = (row) => {
  const items = Array.isArray(row.items) ? row.items : [];
  const firstItem = items[0] || {};
  const totalAmountNum = Number(row.total_amount || 0);

  return {
    id: row.order_code || row.id,
    dbId: row.id,
    orderCode: row.order_code,
    userId: row.user_id,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    totalAmount: totalAmountNum,
    totalPrice: totalAmountNum,
    currency: row.currency || 'VND',
    status: row.status,
    notes: row.notes || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    items,
    lockKeys: buildLockKeysFromItems(items),
    tourTitle: firstItem.itemName || row.notes || 'Dịch vụ du lịch BambooTravel',
    bookingDate: firstItem.checkInDate
      ? String(firstItem.checkInDate).split('T')[0]
      : row.created_at
        ? new Date(row.created_at).toISOString().split('T')[0]
        : '2026-11-20',
    guests: firstItem.quantity || 1,
  };
};

export async function updateOrderStatusInDb(orderId, status) {
  if (!postgresConnected) return;
  try {
    await pool.query(
      'UPDATE orders SET status = $1, updated_at = NOW() WHERE order_code = $2 OR id::text = $2',
      [status, orderId],
    );
  } catch (err) {
    console.warn('Lỗi cập nhật PostgreSQL order:', err.message);
  }
}

export async function releaseOrderLocks(order, reasonLog = '') {
  const lockKeys =
    order?.lockKeys?.length > 0
      ? order.lockKeys
      : buildLockKeysFromItems(order?.items || []);
  if (!lockKeys.length) return;
  for (const key of lockKeys) {
    await sharedRedis.releaseLock(key, order.id);
    if (reasonLog) {
      console.log(`[Redis Lock Release] Đã giải phóng (${key}) - ${reasonLog}`);
    }
  }
}

export async function findOrderById(orderId) {
  if (!orderId) return null;

  if (postgresConnected) {
    try {
      const { rows } = await pool.query(
        `${ORDER_WITH_ITEMS_SELECT} WHERE o.order_code = $1 OR o.id::text = $1 GROUP BY o.id`,
        [orderId],
      );
      if (rows.length > 0) {
        const mapped = mapDbOrderToResponse(rows[0]);
        const idx = orders.findIndex((o) => o.id === mapped.id);
        if (idx >= 0) {
          const memOrder = orders[idx];
          const preserveMemStatus =
            mapped.status === 'PENDING_PAYMENT' &&
            memOrder.status &&
            memOrder.status !== 'PENDING_PAYMENT';
          orders[idx] = {
            ...memOrder,
            ...mapped,
            status: preserveMemStatus ? memOrder.status : mapped.status,
          };
        } else {
          orders.unshift(mapped);
        }
        return {
          source: 'PostgreSQL (booking_db)',
          order: idx >= 0 ? orders[idx] : mapped,
        };
      }
    } catch (err) {
      console.warn(
        '⚠️ Lỗi truy vấn chi tiết đơn hàng từ PostgreSQL:',
        err.message,
      );
    }
  }

  const memOrder = orders.find((o) => o.id === orderId);
  if (!memOrder) return null;
  return { source: 'In-Memory Fallback', order: memOrder };
}

/**
 * Hủy đơn, giải phóng Redis Distributed Lock và phát sự kiện ORDER_CANCELLED (idempotent)
 * để Catalog Service hoàn lại availableSeats / availableRooms.
 */
export async function cancelOrderAndRelease({
  orderId,
  reason = 'Đơn hàng đã bị hủy',
  emitEvent = true,
  allowCancelConfirmed = false,
} = {}) {
  if (!orderId) return null;

  const found = await findOrderById(orderId);
  const order = found?.order || orders.find((o) => o.id === orderId) || null;

  if (!order) {
    await updateOrderStatusInDb(orderId, 'CANCELLED');
    if (emitEvent) {
      eventBus.publish(
        EVENT_TYPES.ORDER_CANCELLED,
        { orderId, reason, items: [] },
        'BookingService',
      );
    }
    return null;
  }

  const normalizedStatus = String(order.status || '').toUpperCase();
  if (normalizedStatus === 'CANCELLED') {
    await releaseOrderLocks(order, reason);
    return order;
  }
  if (
    !allowCancelConfirmed &&
    (normalizedStatus === 'CONFIRMED' || normalizedStatus === 'SUCCESS')
  ) {
    return order;
  }

  order.status = 'CANCELLED';
  order.updatedAt = new Date().toISOString();
  await updateOrderStatusInDb(order.id, 'CANCELLED');
  await releaseOrderLocks(order, reason);

  if (emitEvent) {
    eventBus.publish(
      EVENT_TYPES.ORDER_CANCELLED,
      {
        orderId: order.id,
        reason,
        items: order.items || [],
      },
      'BookingService',
    );
  }

  return order;
}

/** Quét và tự động hủy các đơn PENDING_PAYMENT quá hạn (mặc định 15 phút) khi user bỏ dở QR PayOS. */
export async function expireTimedOutOrders(
  timeoutMs = DEFAULT_PAYMENT_TIMEOUT_MS,
  targetOrderIds = null,
) {
  const cutoffIso = new Date(Date.now() - timeoutMs).toISOString();
  const expiredCandidates = new Map();
  const targetSet =
    Array.isArray(targetOrderIds) && targetOrderIds.length > 0
      ? new Set(targetOrderIds)
      : null;

  if (postgresConnected) {
    try {
      const { rows } = await pool.query(
        `SELECT order_code FROM orders WHERE status = 'PENDING_PAYMENT' AND created_at <= $1 LIMIT 50`,
        [cutoffIso],
      );
      for (const r of rows) {
        if (r.order_code && (!targetSet || targetSet.has(r.order_code))) {
          expiredCandidates.set(r.order_code, true);
        }
      }
    } catch (err) {
      console.warn('[Booking Sweeper] Lỗi quét đơn quá hạn PostgreSQL:', err.message);
    }
  }

  for (const ord of orders) {
    if (ord.status !== 'PENDING_PAYMENT') continue;
    if (targetSet && !targetSet.has(ord.id)) continue;
    const expiresAtMs = ord.lockExpiresAt
      ? Date.parse(ord.lockExpiresAt)
      : Date.parse(ord.createdAt || 0) + timeoutMs;
    if (Number.isFinite(expiresAtMs) && Date.now() >= expiresAtMs) {
      expiredCandidates.set(ord.id, true);
    }
  }

  if (expiredCandidates.size === 0) return [];

  const paymentUrl = (process.env.PAYMENT_SERVICE_URL || '').replace(/\/+$/, '');
  const processed = [];

  for (const orderId of expiredCandidates.keys()) {
    try {
      if (paymentUrl) {
        try {
          const res = await fetch(
            `${paymentUrl}/payments/payos/verify/${encodeURIComponent(orderId)}`,
            { signal: AbortSignal.timeout(3000) },
          );
          if (res.ok) {
            const json = await res.json();
            if (json?.paid) {
              const found = await findOrderById(orderId);
              if (found?.order) {
                found.order.status = 'CONFIRMED';
                found.order.updatedAt = new Date().toISOString();
              }
              await updateOrderStatusInDb(orderId, 'CONFIRMED');
              eventBus.publish(
                EVENT_TYPES.ORDER_CONFIRMED,
                {
                  orderId,
                  customerEmail: found?.order?.customerEmail || null,
                  totalAmount: found?.order?.totalAmount ?? 0,
                },
                'BookingService',
              );
              processed.push({ orderId, action: 'CONFIRMED' });
              continue;
            }
          }
        } catch {
          // Tiếp tục hủy đơn quá hạn nếu Payment Service tạm không phản hồi
        }
      }

      await cancelOrderAndRelease({
        orderId,
        reason: 'Quá hạn thanh toán (15 phút)',
        emitEvent: true,
      });
      processed.push({ orderId, action: 'CANCELLED_EXPIRED' });
    } catch (err) {
      console.warn(`[Booking Sweeper] Lỗi xử lý đơn quá hạn ${orderId}:`, err.message);
    }
  }

  return processed;
}

export const initBookingDb = async () => {
  try {
    await pool.query('SELECT 1');
    postgresConnected = true;
    console.log(
      '[Booking Service] Kết nối thành công tới PostgreSQL (booking_db)! Sẵn sàng lưu Orders.',
    );

    await pool.query(`
      CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
      CREATE TABLE IF NOT EXISTS orders (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        order_code VARCHAR(30) UNIQUE NOT NULL,
        user_id UUID NOT NULL DEFAULT uuid_generate_v4(),
        customer_name VARCHAR(150) NOT NULL,
        customer_email VARCHAR(150) NOT NULL,
        customer_phone VARCHAR(20) NOT NULL,
        total_amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
        currency VARCHAR(10) DEFAULT 'VND',
        status VARCHAR(30) NOT NULL DEFAULT 'PENDING_PAYMENT',
        notes TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS order_items (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        item_type VARCHAR(50) NOT NULL,
        item_id VARCHAR(100) NOT NULL,
        item_name VARCHAR(255) NOT NULL,
        unit_price NUMERIC(15, 2) NOT NULL,
        quantity INT NOT NULL DEFAULT 1,
        subtotal NUMERIC(15, 2) NOT NULL,
        check_in_date DATE NOT NULL DEFAULT CURRENT_DATE,
        metadata JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    const countCheck = await pool.query('SELECT COUNT(*) FROM orders');
    if (parseInt(countCheck.rows[0].count, 10) === 0) {
      const seedOrder = await pool.query(`
        INSERT INTO orders (id, order_code, user_id, customer_name, customer_email, customer_phone, total_amount, currency, status, notes)
        VALUES ('d0000000-0000-0000-0000-000000000001', 'ORD-202611-001', 'c0000000-0000-0000-0000-000000000001', 'Nguyễn Văn An', 'khachhang@gmail.com', '0901234567', 2850000.00, 'VND', 'CONFIRMED', 'Kỳ nghỉ dưỡng cuối tuần tại Đà Nẵng')
        ON CONFLICT (order_code) DO NOTHING
        RETURNING id
      `);
      if (seedOrder.rows[0]?.id) {
        await pool.query(
          `INSERT INTO order_items (order_id, item_type, item_id, item_name, unit_price, quantity, subtotal, check_in_date, metadata)
           VALUES ($1, 'HOTEL', 'htl_dn_01', 'Danang Marriott Resort & Spa', 2850000.00, 1, 2850000.00, '2026-11-20', '{"stars": 5, "city": "Đà Nẵng"}')`,
          [seedOrder.rows[0].id],
        );
      }
    }
  } catch (err) {
    console.warn(
      `[Booking Service] Chưa thể kết nối PostgreSQL (${err.message}). Sử dụng in-memory fallback.`,
    );
    postgresConnected = false;
  }
};
