import express from 'express';
import crypto from 'crypto';
import { pool, users, passwordResets, dbReadyPromise } from '../db.js';
import {
  validateStrongPassword,
  hashPassword,
  hashTokenSha256,
} from '../utils/security.js';
import { sendPasswordResetEmail } from '../mailer.js';

const router = express.Router();

const MAX_OTP_ATTEMPTS = 5;
const FORGOT_RATE_WINDOW_MS = 5 * 60 * 1000;
const FORGOT_RATE_MAX_REQUESTS = 5;
const forgotRequestLog = new Map();

function checkForgotRateLimit(cleanEmail) {
  const now = Date.now();
  const timestamps = (forgotRequestLog.get(cleanEmail) || []).filter(
    (ts) => now - ts < FORGOT_RATE_WINDOW_MS,
  );
  if (timestamps.length >= FORGOT_RATE_MAX_REQUESTS) {
    forgotRequestLog.set(cleanEmail, timestamps);
    return false;
  }
  timestamps.push(now);
  forgotRequestLog.set(cleanEmail, timestamps);
  return true;
}

/** Ghi nhận 1 lần nhập sai OTP cho email; nếu quá MAX_OTP_ATTEMPTS sẽ vô hiệu hóa OTP hiện hành. */
async function recordFailedOtpAttempt(cleanEmail) {
  let dbUpdated = false;
  try {
    const res = await pool.query(
      `UPDATE password_resets pr
       SET failed_attempts = COALESCE(pr.failed_attempts, 0) + 1,
           is_used = CASE WHEN COALESCE(pr.failed_attempts, 0) + 1 >= $2 THEN TRUE ELSE pr.is_used END
       FROM users u
       WHERE pr.user_id = u.id
         AND LOWER(u.email) = $1
         AND pr.is_used = FALSE
         AND pr.expires_at > NOW()
       RETURNING COALESCE(pr.failed_attempts, 0) AS "failedAttempts", pr.is_used AS "isUsed"`,
      [cleanEmail, MAX_OTP_ATTEMPTS],
    );
    dbUpdated = true;
    if (res.rows.length > 0 && res.rows[0].isUsed) {
      return { locked: true };
    }
  } catch {
    // Fallback in-memory bên dưới nếu DB lỗi
  }

  if (!dbUpdated) {
    const matchedUser = users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (matchedUser) {
      const activeMemPr = passwordResets.find(
        (pr) =>
          pr.userId === matchedUser.id &&
          !pr.isUsed &&
          new Date(pr.expiresAt) > new Date(),
      );
      if (activeMemPr) {
        activeMemPr.failedAttempts = (activeMemPr.failedAttempts || 0) + 1;
        if (activeMemPr.failedAttempts >= MAX_OTP_ATTEMPTS) {
          activeMemPr.isUsed = true;
          return { locked: true };
        }
      }
    }
  }

  return { locked: false };
}

/** Tra cứu bản ghi Reset Token gắn chặt với cả Email và mã OTP (băm SHA-256). */
async function lookupResetRecordByTokenAndEmail(rawInput, cleanEmail) {
  const token = String(rawInput).trim().replace(/\s+/g, '');
  const tokenHash = hashTokenSha256(token);
  let record = null;
  let user = null;
  let dbQueried = false;

  try {
    const checkRes = await pool.query(
      `SELECT pr.id, pr.user_id AS "userId", pr.token_hash AS "tokenHash", pr.expires_at AS "expiresAt",
              pr.is_used AS "isUsed", COALESCE(pr.failed_attempts, 0) AS "failedAttempts",
              u.id AS "uId", u.email, u.full_name AS "fullName"
       FROM password_resets pr
       JOIN users u ON pr.user_id = u.id
       WHERE LOWER(u.email) = $1 AND pr.token_hash = $2
       ORDER BY pr.created_at DESC
       LIMIT 1`,
      [cleanEmail, tokenHash],
    );
    dbQueried = true;
    if (checkRes.rows.length > 0) {
      record = checkRes.rows[0];
      user = {
        id: record.uId,
        email: record.email,
        fullName: record.fullName,
      };
    }
  } catch (err) {
    console.warn(
      '⚠️ [Identity Service Reset Token] Truy vấn PostgreSQL thất bại, dùng RAM fallback:',
      err.message,
    );
  }

  if (!dbQueried && !record) {
    const matchedUser = users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (matchedUser) {
      const memPr = passwordResets.find(
        (pr) => pr.userId === matchedUser.id && pr.tokenHash === tokenHash,
      );
      if (memPr) {
        record = memPr;
        user = matchedUser;
      }
    }
  }

  return { record, user };
}

