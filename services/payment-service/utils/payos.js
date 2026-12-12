import crypto from 'crypto';

const DEFAULT_FALLBACK_CHECKSUM = 'bambootravel_payos_test_checksum_key_2026';

export function getPayosConfig() {
  return {
    clientId: (process.env.PAYOS_CLIENT_ID || '').trim(),
    apiKey: (process.env.PAYOS_API_KEY || '').trim(),
    checksumKey: (process.env.PAYOS_CHECKSUM_KEY || '').trim(),
    apiBase: (
      process.env.PAYOS_API_BASE ||
      'https://api-merchant.payos.vn/v2/payment-requests'
    ).replace(/\/+$/, ''),
    clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').replace(
      /\/+$/,
      '',
    ),
  };
}

export function isPayosConfigured() {
  const cfg = getPayosConfig();
  return Boolean(cfg.clientId && cfg.apiKey && cfg.checksumKey);
}

/** Tạo mã đơn dạng số nguyên dương (<= 9007199254740991) theo chuẩn PayOS. */
export function generateNumericOrderCode() {
  const timePart = Date.now().toString().slice(-9);
  const randPart = String(Math.floor(100 + Math.random() * 900));
  return Number(`${timePart}${randPart}`);
}

/** Chuyển mô tả đơn hàng thành ASCII ngắn gọn <= 25 ký tự để tương thích mọi ngân hàng trên PayOS. */
export function sanitizePayosDescription(rawText, fallbackOrderId = '') {
  const base = (rawText || `Thanh toan ${fallbackOrderId}`)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (base || 'Thanh toan BambooTravel').slice(0, 25);
}

function serializeSortedData(dataObj = {}) {
  const sortedKeys = Object.keys(dataObj).sort();
  return sortedKeys
    .map((key) => {
      let value = dataObj[key];
      if (value === null || value === undefined || value === 'undefined' || value === 'null') {
        value = '';
      } else if (Array.isArray(value)) {
        value = JSON.stringify(
          value.map((item) =>
            item && typeof item === 'object' ? sortObjectKeys(item) : item,
          ),
        );
      } else if (typeof value === 'object') {
        value = JSON.stringify(sortObjectKeys(value));
      }
      return `${key}=${value}`;
    })
    .join('&');
}

function sortObjectKeys(obj) {
  return Object.keys(obj)
    .sort()
    .reduce((acc, k) => {
      acc[k] = obj[k];
      return acc;
    }, {});
}

/** Sinh chữ ký HMAC-SHA256 khi tạo link thanh toán PayOS (amount, cancelUrl, description, orderCode, returnUrl). */
export function signPayosPaymentRequest(
  { amount, cancelUrl, description, orderCode, returnUrl },
  checksumKeyOverride,
) {
  const key =
    checksumKeyOverride || getPayosConfig().checksumKey || DEFAULT_FALLBACK_CHECKSUM;
  const raw = `amount=${amount}&cancelUrl=${cancelUrl}&description=${description}&orderCode=${orderCode}&returnUrl=${returnUrl}`;
  return crypto.createHmac('sha256', key).update(raw, 'utf8').digest('hex');
}

/** Sinh chữ ký HMAC-SHA256 cho payload `data` của PayOS Webhook. */
export function signPayosWebhookData(dataObj, checksumKeyOverride) {
  const key =
    checksumKeyOverride || getPayosConfig().checksumKey || DEFAULT_FALLBACK_CHECKSUM;
  const serialized = serializeSortedData(dataObj);
  return crypto.createHmac('sha256', key).update(serialized, 'utf8').digest('hex');
}

