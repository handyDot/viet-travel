import express from 'express';
import { eventBus, EVENT_TYPES, sharedRedis } from '../../shared/index.js';
import { sendETicketEmail } from '../mailer.js';
import {
  pool,
  orders,
  isPostgresConnected,
  ORDER_WITH_ITEMS_SELECT,
  resolveUserUuid,
  mapDbOrderToResponse,
  updateOrderStatusInDb,
  releaseOrderLocks,
} from '../db.js';

const router = express.Router();

function isCallerAuthorizedForOrder(order, headers) {
  const callerRole = (headers['x-user-role'] || '').toUpperCase();
  if (callerRole === 'ADMIN') return true;
  const callerUserId = (headers['x-user-id'] || '').trim();
  const callerEmail = (headers['x-user-email'] || '').trim().toLowerCase();
  const orderEmail = (order?.customerEmail || '').trim().toLowerCase();
  const resolvedCallerUuid = callerUserId
    ? resolveUserUuid(callerUserId, callerEmail)
    : '';
  const userMatches =
    Boolean(callerUserId) &&
    (order?.userId === callerUserId || order?.userId === resolvedCallerUuid);
  const emailMatches = Boolean(callerEmail) && orderEmail === callerEmail;
  return userMatches || emailMatches;
}

/** Xử lý Checkout với Redis Distributed Lock 15 phút + Lưu đơn hàng + Phát sự kiện ORDER_CREATED. */
async function checkoutHandler(req, res) {
  try {
    const authUserId = (req.headers['x-user-id'] || '').trim();
    const authUserEmail = (req.headers['x-user-email'] || '').trim().toLowerCase();
    if (!authUserId) {
      return res.status(401).json({
        success: false,
        message: 'Vui lòng đăng nhập để đặt dịch vụ.',
      });
    }

    const {
      customerName,
      customerEmail,
      customerPhone,
      items = [],
      notes,
    } = req.body;

    const resolvedEmail = (customerEmail || authUserEmail).trim().toLowerCase();
    if (!customerName || !customerPhone || !resolvedEmail || items.length === 0) {
      return res.status(400).json({
        success: false,
        message:
          'Vui lòng cung cấp đầy đủ thông tin người đặt, email và danh sách dịch vụ cần đặt.',
      });
    }

    const newOrderId =
      req.body.orderId || `ORD-${Date.now().toString().slice(-6)}`;
    const acquiredLocks = [];

    // Bước 1: Chiếm khóa phân tán Redis 15 phút (900s)
    for (const item of items) {
      const checkDate =
        item.checkInDate || new Date().toISOString().split('T')[0];
      const itemType = (item.itemType || 'ROOM').toUpperCase();
      const lockKey = `lock:${itemType.toLowerCase()}:${item.itemId || 'generic'}:${checkDate}`;

      const lockResult = await sharedRedis.acquireLock(lockKey, newOrderId, 900);
      if (!lockResult.success) {
        for (const prevKey of acquiredLocks) {
          await sharedRedis.releaseLock(prevKey, newOrderId);
        }
        console.warn(
          `⛔ [Distributed Lock Conflict] Phòng "${item.itemName}" đã bị giữ chỗ bởi: ${lockResult.holderId}`,
        );
        return res.status(409).json({
          success: false,
          code: 'RESOURCE_LOCKED',
          message: `Dịch vụ / Phòng "${item.itemName}" hiện đang được giữ chỗ tạm thời bởi khách hàng khác trong 15 phút. Vui lòng chọn thời gian hoặc phòng khác!`,
          lockedBy: lockResult.holderId,
          conflictKey: lockKey,
        });
      }
      acquiredLocks.push(lockKey);
    }

    // Bước 2: Tạo đơn hàng PENDING_PAYMENT
    const totalAmount = items.reduce(
      (acc, item) =>
        acc + Number(item.unitPrice || 0) * Number(item.quantity || 1),
      0,
    );
    const lockExpiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    const resolvedUserUuid = resolveUserUuid(authUserId, resolvedEmail);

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
      lockExpiresAt,
      notes: notes || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    orders.unshift(newOrder);

    if (isPostgresConnected()) {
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
            newOrder.notes,
          ],
        );

        const dbOrderId = orderInsertRes.rows[0]?.id;
        if (dbOrderId && items.length > 0) {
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
                Number(
                  item.subtotal ||
                    Number(item.unitPrice || 0) * Number(item.quantity || 1),
                ),
                item.checkInDate || new Date().toISOString().split('T')[0],
                JSON.stringify(item.metadata || {}),
              ],
            );
          }
        }
      } catch (dbErr) {
        console.warn('⚠️ Lỗi lưu PostgreSQL order:', dbErr.message);
      }
    }

    // Bước 3: Phát sự kiện ORDER_CREATED qua Redis Pub/Sub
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
        lockExpiresAt: newOrder.lockExpiresAt,
      },
      'BookingService',
    );

    res.status(201).json({
      success: true,
      message:
        'Tạo đơn đặt hàng thành công! Đã giữ phòng bằng Redis Distributed Lock trong 15 phút.',
      data: newOrder,
    });
  } catch (err) {
    console.error('❌ [Booking Service] Lỗi checkout:', err);
    res.status(500).json({ success: false, message: err.message });
  }
}

