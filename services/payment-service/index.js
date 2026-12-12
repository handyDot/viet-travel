import express from 'express';
import dotenv from 'dotenv';
import { initPaymentDb } from './db.js';
import { registerPaymentSubscribers } from './events/subscribers.js';
import paymentsRoutes, {
  expirePendingPayosTransactions,
} from './routes/payments.routes.js';

dotenv.config();

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

initPaymentDb();
registerPaymentSubscribers();

if (process.env.DISABLE_EXPIRY_SWEEPER !== 'true') {
  const sweepIntervalMs = Number(process.env.PAYMENT_SWEEPER_INTERVAL_MS || 60000);
  setInterval(() => {
    expirePendingPayosTransactions().catch((err) =>
      console.warn('[Payment Sweeper] Lỗi quét giao dịch quá hạn:', err.message),
    );
  }, sweepIntervalMs).unref();
}

app.use('/payments', paymentsRoutes);

app.get('/health', (req, res) => {
  res.json({
    status: 'UP',
    service: 'Payment Service',
    database: 'PostgreSQL (payment_db)',
    eventPublisher: 'Redis Pub/Sub (PAYMENT_SUCCESS / PAYMENT_FAILED)',
    integrations: ['PayOS'],
    port: process.env.PORT || 5005,
    timestamp: new Date().toISOString(),
  });
});

// Tự động khởi chạy HTTP Server khi chạy độc lập trong Container
const PORT = process.env.PORT || 5005;
const isMain =
  process.argv[1] &&
  (process.argv[1].endsWith('payment-service/index.js') ||
    process.argv[1].endsWith('payment-service\\index.js'));
if (isMain) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[Payment Service] Microservice đang chạy độc lập tại http://0.0.0.0:${PORT}`,
    );
  });
}

export default app;
