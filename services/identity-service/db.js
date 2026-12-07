import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

// Cấu hình PostgreSQL Connection Pool (Database identity_db)
export const pool = new Pool({
  host: process.env.POSTGRES_HOST || '127.0.0.1',
  port: Number(process.env.POSTGRES_PORT || 5432),
  user: process.env.POSTGRES_USER || 'postgres',
  password: process.env.POSTGRES_PASSWORD || 'password123',
  database: process.env.POSTGRES_DB || 'identity_db',
  connectionTimeoutMillis: 3000,
  idleTimeoutMillis: 10000,
});

// Dữ liệu mô phỏng / In-Memory Fallback (PostgreSQL identity_db)
export const roles = [
  { id: 1, code: 'ADMIN', name: 'Quản trị viên', description: 'Toàn quyền quản trị hệ thống' },
  { id: 2, code: 'CONSUMER', name: 'Khách hàng', description: 'Đặt tour, xem lịch trình' },
  { id: 3, code: 'PROVIDER', name: 'Nhà cung cấp', description: 'Quản lý khách sạn, nhà hàng' },
];

export const users = [
  {
    id: 'a0000000-0000-0000-0000-000000000001',
    fullName: 'Trần Quản Trị (Admin)',
    email: 'admin@dulich.vn',
    password: 'admin',
    role: 'ADMIN',
    phone: '0901112222',
    isActive: true,
    createdAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'b0000000-0000-0000-0000-000000000001',
    fullName: 'Lê Văn Đối Tác (Marriott Danang)',
    email: 'provider@danang.vn',
    password: 'provider',
    role: 'PROVIDER',
    phone: '0903334444',
    isActive: true,
    createdAt: '2026-02-15T00:00:00Z',
  },
  {
    id: 'c0000000-0000-0000-0000-000000000001',
    fullName: 'Nguyễn Văn An (Khách Hàng)',
    email: 'khachhang@gmail.com',
    password: '123',
    role: 'CONSUMER',
    phone: '0905556666',
    isActive: true,
    createdAt: '2026-03-20T00:00:00Z',
  },
];

export const passwordResets = [];
export let dbReadyPromise = Promise.resolve(false);

/** Khởi tạo kết nối PostgreSQL và đảm bảo bảng password_resets + cột Google OAuth tồn tại. */
export function initIdentityDb() {
  dbReadyPromise = pool
    .query('SELECT 1')
    .then(() => {
      console.log(
        '🐘 [Identity Service] Kết nối thành công tới PostgreSQL (identity_db)! Sẵn sàng lưu Users vào database.',
      );
      return pool.query(`
        CREATE TABLE IF NOT EXISTS password_resets (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          token_hash VARCHAR(255) NOT NULL,
          expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
          is_used BOOLEAN DEFAULT FALSE,
          failed_attempts INT DEFAULT 0,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
        ALTER TABLE password_resets ADD COLUMN IF NOT EXISTS failed_attempts INT DEFAULT 0;
        CREATE INDEX IF NOT EXISTS idx_password_resets_token_hash ON password_resets(token_hash);
        CREATE INDEX IF NOT EXISTS idx_password_resets_user_id ON password_resets(user_id);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS google_id VARCHAR(255);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS province VARCHAR(150);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS district VARCHAR(150);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS address TEXT;
        ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;
        CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id);
      `);
    })
    .then(() => {
      console.log(
        '🛡️ [Identity Service] Bảng password_resets & cấu trúc Google OAuth sẵn sàng trong identity_db.',
      );
      return true;
    })
    .catch((err) => {
      console.warn(
        `⚠️ [Identity Service] Chưa thể kết nối PostgreSQL (${err.message}). Hệ thống sẽ tự động dùng in-memory fallback.`,
      );
      return false;
    });
  return dbReadyPromise;
}

/** Gán vai trò trong bảng user_roles theo mã role (mặc định role_id = 2 cho CONSUMER). */
export async function assignUserRole(userId, roleCode = 'CONSUMER') {
  let roleId = 2;
  const roleRes = await pool.query('SELECT id FROM roles WHERE code = $1', [
    roleCode,
  ]);
  if (roleRes.rows.length > 0) {
    roleId = roleRes.rows[0].id;
  }
  await pool.query(
    `INSERT INTO user_roles (user_id, role_id, assigned_at) VALUES ($1, $2, NOW()) ON CONFLICT (user_id, role_id) DO NOTHING`,
    [userId, roleId],
  );
}
