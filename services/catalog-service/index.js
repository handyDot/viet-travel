import express from 'express';
import { sharedRedis, requireEnv } from '../shared/index.js';
import { stores } from './data/index.js';
import { initMongoDb, isDbConnected, getCollectionCount } from './db.js';
import { registerCatalogSubscribers } from './events/subscribers.js';
import hotelsRouter from './routes/hotels.js';
import destinationsRouter from './routes/destinations.js';
import toursRouter from './routes/tours.js';
import combosRouter from './routes/combos.js';
import bannersRouter from './routes/banners.js';
import flightsRouter from './routes/flights.js';

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Kích hoạt kết nối MongoDB bất đồng bộ kèm In-Memory Fallback & Redis Event Subscribers
initMongoDb();
registerCatalogSubscribers();

// Tự động làm mới catalog:version trong Redis khi Admin thêm/sửa/xóa danh mục để AI nhận dữ liệu mới ngay lập tức
app.use((req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        sharedRedis
          .setCache('catalog:version', String(Date.now()), 86400)
          .catch(() => {});
      }
    });
  }
  next();
});

// Gắn các router tài nguyên Catalog
app.use('/catalog/hotels', hotelsRouter);
app.use('/catalog/destinations', destinationsRouter);
app.use(['/catalog/tours', '/tours'], toursRouter);
app.use(['/catalog/combos', '/combos'], combosRouter);
app.use(['/catalog/banners', '/banners'], bannersRouter);
app.use(['/catalog/flights', '/flights'], flightsRouter);

const PORT = Number(requireEnv('PORT', 'CATALOG_PORT'));

app.get('/health', async (req, res) => {
  const mongoOk = isDbConnected();
  const [hotelsCount, destinationsCount, toursCount, combosCount, bannersCount, flightsCount] =
    await Promise.all([
      getCollectionCount('hotels', stores.hotels),
      getCollectionCount('destinations', stores.destinations),
      getCollectionCount('tours', stores.tours),
      getCollectionCount('combos', stores.combos),
      getCollectionCount('banners', stores.banners),
      getCollectionCount('flights', stores.flights),
    ]);

  res.json({
    status: 'UP',
    service: 'Catalog Service',
    database: mongoOk ? 'MongoDB 7 (catalog_db - Connected)' : 'In-Memory Fallback',
    isMongoConnected: mongoOk,
    collections: {
      hotelsCount,
      destinationsCount,
      toursCount,
      combosCount,
      bannersCount,
      flightsCount,
    },
    port: PORT,
    timestamp: new Date().toISOString(),
  });
});

// Tự động khởi chạy HTTP Server khi chạy độc lập trong Container
const isMain =
  process.argv[1] &&
  (process.argv[1].endsWith('catalog-service/index.js') ||
    process.argv[1].endsWith('catalog-service\\index.js'));
if (isMain) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[Catalog Service] Microservice đang chạy độc lập tại http://0.0.0.0:${PORT}`,
    );
  });
}

export default app;