router.post('/checkout', checkoutHandler);

// GET /bookings
router.get('/', async (req, res) => {
  const { status, scope } = req.query;
  const isAdminScope =
    scope === 'admin' &&
    String(req.headers['x-user-role'] || '').toUpperCase() === 'ADMIN';
  const customerEmail = (
    req.query.customerEmail ||
    (isAdminScope ? '' : req.headers['x-user-email'] || '')
  )
    .trim()
    .toLowerCase();
  const userId = (
    req.query.userId ||
    (isAdminScope ? '' : req.headers['x-user-id'] || '')
  ).trim();

  if (!isAdminScope && !customerEmail && !userId) {
    return res.json({
      success: true,
      source: isPostgresConnected()
        ? 'PostgreSQL (booking_db)'
        : 'In-Memory Fallback',
      count: 0,
      data: [],
    });
  }

  if (isPostgresConnected()) {
    try {
      let queryText = ORDER_WITH_ITEMS_SELECT;
      const conditions = [];
      const values = [];

      if (status) {
        values.push(status);
        conditions.push(`o.status = $${values.length}`);
      }

      const targetUuid = userId ? resolveUserUuid(userId, '') : '';

      if (!isAdminScope) {
        if (customerEmail && userId) {
          values.push(customerEmail, targetUuid);
          conditions.push(
            `(LOWER(o.customer_email) = $${values.length - 1} OR o.user_id::text = $${values.length})`,
          );
        } else if (customerEmail) {
          values.push(customerEmail);
          conditions.push(`LOWER(o.customer_email) = $${values.length}`);
        } else if (userId) {
          values.push(targetUuid, userId.toLowerCase());
          conditions.push(
            `(o.user_id::text = $${values.length - 1} OR LOWER(o.customer_email) = $${values.length})`,
          );
        }
      } else {
        if (customerEmail) {
          values.push(customerEmail);
          conditions.push(`LOWER(o.customer_email) = $${values.length}`);
        }
        if (userId) {
          values.push(targetUuid);
          conditions.push(`o.user_id::text = $${values.length}`);
        }
      }

      if (conditions.length > 0) {
        queryText += ` WHERE ${conditions.join(' AND ')}`;
      }
      queryText += ' GROUP BY o.id ORDER BY o.created_at DESC';

      const { rows } = await pool.query(queryText, values);
      const mappedResults = rows.map(mapDbOrderToResponse);

      for (const m of mappedResults) {
        const idx = orders.findIndex((o) => o.id === m.id);
        if (idx >= 0) orders[idx] = { ...orders[idx], ...m };
        else orders.push(m);
      }

      return res.json({
        success: true,
        source: 'PostgreSQL (booking_db)',
        count: mappedResults.length,
        data: mappedResults,
      });
    } catch (err) {
      console.warn('⚠️ Lỗi truy vấn orders từ PostgreSQL:', err.message);
    }
  }

  let results = [...orders];
  if (status) results = results.filter((o) => o.status === status);
  const targetUuid = userId ? resolveUserUuid(userId, '') : '';
  const matchesUserId = (o) =>
    Boolean(userId) &&
    (o.userId === userId ||
      o.userId === targetUuid ||
      (o.customerEmail || '').toLowerCase() === userId.toLowerCase());
  const matchesEmail = (o) =>
    Boolean(customerEmail) &&
    (o.customerEmail || '').toLowerCase() === customerEmail;

  if (!isAdminScope) {
    if (customerEmail && userId) {
      results = results.filter((o) => matchesEmail(o) || matchesUserId(o));
    } else if (customerEmail) {
      results = results.filter(matchesEmail);
    } else if (userId) {
      results = results.filter(matchesUserId);
    }
  } else {
    if (customerEmail) results = results.filter(matchesEmail);
    if (userId) results = results.filter(matchesUserId);
  }

  res.json({
    success: true,
    source: 'In-Memory Fallback',
    count: results.length,
    data: results,
  });
});

// GET /bookings/locks/active (Đặt trước /:id)
router.get('/locks/active', async (req, res) => {
  const activeLocks = await sharedRedis.getActiveLocks();
  res.json({ success: true, count: activeLocks.length, data: activeLocks });
});

