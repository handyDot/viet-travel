import express from 'express';
import crypto from 'crypto';
import pg from 'pg';
import { eventBus } from '../shared/eventBus.js';
import { EVENT_TYPES } from '../shared/events.js';

const { Pool } = pg;

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// =========================================================================
// 🐘 KẾT NỐI POSTGRESQL (payment_db: transactions)
// =========================================================================
const pool = new Pool({
  host: process.env.POSTGRES_HOST || '127.0.0.1',
  port: Number(process.env.POSTGRES_PORT || 5432),
  user: process.env.POSTGRES_USER || 'postgres',
  password: process.env.POSTGRES_PASSWORD || 'password123',
  database: process.env.POSTGRES_DB || 'payment_db',
  connectionTimeoutMillis: 3000,
  idleTimeoutMillis: 10000
});

let isPostgresConnected = false;
pool.query('SELECT 1')
  .then(() => {
    isPostgresConnected = true;
    console.log('🐘 [Payment Service] Kết nối thành công tới PostgreSQL (payment_db)! Sẵn sàng lưu Transactions.');
  })
  .catch((err) => {
    console.warn(`⚠️ [Payment Service] Chưa thể kết nối PostgreSQL (${err.message}). Sử dụng in-memory fallback.`);
    isPostgresConnected = false;
  });

// In-memory PostgreSQL payment_db fallback (Table: transactions)
const transactions = [
  {
    id: 'TX-202611-001',
    orderId: 'ORD-202611-001',
    userId: 'usr_consumer_001',
    amount: 2850000,
    currency: 'VND',
    paymentMethod: 'VIETQR',
    bankCode: 'MB_BANK',
    accountNumber: '090123456789',
    transactionRef: 'FT2631099238',
    status: 'SUCCESS',
    createdAt: '2026-11-01T10:02:00Z',
    completedAt: '2026-11-01T10:05:00Z'
  }
];

// Cấu hình VNPay Sandbox
const VNPAY_CONFIG = {
  vnp_TmnCode: process.env.VNPAY_TMN_CODE || 'VIETVOYAGE26',
  vnp_HashSecret: process.env.VNPAY_HASH_SECRET || 'SECRET_KEY_VNPAY_SANDBOX_2026',
  vnp_Url: 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
  vnp_ReturnUrl: process.env.VNPAY_RETURN_URL || 'http://localhost:5000/api/v1/payments/vnpay/return'
};

const isUuid = (val) =>
  typeof val === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim());

const toDeterministicUuid = (rawValue, seedPrefix = 'id') => {
  if (rawValue === 'ORD-202611-001') return 'd0000000-0000-0000-0000-000000000001';
  if (rawValue === 'usr_consumer_001') return 'c0000000-0000-0000-0000-000000000001';
  if (isUuid(rawValue)) return rawValue.trim().toLowerCase();
  const seed = `${seedPrefix}:${String(rawValue || 'default').trim().toLowerCase()}`;
  const hash = crypto.createHash('md5').update(seed).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
};

const persistTransactionToDb = async (tx) => {
  if (!isPostgresConnected) return;
  try {
    const orderUuid = toDeterministicUuid(tx.orderId, 'order');
    const userUuid = toDeterministicUuid(tx.userId, 'user');
    await pool.query(
      `INSERT INTO transactions
         (transaction_code, order_id, user_id, amount, currency, payment_method, bank_code, account_number, transaction_ref, status, gateway_response, completed_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12)
       ON CONFLICT (transaction_code) DO UPDATE SET
         amount = EXCLUDED.amount,
         payment_method = EXCLUDED.payment_method,
         transaction_ref = COALESCE(EXCLUDED.transaction_ref, transactions.transaction_ref),
         status = EXCLUDED.status,
         gateway_response = COALESCE(EXCLUDED.gateway_response, transactions.gateway_response),
         completed_at = COALESCE(EXCLUDED.completed_at, transactions.completed_at)`,
      [
        tx.id,
        orderUuid,
        userUuid,
        Number(tx.amount) || 0,
        tx.currency || 'VND',
        tx.paymentMethod || 'VIETQR',
        tx.bankCode || 'MB_BANK',
        tx.accountNumber || '090123456789',
        tx.transactionRef || null,
        tx.status || 'INITIATED',
        JSON.stringify({ orderCode: tx.orderId, ...(tx.gatewayResponse || {}) }),
        tx.completedAt ? new Date(tx.completedAt) : null
      ]
    );
  } catch (e) {
    console.warn('⚠️ Lỗi lưu PostgreSQL transaction:', e.message);
  }
};

