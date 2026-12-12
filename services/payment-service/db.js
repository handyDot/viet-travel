import pg from 'pg';
import crypto from 'crypto';

const { Pool } = pg;

export const pool = new Pool({
  host: process.env.POSTGRES_HOST || '127.0.0.1',
  port: Number(process.env.POSTGRES_PORT || 5432),
  user: process.env.POSTGRES_USER || 'postgres',
  password: process.env.POSTGRES_PASSWORD || 'password123',
  database: process.env.POSTGRES_DB || 'payment_db',
  connectionTimeoutMillis: 3000,
  idleTimeoutMillis: 10000,
});

pool.on('error', (err) => {
  console.warn('[Payment Service] PostgreSQL pool idle connection error:', err.message);
});

let postgresConnected = false;
export const isPostgresConnected = () => postgresConnected;

// In-memory PostgreSQL payment_db fallback (Table: transactions)
export const transactions = [
  {
    id: 'TX-202611-001',
    orderId: 'ORD-202611-001',
    userId: 'usr_consumer_001',
    amount: 2850000,
    currency: 'VND',
    paymentMethod: 'PAYOS',
    bankCode: 'PAYOS',
    accountNumber: 'PAYOS',
    transactionRef: 'PAYOS_202611_001',
    status: 'SUCCESS',
    createdAt: '2026-11-01T10:02:00Z',
    completedAt: '2026-11-01T10:05:00Z',
  },
];

export function initPaymentDb() {
  pool
    .query('SELECT 1')
    .then(() => {
      postgresConnected = true;
      console.log(
        '[Payment Service] Kết nối thành công tới PostgreSQL (payment_db)! Sẵn sàng lưu Transactions.',
      );
    })
    .catch((err) => {
      console.warn(
        `[Payment Service] Chưa thể kết nối PostgreSQL (${err.message}). Sử dụng in-memory fallback.`,
      );
      postgresConnected = false;
    });
}

const isUuid = (val) =>
  typeof val === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    val.trim(),
  );

export const toDeterministicUuid = (rawValue, seedPrefix = 'id') => {
  if (rawValue === 'ORD-202611-001')
    return 'd0000000-0000-0000-0000-000000000001';
  if (rawValue === 'usr_consumer_001')
    return 'c0000000-0000-0000-0000-000000000001';
  if (isUuid(rawValue)) return rawValue.trim().toLowerCase();
  const seed = `${seedPrefix}:${String(rawValue || 'default').trim().toLowerCase()}`;
  const hash = crypto.createHash('md5').update(seed).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
};

