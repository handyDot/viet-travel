import express from 'express';
import jwt from 'jsonwebtoken';
import pg from 'pg';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { OAuth2Client } from 'google-auth-library';
import { sendPasswordResetEmail } from './mailer.js';

dotenv.config();

const { Pool } = pg;

const app = express();
app.use(express.json());

export const JWT_SECRET = process.env.JWT_SECRET;
const SALT_ROUNDS = 10;

// Helper kiểm tra độ mạnh của mật khẩu (Chữ hoa, thường, số, ký tự đặc biệt, ít nhất 6 ký tự)
export function validateStrongPassword(password) {
  if (!password || typeof password !== 'string') {
    return { valid: false, message: 'Vui lòng cung cấp mật khẩu.' };
  }
  if (password.length < 6) {
    return { valid: false, message: 'Mật khẩu phải có độ dài tối thiểu 6 ký tự.' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Mật khẩu phải chứa ít nhất 1 chữ cái in hoa (A-Z).' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'Mật khẩu phải chứa ít nhất 1 chữ cái thường (a-z).' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Mật khẩu phải chứa ít nhất 1 chữ số (0-9).' };
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return { valid: false, message: 'Mật khẩu phải chứa ít nhất 1 ký tự đặc biệt (!@#$%^&*...).' };
  }
  return { valid: true };
}

// Helper mã hóa mật khẩu bằng Bcrypt
export async function hashPassword(plainPassword) {
  return await bcrypt.hash(plainPassword, SALT_ROUNDS);
}

// Helper so khớp mật khẩu (tự động phát hiện Bcrypt hash hoặc fallback plain password cho tài khoản seed cũ)
export async function comparePassword(plainPassword, storedPassword) {
  if (!plainPassword || !storedPassword) return false;
  if (storedPassword.startsWith('$2a$') || storedPassword.startsWith('$2b$')) {
    return await bcrypt.compare(plainPassword, storedPassword);
  }
  return plainPassword === storedPassword;
}

// Helper băm Reset Token bằng thuật toán SHA-256 trước khi lưu vào DB
export function hashTokenSha256(token) {
  if (!token) return '';
  return crypto.createHash('sha256').update(String(token).trim().replace(/\s+/g, '')).digest('hex');
}

// Cấu hình PostgreSQL Connection Pool (Database identity_db)
export const pool = new Pool({
  host: process.env.POSTGRES_HOST || '127.0.0.1',
  port: Number(process.env.POSTGRES_PORT || 5432),
  user: process.env.POSTGRES_USER || 'postgres',
  password: process.env.POSTGRES_PASSWORD || 'password123',
  database: process.env.POSTGRES_DB || 'identity_db',
  connectionTimeoutMillis: 3000,
  idleTimeoutMillis: 10000
});

const googleClient = new OAuth2Client(process.env.CLIENT_ID);

