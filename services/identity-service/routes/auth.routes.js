import express from 'express';
import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import { pool, users, assignUserRole, dbReadyPromise } from '../db.js';
import {
  validateStrongPassword,
  hashPassword,
  comparePassword,
  generateToken,
  sanitizeUserPayload,
} from '../utils/security.js';

const router = express.Router();
const googleClient = new OAuth2Client(process.env.CLIENT_ID);

const GOOGLE_AUDIENCES = [
  process.env.CLIENT_ID,
  '109756441272-sode7mn1t5rhl6oona6b9apl3beoit6o.apps.googleusercontent.com',
  '785724872857-0t5k9hccjk4esksk4t4jugt5i2gqn7aa.apps.googleusercontent.com',
].filter(Boolean);

// 1. Đăng nhập Email / SĐT + Mật khẩu
export const loginHandler = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng nhập email/số điện thoại và mật khẩu',
    });
  }

  const lookup = email.trim().toLowerCase();
  let dbQueried = false;

  try {
    const result = await pool.query(
      `SELECT u.id, u.full_name AS "fullName", u.email, u.password_hash AS "password", u.phone, u.avatar_url AS "avatarUrl", u.is_active AS "isActive", u.province, u.district, u.address, r.code AS role
       FROM users u
       LEFT JOIN user_roles ur ON u.id = ur.user_id
       LEFT JOIN roles r ON ur.role_id = r.id
       WHERE LOWER(u.email) = $1 OR u.phone = $2`,
      [lookup, email.trim()],
    );
    dbQueried = true;

    if (result.rows.length > 0) {
      const dbUser = result.rows[0];
      const isMatch = await comparePassword(password, dbUser.password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Email hoặc mật khẩu không chính xác',
        });
      }

      if (!dbUser.isActive) {
        return res
          .status(403)
          .json({ success: false, message: 'Tài khoản đã bị tạm khóa' });
      }

      const user = sanitizeUserPayload(dbUser);
      return res.json({
        success: true,
        message: 'Đăng nhập thành công!',
        token: generateToken(user),
        user,
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Email hoặc mật khẩu không chính xác',
    });
  } catch (err) {
    console.warn(
      '⚠️ [Identity Service Login] Tra cứu PostgreSQL thất bại, fallback in-memory:',
      err.message,
    );
  }

  // Fallback in-memory chỉ chạy khi PostgreSQL không khả dụng
  const candidates = !dbQueried
    ? users.filter(
        (u) =>
          u.email.toLowerCase() === lookup ||
          (u.phone && u.phone === email.trim()),
      )
    : [];

  let memUser = null;
  for (const u of candidates) {
    if (await comparePassword(password, u.password)) {
      memUser = u;
      break;
    }
  }

  if (!memUser) {
    return res.status(401).json({
      success: false,
      message: 'Email hoặc mật khẩu không chính xác',
    });
  }

  return res.json({
    success: true,
    message: 'Đăng nhập thành công',
    token: generateToken(memUser),
    user: sanitizeUserPayload(memUser),
  });
};

