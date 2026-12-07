import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

export const JWT_SECRET =
  process.env.JWT_SECRET || 'bambootravel_super_secret_jwt_key_2026';
const SALT_ROUNDS = 10;

export function validateStrongPassword(password) {
  if (!password || typeof password !== 'string') {
    return { valid: false, message: 'Vui lòng cung cấp mật khẩu.' };
  }
  if (password.length < 6) {
    return { valid: false, message: 'Mật khẩu phải có độ dài tối thiểu 6 ký tự.' };
  }
  if (!/[A-Z]/.test(password)) {
    return {
      valid: false,
      message: 'Mật khẩu phải chứa ít nhất 1 chữ cái in hoa (A-Z).',
    };
  }
  if (!/[a-z]/.test(password)) {
    return {
      valid: false,
      message: 'Mật khẩu phải chứa ít nhất 1 chữ cái thường (a-z).',
    };
  }
  if (!/[0-9]/.test(password)) {
    return {
      valid: false,
      message: 'Mật khẩu phải chứa ít nhất 1 chữ số (0-9).',
    };
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return {
      valid: false,
      message: 'Mật khẩu phải chứa ít nhất 1 ký tự đặc biệt (!@#$%^&*...).',
    };
  }
  return { valid: true };
}

export async function hashPassword(plainPassword) {
  return await bcrypt.hash(plainPassword, SALT_ROUNDS);
}

/** So khớp mật khẩu (hỗ trợ cả Bcrypt hash và plain password cho tài khoản seed cũ). */
export async function comparePassword(plainPassword, storedPassword) {
  if (!plainPassword || !storedPassword) return false;
  if (storedPassword.startsWith('$2a$') || storedPassword.startsWith('$2b$')) {
    return await bcrypt.compare(plainPassword, storedPassword);
  }
  return plainPassword === storedPassword;
}

export function hashTokenSha256(token) {
  if (!token) return '';
  return crypto
    .createHash('sha256')
    .update(String(token).trim().replace(/\s+/g, ''))
    .digest('hex');
}

export function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: '24h' },
  );
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

export function sanitizeUserPayload(user, fallbackAvatar = '') {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role || 'CONSUMER',
    phone: user.phone || '',
    avatarUrl: user.avatarUrl || fallbackAvatar,
    province: user.province || '',
    district: user.district || '',
    address: user.address || '',
  };
}
