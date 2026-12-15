import express from 'express';
import { requireEnv } from '../shared/index.js';
import { initPaymentDb } from './db.js';
import { registerPaymentSubscribers } from './events/subscribers.js';
import paymentsRoutes, {
  expirePendingPayosTransactions,
} from './routes/payments.routes.js';

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

initPaymentDb();
registerPaymentSubscribers();

if (process.env.DISABLE_EXPIRY_SWEEPER !== 'true') {
  const sweepIntervalMs = Number(requireEnv('PAYMENT_SWEEPER_INTERVAL_MS'));
  setInterval(() => {
    expirePendingPayosTransactions().catch((err) =>
      console.warn('[Payment Sweeper] Lỗi quét giao dịch quá hạn:', err.message),
    );
  }, sweepIntervalMs).unref();
}

app.use('/payments', paymentsRoutes);

const PORT = Number(requireEnv('PORT', 'PAYMENT_PORT'));

app.get('/health', (req, res) => {
  res.json({
    status: 'UP',
    service: 'Payment Service',
    database: 'PostgreSQL (payment_db)',
    eventPublisher: 'Redis Pub/Sub (PAYMENT_SUCCESS / PAYMENT_FAILED)',
    integrations: ['PayOS'],
    port: PORT,
    timestamp: new Date().toISOString(),
  });
});

// Tự động khởi chạy HTTP Server khi chạy độc lập trong Container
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