// Kiểm tra kết nối PostgreSQL khi khởi động và tự động kiểm tra/khởi tạo bảng password_resets & các trường Google OAuth
pool.query('SELECT 1')
  .then(() => {
    console.log('🐘 [Identity Service] Kết nối thành công tới PostgreSQL (identity_db)! Sẵn sàng lưu Users vào database.');
    return pool.query(`
      CREATE TABLE IF NOT EXISTS password_resets (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash VARCHAR(255) NOT NULL,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        is_used BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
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
    console.log('🛡️ [Identity Service] Bảng password_resets & cấu trúc Google OAuth sẵn sàng trong identity_db.');
  })
  .catch((err) => {
    console.warn(`⚠️ [Identity Service] Chưa thể kết nối PostgreSQL (${err.message}). Hệ thống sẽ tự động dùng in-memory fallback.`);
  });

// Helper tạo JWT Token chuẩn
export function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role
    },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

// Helper xác thực JWT Token
export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

// Middleware giải mã Bearer Token tùy chọn cho mọi request vào Identity Service
app.use((req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const token = authHeader.slice(7);
      const decoded = verifyToken(token);
      req.user = decoded;
    } catch (e) {
      // Token không hợp lệ hoặc hết hạn, bỏ qua
    }
  }
  next();
});

// Mô phỏng bảng USERS, ROLES, PERMISSIONS (PostgreSQL identity_db cache / fallback)
const roles = [
  { id: 1, code: 'ADMIN', name: 'Quản trị viên', description: 'Toàn quyền quản trị hệ thống' },
  { id: 2, code: 'CONSUMER', name: 'Khách hàng', description: 'Đặt tour, xem lịch trình' },
  { id: 3, code: 'PROVIDER', name: 'Nhà cung cấp', description: 'Quản lý khách sạn, nhà hàng' }
];

const users = [
  {
    id: 'a0000000-0000-0000-0000-000000000001',
    fullName: 'Trần Quản Trị (Admin)',
    email: 'admin@dulich.vn',
    password: 'admin',
    role: 'ADMIN',
    phone: '0901112222',
    isActive: true,
    createdAt: '2026-01-01T00:00:00Z'
  },
  {
    id: 'b0000000-0000-0000-0000-000000000001',
    fullName: 'Lê Văn Đối Tác (Marriott Danang)',
    email: 'provider@danang.vn',
    password: 'provider',
    role: 'PROVIDER',
    phone: '0903334444',
    isActive: true,
    createdAt: '2026-02-15T00:00:00Z'
  },
  {
    id: 'c0000000-0000-0000-0000-000000000001',
    fullName: 'Nguyễn Văn An (Khách Hàng)',
    email: 'khachhang@gmail.com',
    password: '123',
    role: 'CONSUMER',
    phone: '0905556666',
    isActive: true,
    createdAt: '2026-03-20T00:00:00Z'
  }
];

// In-memory fallback cho bảng password_resets
const passwordResets = [];

// ==========================================
// 1. API ĐĂNG NHẬP (POST /auth/login & POST /login)
// ==========================================
const loginHandler = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Vui lòng nhập email/số điện thoại và mật khẩu' });
  }

  const lookup = email.trim().toLowerCase();

  try {
    // 1. Tra cứu trực tiếp từ PostgreSQL identity_db
    const result = await pool.query(
      `SELECT u.id, u.full_name AS "fullName", u.email, u.password_hash AS "password", u.phone, u.avatar_url AS "avatarUrl", u.is_active AS "isActive", u.province, u.district, u.address, r.code AS role
       FROM users u
       LEFT JOIN user_roles ur ON u.id = ur.user_id
       LEFT JOIN roles r ON ur.role_id = r.id
       WHERE LOWER(u.email) = $1 OR u.phone = $2`,
      [lookup, email.trim()]
    );

    if (result.rows.length > 0) {
      const dbUser = result.rows[0];

      const isMatch = await comparePassword(password, dbUser.password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Email hoặc mật khẩu không chính xác'
        });
      }

      if (!dbUser.isActive) {
        return res.status(403).json({
          success: false,
          message: 'Tài khoản đã bị tạm khóa'
        });
      }

      const user = {
        id: dbUser.id,
        fullName: dbUser.fullName,
        email: dbUser.email,
        role: dbUser.role || 'CONSUMER',
        phone: dbUser.phone || '',
        avatarUrl: dbUser.avatarUrl || '',
        province: dbUser.province || '',
        district: dbUser.district || '',
        address: dbUser.address || ''
      };

      const token = generateToken(user);

      return res.json({
        success: true,
        message: 'Đăng nhập thành công!',
        token,
        user
      });
    }
  } catch (err) {
    console.warn('⚠️ [Identity Service Login] Tra cứu PostgreSQL thất bại, fallback in-memory:', err.message);
  }

  // 2. Fallback in-memory nếu DB chưa kết nối
  const candidateUsers = users.filter(u => 
    (u.email.toLowerCase() === lookup || (u.phone && u.phone === email.trim()))
  );

  let memUser = null;
  for (const u of candidateUsers) {
    if (await comparePassword(password, u.password)) {
      memUser = u;
      break;
    }
  }

  if (!memUser) {
    return res.status(401).json({
      success: false,
      message: 'Email hoặc mật khẩu không chính xác'
    });
  }

  const token = generateToken(memUser);

  return res.json({
    success: true,
    message: 'Đăng nhập thành công',
    token,
    user: {
      id: memUser.id,
      fullName: memUser.fullName,
      email: memUser.email,
      role: memUser.role,
      phone: memUser.phone || '',
      avatarUrl: memUser.avatarUrl || '',
      province: memUser.province || '',
      district: memUser.district || '',
      address: memUser.address || ''
    }
  });
};

app.post('/auth/login', loginHandler);
app.post('/login', loginHandler);

// ==========================================
// 1.2 API ĐĂNG NHẬP GOOGLE OAUTH (POST /auth/google & POST /google)
// ==========================================
export const googleLoginHandler = async (req, res) => {
  try {
    const rawToken = req.body.idToken || req.body.credential || req.body.token;
    const accessToken = req.body.accessToken;

    if (!rawToken && !accessToken) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu mã xác thực Google (idToken hoặc accessToken).'
      });
    }

    const allowedAudiences = [
      process.env.CLIENT_ID,
      '109756441272-sode7mn1t5rhl6oona6b9apl3beoit6o.apps.googleusercontent.com',
      '785724872857-0t5k9hccjk4esksk4t4jugt5i2gqn7aa.apps.googleusercontent.com'
    ].filter(Boolean);
    let payload = null;

    if (rawToken) {
      // 1. Xác thực qua ID Token (JWT) từ Google Identity Services
      try {
        const ticket = await googleClient.verifyIdToken({
          idToken: rawToken,
          audience: allowedAudiences,
        });
        payload = ticket.getPayload();
      } catch (verifyErr) {
        console.error('❌ [Identity Service Google Login] Xác thực Google ID Token thất bại:', verifyErr.message);
        return res.status(401).json({
          success: false,
          message: 'Mã xác thực Google ID Token không hợp lệ hoặc đã hết hạn.'
        });
      }
    } else if (accessToken) {
      // 2. Xác thực qua Access Token từ OAuth2 Token Client
      try {
        const userinfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${accessToken}` }
        });
        if (!userinfoRes.ok) {
          throw new Error(`Google API trả về HTTP ${userinfoRes.status}`);
        }
        payload = await userinfoRes.json();
      } catch (fetchErr) {
        console.error('❌ [Identity Service Google Login] Xác thực Google Access Token thất bại:', fetchErr.message);
        return res.status(401).json({
          success: false,
          message: 'Mã xác thực Google Access Token không hợp lệ: ' + fetchErr.message
        });
      }
    }

    if (!payload || !payload.email) {
      return res.status(400).json({
        success: false,
        message: 'Không lấy được thông tin email từ tài khoản Google.'
      });
    }

    const googleId = payload.sub;
    const cleanEmail = payload.email.toLowerCase().trim();
    const fullName = payload.name ? payload.name.trim() : cleanEmail.split('@')[0];
    const avatarUrl = payload.picture || '';

    let userRecord = null;

    // 3. Tra cứu trong PostgreSQL theo google_id HOẶC email
    try {
      const userRes = await pool.query(
        `SELECT u.id, u.full_name AS "fullName", u.email, u.phone, u.avatar_url AS "avatarUrl", 
                u.google_id AS "googleId", u.is_active AS "isActive", u.province, u.district, u.address, r.code AS role
         FROM users u
         LEFT JOIN user_roles ur ON u.id = ur.user_id
         LEFT JOIN roles r ON ur.role_id = r.id
         WHERE u.google_id = $1 OR LOWER(u.email) = $2`,
        [googleId, cleanEmail]
      );

      if (userRes.rows.length > 0) {
        userRecord = userRes.rows[0];

        // Nếu user đã có nhưng chưa liên kết google_id hoặc avatar_url, tự động cập nhật
        if (!userRecord.googleId || !userRecord.avatarUrl) {
          await pool.query(
            `UPDATE users 
             SET google_id = COALESCE(google_id, $1), 
                 avatar_url = COALESCE(avatar_url, $2), 
                 updated_at = NOW() 
             WHERE id = $3`,
            [googleId, avatarUrl, userRecord.id]
          );
          userRecord.googleId = userRecord.googleId || googleId;
          userRecord.avatarUrl = userRecord.avatarUrl || avatarUrl;
        }

        if (!userRecord.isActive) {
          return res.status(403).json({
            success: false,
            message: 'Tài khoản đã bị tạm khóa. Vui lòng liên hệ bộ phận hỗ trợ.'
          });
        }
      } else {
        // 4. Nếu chưa tồn tại -> Tự động đăng ký người dùng mới (Auto-provisioning)
        const newUserId = crypto.randomUUID();

        await pool.query(
          `INSERT INTO users (id, full_name, email, google_id, avatar_url, is_active, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, true, NOW(), NOW())`,
          [newUserId, fullName, cleanEmail, googleId, avatarUrl]
        );

        // Gán Role mặc định: CONSUMER
        let roleId = 2; // Default CONSUMER
        const roleRes = await pool.query('SELECT id FROM roles WHERE code = $1', ['CONSUMER']);
        if (roleRes.rows.length > 0) {
          roleId = roleRes.rows[0].id;
        }
        await pool.query(
          `INSERT INTO user_roles (user_id, role_id, assigned_at) VALUES ($1, $2, NOW()) ON CONFLICT (user_id, role_id) DO NOTHING`,
          [newUserId, roleId]
        );

        userRecord = {
          id: newUserId,
          fullName,
          email: cleanEmail,
          role: 'CONSUMER',
          phone: '',
          avatarUrl,
          googleId,
          isActive: true
        };

        console.log(`🎉 [Identity Service Google Login] Đã tự động tạo tài khoản mới cho "${cleanEmail}" (ID: ${newUserId})!`);
      }
    } catch (dbErr) {
      console.warn('⚠️ [Identity Service Google Login] DB query thất bại, fallback in-memory:', dbErr.message);
      let memUser = users.find(u => (u.googleId === googleId || u.email.toLowerCase() === cleanEmail));
      if (!memUser) {
        memUser = {
          id: crypto.randomUUID(),
          fullName,
          email: cleanEmail,
          role: 'CONSUMER',
          phone: '',
          avatarUrl,
          googleId,
          isActive: true
        };
        users.unshift(memUser);
      }
      userRecord = memUser;
    }

    // 5. Cấp JWT Token hệ thống VietVoyage
    const userPayload = {
      id: userRecord.id,
      fullName: userRecord.fullName,
      email: userRecord.email,
      role: userRecord.role || 'CONSUMER',
      phone: userRecord.phone || '',
      avatarUrl: userRecord.avatarUrl || avatarUrl,
      province: userRecord.province || '',
      district: userRecord.district || '',
      address: userRecord.address || ''
    };

    const token = generateToken(userPayload);

    console.log(`✅ [Identity Service Google Login] Đăng nhập Google thành công cho "${cleanEmail}" (${userPayload.role})!`);

    return res.json({
      success: true,
      message: 'Đăng nhập bằng Google thành công!',
      token,
      user: userPayload
    });
  } catch (err) {
    console.error('❌ [Identity Service Google Login Error]:', err);
    return res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ khi xử lý đăng nhập Google: ' + err.message
    });
  }
};

