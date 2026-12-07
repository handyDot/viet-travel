import express from 'express';
import { pool, users, roles } from '../db.js';

const router = express.Router();

// GET /auth/users (Admin & Quản trị)
router.get('/users', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.full_name AS "fullName", u.email, u.phone, u.avatar_url AS "avatarUrl", u.is_active AS "isActive", r.code AS role, u.created_at AS "createdAt"
       FROM users u
       LEFT JOIN user_roles ur ON u.id = ur.user_id
       LEFT JOIN roles r ON ur.role_id = r.id
       ORDER BY u.created_at DESC`,
    );
    if (result.rows.length > 0) {
      return res.json({
        success: true,
        count: result.rows.length,
        source: 'PostgreSQL (identity_db)',
        data: result.rows,
      });
    }
  } catch (err) {
    console.warn(
      '⚠️ [Identity Service] Tra cứu /auth/users từ PostgreSQL thất bại, dùng in-memory fallback:',
      err.message,
    );
  }

  res.json({
    success: true,
    count: users.length,
    source: 'in-memory',
    data: users.map(({ password, ...u }) => u),
  });
});

// GET /auth/roles
router.get('/roles', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, code, name, description FROM roles ORDER BY id ASC',
    );
    if (result.rows.length > 0) {
      return res.json({
        success: true,
        source: 'PostgreSQL (identity_db)',
        data: result.rows,
      });
    }
  } catch {
    // Fallback
  }
  res.json({ success: true, data: roles });
});

export default router;