export async function persistTransactionToDb(tx) {
  if (!postgresConnected) return;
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
      bank_code = EXCLUDED.bank_code,
      account_number = EXCLUDED.account_number,
      transaction_ref = COALESCE(EXCLUDED.transaction_ref, transactions.transaction_ref),
      status = EXCLUDED.status,
      gateway_response = COALESCE(EXCLUDED.gateway_response, transactions.gateway_response),
      completed_at = EXCLUDED.completed_at`,
      [
        tx.id,
        orderUuid,
        userUuid,
        Number(tx.amount) || 0,
        tx.currency || 'VND',
        tx.paymentMethod || 'PAYOS',
        tx.bankCode || 'PAYOS',
        tx.accountNumber || 'PAYOS',
        tx.transactionRef || null,
        tx.status || 'INITIATED',
        JSON.stringify({ orderCode: tx.orderId, ...(tx.gatewayResponse || {}) }),
        tx.completedAt ? new Date(tx.completedAt) : null,
      ],
    );
  } catch (e) {
    console.warn('[Payment Service] Lỗi lưu PostgreSQL transaction:', e.message);
  }
}

const TRANSACTION_SELECT_FIELDS = `
  SELECT transaction_code AS id,
         gateway_response->>'orderCode' AS "orderId",
         (gateway_response->>'payosOrderCode') AS "payosOrderCode",
         user_id::text AS "userId",
         amount::float8 AS amount,
         currency,
         payment_method AS "paymentMethod",
         bank_code AS "bankCode",
         account_number AS "accountNumber",
         transaction_ref AS "transactionRef",
         status,
         gateway_response AS "gatewayResponse",
         created_at AS "createdAt",
         completed_at AS "completedAt"
  FROM transactions
`;

function mapDbTransactionRow(row) {
  return {
    ...row,
    payosOrderCode: row.payosOrderCode ? Number(row.payosOrderCode) : null,
  };
}

export function createTransactionRecord({
  orderId,
  userId = 'usr_consumer_001',
  amount = 2850000,
  paymentMethod = 'PAYOS',
  bankCode = 'PAYOS',
  accountNumber = 'PAYOS',
  payosOrderCode = null,
  transactionRef = null,
  status = 'INITIATED',
  gatewayResponse = {},
} = {}) {
  return {
    id: `TX-${Date.now().toString().slice(-6)}${Math.floor(10 + Math.random() * 90)}`,
    orderId,
    payosOrderCode,
    userId,
    amount: Number(amount) || 0,
    currency: 'VND',
    paymentMethod,
    bankCode,
    accountNumber,
    transactionRef,
    status,
    gatewayResponse: { orderCode: orderId, ...(gatewayResponse || {}) },
    createdAt: new Date().toISOString(),
    completedAt: null,
  };
}

export async function findTransactionInDb({ orderId, payosOrderCode, transactionId }) {
  if (!postgresConnected) return null;
  try {
    const res = await pool.query(
      `${TRANSACTION_SELECT_FIELDS}
       WHERE ($1 <> '' AND gateway_response->>'orderCode' = $1)
          OR ($2 <> '' AND gateway_response->>'payosOrderCode' = $2)
          OR ($3 <> '' AND transaction_code = $3)
       ORDER BY created_at DESC
       LIMIT 1`,
      [
        orderId ? String(orderId) : '',
        payosOrderCode ? String(payosOrderCode) : '',
        transactionId ? String(transactionId) : '',
      ],
    );
    if (res.rows.length > 0) {
      return mapDbTransactionRow(res.rows[0]);
    }
  } catch (e) {
    console.warn('[Payment Service] Lỗi truy vấn PostgreSQL transaction:', e.message);
  }
  return null;
}

/**
 * Tìm giao dịch trong RAM trước, nếu chưa có thì tải từ PostgreSQL và cache vào RAM.
 */
export async function findOrLoadTransaction({ orderId, payosOrderCode, transactionId } = {}) {
  let tx = transactions.find(
    (t) =>
      (transactionId && t.id === transactionId) ||
      (payosOrderCode && Number(t.payosOrderCode) === Number(payosOrderCode)) ||
      (orderId && t.orderId === String(orderId)),
  );

  if (!tx || (postgresConnected && tx.status !== 'SUCCESS')) {
    const dbTx = await findTransactionInDb({ orderId, payosOrderCode, transactionId });
    if (dbTx) {
      const idx = transactions.findIndex((t) => t.id === dbTx.id);
      if (idx >= 0) {
        transactions[idx] = { ...transactions[idx], ...dbTx };
        tx = transactions[idx];
      } else {
        transactions.unshift(dbTx);
        tx = dbTx;
      }
    }
  }

  return tx || null;
}

/**
 * Lấy danh sách giao dịch từ PostgreSQL (khi có kết nối) hoặc fallback RAM.
 */
export async function listTransactions() {
  if (postgresConnected) {
    try {
      const res = await pool.query(
        `${TRANSACTION_SELECT_FIELDS}
         ORDER BY created_at DESC
         LIMIT 200`,
      );
      const mapped = res.rows.map(mapDbTransactionRow);
      for (const item of mapped) {
        const idx = transactions.findIndex((t) => t.id === item.id);
        if (idx >= 0) transactions[idx] = { ...transactions[idx], ...item };
        else transactions.push(item);
      }
      return mapped;
    } catch (e) {
      console.warn('[Payment Service] Lỗi tải danh sách PostgreSQL transactions:', e.message);
    }
  }
  return transactions;
}