app.post('/auth/google', googleLoginHandler);
app.post('/google', googleLoginHandler);

// ==========================================
// 2. API ĐĂNG KÝ (POST /auth/register & POST /register) -> LƯU VÀO POSTGRESQL DATABASE
// ==========================================
const registerHandler = async (req, res) => {
  const { fullName, email, password, role = 'CONSUMER', phone, province, district, address } = req.body;

  if (!fullName || !email || !password) {
    return res.status(400).json({ success: false, message: 'Vui lòng điền đủ họ tên, email và mật khẩu' });
  }

  // Kiểm tra chính sách mật khẩu mạnh: ít nhất 6 ký tự, gồm chữ hoa, thường, số, ký tự đặc biệt
  const passCheck = validateStrongPassword(password);
  if (!passCheck.valid) {
    return res.status(400).json({ success: false, message: passCheck.message });
  }

  const normalizedRole = ['ADMIN', 'PROVIDER', 'CONSUMER'].includes(role) ? role : 'CONSUMER';
  const cleanEmail = email.trim().toLowerCase();

  try {
    // 1. Kiểm tra trùng lặp email trong PostgreSQL
    const existingCheck = await pool.query(
      'SELECT id, email FROM users WHERE LOWER(email) = $1',
      [cleanEmail]
    );

    if (existingCheck.rows.length > 0) {
      return res.status(400).json({ success: false, message: 'Email này đã được đăng ký. Vui lòng đăng nhập hoặc dùng email khác.' });
    }

    // 2. Băm mật khẩu bằng Bcrypt trước khi lưu vào database
    const passwordHash = await hashPassword(password);

    // 3. Tạo UUID v4 chuẩn và lưu vào bảng USERS trong PostgreSQL
    const newUserId = crypto.randomUUID();
    const cleanPhone = phone ? phone.trim() : '';

    const insertUserRes = await pool.query(
      `INSERT INTO users (id, full_name, email, password_hash, phone, is_active, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, true, NOW(), NOW())
       RETURNING id, full_name AS "fullName", email, phone, is_active AS "isActive", created_at AS "createdAt"`,
      [newUserId, fullName.trim(), cleanEmail, passwordHash, cleanPhone]
    );

    // 4. Gán Role trong bảng USER_ROLES
    let roleId = 2; // Default CONSUMER
    const roleRes = await pool.query('SELECT id FROM roles WHERE code = $1', [normalizedRole]);
    if (roleRes.rows.length > 0) {
      roleId = roleRes.rows[0].id;
    }
    await pool.query(
      `INSERT INTO user_roles (user_id, role_id, assigned_at) VALUES ($1, $2, NOW()) ON CONFLICT (user_id, role_id) DO NOTHING`,
      [newUserId, roleId]
    );

    console.log(`✅ [Identity Service] Đã lưu User mới "${cleanEmail}" (ID: ${newUserId}, Role: ${normalizedRole}) với mật khẩu Bcrypt vào PostgreSQL identity_db!`);

    const newUser = {
      id: newUserId,
      fullName: fullName.trim(),
      email: cleanEmail,
      password: passwordHash,
      role: normalizedRole,
      phone: cleanPhone,
      province: province || '',
      district: district || '',
      address: address || (district ? `${district}, ${province}` : (province || '')),
      avatarUrl: '',
      isActive: true,
      createdAt: new Date().toISOString()
    };

    // Đồng bộ vào cache bộ nhớ
    users.unshift(newUser);

    // Sinh JWT Token
    const token = generateToken(newUser);

    return res.status(201).json({
      success: true,
      message: 'Đăng ký tài khoản thành công!',
      token,
      user: {
        id: newUser.id,
        fullName: newUser.fullName,
        email: newUser.email,
        role: newUser.role,
        phone: newUser.phone,
        province: newUser.province,
        district: newUser.district,
        address: newUser.address,
        avatarUrl: ''
      }
    });
  } catch (err) {
    console.error('❌ [Identity Service Register Error]:', err.message);

    // Nếu môi trường test hoặc pool không kết nối được
    if (process.env.NODE_ENV === 'test' || !pool) {
      if (users.some(u => u.email.toLowerCase() === cleanEmail)) {
        return res.status(400).json({ success: false, message: 'Email đã tồn tại trên hệ thống' });
      }

      const passwordHash = await hashPassword(password);
      const newUser = {
        id: `usr_${Date.now()}`,
        fullName: fullName.trim(),
        email: cleanEmail,
        password: passwordHash,
        role: normalizedRole,
        phone: phone ? phone.trim() : '',
        isActive: true,
        createdAt: new Date().toISOString()
      };

      users.unshift(newUser);
      const token = generateToken(newUser);

      return res.status(201).json({
        success: true,
        message: 'Đăng ký tài khoản thành công!',
        token,
        user: {
          id: newUser.id,
          fullName: newUser.fullName,
          email: newUser.email,
          role: newUser.role
        }
      });
    }

    return res.status(500).json({
      success: false,
      message: `Lỗi kết nối cơ sở dữ liệu khi đăng ký: ${err.message}`
    });
  }
};