// 1. Yêu cầu gửi Email OTP đặt lại mật khẩu
export const forgotPasswordHandler = async (req, res) => {
  await dbReadyPromise;
  const { email } = req.body;
  if (!email || typeof email !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng cung cấp địa chỉ email hợp lệ.',
    });
  }

  const cleanEmail = email.trim().toLowerCase();
  if (!checkForgotRateLimit(cleanEmail)) {
    return res.status(429).json({
      success: false,
      message:
        'Bạn đã yêu cầu gửi mã OTP quá nhiều lần. Vui lòng thử lại sau ít phút.',
    });
  }

  const standardMessage =
    'Nếu email của bạn tồn tại trong hệ thống, chúng tôi đã gửi mã OTP đặt lại mật khẩu đến hộp thư của bạn.';

  let matchedUser = null;
  let dbQueried = false;
  try {
    const userRes = await pool.query(
      `SELECT id, email, full_name AS "fullName", is_active AS "isActive" FROM users WHERE LOWER(email) = $1`,
      [cleanEmail],
    );
    dbQueried = true;
    if (userRes.rows.length > 0) matchedUser = userRes.rows[0];
  } catch (err) {
    console.warn(
      '⚠️ [Identity Service Forgot Password] Tra cứu PostgreSQL thất bại, dùng RAM fallback:',
      err.message,
    );
  }

  if (!dbQueried && !matchedUser) {
    matchedUser = users.find((u) => u.email.toLowerCase() === cleanEmail);
  }

  // Ngăn dò quét email (User Enumeration Attack)
  if (!matchedUser || matchedUser.isActive === false) {
    console.log(
      `ℹ️ [Identity Service Forgot Password] Email "${cleanEmail}" không tồn tại hoặc bị khóa -> Không sinh token, không lưu DB, không gửi email.`,
    );
    return res.json({ success: true, message: standardMessage });
  }

  const rawToken = crypto.randomInt(100000, 1000000).toString();
  const tokenHash = hashTokenSha256(rawToken);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  let dbSaved = false;
  try {
    await pool.query(
      `UPDATE password_resets SET is_used = TRUE WHERE user_id = $1 AND is_used = FALSE`,
      [matchedUser.id],
    );
    await pool.query(
      `INSERT INTO password_resets (id, user_id, token_hash, expires_at, is_used, failed_attempts, created_at)
       VALUES (gen_random_uuid(), $1, $2, $3, FALSE, 0, NOW())`,
      [matchedUser.id, tokenHash, expiresAt.toISOString()],
    );
    dbSaved = true;
    console.log(
      `🔑 [Identity Service] Đã lưu Reset Token OTP (SHA-256) vào bảng password_resets cho user "${cleanEmail}" (Hết hạn: +10 phút lúc ${expiresAt.toLocaleTimeString('vi-VN')})`,
    );
  } catch (err) {
    console.warn(
      '⚠️ [Identity Service Forgot Password] Lưu PostgreSQL thất bại, lưu vào in-memory:',
      err.message,
    );
  }

  // Vô hiệu hóa các OTP cũ trên RAM; chỉ lưu vào RAM khi PostgreSQL fallback
  for (const pr of passwordResets) {
    if (pr.userId === matchedUser.id && !pr.isUsed) {
      pr.isUsed = true;
    }
  }
  if (!dbSaved) {
    passwordResets.unshift({
      id: `pr_${Date.now()}`,
      userId: matchedUser.id,
      tokenHash,
      expiresAt,
      isUsed: false,
      failedAttempts: 0,
      createdAt: new Date(),
    });
  }

  try {
    await sendPasswordResetEmail({
      toEmail: cleanEmail,
      fullName: matchedUser.fullName,
      token: rawToken,
    });
  } catch (mailErr) {
    console.error(
      '❌ [Identity Service] Ngoại lệ khi gửi email đặt lại mật khẩu:',
      mailErr.message,
    );
  }

  return res.json({
    success: true,
    message: standardMessage,
    expiresInMinutes: 10,
  });
};

