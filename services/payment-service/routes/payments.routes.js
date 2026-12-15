import express from 'express';
import { eventBus, EVENT_TYPES, getOptionalEnv } from '../../shared/index.js';
import {
  transactions,
  createTransactionRecord,
  findOrLoadTransaction,
  listTransactions,
  persistTransactionToDb,
} from '../db.js';
import {
  createPayosPaymentLink,
  generateNumericOrderCode,
  getPayosConfig,
  getPayosPaymentStatus,
  isPayosConfigured,
  verifyPayosWebhookSignature,
} from '../utils/payos.js';

const router = express.Router();

const CACHE_EXPIRY_BUFFER_MS = 60_000;
const PAYOS_DEFAULT_TTL_MS = 15 * 60_000;

async function syncBookingStatusIfRemote(orderId, status) {
  const bookingUrl = getOptionalEnv('BOOKING_SERVICE_URL').replace(/\/+$/, '');
  if (!bookingUrl || !orderId || !status) return;
  try {
    await fetch(`${bookingUrl}/bookings/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
      signal: AbortSignal.timeout(3000),
    });
  } catch (err) {
    console.warn(
      `[Payment Service] Không thể đồng bộ trực tiếp Booking Service (${orderId} -> ${status}):`,
      err.message,
    );
  }
}

async function publishPaymentSuccess(tx, { amount, transactionRef, paymentMethod } = {}) {
  eventBus.publish(
    EVENT_TYPES.PAYMENT_SUCCESS,
    {
      orderId: tx.orderId,
      transactionId: tx.id,
      amount: Number(amount ?? tx.amount ?? 0),
      transactionRef: transactionRef || tx.transactionRef || `PAID_${tx.orderId}`,
      paymentMethod: paymentMethod || tx.paymentMethod || 'PAYOS',
    },
    'PaymentService',
  );
  await syncBookingStatusIfRemote(tx.orderId, 'CONFIRMED');
}

async function publishPaymentFailed(tx, reason) {
  eventBus.publish(
    EVENT_TYPES.PAYMENT_FAILED,
    {
      orderId: tx.orderId,
      transactionId: tx.id,
      reason: reason || 'Giao dịch thanh toán không thành công',
    },
    'PaymentService',
  );
  await syncBookingStatusIfRemote(tx.orderId, 'CANCELLED');
}

async function markTransactionPaid(
  tx,
  {
    amount,
    transactionRef,
    bankCode,
    accountNumber,
    paymentMethod = 'PAYOS',
    gatewayPatch = {},
  } = {},
) {
  tx.status = 'SUCCESS';
  tx.paymentMethod = paymentMethod;
  tx.bankCode = bankCode || tx.bankCode || 'PAYOS';
  tx.accountNumber = accountNumber || tx.accountNumber || 'PAYOS';
  tx.transactionRef = transactionRef || tx.transactionRef || `PAYOS_${Date.now()}`;
  tx.completedAt = new Date().toISOString();
  if (gatewayPatch && Object.keys(gatewayPatch).length > 0) {
    tx.gatewayResponse = {
      ...(tx.gatewayResponse || {}),
      ...gatewayPatch,
    };
  }
  await persistTransactionToDb(tx);
  await publishPaymentSuccess(tx, {
    amount: amount ?? tx.amount,
    transactionRef: tx.transactionRef,
    paymentMethod: tx.paymentMethod,
  });
}

async function markTransactionFailed(tx, { reason, gatewayPatch = {} } = {}) {
  tx.status = 'FAILED';
  tx.completedAt = new Date().toISOString();
  if (gatewayPatch && Object.keys(gatewayPatch).length > 0) {
    tx.gatewayResponse = {
      ...(tx.gatewayResponse || {}),
      ...gatewayPatch,
    };
  }
  await persistTransactionToDb(tx);
  await publishPaymentFailed(tx, reason);
}

function buildAlreadyPaidResponse(orderId, tx) {
  return {
    success: true,
    alreadyPaid: true,
    payosConfigured: isPayosConfigured(),
    message: 'Đơn hàng này đã được thanh toán thành công.',
    orderId,
    data: {
      configured: isPayosConfigured(),
      mode: 'PAYOS_LIVE',
      orderCode: tx.payosOrderCode || tx.gatewayResponse?.payosOrderCode || null,
      amount: tx.amount,
      description: tx.gatewayResponse?.description || `Thanh toan ${orderId}`,
      checkoutUrl: tx.gatewayResponse?.checkoutUrl || null,
      qrCode: tx.gatewayResponse?.qrCode || null,
      paymentLinkId: tx.gatewayResponse?.paymentLinkId || null,
      status: 'PAID',
    },
  };
}

function hasValidCachedPayosLink(tx) {
  if (
    !tx ||
    tx.status !== 'INITIATED' ||
    !tx.gatewayResponse?.qrCode ||
    !tx.gatewayResponse?.checkoutUrl
  ) {
    return false;
  }
  const expiresAt = Number(tx.gatewayResponse?.expiresAt || 0);
  if (!expiresAt) return true;
  return Date.now() < expiresAt - CACHE_EXPIRY_BUFFER_MS;
}

async function createPayosLinkWithRetry(tx, orderId, baseParams, clientBase) {
  const buildUrls = (code) => ({
    returnUrl:
      baseParams.returnUrl ||
      `${clientBase}/payment/${encodeURIComponent(orderId)}?payos=return&orderCode=${code}`,
    cancelUrl:
      baseParams.cancelUrl ||
      `${clientBase}/payment/${encodeURIComponent(orderId)}?payos=cancel&orderCode=${code}`,
  });

  try {
    return await createPayosPaymentLink({
      ...baseParams,
      orderCode: tx.payosOrderCode,
      ...buildUrls(tx.payosOrderCode),
    });
  } catch (err) {
    const msgLower = String(err.message || '').toLowerCase();
    if (!msgLower.includes('tồn tại') && !msgLower.includes('exist')) {
      throw err;
    }

    const freshCode = generateNumericOrderCode();
    tx.payosOrderCode = freshCode;
    tx.gatewayResponse = {
      ...(tx.gatewayResponse || {}),
      orderCode: orderId,
      payosOrderCode: freshCode,
    };

    return await createPayosPaymentLink({
      ...baseParams,
      orderCode: freshCode,
      returnUrl: `${clientBase}/payment/${encodeURIComponent(orderId)}?payos=return&orderCode=${freshCode}`,
      cancelUrl: `${clientBase}/payment/${encodeURIComponent(orderId)}?payos=cancel&orderCode=${freshCode}`,
    });
  }
}

// 1. POST /payments/process (Xử lý thanh toán & phát sự kiện PAYMENT_SUCCESS / PAYMENT_FAILED)
router.post('/process', async (req, res) => {
  try {
    const {
      orderId,
      paymentMethod = 'PAYOS',
      simulateFailure = false,
      amount,
    } = req.body;

    let tx = await findOrLoadTransaction({ orderId });

    if (!tx) {
      tx = createTransactionRecord({
        orderId,
        amount: amount || 2850000,
        paymentMethod,
        transactionRef: `PAYOS_${Date.now()}`,
      });
      transactions.unshift(tx);
    } else if (amount && Number(amount) > 0) {
      tx.amount = Number(amount);
    }

    if (simulateFailure) {
      await markTransactionFailed(tx, {
        reason: 'Giao dịch bị huỷ, số dư không đủ hoặc hết hạn thanh toán',
      });

      return res.status(400).json({
        success: false,
        message: 'Giao dịch thanh toán không thành công. Vui lòng thử lại.',
        data: tx,
      });
    }

    await markTransactionPaid(tx, {
      amount: tx.amount,
      transactionRef: `PAYOS_${Date.now()}`,
      paymentMethod,
    });

    res.json({
      success: true,
      message: 'Thanh toán thành công! Đơn hàng của bạn đang được xác nhận.',
      data: tx,
    });
  } catch (err) {
    console.error('[Payment Service] Lỗi xử lý thanh toán:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 2. POST /payments/payos/create-link (Tạo link thanh toán & QR PayOS)
router.post('/payos/create-link', async (req, res) => {
  try {
    const {
      orderId,
      amount,
      description,
      buyerName,
      buyerEmail,
      buyerPhone,
      items,
      returnUrl,
      cancelUrl,
    } = req.body || {};

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu mã đơn hàng orderId để tạo link thanh toán PayOS',
      });
    }

    let tx = await findOrLoadTransaction({ orderId });

    if (tx && tx.status === 'SUCCESS') {
      await publishPaymentSuccess(tx, {
        amount: tx.amount || amount || 0,
        transactionRef: tx.transactionRef || `PAID_${tx.orderId}`,
        paymentMethod: tx.paymentMethod || 'PAYOS',
      });
      return res.json(buildAlreadyPaidResponse(orderId, tx));
    }

    if (!req.body?.forceNew && hasValidCachedPayosLink(tx)) {
      return res.json({
        success: true,
        cachedLink: true,
        payosConfigured: isPayosConfigured(),
        message: 'Lấy thông tin mã QR thanh toán PayOS thành công!',
        orderId,
        data: {
          configured: true,
          mode: 'PAYOS_LIVE',
          orderCode: tx.payosOrderCode || tx.gatewayResponse.payosOrderCode,
          amount: tx.amount,
          description: tx.gatewayResponse.description || `Thanh toan ${orderId}`,
          checkoutUrl: tx.gatewayResponse.checkoutUrl,
          qrCode: tx.gatewayResponse.qrCode,
          paymentLinkId: tx.gatewayResponse.paymentLinkId || null,
          accountNumber: tx.gatewayResponse.accountNumber || null,
          accountName: tx.gatewayResponse.accountName || null,
          bin: tx.gatewayResponse.bin || null,
          expiredAt: tx.gatewayResponse.expiresAt || null,
          status: 'PENDING',
        },
      });
    }

    // Nếu từng gắn payosOrderCode trước đó, kiểm tra xem khách đã thanh toán qua PayOS chưa
    if (tx?.payosOrderCode && isPayosConfigured()) {
      try {
        const existingPayos = await getPayosPaymentStatus(tx.payosOrderCode);
        if (String(existingPayos?.status || '').toUpperCase() === 'PAID') {
          await markTransactionPaid(tx, {
            amount: existingPayos.amountPaid || tx.amount,
            transactionRef:
              existingPayos.transactions?.[0]?.reference ||
              `PAYOS_${tx.payosOrderCode}`,
            paymentMethod: 'PAYOS',
            gatewayPatch: { payosInfo: existingPayos },
          });
          return res.json(buildAlreadyPaidResponse(orderId, tx));
        }
      } catch {
        // Bỏ qua nếu mã cũ hết hạn hoặc không còn tồn tại trên PayOS để cấp mã mới
      }
    }

    const payAmount = Number(amount || tx?.amount || 2850000);
    const payosOrderCode =
      !tx?.payosOrderCode || req.body?.forceNew || !hasValidCachedPayosLink(tx)
        ? generateNumericOrderCode()
        : tx.payosOrderCode;

    if (!tx) {
      tx = createTransactionRecord({
        orderId,
        amount: payAmount,
        paymentMethod: 'PAYOS',
        bankCode: 'PAYOS',
        accountNumber: 'PAYOS',
        payosOrderCode,
        transactionRef: String(payosOrderCode),
        gatewayResponse: { orderCode: orderId, payosOrderCode },
      });
      transactions.unshift(tx);
    } else {
      tx.status = 'INITIATED';
      tx.amount = payAmount;
      tx.completedAt = null;
      tx.payosOrderCode = payosOrderCode;
      tx.paymentMethod = 'PAYOS';
      tx.gatewayResponse = {
        ...(tx.gatewayResponse || {}),
        orderCode: orderId,
        payosOrderCode,
      };
    }

    const clientBase = getPayosConfig().clientUrl;
    const payosLink = await createPayosLinkWithRetry(
      tx,
      orderId,
      {
        amount: payAmount,
        description: description || `Thanh toan ${orderId}`,
        buyerName,
        buyerEmail,
        buyerPhone,
        items,
        returnUrl,
        cancelUrl,
      },
      clientBase,
    );

    tx.gatewayResponse = {
      ...(tx.gatewayResponse || {}),
      orderCode: orderId,
      payosOrderCode: tx.payosOrderCode,
      paymentLinkId: payosLink.paymentLinkId,
      checkoutUrl: payosLink.checkoutUrl,
      qrCode: payosLink.qrCode || null,
      accountNumber: payosLink.accountNumber || null,
      accountName: payosLink.accountName || null,
      bin: payosLink.bin || null,
      description: payosLink.description || null,
      expiresAt: payosLink.expiredAt || Date.now() + PAYOS_DEFAULT_TTL_MS,
    };
    await persistTransactionToDb(tx);

    return res.json({
      success: true,
      payosConfigured: isPayosConfigured(),
      message: payosLink.configured
        ? 'Tạo mã thanh toán trực tuyến thành công!'
        : 'Cổng thanh toán trực tuyến hiện chưa sẵn sàng.',
      orderId,
      data: payosLink,
    });
  } catch (err) {
    console.error('[Payment Service PayOS Create Link]:', err.message);
    return res.status(502).json({
      success: false,
      message:
        'Không thể tạo mã thanh toán trực tuyến lúc này. Vui lòng thử lại sau.',
    });
  }
});

// 3. POST /payments/payos/webhook (Nhận & xác thực chữ ký HMAC-SHA256 Webhook từ PayOS)
router.post('/payos/webhook', async (req, res) => {
  try {
    const { code, desc, success, data, signature } = req.body || {};

    if (!data || !signature) {
      return res.status(400).json({
        error: -1,
        success: false,
        message: 'Payload Webhook PayOS thiếu data hoặc signature',
      });
    }

    const isValidSig = verifyPayosWebhookSignature(data, signature);
    if (!isValidSig) {
      console.warn('[PayOS Webhook] Chữ ký HMAC-SHA256 không hợp lệ!');
      return res.status(401).json({
        error: -1,
        success: false,
        message: 'Chữ ký Webhook PayOS không hợp lệ',
      });
    }

    const numericOrderCode = Number(data.orderCode);
    const tx = await findOrLoadTransaction({
      orderId: String(data.orderCode),
      payosOrderCode: numericOrderCode,
    });

    if (!tx) {
      return res.status(200).json({
        error: 0,
        success: true,
        message: 'Webhook PayOS hợp lệ (không tìm thấy giao dịch nội bộ tương ứng).',
      });
    }

    if (tx.status === 'SUCCESS') {
      return res.status(200).json({
        error: 0,
        success: true,
        message: 'Giao dịch đã được xử lý trước đó.',
        data: tx,
      });
    }

    const statusCode = data.code !== undefined ? String(data.code) : String(code || '');
    const isPaid = statusCode === '00' && success !== false;

    const gatewayPatch = {
      orderCode: tx.orderId,
      payosOrderCode: numericOrderCode,
      webhookData: data,
    };

    if (isPaid) {
      await markTransactionPaid(tx, {
        amount: data.amount || tx.amount,
        transactionRef: data.reference || `PAYOS_${numericOrderCode}`,
        bankCode: data.counterAccountBankName || data.counterAccountBankId || 'PAYOS',
        accountNumber: data.accountNumber || tx.accountNumber || 'PAYOS',
        paymentMethod: 'PAYOS',
        gatewayPatch,
      });
    } else {
      await markTransactionFailed(tx, {
        reason: desc || data.desc || 'Giao dịch PayOS không thành công',
        gatewayPatch,
      });
    }

    return res.status(200).json({
      error: 0,
      success: true,
      message: isPaid
        ? 'Xác thực PayOS Webhook thành công!'
        : 'Ghi nhận giao dịch PayOS thất bại/hủy.',
      orderId: tx.orderId,
      transaction: tx,
    });
  } catch (err) {
    console.error('[Payment Service PayOS Webhook]:', err.message);
    return res.status(500).json({
      error: -1,
      success: false,
      message: err.message,
    });
  }
});

// 4. GET /payments/payos/verify/:orderId (Xác minh trạng thái thanh toán trực tiếp qua PayOS API v2)
router.get('/payos/verify/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    const queryOrderCode = req.query.orderCode ? Number(req.query.orderCode) : null;

    const tx = await findOrLoadTransaction({
      orderId,
      payosOrderCode: queryOrderCode,
    });

    if (!tx) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy giao dịch cho đơn hàng này',
      });
    }

    if (tx.status === 'SUCCESS') {
      return res.json({
        success: true,
        paid: true,
        payosStatus: 'PAID',
        transaction: tx,
      });
    }

    const lookupCode =
      queryOrderCode || tx.payosOrderCode || tx.gatewayResponse?.payosOrderCode;
    if (!isPayosConfigured() || !lookupCode) {
      return res.json({
        success: true,
        paid: false,
        payosConfigured: isPayosConfigured(),
        payosStatus: tx.status,
        transaction: tx,
      });
    }

    const payosInfo = await getPayosPaymentStatus(lookupCode);
    const remoteStatus = String(payosInfo?.status || '').toUpperCase();

    if (remoteStatus === 'PAID') {
      await markTransactionPaid(tx, {
        amount: payosInfo.amountPaid || tx.amount,
        transactionRef:
          payosInfo.transactions?.[0]?.reference || `PAYOS_${lookupCode}`,
        bankCode:
          payosInfo.transactions?.[0]?.counterAccountBankName ||
          payosInfo.transactions?.[0]?.counterAccountBankId ||
          tx.bankCode,
        accountNumber:
          payosInfo.transactions?.[0]?.accountNumber || tx.accountNumber,
        paymentMethod: 'PAYOS',
        gatewayPatch: {
          orderCode: tx.orderId,
          payosOrderCode: lookupCode,
          payosInfo,
        },
      });
    } else if (remoteStatus === 'CANCELLED' || remoteStatus === 'EXPIRED') {
      await markTransactionFailed(tx, {
        reason: `PayOS trạng thái ${remoteStatus}`,
        gatewayPatch: {
          orderCode: tx.orderId,
          payosOrderCode: lookupCode,
          payosInfo,
        },
      });
    }

    return res.json({
      success: true,
      paid: tx.status === 'SUCCESS',
      payosStatus: remoteStatus || tx.status,
      transaction: tx,
    });
  } catch (err) {
    console.error('[Payment Service PayOS Verify]:', err.message);
    return res.status(502).json({
      success: false,
      message: 'Không thể xác minh trạng thái thanh toán lúc này. Vui lòng thử lại sau.',
    });
  }
});

// 5. GET /payments/transactions & GET /payments (Admin)
router.get('/transactions', async (req, res) => {
  const rows = await listTransactions();
  res.json({ success: true, count: rows.length, data: rows });
});

router.get('/', async (req, res) => {
  const rows = await listTransactions();
  res.json({ success: true, count: rows.length, data: rows });
});

router.get('/:id', async (req, res) => {
  const tx = await findOrLoadTransaction({ transactionId: req.params.id });
  if (!tx) {
    return res
      .status(404)
      .json({ success: false, message: 'Không tìm thấy giao dịch' });
  }
  res.json({ success: true, data: tx });
});

/** Quét giao dịch INITIATED đã quá hạn PayOS (15 phút + 30s) để xác nhận hoặc tự động hủy hoàn chỗ. */
export async function expirePendingPayosTransactions() {
  const allTx = await listTransactions();
  const now = Date.now();
  const graceMs = 30_000;
  const maxPayosLookupsPerSweep = 5;
  let payosLookups = 0;
  const processed = [];

  for (const tx of allTx) {
    if (tx?.status !== 'INITIATED') continue;

    const explicitExpiry = Number(tx.gatewayResponse?.expiresAt || 0);
    const fallbackExpiry = tx.createdAt
      ? Date.parse(tx.createdAt) + PAYOS_DEFAULT_TTL_MS
      : 0;
    const expiresAtMs = explicitExpiry || fallbackExpiry;
    if (!Number.isFinite(expiresAtMs) || expiresAtMs <= 0 || now < expiresAtMs + graceMs) {
      continue;
    }

    try {
      if (isPayosConfigured() && tx.payosOrderCode) {
        if (payosLookups >= maxPayosLookupsPerSweep) break;
        payosLookups += 1;

        try {
          const payosInfo = await getPayosPaymentStatus(tx.payosOrderCode);
          const remoteStatus = String(payosInfo?.status || '').toUpperCase();
          if (remoteStatus === 'PAID') {
            await markTransactionPaid(tx, {
              amount: payosInfo.amountPaid || tx.amount,
              transactionRef:
                payosInfo.transactions?.[0]?.reference || `PAYOS_${tx.payosOrderCode}`,
              paymentMethod: 'PAYOS',
              gatewayPatch: { payosInfo },
            });
            processed.push({ orderId: tx.orderId, action: 'PAID' });
            continue;
          }
        } catch (lookupErr) {
          const msg = String(lookupErr.message || '').toLowerCase();
          if (msg.includes('too many') || msg.includes('429')) {
            console.warn('[Payment Sweeper] PayOS đang giới hạn tần suất (429), tạm dừng batch.');
            break;
          }
          // Link thanh toán không còn tồn tại trên PayOS và đã quá hạn -> hủy sạch giao dịch nội bộ
          if (!msg.includes('không tồn tại') && !msg.includes('not exist') && !msg.includes('404')) {
            throw lookupErr;
          }
        }
      }

      await markTransactionFailed(tx, {
        reason: 'Quá hạn thanh toán PayOS (15 phút)',
        gatewayPatch: { expiredSweepAt: new Date().toISOString() },
      });
      processed.push({ orderId: tx.orderId, action: 'EXPIRED' });
    } catch (err) {
      console.warn(
        `[Payment Sweeper] Lỗi xử lý giao dịch hết hạn (${tx.orderId}):`,
        err.message,
      );
    }
  }

  return processed;
}

export default router;
