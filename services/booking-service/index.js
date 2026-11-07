import express from 'express';
import pg from 'pg';
import crypto from 'crypto';
import { eventBus } from '../shared/eventBus.js';
import { EVENT_TYPES } from '../shared/events.js';
import { sharedRedis } from '../shared/redisClient.js';

const { Pool } = pg;

const app = express();
app.use(express.json());

// Helper chuyển đổi userId hoặc email thành UUID chuẩn và duy nhất cho từng khách hàng
const resolveUserUuid = (userId, customerEmail) => {
  const emailLower = (customerEmail || '').trim().toLowerCase();
  if (emailLower === 'khachhang@gmail.com' || (userId === 'usr_consumer_001' && !emailLower)) {
    return 'c0000000-0000-0000-0000-000000000001';
  }
  if (userId && typeof userId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId.trim())) {
    return userId.trim().toLowerCase();
  }
  const seed = emailLower || (userId ? String(userId).trim().toLowerCase() : `guest_${Date.now()}`);
  const hash = crypto.createHash('md5').update(seed).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
};

// =========================================================================
// 🐘 KẾT NỐI POSTGRESQL (booking_db: orders, order_items)
// =========================================================================
const pool = new Pool({
  host: process.env.POSTGRES_HOST || '127.0.0.1',
  port: Number(process.env.POSTGRES_PORT || 5432),
  user: process.env.POSTGRES_USER || 'postgres',
  password: process.env.POSTGRES_PASSWORD || 'password123',
  database: process.env.POSTGRES_DB || 'booking_db',
  connectionTimeoutMillis: 3000,
  idleTimeoutMillis: 10000
});

let isPostgresConnected = false;

// Hàm khởi tạo và kiểm tra bảng CSDL PostgreSQL booking_db
const initBookingDb = async () => {
  try {
    await pool.query('SELECT 1');
    isPostgresConnected = true;
    console.log('🐘 [Booking Service] Kết nối thành công tới PostgreSQL (booking_db)! Sẵn sàng lưu Orders.');

    // Tạo bảng nếu chưa tồn tại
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

    // Đồng bộ đơn hàng mẫu nếu bảng trống
    const countCheck = await pool.query('SELECT COUNT(*) FROM orders');
    if (parseInt(countCheck.rows[0].count, 10) === 0) {
      const seedOrder = await pool.query(`
        INSERT INTO orders (id, order_code, user_id, customer_name, customer_email, customer_phone, total_amount, currency, status, notes)
        VALUES ('d0000000-0000-0000-0000-000000000001', 'ORD-202611-001', 'c0000000-0000-0000-0000-000000000001', 'Nguyễn Văn An', 'khachhang@gmail.com', '0901234567', 2850000.00, 'VND', 'CONFIRMED', 'Kỳ nghỉ dưỡng cuối tuần tại Đà Nẵng')
        ON CONFLICT (order_code) DO NOTHING
        RETURNING id
      `);
      if (seedOrder.rows[0]?.id) {
        await pool.query(`
          INSERT INTO order_items (order_id, item_type, item_id, item_name, unit_price, quantity, subtotal, check_in_date, metadata)
          VALUES ($1, 'HOTEL', 'htl_dn_01', 'Danang Marriott Resort & Spa', 2850000.00, 1, 2850000.00, '2026-11-20', '{"stars": 5, "city": "Đà Nẵng"}')
        `, [seedOrder.rows[0].id]);
      }
    }
  } catch (err) {
    console.warn(`⚠️ [Booking Service] Chưa thể kết nối PostgreSQL (${err.message}). Sử dụng in-memory fallback.`);
    isPostgresConnected = false;
  }
};
initBookingDb();

// In-memory PostgreSQL booking_db fallback (Tables: orders, order_items)
const orders = [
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
        checkInDate: '2026-11-20'
      }
    ],
    lockKeys: ['lock:room:htl_dn_01:2026-11-20'],
    createdAt: '2026-11-01T10:00:00Z',
    updatedAt: '2026-11-01T10:05:00Z'
  }
];

