import express from 'express';
import { requireEnv } from '../shared/index.js';
import {
  pool,
  orders,
  isPostgresConnected,
  initBookingDb,
  expireTimedOutOrders,
} from './db.js';
import { registerBookingSubscribers } from './events/subscribers.js';
import bookingsRoutes from './routes/bookings.routes.js';

const app = express();
app.use(express.json());

initBookingDb();
registerBookingSubscribers();

if (process.env.DISABLE_EXPIRY_SWEEPER !== 'true') {
  const sweepIntervalMs = Number(requireEnv('BOOKING_SWEEPER_INTERVAL_MS'));
  setInterval(() => {
    expireTimedOutOrders().catch((err) =>
      console.warn('[Booking Sweeper] Lỗi quét đơn quá hạn:', err.message),
    );
  }, sweepIntervalMs).unref();
}

app.use('/bookings', bookingsRoutes);

const PORT = Number(requireEnv('PORT', 'BOOKING_PORT'));

app.get('/health', async (req, res) => {
  let dbStatus = 'In-Memory Fallback';
  let totalDbOrders = orders.length;

  if (isPostgresConnected()) {
    try {
      const countRes = await pool.query('SELECT COUNT(*) FROM orders');
      totalDbOrders = parseInt(countRes.rows[0].count, 10);
      dbStatus = 'PostgreSQL (booking_db - Connected)';
    } catch {
      dbStatus = 'PostgreSQL (Connection Error - In-Memory Fallback)';
    }
  }

  res.json({
    status: 'UP',
    service: 'Booking Service',
    database: dbStatus,
    totalOrders: totalDbOrders,
    distributedLock: 'Redis 15-Minute Mutex Lock',
    eventBus: 'Redis Pub/Sub Bus',
    port: PORT,
    timestamp: new Date().toISOString(),
  });
});

// Tự động khởi chạy HTTP Server khi chạy độc lập trong Container
const isMain =
  process.argv[1] &&
  (process.argv[1].endsWith('booking-service/index.js') ||
    process.argv[1].endsWith('booking-service\\index.js'));
if (isMain) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[Booking Service] Microservice đang chạy độc lập tại http://0.0.0.0:${PORT}`,
    );
  });
}

export default app;