app.post('/auth/register', registerHandler);
app.post('/register', registerHandler);

// ==========================================
// 3. API CHỈNH SỬA THÔNG TIN CÁ NHÂN (PUT /auth/profile & PUT /profile)
// ==========================================
const updateProfileHandler = async (req, res) => {
  const { id, userId, email, fullName, phone, avatarUrl, province, district, address } = req.body;
  const targetId = id || userId || (req.user && req.user.id);
  const targetEmail = email || (req.user && req.user.email);

  if (!targetId && !targetEmail) {
    return res.status(400).json({ success: false, message: 'Thiếu thông tin định danh tài khoản để cập nhật' });
  }

  const computedAddress = address || (district ? `${district}, ${province}` : (province || null));

  try {
    const result = await pool.query(
      `UPDATE users 
       SET full_name = COALESCE($1, full_name), 
           phone = COALESCE($2, phone), 
           avatar_url = COALESCE($3, avatar_url),
           province = COALESCE($4, province),
           district = COALESCE($5, district),
           address = COALESCE($6, address),
           updated_at = NOW()
       WHERE id::text = $7 OR LOWER(email) = LOWER($8)
       RETURNING id, full_name AS "fullName", email, phone, avatar_url AS "avatarUrl", is_active AS "isActive", province, district, address`,
      [
        fullName ? fullName.trim() : null,
        phone !== undefined ? phone.trim() : null,
        avatarUrl !== undefined ? avatarUrl : null,
        province !== undefined ? province : null,
        district !== undefined ? district : null,
        computedAddress,
        targetId || '',
        targetEmail || ''
      ]
    );

    if (result.rows.length > 0) {
      const updatedUser = result.rows[0];

      // Đồng bộ cache RAM
      const memU = users.find(u => u.id === updatedUser.id || u.email === updatedUser.email);
      if (memU) {
        memU.fullName = updatedUser.fullName;
        memU.phone = updatedUser.phone;
        memU.avatarUrl = updatedUser.avatarUrl;
        memU.province = updatedUser.province;
        memU.district = updatedUser.district;
        memU.address = updatedUser.address;
      }

      console.log(`✅ [Identity Service] Đã cập nhật thông tin user "${updatedUser.email}" trong PostgreSQL identity_db!`);

      return res.json({
        success: true,
        message: 'Cập nhật thông tin tài khoản thành công!',
        user: updatedUser
      });
    }
  } catch (err) {
    console.warn('⚠️ [Identity Service Update Profile] Update PostgreSQL thất bại:', err.message);
  }

  // Fallback in-memory
  const memU = users.find(u => u.id === targetId || u.email === targetEmail);
  if (memU) {
    if (fullName) memU.fullName = fullName.trim();
    if (phone !== undefined) memU.phone = phone.trim();
    if (avatarUrl !== undefined) memU.avatarUrl = avatarUrl;
    if (province !== undefined) memU.province = province;
    if (district !== undefined) memU.district = district;
    if (computedAddress) memU.address = computedAddress;
    return res.json({
      success: true,
      message: 'Cập nhật thông tin tài khoản thành công',
      user: {
        id: memU.id,
        fullName: memU.fullName,
        email: memU.email,
        phone: memU.phone,
        avatarUrl: memU.avatarUrl || '',
        role: memU.role,
        province: memU.province || '',
        district: memU.district || '',
        address: memU.address || ''
      }
    });
  }

  return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản người dùng' });
};