// Helper ánh xạ bản ghi PostgreSQL sang cấu trúc thống nhất cho Client
const mapDbOrderToResponse = (row) => {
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
    items: items,
    // Thuộc tính tương thích cho MyBookingsModal & Giỏ hàng
    tourTitle: firstItem.itemName || row.notes || 'Dịch vụ du lịch VietVoyage',
    bookingDate: firstItem.checkInDate
      ? String(firstItem.checkInDate).split('T')[0]
      : (row.created_at ? new Date(row.created_at).toISOString().split('T')[0] : '2026-11-20'),
    guests: firstItem.quantity || 1
  };
};

// =========================================================================
// 📡 EVENT-DRIVEN CONSUMER: LẮNG NGHE SỰ KIỆN TỪ PAYMENT SERVICE (Redis Pub/Sub)
// =========================================================================

// 1. Lắng nghe PAYMENT_SUCCESS -> Chuyển đơn sang CONFIRMED
eventBus.subscribe(
  EVENT_TYPES.PAYMENT_SUCCESS,
  async (data) => {
    console.log(`\n🎉 [Booking Service] Xử lý sự kiện PAYMENT_SUCCESS cho Order: ${data.orderId}`);
    const order = orders.find(o => o.id === data.orderId);
    if (order) {
      order.status = 'CONFIRMED';
      order.updatedAt = new Date().toISOString();
      console.log(`✅ [Booking Service] Đơn hàng ${order.id} đã chuyển trạng thái -> CONFIRMED`);

      // Cập nhật PostgreSQL nếu có kết nối
      if (isPostgresConnected) {
        try {
          await pool.query(
            "UPDATE orders SET status = 'CONFIRMED', updated_at = NOW() WHERE order_code = $1",
            [order.id]
          );
        } catch (e) {
          console.warn('⚠️ Lỗi cập nhật PostgreSQL order:', e.message);
        }
      }

      // Phát tán xác nhận đơn hàng thành công
      eventBus.publish(
        EVENT_TYPES.ORDER_CONFIRMED,
        {
          orderId: order.id,
          customerEmail: order.customerEmail,
          totalAmount: order.totalAmount
        },
        'BookingService'
      );
    }
  },
  'BookingService'
);

// 2. Lắng nghe PAYMENT_FAILED -> Chuyển đơn sang CANCELLED & GIẢI PHÓNG KHÓA REDIS
eventBus.subscribe(
  EVENT_TYPES.PAYMENT_FAILED,
  async (data) => {
    console.log(`\n⚠️ [Booking Service] Xử lý sự kiện PAYMENT_FAILED cho Order: ${data.orderId}`);
    const order = orders.find(o => o.id === data.orderId);
    if (order) {
      order.status = 'CANCELLED';
      order.updatedAt = new Date().toISOString();
      console.log(`❌ [Booking Service] Đơn hàng ${order.id} đã chuyển trạng thái -> CANCELLED`);

      // Cập nhật PostgreSQL nếu có kết nối
      if (isPostgresConnected) {
        try {
          await pool.query(
            "UPDATE orders SET status = 'CANCELLED', updated_at = NOW() WHERE order_code = $1",
            [order.id]
          );
        } catch (e) {
          console.warn('⚠️ Lỗi cập nhật PostgreSQL order:', e.message);
        }
      }

      // 🔓 GIẢI PHÓNG KHÓA PHÂN TÁN TRÊN REDIS (DISTRIBUTED LOCK RELEASE)
      if (order.lockKeys && order.lockKeys.length > 0) {
        for (const key of order.lockKeys) {
          await sharedRedis.releaseLock(key, order.id);
          console.log(`🔓 [Redis Lock Release] Đã giải phóng phòng/vé (${key}) do đơn ${order.id} thanh toán thất bại!`);
        }
      }
    }
  },
  'BookingService'
);

// =========================================================================
// 🛒 API TẠO ĐƠN HÀNG (CHECKOUT) VỚI KHÓA PHÂN TÁN REDIS (DISTRIBUTED LOCK)
// =========================================================================

