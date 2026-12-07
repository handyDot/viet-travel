import pg from 'pg';
import crypto from 'crypto';
import { sharedRedis } from '../shared/index.js';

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
  if (!order?.lockKeys?.length) return;
  for (const key of order.lockKeys) {
    await sharedRedis.releaseLock(key, order.id);
    if (reasonLog) {
      console.log(`[Redis Lock Release] Đã giải phóng (${key}) - ${reasonLog}`);
    }
  }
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