// 2. Đăng nhập Google OAuth
export const googleLoginHandler = async (req, res) => {
  try {
    const rawToken = req.body.idToken || req.body.credential || req.body.token;
    const accessToken = req.body.accessToken;

    if (!rawToken && !accessToken) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu mã xác thực Google (idToken hoặc accessToken).',
      });
    }

    let payload = null;
    if (rawToken) {
      try {
        const ticket = await googleClient.verifyIdToken({
          idToken: rawToken,
          audience: GOOGLE_AUDIENCES,
        });
        payload = ticket.getPayload();
      } catch (verifyErr) {
        console.error(
          '❌ [Identity Service Google Login] Xác thực Google ID Token thất bại:',
          verifyErr.message,
        );
        return res.status(401).json({
          success: false,
          message:
            'Mã xác thực Google ID Token không hợp lệ hoặc đã hết hạn.',
        });
      }
    } else if (accessToken) {
      try {
        const tokenInfoRes = await fetch(
          `https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=${encodeURIComponent(accessToken)}`,
        );
        if (!tokenInfoRes.ok) {
          throw new Error(`Google tokeninfo trả về HTTP ${tokenInfoRes.status}`);
        }
        const tokenInfo = await tokenInfoRes.json();
        const tokenAud = tokenInfo.aud || tokenInfo.azp;
        if (
          GOOGLE_AUDIENCES.length > 0 &&
          tokenAud &&
          !GOOGLE_AUDIENCES.includes(tokenAud)
        ) {
          throw new Error('Access token không thuộc ứng dụng BambooTravel');
        }

        const userinfoRes = await fetch(
          'https://www.googleapis.com/oauth2/v3/userinfo',
          { headers: { Authorization: `Bearer ${accessToken}` } },
        );
        if (!userinfoRes.ok) {
          throw new Error(`Google API trả về HTTP ${userinfoRes.status}`);
        }
        payload = await userinfoRes.json();
        if (payload.email_verified === undefined && tokenInfo.email_verified !== undefined) {
          payload.email_verified = tokenInfo.email_verified === 'true' || tokenInfo.email_verified === true;
        }
      } catch (fetchErr) {
        console.error(
          '❌ [Identity Service Google Login] Xác thực Google Access Token thất bại:',
          fetchErr.message,
        );
        return res.status(401).json({
          success: false,
          message:
            'Mã xác thực Google Access Token không hợp lệ: ' + fetchErr.message,
        });
      }
    }

    if (!payload || !payload.email) {
      return res.status(400).json({
        success: false,
        message: 'Không lấy được thông tin email từ tài khoản Google.',
      });
    }

    if (payload.email_verified === false || payload.email_verified === 'false') {
      return res.status(401).json({
        success: false,
        message: 'Tài khoản Google chưa xác minh địa chỉ email.',
      });
    }

    await dbReadyPromise;
    const googleId = payload.sub;
    const cleanEmail = payload.email.toLowerCase().trim();
    const fullName = payload.name
      ? payload.name.trim()
      : cleanEmail.split('@')[0];
    const avatarUrl = payload.picture || '';
    let userRecord = null;
    let dbHandled = false;

    try {
      const userRes = await pool.query(
        `SELECT u.id, u.full_name AS "fullName", u.email, u.phone, u.avatar_url AS "avatarUrl", 
                u.google_id AS "googleId", u.is_active AS "isActive", u.province, u.district, u.address, r.code AS role
         FROM users u
         LEFT JOIN user_roles ur ON u.id = ur.user_id
         LEFT JOIN roles r ON ur.role_id = r.id
         WHERE u.google_id = $1 OR LOWER(u.email) = $2`,
        [googleId, cleanEmail],
      );

      if (userRes.rows.length > 0) {
        userRecord = userRes.rows[0];
        if (!userRecord.googleId || !userRecord.avatarUrl) {
          await pool.query(
            `UPDATE users 
             SET google_id = COALESCE(google_id, $1), 
                 avatar_url = COALESCE(avatar_url, $2), 
                 updated_at = NOW() 
             WHERE id = $3`,
            [googleId, avatarUrl, userRecord.id],
          );
          userRecord.googleId = userRecord.googleId || googleId;
          userRecord.avatarUrl = userRecord.avatarUrl || avatarUrl;
        }
        if (!userRecord.isActive) {
          return res.status(403).json({
            success: false,
            message:
              'Tài khoản đã bị tạm khóa. Vui lòng liên hệ bộ phận hỗ trợ.',
          });
        }
      } else {
        const newUserId = crypto.randomUUID();
        await pool.query(
          `INSERT INTO users (id, full_name, email, google_id, avatar_url, is_active, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, true, NOW(), NOW())`,
          [newUserId, fullName, cleanEmail, googleId, avatarUrl],
        );
        await assignUserRole(newUserId, 'CONSUMER');
        userRecord = {
          id: newUserId,
          fullName,
          email: cleanEmail,
          role: 'CONSUMER',
          phone: '',
          avatarUrl,
          googleId,
          isActive: true,
        };
        console.log(
          `🎉 [Identity Service Google Login] Đã tự động tạo tài khoản mới cho "${cleanEmail}" (ID: ${newUserId})!`,
        );
      }
      dbHandled = true;
    } catch (dbErr) {
      console.warn(
        '⚠️ [Identity Service Google Login] DB query thất bại, fallback in-memory:',
        dbErr.message,
      );
      if (!dbHandled) {
        let memUser = users.find(
          (u) => u.googleId === googleId || u.email.toLowerCase() === cleanEmail,
        );
        if (!memUser) {
          memUser = {
            id: crypto.randomUUID(),
            fullName,
            email: cleanEmail,
            role: 'CONSUMER',
            phone: '',
            avatarUrl,
            googleId,
            isActive: true,
          };
          users.unshift(memUser);
        }
        userRecord = memUser;
      }
    }

    const userPayload = sanitizeUserPayload(userRecord, avatarUrl);
    const token = generateToken(userPayload);
    console.log(
      `✅ [Identity Service Google Login] Đăng nhập Google thành công cho "${cleanEmail}" (${userPayload.role})!`,
    );

    return res.json({
      success: true,
      message: 'Đăng nhập bằng Google thành công!',
      token,
      user: userPayload,
    });
  } catch (err) {
    console.error('❌ [Identity Service Google Login Error]:', err);
    return res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ khi xử lý đăng nhập Google: ' + err.message,
    });
  }
};

