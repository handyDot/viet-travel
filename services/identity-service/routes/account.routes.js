import express from 'express';
import { pool, users } from '../db.js';
import {
  validateStrongPassword,
  hashPassword,
  comparePassword,
  verifyToken,
  sanitizeUserPayload,
} from '../utils/security.js';

const router = express.Router();

// 1. Chỉnh sửa thông tin cá nhân (Bắt buộc xác thực JWT, chống IDOR)
export const updateProfileHandler = async (req, res) => {
  if (!req.user || (!req.user.id && !req.user.email)) {
    return res.status(401).json({
      success: false,
      message: 'Vui lòng đăng nhập lại để cập nhật hồ sơ.',
    });
  }

  const { fullName, phone, avatarUrl, province, district, address } = req.body;
  const targetId = req.user.id || '';
  const targetEmail = req.user.email || '';

  const computedAddress =
    address !== undefined
      ? address
      : district
        ? province
          ? `${district}, ${province}`
          : district
        : province || null;

  let dbQueried = false;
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
        phone !== undefined ? String(phone).trim() : null,
        avatarUrl !== undefined ? avatarUrl : null,
        province !== undefined ? province : null,
        district !== undefined ? district : null,
        computedAddress,
        targetId,
        targetEmail,
      ],
    );
    dbQueried = true;

    if (result.rows.length > 0) {
      const updatedUser = {
        ...result.rows[0],
        role: req.user.role || 'CONSUMER',
      };
      const memU = users.find(
        (u) => u.id === updatedUser.id || u.email === updatedUser.email,
      );
      if (memU) {
        Object.assign(memU, {
          fullName: updatedUser.fullName,
          phone: updatedUser.phone,
          avatarUrl: updatedUser.avatarUrl,
          province: updatedUser.province,
          district: updatedUser.district,
          address: updatedUser.address,
        });
      }
      console.log(
        `✅ [Identity Service] Đã cập nhật thông tin user "${updatedUser.email}" trong PostgreSQL identity_db!`,
      );
      return res.json({
        success: true,
        message: 'Cập nhật thông tin tài khoản thành công!',
        user: updatedUser,
      });
    }
  } catch (err) {
    console.warn(
      '⚠️ [Identity Service Update Profile] Update PostgreSQL thất bại:',
      err.message,
    );
  }

  if (!dbQueried) {
    const memU = users.find(
      (u) => u.id === targetId || u.email.toLowerCase() === targetEmail.toLowerCase(),
    );
    if (memU) {
      if (fullName) memU.fullName = fullName.trim();
      if (phone !== undefined) memU.phone = String(phone).trim();
      if (avatarUrl !== undefined) memU.avatarUrl = avatarUrl;
      if (province !== undefined) memU.province = province;
      if (district !== undefined) memU.district = district;
      if (computedAddress !== null) memU.address = computedAddress;

      return res.json({
        success: true,
        message: 'Cập nhật thông tin tài khoản thành công',
        user: sanitizeUserPayload(memU),
      });
    }
  }

  return res
    .status(404)
    .json({ success: false, message: 'Không tìm thấy tài khoản người dùng' });
};

