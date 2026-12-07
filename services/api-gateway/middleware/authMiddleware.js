import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const JWT_SECRET =
  process.env.JWT_SECRET || 'bambootravel_super_secret_jwt_key_2026';

/**
 * Middleware xác thực JSON Web Token (JWT) tại tầng API Gateway
 * Kiểm tra tính hợp lệ và chữ ký bảo mật của token trước khi chuyển tiếp vào các Service bảo vệ
 */
export function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Vui lòng đăng nhập để tiếp tục truy cập.'
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // Gắn thông tin người dùng vào request
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.',
      error: err.message
    });
  }
}

/**
 * Middleware phân quyền theo vai trò (RBAC - Role-Based Access Control)
 * @param  {...string} allowedRoles - Danh sách vai trò được phép (vd: 'ADMIN', 'PROVIDER')
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Chưa xác thực người dùng'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Quyền truy cập bị từ chối: Yêu cầu vai trò [${allowedRoles.join(', ')}], nhưng tài khoản hiện tại là [${req.user.role}]`
      });
    }

    next();
  };
}

/**
 * Middleware tùy chọn (Optional JWT)
 * Nếu người dùng có gửi token thì giải mã gắn vào req.user, nếu không gửi thì vẫn cho qua
 */
export function optionalJWT(req, res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      req.user = jwt.verify(token, JWT_SECRET);
    } catch {
      // Bỏ qua lỗi nếu token không hợp lệ
    }
  }
  next();
}