/** Kiểm tra chữ ký HMAC-SHA256 của PayOS Webhook bằng timingSafeEqual. */
export function verifyPayosWebhookSignature(
  dataObj,
  receivedSignature,
  checksumKeyOverride,
) {
  if (!dataObj || typeof dataObj !== 'object' || !receivedSignature) {
    return false;
  }
  const expected = signPayosWebhookData(dataObj, checksumKeyOverride);
  const a = Buffer.from(String(receivedSignature).trim().toLowerCase(), 'utf8');
  const b = Buffer.from(expected.toLowerCase(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/** Chuẩn hóa danh sách items gửi PayOS sao cho tổng giá khớp chính xác với numericAmount. */
export function normalizePayosItems(items = [], numericAmount) {
  const validItems = Array.isArray(items)
    ? items
        .map((it) => {
          const quantity = Math.max(1, Math.round(Number(it?.quantity || 1)));
          const price = Math.round(Number(it?.unitPrice ?? it?.price ?? 0));
          return {
            name: String(it?.itemName || it?.name || 'Dich vu du lich').slice(0, 60),
            quantity,
            price,
          };
        })
        .filter((it) => it.price >= 1000)
    : [];

  const totalFromItems = validItems.reduce(
    (sum, it) => sum + it.price * it.quantity,
    0,
  );

  if (validItems.length > 0 && totalFromItems === numericAmount) {
    return validItems;
  }

  return [
    {
      name: validItems[0]?.name || 'Dich vu du lich BambooTravel',
      quantity: 1,
      price: numericAmount,
    },
  ];
}

/** Gọi PayOS API v2 tạo Payment Link (khi đã cấu hình đủ key trong .env). */
export async function createPayosPaymentLink({
  orderCode,
  amount,
  description,
  buyerName,
  buyerEmail,
  buyerPhone,
  items = [],
  returnUrl,
  cancelUrl,
}) {
  const cfg = getPayosConfig();
  const cleanDescription = sanitizePayosDescription(description, String(orderCode));
  const numericAmount = Math.max(1000, Math.round(Number(amount) || 0));
  const expiredAtUnix = Math.floor(Date.now() / 1000) + 15 * 60;
  const expiredAtMs = expiredAtUnix * 1000;
  const signature = signPayosPaymentRequest(
    {
      amount: numericAmount,
      cancelUrl,
      description: cleanDescription,
      orderCode,
      returnUrl,
    },
    cfg.checksumKey,
  );

  const payload = {
    orderCode,
    amount: numericAmount,
    description: cleanDescription,
    buyerName: buyerName || 'Khach hang BambooTravel',
    buyerEmail: buyerEmail || undefined,
    buyerPhone: buyerPhone || undefined,
    items: normalizePayosItems(items, numericAmount),
    cancelUrl,
    returnUrl,
    expiredAt: expiredAtUnix,
    signature,
  };

  if (!isPayosConfigured() || (process.env.NODE_ENV === 'test' && process.env.FORCE_PAYOS_LIVE !== 'true')) {
    return {
      configured: isPayosConfigured(),
      mode: 'PAYOS_SANDBOX_MOCK',
      orderCode,
      amount: numericAmount,
      description: cleanDescription,
      signature,
      checkoutUrl: null,
      qrCode: null,
      paymentLinkId: `payos_sim_${orderCode}`,
      expiredAt: expiredAtMs,
    };
  }

  const response = await fetch(cfg.apiBase, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-client-id': cfg.clientId,
      'x-api-key': cfg.apiKey,
    },
    body: JSON.stringify(payload),
  });

  const rawText = await response.text();
  let json = {};
  try {
    json = rawText ? JSON.parse(rawText) : {};
  } catch {
    throw new Error(`PayOS API HTTP ${response.status}: ${rawText.slice(0, 120)}`);
  }
  if (!response.ok || json.code !== '00' || !json.data) {
    throw new Error(
      json.desc || json.message || `PayOS API trả về lỗi HTTP ${response.status}`,
    );
  }

  return {
    configured: true,
    mode: 'PAYOS_LIVE',
    orderCode: json.data.orderCode || orderCode,
    amount: json.data.amount || numericAmount,
    description: json.data.description || cleanDescription,
    checkoutUrl: json.data.checkoutUrl,
    qrCode: json.data.qrCode || null,
    paymentLinkId: json.data.paymentLinkId || null,
    status: json.data.status || 'PENDING',
    accountNumber: json.data.accountNumber || null,
    accountName: json.data.accountName || null,
    bin: json.data.bin || null,
    expiredAt: expiredAtMs,
    signature,
  };
}

/** Truy vấn trạng thái giao dịch PayOS trực tiếp từ PayOS API v2. */
export async function getPayosPaymentStatus(orderCodeOrLinkId) {
  const cfg = getPayosConfig();
  if (!isPayosConfigured() || (process.env.NODE_ENV === 'test' && process.env.FORCE_PAYOS_LIVE !== 'true')) {
    return null;
  }

  const response = await fetch(
    `${cfg.apiBase}/${encodeURIComponent(orderCodeOrLinkId)}`,
    {
      method: 'GET',
      headers: {
        'x-client-id': cfg.clientId,
        'x-api-key': cfg.apiKey,
      },
    },
  );
  const rawText = await response.text();
  let json = {};
  try {
    json = rawText ? JSON.parse(rawText) : {};
  } catch {
    throw new Error(`PayOS HTTP ${response.status}: ${rawText.slice(0, 120)}`);
  }
  if (!response.ok || json.code !== '00' || !json.data) {
    throw new Error(
      json.desc || json.message || `Không thể truy vấn PayOS (HTTP ${response.status})`,
    );
  }
  return json.data;
}