// 2. Kiểm tra tính hợp lệ của OTP (Bắt buộc khớp Email + OTP)
export const verifyResetTokenHandler = async (req, res) => {
  await dbReadyPromise;
  const rawInput =
    req.body?.token || req.body?.otp || req.query.token || req.query.otp;
  const rawEmail = req.body?.email || req.query.email;

  if (!rawEmail || typeof rawEmail !== 'string') {
    return res.status(400).json({
      success: false,
      valid: false,
      message: 'Thiếu địa chỉ email cần xác thực OTP.',
    });
  }

  if (!rawInput) {
    return res.status(400).json({
      success: false,
      valid: false,
      message: 'Thiếu mã OTP xác thực đặt lại mật khẩu.',
    });
  }

  const cleanEmail = rawEmail.trim().toLowerCase();
  const { record, user } = await lookupResetRecordByTokenAndEmail(
    rawInput,
    cleanEmail,
  );

  if (!record) {
    const attemptResult = await recordFailedOtpAttempt(cleanEmail);
    return res.status(400).json({
      success: false,
      valid: false,
      message: attemptResult.locked
        ? 'Bạn đã nhập sai mã OTP quá 5 lần. Mã OTP hiện tại đã bị hủy, vui lòng yêu cầu mã mới.'
        : 'Mã OTP không chính xác hoặc không khớp với email.',
    });
  }
  if (record.isUsed) {
    return res.status(400).json({
      success: false,
      valid: false,
      message: 'Mã OTP này đã được sử dụng hoặc bị hủy. Vui lòng yêu cầu mã mới.',
    });
  }
  if (new Date(record.expiresAt) < new Date()) {
    return res.status(400).json({
      success: false,
      valid: false,
      message: 'Mã OTP đã hết hạn (quá 10 phút). Vui lòng yêu cầu mã mới.',
    });
  }

  return res.json({
    success: true,
    valid: true,
    message: 'Mã OTP hợp lệ. Mời bạn nhập mật khẩu mới.',
    email: user ? user.email : cleanEmail,
  });
};

// 3. Xác nhận đổi mật khẩu mới qua OTP (Bắt buộc khớp Email + OTP)
export const resetPasswordHandler = async (req, res) => {
  await dbReadyPromise;
  const { email, token: inputToken, otp, newPassword, confirmPassword } = req.body;
  const rawInput = inputToken || otp;

  if (!email || typeof email !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng cung cấp email tài khoản.',
    });
  }

  if (!rawInput || !newPassword) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng cung cấp mã OTP xác nhận và mật khẩu mới.',
    });
  }

  if (confirmPassword && newPassword !== confirmPassword) {
    return res
      .status(400)
      .json({ success: false, message: 'Mật khẩu xác nhận không khớp.' });
  }

  const passCheck = validateStrongPassword(newPassword);
  if (!passCheck.valid) {
    return res.status(400).json({ success: false, message: passCheck.message });
  }

  const cleanEmail = email.trim().toLowerCase();
  const { record: targetRecord, user: targetUser } =
    await lookupResetRecordByTokenAndEmail(rawInput, cleanEmail);

  if (!targetRecord || !targetUser) {
    const attemptResult = await recordFailedOtpAttempt(cleanEmail);
    return res.status(400).json({
      success: false,
      message: attemptResult.locked
        ? 'Bạn đã nhập sai mã OTP quá 5 lần. Mã OTP hiện tại đã bị hủy, vui lòng yêu cầu mã mới.'
        : 'Mã OTP đặt lại mật khẩu không hợp lệ hoặc không khớp với email.',
    });
  }
  if (targetRecord.isUsed) {
    return res.status(400).json({
      success: false,
      message: 'Mã OTP này đã được sử dụng hoặc bị hủy. Vui lòng gửi yêu cầu mới.',
    });
  }
  if (new Date(targetRecord.expiresAt) < new Date()) {
    return res.status(400).json({
      success: false,
      message: 'Mã OTP đã hết hạn (quá 10 phút). Vui lòng gửi lại yêu cầu mới.',
    });
  }

  const hashedPassword = await hashPassword(newPassword);

  let dbUpdated = false;
  let client = null;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    await client.query(
      `UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`,
      [hashedPassword, targetUser.id],
    );
    await client.query(
      `UPDATE password_resets SET is_used = TRUE WHERE id = $1`,
      [targetRecord.id],
    );
    await client.query('COMMIT');
    dbUpdated = true;
    console.log(
      `✅ [Identity Service] Đặt lại mật khẩu Bcrypt thành công cho user "${targetUser.email}" qua Reset Token!`,
    );
  } catch (err) {
    if (client) {
      await client.query('ROLLBACK').catch(() => {});
    }
    console.warn(
      '⚠️ [Identity Service Reset Password] Cập nhật PostgreSQL lỗi:',
      err.message,
    );
  } finally {
    if (client) client.release();
  }

  targetRecord.isUsed = true;
  const memUser = users.find(
    (u) =>
      u.id === targetUser.id || (targetUser.uId && u.id === targetUser.uId),
  );
  if (memUser) memUser.password = hashedPassword;

  if (!dbUpdated && !memUser) {
    return res.status(500).json({
      success: false,
      message: 'Không thể cập nhật mật khẩu vào cơ sở dữ liệu. Vui lòng thử lại.',
    });
  }

  return res.json({
    success: true,
    message:
      'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập ngay với mật khẩu mới.',
  });
};

router.post('/forgot-password', forgotPasswordHandler);
router.get('/verify-reset-token', verifyResetTokenHandler);
router.post('/verify-reset-token', verifyResetTokenHandler);
router.post('/reset-password', resetPasswordHandler);

export default router;
