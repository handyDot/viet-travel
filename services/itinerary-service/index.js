import express from 'express';
import { requireEnv } from '../shared/index.js';
import {
  initItineraryDb,
  isItineraryDbConnected,
  countItineraries,
} from './db.js';
import itinerariesRoutes from './routes/itineraries.routes.js';

const app = express();
app.use(express.json());

initItineraryDb();

app.use('/itineraries', itinerariesRoutes);

const PORT = Number(requireEnv('PORT', 'ITINERARY_PORT'));

app.get('/health', async (req, res) => {
  const mongoOk = isItineraryDbConnected();
  const itinerariesCount = await countItineraries();
  res.json({
    status: 'UP',
    service: 'Itinerary Service',
    database: mongoOk ? 'MongoDB 7 (itinerary_db - Connected)' : 'In-Memory Fallback',
    isMongoConnected: mongoOk,
    totalItineraries: itinerariesCount,
    caching: 'Redis Caching (TTL: 600s)',
    port: PORT,
    timestamp: new Date().toISOString(),
  });
});

// Tự động khởi chạy HTTP Server khi chạy độc lập trong Container
const isMain =
  process.argv[1] &&
  (process.argv[1].endsWith('itinerary-service/index.js') ||
    process.argv[1].endsWith('itinerary-service\\index.js'));
if (isMain) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[Itinerary Service] Microservice đang chạy độc lập tại http://0.0.0.0:${PORT}`,
    );
  });
}

export default app;
