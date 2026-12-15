import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Đảm bảo luôn nạp .env từ thư mục gốc trước khi bất kỳ service nào đọc cấu hình
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

/**
 * Đọc biến môi trường bắt buộc theo danh sách ưu tiên (container env trước, .env service-specific sau).
 */
export function requireEnv(...keys) {
  for (const key of keys) {
    const value = process.env[key];
    if (value !== undefined && String(value).trim() !== '') {
      return String(value).trim();
    }
  }
  throw new Error(`[Config] Thiếu biến môi trường bắt buộc: ${keys.join(' / ')}`);
}

/**
 * Đọc biến môi trường tùy chọn (ví dụ *_SERVICE_URL trong môi trường Docker hoặc khóa PayOS thử nghiệm).
 */
export function getOptionalEnv(key) {
  const value = process.env[key];
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Tạo cấu hình PostgreSQL Connection Pool dùng chung cho các service (Identity, Booking, Payment).
 */
export function getPostgresPoolConfig(serviceDbEnvKey) {
  return {
    host: requireEnv('POSTGRES_HOST'),
    port: Number(requireEnv('POSTGRES_PORT')),
    user: requireEnv('POSTGRES_USER'),
    password: requireEnv('POSTGRES_PASSWORD'),
    database: requireEnv('POSTGRES_DB', serviceDbEnvKey),
    connectionTimeoutMillis: 3000,
    idleTimeoutMillis: 10000,
  };
}