// =========================================================================
// 📡 LẮNG NGHE SỰ KIỆN ORDER_CREATED TỪ BOOKING SERVICE (Redis Pub/Sub)
// =========================================================================
eventBus.subscribe(
  EVENT_TYPES.ORDER_CREATED,
  async (data) => {
    console.log(`\n💳 [Payment Service] Nhận sự kiện ORDER_CREATED cho Order: ${data.orderId}`);
    let existingTx = transactions.find(t => t.orderId === data.orderId);
    if (!existingTx) {
      const newTx = {
        id: `TX-${Date.now().toString().slice(-6)}`,
        orderId: data.orderId,
        userId: data.userId || 'usr_consumer_001',
        amount: data.totalAmount || 2850000,
        currency: 'VND',
        paymentMethod: 'VIETQR',
        bankCode: 'MB_BANK',
        accountNumber: '090123456789',
        transactionRef: null,
        status: 'INITIATED',
        createdAt: new Date().toISOString(),
        completedAt: null
      };
      transactions.unshift(newTx);
      console.log(`📝 [Payment Service] Đã tạo bản ghi Transaction ${newTx.id} (Trạng thái: INITIATED)`);
      await persistTransactionToDb(newTx);
    }
  },
  'PaymentService'
);

// =========================================================================
// 💳 1. GET /payments/intent/:orderId (VietQR Napas Cổng Thanh Toán)
// =========================================================================
app.get('/payments/intent/:orderId', (req, res) => {
  const { orderId } = req.params;
  const tx = transactions.find(t => t.orderId === orderId);
  const queryAmount = Number(req.query.amount);

  const amount = tx
    ? tx.amount
    : (Number.isFinite(queryAmount) && queryAmount > 0 ? queryAmount : 2850000);
  const bankCode = 'MB'; // Ngân hàng Quân Đội
  const accountNo = '090123456789';
  const accountName = 'CONG TY CP DU LICH VIETVOYAGE';
  const memo = `THANH TOAN ${orderId}`;

  // Sinh link ảnh VietQR chuẩn Napas 24/7
  const qrUrl = `https://img.vietqr.io/image/${bankCode}-${accountNo}-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(memo)}&accountName=${encodeURIComponent(accountName)}`;

  res.json({
    success: true,
    data: {
      orderId,
      amount,
      bankCode,
      bankName: 'Ngân hàng Quân Đội (MB Bank)',
      accountNo,
      accountName,
      memo,
      qrUrl,
      transactionStatus: tx ? tx.status : 'INITIATED'
    }
  });
});