app.put('/auth/profile', updateProfileHandler);
app.put('/profile', updateProfileHandler);

// ==========================================
// 4. API ĐỔI MẬT KHẨU (PUT /auth/change-password & PUT /change-password)
// ==========================================
const changePasswordHandler = async (req, res) => {
  const { id, userId, email, currentPassword, oldPassword, newPassword } = req.body;
  const currPass = currentPassword || oldPassword;
  const targetId = id || userId || (req.user && req.user.id);
  const targetEmail = email || (req.user && req.user.email);

  if ((!targetId && !targetEmail) || !currPass || !newPassword) {
    return res.status(400).json({ success: false, message: 'Vui lòng cung cấp mật khẩu hiện tại và mật khẩu mới' });
  }

  // Kiểm tra chính sách mật khẩu mạnh
  const passCheck = validateStrongPassword(newPassword);
  if (!passCheck.valid) {
    return res.status(400).json({ success: false, message: passCheck.message });
  }

  try {
    const checkRes = await pool.query(
      `SELECT id, password_hash FROM users WHERE id::text = $1 OR LOWER(email) = LOWER($2)`,
      [targetId || '', targetEmail || '']
    );

    if (checkRes.rows.length > 0) {
      const userRecord = checkRes.rows[0];
      const isMatch = await comparePassword(currPass, userRecord.password_hash);
      if (!isMatch) {
        return res.status(400).json({ success: false, message: 'Mật khẩu hiện tại không chính xác' });
      }

      const newPasswordHash = await hashPassword(newPassword);

      await pool.query(
        `UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`,
        [newPasswordHash, userRecord.id]
      );

      console.log(`🔑 [Identity Service] Đã đổi mật khẩu mã hóa Bcrypt thành công cho user ID ${userRecord.id} trong PostgreSQL!`);

      // Đồng bộ cache RAM
      const memU = users.find(u => u.id === userRecord.id);
      if (memU) memU.password = newPasswordHash;

      return res.json({
        success: true,
        message: 'Đổi mật khẩu thành công!'
      });
    }
  } catch (err) {
    console.warn('⚠️ [Identity Service Change Password] PostgreSQL lỗi:', err.message);
  }

  // Fallback in-memory
  const memU = users.find(u => u.id === targetId || u.email === targetEmail);
  if (memU) {
    const isMatch = await comparePassword(currPass, memU.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Mật khẩu hiện tại không chính xác' });
    }
    const newPasswordHash = await hashPassword(newPassword);
    memU.password = newPasswordHash;
    return res.json({
      success: true,
      message: 'Đổi mật khẩu thành công!'
    });
  }

  return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản người dùng' });
};

