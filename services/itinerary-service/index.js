import express from 'express';
import dotenv from 'dotenv';
import itinerariesRoutes from './routes/itineraries.routes.js';

dotenv.config();

const app = express();
app.use(express.json());

app.use('/itineraries', itinerariesRoutes);

app.get('/health', (req, res) => {
  res.json({
    status: 'UP',
    service: 'Itinerary Service',
    database: 'MongoDB (itinerary_db)',
    caching: 'Redis Caching (TTL: 600s)',
    port: process.env.PORT || 5003,
    timestamp: new Date().toISOString(),
  });
});

// Tự động khởi chạy HTTP Server khi chạy độc lập trong Container
const PORT = process.env.PORT || 5003;
const isMain =
  process.argv[1] &&
  (process.argv[1].endsWith('itinerary-service/index.js') ||
    process.argv[1].endsWith('itinerary-service\\index.js'));
if (isMain) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `🗺️ [Itinerary Service] Microservice đang chạy độc lập tại http://0.0.0.0:${PORT}`,
    );
  });
}

export default app;