// =========================================================================
// 🚀 2. POST /payments/process (Giả lập Webhook / Thanh toán Thành công hoặc Thất bại)
// Phát tán Event PAYMENT_SUCCESS hoặc PAYMENT_FAILED qua Redis Pub/Sub
// =========================================================================
app.post('/payments/process', async (req, res) => {
  try {
    const { orderId, paymentMethod = 'VIETQR', simulateFailure = false, amount } = req.body;

    let tx = transactions.find(t => t.orderId === orderId);
    if (!tx) {
      tx = {
        id: `TX-${Date.now().toString().slice(-6)}`,
        orderId,
        userId: 'usr_consumer_001',
        amount: amount || 2850000,
        currency: 'VND',
        paymentMethod,
        bankCode: 'MB_BANK',
        accountNumber: '090123456789',
        transactionRef: `FT${Date.now()}`,
        status: 'INITIATED',
        createdAt: new Date().toISOString(),
        completedAt: null
      };
      transactions.unshift(tx);
    }

    // TRƯỜNG HỢP 1: THANH TOÁN THẤT BẠI
    if (simulateFailure) {
      tx.status = 'FAILED';
      tx.completedAt = new Date().toISOString();

      await persistTransactionToDb(tx);

      // 📢 PHÁT TÁN EVENT PAYMENT_FAILED ĐẾN REDIS PUB/SUB
      eventBus.publish(
        EVENT_TYPES.PAYMENT_FAILED,
        {
          orderId,
          transactionId: tx.id,
          reason: 'Giao dịch bị huỷ, số dư không đủ hoặc hết hạn thanh toán'
        },
        'PaymentService'
      );

      return res.status(400).json({
        success: false,
        message: 'Giao dịch thanh toán thất bại! Sự kiện PAYMENT_FAILED đã được phát tán.',
        data: tx
      });
    }

    // TRƯỜNG HỢP 2: THANH TOÁN THÀNH CÔNG
    tx.status = 'SUCCESS';
    tx.paymentMethod = paymentMethod;
    tx.transactionRef = `FT${Date.now()}`;
    tx.completedAt = new Date().toISOString();

    await persistTransactionToDb(tx);

    // 📢 PHÁT TÁN EVENT PAYMENT_SUCCESS ĐẾN REDIS PUB/SUB
    eventBus.publish(
      EVENT_TYPES.PAYMENT_SUCCESS,
      {
        orderId,
        transactionId: tx.id,
        amount: tx.amount,
        transactionRef: tx.transactionRef,
        paymentMethod: tx.paymentMethod
      },
      'PaymentService'
    );

    res.json({
      success: true,
      message: 'Thanh toán thành công! Sự kiện PAYMENT_SUCCESS đã được phát tán đến Redis Pub/Sub.',
      data: tx
    });
  } catch (err) {
    console.error('❌ [Payment Service] Lỗi xử lý thanh toán:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// =========================================================================
// 🌐 3. TÍCH HỢP VNPAY SANDBOX (Tạo URL & Xử lý Callback IPN)
// =========================================================================

// POST /payments/vnpay/create-url (Tạo URL chuyển hướng sang VNPay Sandbox)
app.post('/payments/vnpay/create-url', (req, res) => {
  const { orderId, amount = 2850000, bankCode = 'NCB', orderDescription } = req.body;
  const ipAddr = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';

  const date = new Date();
  const createDate = date.getFullYear().toString() +
    String(date.getMonth() + 1).padStart(2, '0') +
    String(date.getDate()).padStart(2, '0') +
    String(date.getHours()).padStart(2, '0') +
    String(date.getMinutes()).padStart(2, '0') +
    String(date.getSeconds()).padStart(2, '0');

  let vnp_Params = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: VNPAY_CONFIG.vnp_TmnCode,
    vnp_Locale: 'vn',
    vnp_CurrCode: 'VND',
    vnp_TxnRef: orderId,
    vnp_OrderInfo: orderDescription || `Thanh toan don hang ${orderId}`,
    vnp_OrderType: 'other',
    vnp_Amount: amount * 100, // VNPay quy định nhân 100
    vnp_ReturnUrl: VNPAY_CONFIG.vnp_ReturnUrl,
    vnp_IpAddr: ipAddr,
    vnp_CreateDate: createDate
  };

  if (bankCode) {
    vnp_Params['vnp_BankCode'] = bankCode;
  }

  // Sắp xếp tham số theo alphabet và tạo chuỗi hash HMAC-SHA512
  const sortedParams = Object.keys(vnp_Params)
    .sort()
    .reduce((result, key) => {
      result[key] = vnp_Params[key];
      return result;
    }, {});

  const signData = new URLSearchParams(sortedParams).toString();
  const hmac = crypto.createHmac('sha512', VNPAY_CONFIG.vnp_HashSecret);
  const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

  const paymentUrl = `${VNPAY_CONFIG.vnp_Url}?${signData}&vnp_SecureHash=${signed}`;

  res.json({
    success: true,
    message: 'Tạo URL thanh toán VNPay Sandbox thành công!',
    paymentUrl,
    orderId
  });
});

// GET /payments/vnpay/return (Xử lý callback trả về từ VNPay Sandbox)
app.get('/payments/vnpay/return', async (req, res) => {
  const vnp_Params = req.query;
  const orderId = vnp_Params['vnp_TxnRef'];
  const responseCode = vnp_Params['vnp_ResponseCode'];
  const transactionNo = vnp_Params['vnp_TransactionNo'];
  const amount = Number(vnp_Params['vnp_Amount'] || 0) / 100;

  // '00' đại diện cho giao dịch thành công trong chuẩn VNPay
  const isSuccess = responseCode === '00';

  let tx = transactions.find(t => t.orderId === orderId);
  if (!tx) {
    tx = {
      id: `TX-${Date.now().toString().slice(-6)}`,
      orderId,
      userId: 'usr_consumer_001',
      amount,
      currency: 'VND',
      paymentMethod: 'VNPAY_SANDBOX',
      bankCode: vnp_Params['vnp_BankCode'] || 'NCB',
      accountNumber: 'VNPAY',
      transactionRef: transactionNo || `VNP_${Date.now()}`,
      status: isSuccess ? 'SUCCESS' : 'FAILED',
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString()
    };
    transactions.unshift(tx);
  } else {
    tx.status = isSuccess ? 'SUCCESS' : 'FAILED';
    tx.transactionRef = transactionNo || `VNP_${Date.now()}`;
    tx.completedAt = new Date().toISOString();
  }

  await persistTransactionToDb(tx);

  // PHÁT TÁN EVENT QUA REDIS PUB/SUB
  if (isSuccess) {
    eventBus.publish(
      EVENT_TYPES.PAYMENT_SUCCESS,
      {
        orderId,
        transactionId: tx.id,
        amount,
        transactionRef: tx.transactionRef,
        paymentMethod: 'VNPAY'
      },
      'PaymentService'
    );
  } else {
    eventBus.publish(
      EVENT_TYPES.PAYMENT_FAILED,
      {
        orderId,
        transactionId: tx.id,
        reason: `Mã lỗi VNPay: ${responseCode}`
      },
      'PaymentService'
    );
  }

  res.json({
    success: isSuccess,
    message: isSuccess ? 'Giao dịch VNPay thành công!' : 'Giao dịch VNPay không thành công hoặc bị hủy!',
    orderId,
    vnpayResponseCode: responseCode,
    transaction: tx
  });
});

// GET /payments/transactions (Alias for Admin Portal)
app.get('/payments/transactions', (req, res) => {
  res.json({ success: true, count: transactions.length, data: transactions });
});

// GET /payments
app.get('/payments', (req, res) => {
  res.json({ success: true, count: transactions.length, data: transactions });
});

// GET /payments/:id
app.get('/payments/:id', (req, res) => {
  const tx = transactions.find(t => t.id === req.params.id);
  if (!tx) return res.status(404).json({ success: false, message: 'Không tìm thấy giao dịch' });
  res.json({ success: true, data: tx });
});

// Health check endpoint cho Docker & Orchestrator
app.get('/health', (req, res) => {
  res.json({
    status: 'UP',
    service: 'Payment Service',
    database: 'PostgreSQL (payment_db)',
    eventPublisher: 'Redis Pub/Sub (PAYMENT_SUCCESS / PAYMENT_FAILED)',
    integrations: ['VietQR Napas', 'VNPay Sandbox'],
    port: process.env.PORT || 5005,
    timestamp: new Date().toISOString()
  });
});

// Tự động khởi chạy HTTP Server khi chạy độc lập trong Container
const PORT = process.env.PORT || 5005;
const isMain = process.argv[1] && (process.argv[1].endsWith('payment-service/index.js') || process.argv[1].endsWith('payment-service\\index.js'));
if (isMain) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`💳 [Payment Service] Microservice đang chạy độc lập tại http://0.0.0.0:${PORT}`);
  });
}

export default app;