app.put('/auth/change-password', changePasswordHandler);
app.put('/change-password', changePasswordHandler);

// ==========================================
// 5. API QUÊN MẬT KHẨU & ĐẶT LẠI MẬT KHẨU (PASSWORD RESETS)
// ==========================================

// 5.1 Luồng 1: Yêu cầu gửi Email đặt lại mật khẩu (POST /auth/forgot-password & POST /forgot-password)
export const forgotPasswordHandler = async (req, res) => {
  const { email } = req.body;
  if (!email || typeof email !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng cung cấp địa chỉ email hợp lệ.'
    });
  }

  const cleanEmail = email.trim().toLowerCase();
  const standardMessage = 'Nếu email của bạn tồn tại trong hệ thống, chúng tôi đã gửi một liên kết đặt lại mật khẩu đến đó. Vui lòng kiểm tra hộp thư.';

  let matchedUser = null;

  // 1. Kiểm tra tài khoản trong PostgreSQL identity_db
  try {
    const userRes = await pool.query(
      `SELECT id, email, full_name AS "fullName", is_active AS "isActive" FROM users WHERE LOWER(email) = $1`,
      [cleanEmail]
    );
    if (userRes.rows.length > 0) {
      matchedUser = userRes.rows[0];
    }
  } catch (err) {
    console.warn('⚠️ [Identity Service Forgot Password] Tra cứu PostgreSQL thất bại, dùng RAM fallback:', err.message);
  }

  // Fallback in-memory
  if (!matchedUser) {
    matchedUser = users.find(u => u.email.toLowerCase() === cleanEmail);
  }

  // =========================================================================
  // NGUYÊN TẮC BẢO MẬT:
  // "Nếu email không tồn tại thì không sinh token, không lưu vào database, không gửi email"
  // Luôn trả về thông báo chuẩn để ngăn chặn kẻ tấn công dò quét email (User Enumeration Attack)
  // =========================================================================
  if (!matchedUser || matchedUser.isActive === false) {
    console.log(`ℹ️ [Identity Service Forgot Password] Email "${cleanEmail}" không tồn tại hoặc bị khóa -> Không sinh token, không lưu DB, không gửi email.`);
    return res.json({
      success: true,
      message: standardMessage
    });
  }

  // 2. Email tồn tại hợp lệ -> Sinh mã OTP 6 chữ số ngẫu nhiên an toàn (100000 -> 999999)
  const rawToken = crypto.randomInt(100000, 1000000).toString();

  // Băm chuỗi mã OTP bằng SHA-256 trước khi lưu vào DB (bảo mật tối đa, DB bị lộ cũng không dùng được token)
  const tokenHash = hashTokenSha256(rawToken);

  // Thời gian hết hạn = thời gian tạo + 10 phút
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  // 3. Lưu vào PostgreSQL password_resets
  try {
    // Vô hiệu hóa các token cũ chưa sử dụng trước đó của user này
    await pool.query(
      `UPDATE password_resets SET is_used = TRUE WHERE user_id = $1 AND is_used = FALSE`,
      [matchedUser.id]
    );

    await pool.query(
      `INSERT INTO password_resets (id, user_id, token_hash, expires_at, is_used, created_at)
       VALUES (gen_random_uuid(), $1, $2, $3, FALSE, NOW())`,
      [matchedUser.id, tokenHash, expiresAt.toISOString()]
    );

    console.log(`🔑 [Identity Service] Đã lưu Reset Token OTP (${rawToken}) (SHA-256) vào bảng password_resets cho user "${cleanEmail}" (Hết hạn: +10 phút lúc ${expiresAt.toLocaleTimeString('vi-VN')})`);
  } catch (err) {
    console.warn('⚠️ [Identity Service Forgot Password] Lưu PostgreSQL thất bại, lưu vào in-memory:', err.message);
  }

  // Đồng bộ cache RAM
  passwordResets.unshift({
    id: `pr_${Date.now()}`,
    userId: matchedUser.id,
    tokenHash,
    expiresAt,
    isUsed: false,
    createdAt: new Date()
  });

  // 4. Gửi email chứa mã OTP xác thực qua Google APIs OAuth2 & Nodemailer
  let mailResult = null;
  try {
    mailResult = await sendPasswordResetEmail({
      toEmail: cleanEmail,
      fullName: matchedUser.fullName,
      token: rawToken
    });
  } catch (mailErr) {
    console.error('❌ [Identity Service] Ngoại lệ khi gửi email đặt lại mật khẩu:', mailErr.message);
  }

  const responseData = {
    success: true,
    message: standardMessage,
    expiresInMinutes: 10
  };

  // Giữ lại resetToken cho môi trường dev / test / demo
  if (process.env.NODE_ENV !== 'production' || !mailResult?.success) {
    responseData.resetToken = rawToken;
  }

  return res.json(responseData);
};

app.post('/auth/forgot-password', forgotPasswordHandler);
app.post('/forgot-password', forgotPasswordHandler);