// 2. Đổi mật khẩu khi đã đăng nhập (Bắt buộc xác thực JWT, chống IDOR)
export const changePasswordHandler = async (req, res) => {
  if (!req.user || (!req.user.id && !req.user.email)) {
    return res.status(401).json({
      success: false,
      message: 'Vui lòng đăng nhập lại để đổi mật khẩu.',
    });
  }

  const { currentPassword, oldPassword, newPassword } = req.body;
  const currPass = currentPassword || oldPassword;
  const targetId = req.user.id || '';
  const targetEmail = req.user.email || '';

  if (!newPassword) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng cung cấp mật khẩu mới',
    });
  }

  const passCheck = validateStrongPassword(newPassword);
  if (!passCheck.valid) {
    return res.status(400).json({ success: false, message: passCheck.message });
  }

  let dbQueried = false;
  try {
    const checkRes = await pool.query(
      `SELECT id, password_hash FROM users WHERE id::text = $1 OR LOWER(email) = LOWER($2)`,
      [targetId, targetEmail],
    );
    dbQueried = true;

    if (checkRes.rows.length > 0) {
      const userRecord = checkRes.rows[0];
      if (!userRecord.password_hash) {
        if (currPass) {
          return res.status(400).json({
            success: false,
            message:
              'Tài khoản đăng nhập bằng Google chưa có mật khẩu. Vui lòng sử dụng tính năng "Quên mật khẩu" để tạo mật khẩu lần đầu.',
          });
        }
      } else {
        if (!currPass) {
          return res.status(400).json({
            success: false,
            message: 'Vui lòng cung cấp mật khẩu hiện tại và mật khẩu mới',
          });
        }
        const isMatch = await comparePassword(currPass, userRecord.password_hash);
        if (!isMatch) {
          return res.status(400).json({
            success: false,
            message: 'Mật khẩu hiện tại không chính xác',
          });
        }
      }

      const newPasswordHash = await hashPassword(newPassword);
      await pool.query(
        `UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`,
        [newPasswordHash, userRecord.id],
      );
      console.log(
        `🔑 [Identity Service] Đã đổi mật khẩu mã hóa Bcrypt thành công cho user ID ${userRecord.id} trong PostgreSQL!`,
      );

      const memU = users.find((u) => u.id === userRecord.id);
      if (memU) memU.password = newPasswordHash;

      return res.json({ success: true, message: 'Đổi mật khẩu thành công!' });
    }
  } catch (err) {
    console.warn(
      '⚠️ [Identity Service Change Password] PostgreSQL lỗi:',
      err.message,
    );
  }

  if (!dbQueried) {
    const memU = users.find(
      (u) => u.id === targetId || u.email.toLowerCase() === targetEmail.toLowerCase(),
    );
    if (memU) {
      if (!currPass) {
        return res.status(400).json({
          success: false,
          message: 'Vui lòng cung cấp mật khẩu hiện tại và mật khẩu mới',
        });
      }
      const isMatch = await comparePassword(currPass, memU.password);
      if (!isMatch) {
        return res.status(400).json({
          success: false,
          message: 'Mật khẩu hiện tại không chính xác',
        });
      }
      memU.password = await hashPassword(newPassword);
      return res.json({ success: true, message: 'Đổi mật khẩu thành công!' });
    }
  }

  return res
    .status(404)
    .json({ success: false, message: 'Không tìm thấy tài khoản người dùng' });
};

// 3. Lấy thông tin user từ JWT Token
export const getMeHandler = async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Vui lòng đăng nhập để xem thông tin tài khoản.',
    });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = verifyToken(token);

    let dbQueried = false;
    try {
      const dbRes = await pool.query(
        `SELECT u.id, u.full_name AS "fullName", u.email, u.phone, u.avatar_url AS "avatarUrl", u.is_active AS "isActive", u.province, u.district, u.address, r.code AS role
         FROM users u
         LEFT JOIN user_roles ur ON u.id = ur.user_id
         LEFT JOIN roles r ON ur.role_id = r.id
         WHERE u.id::text = $1 OR LOWER(u.email) = LOWER($2)`,
        [decoded.id, decoded.email],
      );
      dbQueried = true;
      if (dbRes.rows.length > 0) {
        return res.json({
          success: true,
          message: 'Xác thực thông tin tài khoản thành công',
          user: dbRes.rows[0],
        });
      }
    } catch {
      // Fallback in-memory
    }

    if (!dbQueried) {
      const user = users.find(
        (u) => u.id === decoded.id || u.email.toLowerCase() === String(decoded.email || '').toLowerCase(),
      );
      if (user) {
        return res.json({
          success: true,
          message: 'Xác thực phiên đăng nhập hợp lệ',
          user: sanitizeUserPayload(user),
        });
      }
    }

    return res.status(404).json({
      success: false,
      message: 'Người dùng trong Token không tồn tại',
    });
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.',
      error: err.message,
    });
  }
};

router.put('/profile', updateProfileHandler);
router.put('/change-password', changePasswordHandler);
router.get('/me', getMeHandler);

router.post('/verify', (req, res) => {
  const token =
    req.body.token ||
    (req.headers.authorization && req.headers.authorization.split(' ')[1]);
  if (!token) {
    return res
      .status(400)
      .json({ success: false, message: 'Thiếu thông tin phiên đăng nhập để xác thực' });
  }

  try {
    const decoded = verifyToken(token);
    res.json({ success: true, valid: true, claims: decoded });
  } catch (err) {
    res.status(401).json({
      success: false,
      valid: false,
      message: 'Phiên đăng nhập không hợp lệ',
      error: err.message,
    });
  }
});

export default router;