async function findOrderById(orderId) {
  if (isPostgresConnected()) {
    try {
      const { rows } = await pool.query(
        `${ORDER_WITH_ITEMS_SELECT} WHERE o.order_code = $1 OR o.id::text = $1 GROUP BY o.id`,
        [orderId],
      );
      if (rows.length > 0) {
        return {
          source: 'PostgreSQL (booking_db)',
          order: mapDbOrderToResponse(rows[0]),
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

// GET /bookings/:id
router.get('/:id', async (req, res) => {
  const result = await findOrderById(req.params.id);
  if (!result) {
    return res
      .status(404)
      .json({ success: false, message: 'Không tìm thấy đơn hàng' });
  }
  res.json({ success: true, source: result.source, data: result.order });
});

// POST /bookings/:id/send-ticket (Gửi vé điện tử xác nhận về email khách hàng)
router.post('/:id/send-ticket', async (req, res) => {
  try {
    const orderId = req.params.id;
    const found = await findOrderById(orderId);
    if (!found?.order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn đặt chỗ.',
      });
    }

    const order = found.order;
    const isConfirmed =
      order.status === 'CONFIRMED' || order.status === 'SUCCESS';
    if (!isConfirmed) {
      return res.status(400).json({
        success: false,
        message:
          'Chỉ những đơn đặt chỗ đã xác nhận thanh toán mới có thể gửi vé điện tử.',
      });
    }

    const callerEmail = (req.headers['x-user-email'] || '').trim().toLowerCase();
    const orderEmail = (order.customerEmail || '').trim().toLowerCase();

    if (!isCallerAuthorizedForOrder(order, req.headers)) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền gửi vé điện tử cho đơn hàng này.',
      });
    }

    const requestedEmail = (req.body?.email || '').trim().toLowerCase();
    const targetEmail = requestedEmail || orderEmail || callerEmail;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!targetEmail || !emailRegex.test(targetEmail)) {
      return res.status(400).json({
        success: false,
        message:
          'Không tìm thấy địa chỉ email hợp lệ để gửi vé điện tử.',
      });
    }

    const mailResult = await sendETicketEmail({ toEmail: targetEmail, order });
    if (!mailResult.success) {
      return res.status(503).json({
        success: false,
        message:
          'Hệ thống tạm thời chưa thể gửi email vé điện tử lúc này. Vui lòng thử lại sau.',
      });
    }

    return res.json({
      success: true,
      simulated: Boolean(mailResult.simulated),
      recipient: targetEmail,
      messageId: mailResult.messageId,
      message: `Đã gửi vé điện tử đến địa chỉ ${targetEmail}.`,
    });
  } catch (err) {
    console.error('[Booking Service] Lỗi gửi vé điện tử:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Có lỗi xảy ra khi gửi vé điện tử. Vui lòng thử lại sau.',
    });
  }
});

// POST /bookings/:id/cancel
router.post('/:id/cancel', async (req, res) => {
  const orderId = req.params.id;
  const found = await findOrderById(orderId);
  if (!found?.order) {
    return res
      .status(404)
      .json({ success: false, message: 'Không tìm thấy đơn đặt chỗ.' });
  }
  if (!isCallerAuthorizedForOrder(found.order, req.headers)) {
    return res.status(403).json({
      success: false,
      message: 'Bạn không có quyền hủy đơn hàng này.',
    });
  }

  const order = orders.find((o) => o.id === orderId);
  if (order) {
    order.status = 'CANCELLED';
    order.updatedAt = new Date().toISOString();
  }

  await updateOrderStatusInDb(orderId, 'CANCELLED');
  await releaseOrderLocks(order || found.order);

  res.json({
    success: true,
    message: 'Đã hủy đơn hàng và hoàn trả chỗ trống thành công.',
    data: order || { ...found.order, status: 'CANCELLED' },
  });
});

// DELETE /bookings/:id
router.delete('/:id', async (req, res) => {
  const orderId = req.params.id;
  const found = await findOrderById(orderId);
  if (found?.order && !isCallerAuthorizedForOrder(found.order, req.headers)) {
    return res.status(403).json({
      success: false,
      message: 'Bạn không có quyền xóa đơn hàng này.',
    });
  }

  const idx = orders.findIndex((o) => o.id === orderId);
  const order = idx >= 0 ? orders.splice(idx, 1)[0] : null;

  if (isPostgresConnected()) {
    try {
      await pool.query(
        'DELETE FROM orders WHERE order_code = $1 OR id::text = $1',
        [orderId],
      );
    } catch (e) {
      console.warn('⚠️ Lỗi xóa đơn PostgreSQL:', e.message);
    }
  }

  await releaseOrderLocks(order);

  res.json({
    success: true,
    message: `Đã xóa đơn hàng ${orderId}`,
    deletedId: orderId,
  });
});

// PATCH /bookings/:id/status (Admin cập nhật trạng thái)
router.patch('/:id/status', async (req, res) => {
  const orderId = req.params.id;
  const { status } = req.body;
  const order = orders.find((o) => o.id === orderId);
  if (order) {
    order.status = status;
    order.updatedAt = new Date().toISOString();
  }

  await updateOrderStatusInDb(orderId, status);
  if (status === 'CANCELLED') {
    await releaseOrderLocks(order);
  }

  res.json({
    success: true,
    message: `Cập nhật trạng thái thành ${status}`,
    data: order || { id: orderId, status },
  });
});

export default router;