// 3. Đăng ký tài khoản mới (Luôn gán quyền CONSUMER, lưu đủ địa chỉ vào DB)
export const registerHandler = async (req, res) => {
  await dbReadyPromise;
  const {
    fullName,
    email,
    password,
    phone,
    province,
    district,
    address,
  } = req.body;

  if (!fullName || !email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng điền đủ họ tên, email và mật khẩu',
    });
  }

  const passCheck = validateStrongPassword(password);
  if (!passCheck.valid) {
    return res.status(400).json({ success: false, message: passCheck.message });
  }

  // Chống leo thang đặc quyền: đăng ký công khai luôn có vai trò CONSUMER
  const normalizedRole = 'CONSUMER';
  const cleanEmail = email.trim().toLowerCase();
  const cleanPhone = phone ? String(phone).trim() : '';
  const cleanProvince = province ? String(province).trim() : '';
  const cleanDistrict = district ? String(district).trim() : '';
  const cleanAddress = address
    ? String(address).trim()
    : cleanDistrict && cleanProvince
      ? `${cleanDistrict}, ${cleanProvince}`
      : cleanDistrict || cleanProvince || '';

  try {
    const existingCheck = await pool.query(
      'SELECT id, email FROM users WHERE LOWER(email) = $1',
      [cleanEmail],
    );
    if (existingCheck.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message:
          'Email này đã được đăng ký. Vui lòng đăng nhập hoặc dùng email khác.',
      });
    }

    const passwordHash = await hashPassword(password);
    const newUserId = crypto.randomUUID();

    await pool.query(
      `INSERT INTO users (id, full_name, email, password_hash, phone, province, district, address, is_active, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true, NOW(), NOW())
       RETURNING id, full_name AS "fullName", email, phone, province, district, address, is_active AS "isActive", created_at AS "createdAt"`,
      [
        newUserId,
        fullName.trim(),
        cleanEmail,
        passwordHash,
        cleanPhone,
        cleanProvince,
        cleanDistrict,
        cleanAddress,
      ],
    );
    await assignUserRole(newUserId, normalizedRole);

    console.log(
      `✅ [Identity Service] Đã lưu User mới "${cleanEmail}" (ID: ${newUserId}, Role: ${normalizedRole}) với mật khẩu Bcrypt vào PostgreSQL identity_db!`,
    );

    const newUser = {
      id: newUserId,
      fullName: fullName.trim(),
      email: cleanEmail,
      password: passwordHash,
      role: normalizedRole,
      phone: cleanPhone,
      province: cleanProvince,
      district: cleanDistrict,
      address: cleanAddress,
      avatarUrl: '',
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    users.unshift(newUser);

    return res.status(201).json({
      success: true,
      message: 'Đăng ký tài khoản thành công!',
      token: generateToken(newUser),
      user: sanitizeUserPayload(newUser),
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({
        success: false,
        message:
          'Email này đã được đăng ký. Vui lòng đăng nhập hoặc dùng email khác.',
      });
    }
    console.error('❌ [Identity Service Register Error]:', err.message);

    if (process.env.NODE_ENV === 'test' || !pool) {
      if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        return res
          .status(400)
          .json({ success: false, message: 'Email đã tồn tại trên hệ thống' });
      }

      const passwordHash = await hashPassword(password);
      const newUser = {
        id: `usr_${Date.now()}`,
        fullName: fullName.trim(),
        email: cleanEmail,
        password: passwordHash,
        role: normalizedRole,
        phone: cleanPhone,
        province: cleanProvince,
        district: cleanDistrict,
        address: cleanAddress,
        avatarUrl: '',
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      users.unshift(newUser);

      return res.status(201).json({
        success: true,
        message: 'Đăng ký tài khoản thành công!',
        token: generateToken(newUser),
        user: sanitizeUserPayload(newUser),
      });
    }

    return res.status(500).json({
      success: false,
      message: `Lỗi kết nối cơ sở dữ liệu khi đăng ký: ${err.message}`,
    });
  }
};

router.post('/login', loginHandler);
router.post('/google', googleLoginHandler);
router.post('/register', registerHandler);

export default router;
