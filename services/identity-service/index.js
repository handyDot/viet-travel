import express from 'express';
import { requireEnv } from '../shared/index.js';
import { initIdentityDb, pool } from './db.js';
import {
  JWT_SECRET,
  validateStrongPassword,
  hashPassword,
  comparePassword,
  hashTokenSha256,
  generateToken,
  verifyToken,
} from './utils/security.js';
import authRoutes, { googleLoginHandler } from './routes/auth.routes.js';
import accountRoutes from './routes/account.routes.js';
import passwordRoutes, {
  forgotPasswordHandler,
  verifyResetTokenHandler,
  resetPasswordHandler,
} from './routes/password.routes.js';
import usersRoutes from './routes/users.routes.js';

const app = express();
app.use(express.json());

// Khởi tạo kết nối PostgreSQL & bảng dữ liệu bất đồng bộ
initIdentityDb();

// Middleware giải mã Bearer Token tùy chọn cho mọi request vào Identity Service
app.use((req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      req.user = verifyToken(authHeader.slice(7));
    } catch {
      // Token không hợp lệ hoặc hết hạn, bỏ qua
    }
  }
  next();
});

// Mount các router trên cả /auth/* và /* để giữ tương thích Gateway & Docker
app.use('/auth', authRoutes);
app.use('/', authRoutes);

app.use('/auth', accountRoutes);
app.use('/', accountRoutes);

app.use('/auth', passwordRoutes);
app.use('/', passwordRoutes);

app.use('/auth', usersRoutes);

const PORT = Number(requireEnv('PORT', 'IDENTITY_PORT'));

app.get('/health', (req, res) => {
  res.json({
    status: 'UP',
    service: 'Identity Service',
    database: 'PostgreSQL (identity_db)',
    port: PORT,
    timestamp: new Date().toISOString(),
  });
});

// Tự động khởi chạy HTTP Server khi chạy độc lập trong Container
const isMain =
  process.argv[1] &&
  (process.argv[1].endsWith('identity-service/index.js') ||
    process.argv[1].endsWith('identity-service\\index.js'));
if (isMain) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[Identity Service] Microservice đang chạy độc lập tại http://0.0.0.0:${PORT}`,
    );
  });
}

export {
  JWT_SECRET,
  pool,
  validateStrongPassword,
  hashPassword,
  comparePassword,
  hashTokenSha256,
  generateToken,
  verifyToken,
  googleLoginHandler,
  forgotPasswordHandler,
  verifyResetTokenHandler,
  resetPasswordHandler,
};
export default app;