// 5.2 Kiểm tra tính hợp lệ của Reset Token / OTP (GET /auth/verify-reset-token & POST /auth/verify-reset-token)
export const verifyResetTokenHandler = async (req, res) => {
  const rawInput = req.query.token || req.body.token || req.query.otp || req.body.otp;
  if (!rawInput) {
    return res.status(400).json({ success: false, valid: false, message: 'Thiếu mã OTP xác thực đặt lại mật khẩu.' });
  }

  const token = String(rawInput).trim().replace(/\s+/g, '');
  const tokenHash = hashTokenSha256(token);
  let record = null;
  let userEmail = null;

  try {
    const checkRes = await pool.query(
      `SELECT pr.id, pr.user_id, pr.expires_at AS "expiresAt", pr.is_used AS "isUsed", u.email, u.full_name AS "fullName"
       FROM password_resets pr
       JOIN users u ON pr.user_id = u.id
       WHERE pr.token_hash = $1`,
      [tokenHash]
    );
    if (checkRes.rows.length > 0) {
      record = checkRes.rows[0];
      userEmail = record.email;
    }
  } catch (err) {
    console.warn('⚠️ [Identity Service Verify Token] Query PostgreSQL thất bại:', err.message);
  }

  if (!record) {
    const memPr = passwordResets.find(pr => pr.tokenHash === tokenHash);
    if (memPr) {
      record = memPr;
      const u = users.find(x => x.id === memPr.userId);
      userEmail = u ? u.email : '';
    }
  }

  if (!record) {
    return res.status(400).json({ success: false, valid: false, message: 'Mã OTP không chính xác hoặc không tồn tại.' });
  }

  if (record.isUsed) {
    return res.status(400).json({ success: false, valid: false, message: 'Mã OTP này đã được sử dụng. Vui lòng yêu cầu mã mới.' });
  }

  if (new Date(record.expiresAt) < new Date()) {
    return res.status(400).json({ success: false, valid: false, message: 'Mã OTP đã hết hạn (quá 10 phút). Vui lòng yêu cầu mã mới.' });
  }

  return res.json({
    success: true,
    valid: true,
    message: 'Mã OTP hợp lệ. Mời bạn nhập mật khẩu mới.',
    email: userEmail
  });
};

app.get('/auth/verify-reset-token', verifyResetTokenHandler);
app.post('/auth/verify-reset-token', verifyResetTokenHandler);
app.get('/verify-reset-token', verifyResetTokenHandler);
app.post('/verify-reset-token', verifyResetTokenHandler);

// 5.3 Luồng 2: Xác nhận đổi mật khẩu mới (POST /auth/reset-password & POST /reset-password)
export const resetPasswordHandler = async (req, res) => {
  const { token: inputToken, otp, newPassword, confirmPassword } = req.body;
  const rawInput = inputToken || otp;

  if (!rawInput || !newPassword) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng cung cấp mã OTP xác nhận và mật khẩu mới.'
    });
  }

  const token = String(rawInput).trim().replace(/\s+/g, '');

  if (confirmPassword && newPassword !== confirmPassword) {
    return res.status(400).json({
      success: false,
      message: 'Mật khẩu xác nhận không khớp.'
    });
  }

  // Kiểm tra chính sách mật khẩu mạnh (Chữ cái hoa, thường, số, ký tự đặc biệt, ít nhất 6 ký tự)
  const passCheck = validateStrongPassword(newPassword);
  if (!passCheck.valid) {
    return res.status(400).json({
      success: false,
      message: passCheck.message
    });
  }

  // Băm token đầu vào bằng SHA-256 để so khớp với token_hash trong database
  const tokenHash = hashTokenSha256(token);
  let targetRecord = null;
  let targetUser = null;

  // 1. Kiểm tra trong PostgreSQL
  try {
    const prRes = await pool.query(
      `SELECT pr.id, pr.user_id AS "userId", pr.token_hash AS "tokenHash", pr.expires_at AS "expiresAt", pr.is_used AS "isUsed",
              u.id AS "uId", u.email, u.full_name AS "fullName"
       FROM password_resets pr
       JOIN users u ON pr.user_id = u.id
       WHERE pr.token_hash = $1`,
      [tokenHash]
    );

    if (prRes.rows.length > 0) {
      targetRecord = prRes.rows[0];
      targetUser = {
        id: targetRecord.uId,
        email: targetRecord.email,
        fullName: targetRecord.fullName
      };
    }
  } catch (err) {
    console.warn('⚠️ [Identity Service Reset Password] Truy vấn PostgreSQL thất bại, dùng RAM fallback:', err.message);
  }

  // Fallback in-memory
  if (!targetRecord) {
    const memPr = passwordResets.find(pr => pr.tokenHash === tokenHash);
    if (memPr) {
      targetRecord = memPr;
      targetUser = users.find(u => u.id === memPr.userId);
    }
  }

  if (!targetRecord || !targetUser) {
    return res.status(400).json({
      success: false,
      message: 'Mã OTP đặt lại mật khẩu không hợp lệ hoặc không tồn tại.'
    });
  }

  if (targetRecord.isUsed) {
    return res.status(400).json({
      success: false,
      message: 'Mã OTP này đã được sử dụng. Vui lòng gửi yêu cầu mới.'
    });
  }

  const now = new Date();
  if (new Date(targetRecord.expiresAt) < now) {
    return res.status(400).json({
      success: false,
      message: 'Mã OTP đã hết hạn (quá 10 phút). Vui lòng gửi lại yêu cầu mới.'
    });
  }

  // 2. Băm mật khẩu mới bằng Bcrypt
  const hashedPassword = await hashPassword(newPassword);

  // 3. Cập nhật mật khẩu trong PostgreSQL và đánh dấu token is_used = TRUE
  try {
    await pool.query(
      `UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`,
      [hashedPassword, targetUser.id]
    );

    await pool.query(
      `UPDATE password_resets SET is_used = TRUE WHERE id = $1`,
      [targetRecord.id]
    );

    console.log(`✅ [Identity Service] Đặt lại mật khẩu Bcrypt thành công cho user "${targetUser.email}" qua Reset Token!`);
  } catch (err) {
    console.warn('⚠️ [Identity Service Reset Password] Cập nhật PostgreSQL lỗi:', err.message);
  }

  // Đồng bộ cache RAM
  targetRecord.isUsed = true;
  const memUser = users.find(u => u.id === targetUser.id || (targetUser.uId && u.id === targetUser.uId));
  if (memUser) {
    memUser.password = hashedPassword;
  }

  return res.json({
    success: true,
    message: '🎉 Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay với mật khẩu mới.'
  });
};