app.post('/bookings/checkout', async (req, res) => {
  try {
    const {
      userId = 'usr_consumer_001',
      customerName,
      customerEmail,
      customerPhone,
      items = [],
      notes
    } = req.body;

    if (!customerName || !customerPhone || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp đầy đủ thông tin người đặt và danh sách mục cần đặt'
      });
    }

    const newOrderId = req.body.orderId || `ORD-${Date.now().toString().slice(-6)}`;
    const acquiredLocks = [];

    // =====================================================================
    // 🔒 BƯỚC 1: REDIS DISTRIBUTED LOCK - KHÓA TẠM THỜI TRONG 15 PHÚT (900s)
    // Tránh tranh chấp khi nhiều người cùng đặt 1 phòng/vé cùng ngày
    // =====================================================================
    for (const item of items) {
      const checkDate = item.checkInDate || new Date().toISOString().split('T')[0];
      const itemType = (item.itemType || 'ROOM').toUpperCase();
      // Lock key cấu trúc: lock:room:<itemId>:<checkInDate>
      const lockKey = `lock:${itemType.toLowerCase()}:${item.itemId || 'generic'}:${checkDate}`;

      // Thực hiện atomic lock: SET lockKey orderId EX 900 NX
      const lockResult = await sharedRedis.acquireLock(lockKey, newOrderId, 900); // 15 phút = 900s

      if (!lockResult.success) {
        // Rollback các lock đã chiếm trước đó nếu có item bị trùng
        for (const prevKey of acquiredLocks) {
          await sharedRedis.releaseLock(prevKey, newOrderId);
        }

        console.warn(`⛔ [Distributed Lock Conflict] Phòng "${item.itemName}" đã bị giữ chỗ bởi: ${lockResult.holderId}`);
        return res.status(409).json({
          success: false,
          code: 'RESOURCE_LOCKED',
          message: `Dịch vụ / Phòng "${item.itemName}" hiện đang được giữ chỗ tạm thời bởi khách hàng khác trong 15 phút. Vui lòng chọn thời gian hoặc phòng khác!`,
          lockedBy: lockResult.holderId,
          conflictKey: lockKey
        });
      }

      acquiredLocks.push(lockKey);
    }

    // =====================================================================
    // 📝 BƯỚC 2: TẠO ĐƠN HÀNG TRẠNG THÁI PENDING_PAYMENT
    // =====================================================================
    const totalAmount = items.reduce(
      (acc, item) => acc + (Number(item.unitPrice || 0) * Number(item.quantity || 1)),
      0
    );

    const lockExpiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    const resolvedEmail = (customerEmail || req.headers['x-user-email'] || '').trim().toLowerCase()
      || `${(userId || customerPhone || 'guest').replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}@guest.vietvoyage.vn`;
    const resolvedUserUuid = resolveUserUuid(userId || req.headers['x-user-id'], resolvedEmail);

    const newOrder = {
      id: newOrderId,
      userId: resolvedUserUuid,
      customerName,
      customerEmail: resolvedEmail,
      customerPhone,
      totalAmount,
      currency: 'VND',
      status: 'PENDING_PAYMENT',
      items,
      lockKeys: acquiredLocks,
      lockExpiresAt, // Hết hạn giữ chỗ sau 15 phút
      notes: notes || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // Lưu vào In-Memory fallback
    orders.unshift(newOrder);

    // Lưu vào PostgreSQL nếu kết nối sẵn sàng (Cả orders và order_items)
    if (isPostgresConnected) {
      try {
        const orderInsertRes = await pool.query(
          `INSERT INTO orders (order_code, user_id, customer_name, customer_email, customer_phone, total_amount, currency, status, notes)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (order_code) DO UPDATE SET updated_at = NOW(), status = EXCLUDED.status
           RETURNING id`,
          [
            newOrder.id,
            resolvedUserUuid,
            newOrder.customerName,
            newOrder.customerEmail,
            newOrder.customerPhone,
            newOrder.totalAmount,
            newOrder.currency,
            newOrder.status,
            newOrder.notes
          ]
        );

        const dbOrderId = orderInsertRes.rows[0]?.id;
        if (dbOrderId && items && items.length > 0) {
          for (const item of items) {
            await pool.query(
              `INSERT INTO order_items (order_id, item_type, item_id, item_name, unit_price, quantity, subtotal, check_in_date, metadata)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
              [
                dbOrderId,
                item.itemType || 'TOUR',
                String(item.itemId || item.id || 'item_default'),
                item.itemName || item.tourTitle || 'Dịch vụ du lịch',
                Number(item.unitPrice || item.price || 0),
                Number(item.quantity || 1),
                Number(item.subtotal || (Number(item.unitPrice || 0) * Number(item.quantity || 1))),
                item.checkInDate || new Date().toISOString().split('T')[0],
                JSON.stringify(item.metadata || {})
              ]
            );
          }
        }
      } catch (dbErr) {
        console.warn('⚠️ Lỗi lưu PostgreSQL order:', dbErr.message);
      }
    }

    // =====================================================================
    // 📢 BƯỚC 3: PHÁT TÁN SỰ KIỆN ORDER_CREATED ĐẾN REDIS PUB/SUB
    // =====================================================================
    eventBus.publish(
      EVENT_TYPES.ORDER_CREATED,
      {
        orderId: newOrder.id,
        userId: newOrder.userId,
        customerName: newOrder.customerName,
        customerPhone: newOrder.customerPhone,
        customerEmail: newOrder.customerEmail,
        totalAmount: newOrder.totalAmount,
        items: newOrder.items,
        lockExpiresAt: newOrder.lockExpiresAt
      },
      'BookingService'
    );

    res.status(201).json({
      success: true,
      message: 'Tạo đơn đặt hàng thành công! Đã giữ phòng bằng Redis Distributed Lock trong 15 phút.',
      data: newOrder
    });
  } catch (err) {
    console.error('❌ [Booking Service] Lỗi checkout:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /bookings (Endpoint chuẩn tương thích với BookingModal)
app.post('/bookings', async (req, res, next) => {
  if (!req.body.items && (req.body.tourId || req.body.tourTitle)) {
    const guests = Number(req.body.guests || 1);
    const unitPrice = Number(req.body.price || (req.body.totalPrice ? req.body.totalPrice / guests : 2500000));
    req.body.items = [
      {
        itemType: 'TOUR',
        itemId: String(req.body.tourId || 'tour_default'),
        itemName: req.body.tourTitle || `Tour du lịch #${req.body.tourId}`,
        unitPrice: unitPrice,
        quantity: guests,
        subtotal: unitPrice * guests,
        checkInDate: req.body.bookingDate || new Date().toISOString().split('T')[0]
      }
    ];
  }
  // Chuyển tiếp tới xử lý checkout
  req.url = '/bookings/checkout';
  return app._router.handle(req, res, next);
});

// GET /bookings - Truy vấn đơn hàng trực tiếp từ PostgreSQL booking_db
app.get('/bookings', async (req, res) => {
  const { status, scope } = req.query;
  const customerEmail = (req.query.customerEmail || req.headers['x-user-email'] || '').trim().toLowerCase();
  const userId = (req.query.userId || req.headers['x-user-id'] || '').trim();
  const isAdminScope = scope === 'admin' || req.headers['x-user-role'] === 'ADMIN';

  // Cô lập giỏ hàng: nếu không phải Admin Portal và không có định danh khách hàng -> trả về giỏ hàng trống
  if (!isAdminScope && !customerEmail && !userId) {
    return res.json({
      success: true,
      source: isPostgresConnected ? 'PostgreSQL (booking_db)' : 'In-Memory Fallback',
      count: 0,
      data: []
    });
  }

  if (isPostgresConnected) {
    try {
      let queryText = `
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

      const conditions = [];
      const values = [];

      if (status) {
        values.push(status);
        conditions.push(`o.status = $${values.length}`);
      }

      if (!isAdminScope) {
        if (customerEmail) {
          values.push(customerEmail);
          conditions.push(`LOWER(o.customer_email) = $${values.length}`);
        } else if (userId) {
          const targetUuid = resolveUserUuid(userId, '');
          values.push(targetUuid, userId.toLowerCase());
          conditions.push(`(o.user_id::text = $${values.length - 1} OR LOWER(o.customer_email) = $${values.length})`);
        }
      } else {
        if (customerEmail) {
          values.push(customerEmail);
          conditions.push(`LOWER(o.customer_email) = $${values.length}`);
        }
        if (userId) {
          const targetUuid = resolveUserUuid(userId, '');
          values.push(targetUuid);
          conditions.push(`o.user_id::text = $${values.length}`);
        }
      }

      if (conditions.length > 0) {
        queryText += ` WHERE ${conditions.join(' AND ')}`;
      }

      queryText += ` GROUP BY o.id ORDER BY o.created_at DESC`;

      const { rows } = await pool.query(queryText, values);
      const mappedResults = rows.map(mapDbOrderToResponse);

      // Đồng bộ đơn hàng mới nhất vào in-memory orders
      for (const m of mappedResults) {
        const idx = orders.findIndex(o => o.id === m.id);
        if (idx >= 0) orders[idx] = { ...orders[idx], ...m };
        else orders.push(m);
      }

      return res.json({
        success: true,
        source: 'PostgreSQL (booking_db)',
        count: mappedResults.length,
        data: mappedResults
      });
    } catch (err) {
      console.warn('⚠️ Lỗi truy vấn orders từ PostgreSQL:', err.message);
    }
  }

  // Fallback in-memory
  let results = [...orders];
  if (status) results = results.filter(o => o.status === status);
  if (!isAdminScope) {
    if (customerEmail) {
      results = results.filter(o => (o.customerEmail || '').toLowerCase() === customerEmail);
    } else if (userId) {
      const targetUuid = resolveUserUuid(userId, '');
      results = results.filter(o => o.userId === userId || o.userId === targetUuid || (o.customerEmail || '').toLowerCase() === userId.toLowerCase());
    }
  } else {
    if (customerEmail) results = results.filter(o => (o.customerEmail || '').toLowerCase() === customerEmail);
    if (userId) results = results.filter(o => o.userId === userId);
  }

  res.json({
    success: true,
    source: 'In-Memory Fallback',
    count: results.length,
    data: results
  });
});

// GET /bookings/:id
app.get('/bookings/:id', async (req, res) => {
  const orderId = req.params.id;

  if (isPostgresConnected) {
    try {
      const { rows } = await pool.query(`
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
        WHERE o.order_code = $1 OR o.id::text = $1
        GROUP BY o.id
      `, [orderId]);

      if (rows.length > 0) {
        return res.json({
          success: true,
          source: 'PostgreSQL (booking_db)',
          data: mapDbOrderToResponse(rows[0])
        });
      }
    } catch (err) {
      console.warn('⚠️ Lỗi truy vấn chi tiết đơn hàng từ PostgreSQL:', err.message);
    }
  }

  const order = orders.find(o => o.id === orderId);
  if (!order) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
  res.json({ success: true, source: 'In-Memory Fallback', data: order });
});

// POST /bookings/:id/cancel (Hủy đơn hàng & Giải phóng Distributed Lock)
app.post('/bookings/:id/cancel', async (req, res) => {
  const orderId = req.params.id;
  const order = orders.find(o => o.id === orderId);
  if (order) {
    order.status = 'CANCELLED';
    order.updatedAt = new Date().toISOString();
  }

  // Cập nhật trạng thái trong PostgreSQL booking_db
  if (isPostgresConnected) {
    try {
      await pool.query(
        "UPDATE orders SET status = 'CANCELLED', updated_at = NOW() WHERE order_code = $1 OR id::text = $1",
        [orderId]
      );
    } catch (e) {
      console.warn('⚠️ Lỗi hủy đơn PostgreSQL:', e.message);
    }
  }

  // Giải phóng Distributed Lock trên Redis
  if (order && order.lockKeys && order.lockKeys.length > 0) {
    for (const key of order.lockKeys) {
      await sharedRedis.releaseLock(key, order.id);
    }
  }

  res.json({
    success: true,
    message: 'Đã hủy đơn hàng và giải phóng phòng/vé trên Redis!',
    data: order || { id: orderId, status: 'CANCELLED' }
  });
});

// DELETE /bookings/:id (Xóa đơn hàng kiểm thử & Giải phóng Distributed Lock)
app.delete('/bookings/:id', async (req, res) => {
  const orderId = req.params.id;
  const idx = orders.findIndex(o => o.id === orderId);
  const order = idx >= 0 ? orders.splice(idx, 1)[0] : null;

  if (isPostgresConnected) {
    try {
      await pool.query(
        'DELETE FROM orders WHERE order_code = $1 OR id::text = $1',
        [orderId]
      );
    } catch (e) {
      console.warn('⚠️ Lỗi xóa đơn PostgreSQL:', e.message);
    }
  }

  if (order && order.lockKeys && order.lockKeys.length > 0) {
    for (const key of order.lockKeys) {
      await sharedRedis.releaseLock(key, order.id);
    }
  }

  res.json({
    success: true,
    message: `Đã xóa đơn hàng ${orderId}`,
    deletedId: orderId
  });
});

// GET /bookings/locks/active (Xem danh sách các Distributed Lock đang giữ phòng)
app.get('/bookings/locks/active', async (req, res) => {
  const activeLocks = await sharedRedis.getActiveLocks();
  res.json({
    success: true,
    count: activeLocks.length,
    data: activeLocks
  });
});

// PATCH /bookings/:id/status (Admin cập nhật trạng thái thủ công)
app.patch('/bookings/:id/status', async (req, res) => {
  const orderId = req.params.id;
  const { status } = req.body;
  const order = orders.find(o => o.id === orderId);
  if (order) {
    order.status = status;
    order.updatedAt = new Date().toISOString();
  }

  if (isPostgresConnected) {
    try {
      await pool.query(
        "UPDATE orders SET status = $1, updated_at = NOW() WHERE order_code = $2 OR id::text = $2",
        [status, orderId]
      );
    } catch (e) {
      console.warn('⚠️ Lỗi cập nhật status PostgreSQL:', e.message);
    }
  }

  if (status === 'CANCELLED' && order && order.lockKeys) {
    for (const key of order.lockKeys) {
      await sharedRedis.releaseLock(key, order.id);
    }
  }

  res.json({ success: true, message: `Cập nhật trạng thái thành ${status}`, data: order || { id: orderId, status } });
});

// Health check endpoint cho Docker & Orchestrator
app.get('/health', async (req, res) => {
  let dbStatus = 'In-Memory Fallback';
  let totalDbOrders = orders.length;

  if (isPostgresConnected) {
    try {
      const countRes = await pool.query('SELECT COUNT(*) FROM orders');
      totalDbOrders = parseInt(countRes.rows[0].count, 10);
      dbStatus = 'PostgreSQL (booking_db - Connected)';
    } catch {
      dbStatus = 'PostgreSQL (Connection Error - In-Memory Fallback)';
    }
  }

  res.json({
    status: 'UP',
    service: 'Booking Service',
    database: dbStatus,
    totalOrders: totalDbOrders,
    distributedLock: 'Redis 15-Minute Mutex Lock',
    eventBus: 'Redis Pub/Sub Bus',
    port: process.env.PORT || 5004,
    timestamp: new Date().toISOString()
  });
});

// Tự động khởi chạy HTTP Server khi chạy độc lập trong Container
const PORT = process.env.PORT || 5004;
const isMain = process.argv[1] && (process.argv[1].endsWith('booking-service/index.js') || process.argv[1].endsWith('booking-service\\index.js'));
if (isMain) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`📦 [Booking Service] Microservice đang chạy độc lập tại http://0.0.0.0:${PORT}`);
  });
}

export default app;