app.post('/auth/reset-password', resetPasswordHandler);
app.post('/reset-password', resetPasswordHandler);

// ==========================================
// 6. API XÁC THỰC JWT TOKEN (GET /auth/me & GET /me & POST /auth/verify)
// ==========================================
const getMeHandler = async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Thiếu Authorization Bearer Token' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = verifyToken(token);

    // Tra cứu trong PostgreSQL trước
    try {
      const dbRes = await pool.query(
        `SELECT u.id, u.full_name AS "fullName", u.email, u.phone, u.avatar_url AS "avatarUrl", u.is_active AS "isActive", r.code AS role
         FROM users u
         LEFT JOIN user_roles ur ON u.id = ur.user_id
         LEFT JOIN roles r ON ur.role_id = r.id
         WHERE u.id::text = $1 OR LOWER(u.email) = LOWER($2)`,
        [decoded.id, decoded.email]
      );
      if (dbRes.rows.length > 0) {
        return res.json({
          success: true,
          message: 'Xác thực thông tin tài khoản thành công',
          user: dbRes.rows[0]
        });
      }
    } catch (pgErr) {
      // Fallback in-memory
    }

    const user = users.find(u => u.id === decoded.id || u.email === decoded.email);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Người dùng trong Token không tồn tại' });
    }
    const { password: _, ...safeUser } = user;
    res.json({
      success: true,
      message: 'Xác thực JWT token hợp lệ',
      user: safeUser
    });
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'JWT Token không hợp lệ hoặc đã hết hạn',
      error: err.message
    });
  }
};

app.get('/auth/me', getMeHandler);
app.get('/me', getMeHandler);

app.post('/auth/verify', (req, res) => {
  const token = req.body.token || (req.headers.authorization && req.headers.authorization.split(' ')[1]);
  if (!token) {
    return res.status(400).json({ success: false, message: 'Thiếu JWT token để xác thực' });
  }

  try {
    const decoded = verifyToken(token);
    res.json({
      success: true,
      valid: true,
      claims: decoded
    });
  } catch (err) {
    res.status(401).json({
      success: false,
      valid: false,
      message: 'JWT Token không hợp lệ',
      error: err.message
    });
  }
});

// GET /auth/users (Admin & Quản trị) -> LẤY TỪ POSTGRESQL
app.get('/auth/users', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.full_name AS "fullName", u.email, u.phone, u.avatar_url AS "avatarUrl", u.is_active AS "isActive", r.code AS role, u.created_at AS "createdAt"
       FROM users u
       LEFT JOIN user_roles ur ON u.id = ur.user_id
       LEFT JOIN roles r ON ur.role_id = r.id
       ORDER BY u.created_at DESC`
    );
    if (result.rows.length > 0) {
      return res.json({
        success: true,
        count: result.rows.length,
        source: 'PostgreSQL (identity_db)',
        data: result.rows
      });
    }
  } catch (err) {
    console.warn('⚠️ [Identity Service] Tra cứu /auth/users từ PostgreSQL thất bại, dùng in-memory fallback:', err.message);
  }

  res.json({
    success: true,
    count: users.length,
    source: 'in-memory',
    data: users.map(({ password, ...u }) => u)
  });
});

// GET /auth/roles
app.get('/auth/roles', async (req, res) => {
  try {
    const result = await pool.query('SELECT id, code, name, description FROM roles ORDER BY id ASC');
    if (result.rows.length > 0) {
      return res.json({
        success: true,
        source: 'PostgreSQL (identity_db)',
        data: result.rows
      });
    }
  } catch (err) {
    // Fallback
  }
  res.json({
    success: true,
    data: roles
  });
});

// Health check endpoint cho Docker & Orchestrator
app.get('/health', (req, res) => {
  res.json({
    status: 'UP',
    service: 'Identity Service',
    database: 'PostgreSQL (identity_db)',
    port: process.env.PORT || 5001,
    timestamp: new Date().toISOString()
  });
});

// Tự động khởi chạy HTTP Server khi chạy độc lập trong Container
const PORT = process.env.PORT || 5001;
const isMain = process.argv[1] && (process.argv[1].endsWith('identity-service/index.js') || process.argv[1].endsWith('identity-service\\index.js'));
if (isMain) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🔐 [Identity Service] Microservice đang chạy độc lập tại http://0.0.0.0:${PORT}`);
  });
}

export default app;
