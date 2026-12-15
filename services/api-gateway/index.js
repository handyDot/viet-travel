import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import morgan from 'morgan';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import swaggerUi from 'swagger-ui-express';

// Import Middleware bảo mật & tracing của API Gateway
import { authenticateJWT, requireRole, optionalJWT } from './middleware/authMiddleware.js';
import { correlationIdMiddleware } from './middleware/correlationId.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

// Import Module Reverse Proxy chuẩn SOA
import { createReverseProxy, getProxyRoutesRegistry } from './middleware/reverseProxy.js';

// Import Shared Event Bus & Env Helpers phục vụ theo dõi hệ thống
import { eventBus, requireEnv, getOptionalEnv } from '../shared/index.js';

// Import 5 Microservices (dùng cho chế độ In-Process khi chạy Test hoặc Standalone Gateway)
import identityApp from '../identity-service/index.js';
import catalogApp from '../catalog-service/index.js';
import itineraryApp from '../itinerary-service/index.js';
import bookingApp from '../booking-service/index.js';
import paymentApp from '../payment-service/index.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(requireEnv('PORT', 'GATEWAY_PORT'));
const CLIENT_ORIGINS = requireEnv('CLIENT_ORIGIN')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

// ==========================================
// 1. GLOBAL MIDDLEWARE
// ==========================================
app.use(cors({
  origin: [...CLIENT_ORIGINS, 'http://localhost:3000', 'http://127.0.0.1:5173', 'http://localhost:80', 'http://127.0.0.1:80'],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(morgan('dev'));
app.use(correlationIdMiddleware);

// ==========================================
// 2. SWAGGER UI / OPENAPI CONTRACT (/api-docs)
// ==========================================
let swaggerDocument = {};
try {
  const possiblePaths = [
    path.resolve(__dirname, '../../docs/openapi-specification.json'),
    path.resolve(__dirname, '../docs/openapi-specification.json'),
    path.resolve(__dirname, '/app/docs/openapi-specification.json'),
    path.resolve(process.cwd(), 'docs/openapi-specification.json')
  ];

  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      swaggerDocument = JSON.parse(fs.readFileSync(p, 'utf8'));
      break;
    }
  }
} catch (err) {
  console.warn('[API Gateway] Không thể load OpenAPI spec:', err.message);
}

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, {
  customSiteTitle: "Việt Nam Travel - 5 Microservices OpenAPI Contract",
  customCss: ".swagger-ui .topbar { display: none }",
}));

app.get('/api-docs.json', (req, res) => {
  res.json(swaggerDocument);
});

// ==========================================
// 3. GATEWAY SECURITY: JWT MIDDLEWARE & RBAC
// ==========================================
app.use(['/api/v1', '/api/auth'], optionalJWT);

// Endpoint xác thực JWT Bearer Token tại Gateway
app.get('/api/v1/auth/protected-profile', authenticateJWT, (req, res) => {
  res.json({
    success: true,
    message: 'Xác thực JWT thành công tại tầng API Gateway!',
    authenticatedUser: req.user
  });
});

// Endpoint kiểm tra phân quyền RBAC Quản trị viên tại Gateway
const requireAdminAuth = [authenticateJWT, requireRole('ADMIN')];

function requireAdminForCatalogMutationsAndDrafts(req, res, next) {
  const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(
    req.method.toUpperCase(),
  );
  const isAdminRead = req.query.all === 'true' || req.query.scope === 'admin';
  if (!isMutation && !isAdminRead) {
    return next();
  }
  return authenticateJWT(req, res, () => requireRole('ADMIN')(req, res, next));
}

function requireAdminForBookingAdminOps(req, res, next) {
  const isAdminScopeRead =
    req.method.toUpperCase() === 'GET' && req.query.scope === 'admin';
  if (!isAdminScopeRead) {
    return next();
  }
  return authenticateJWT(req, res, () => requireRole('ADMIN')(req, res, next));
}

app.get('/api/v1/admin/dashboard', ...requireAdminAuth, (req, res) => {
  res.json({
    success: true,
    message: 'Chào mừng Quản trị viên truy cập hệ thống bảo mật!',
    adminUser: req.user
  });
});

// ==========================================
// 4. REVERSE PROXY ROUTING CHO 5 MICROSERVICES
// ==========================================

// 4.1 Identity Service Proxy (Auth, Users, Roles - Port 5001)
app.use(
  [
    '/api/v1/auth/profile',
    '/api/auth/profile',
    '/api/v1/auth/change-password',
    '/api/auth/change-password',
    '/api/v1/auth/me',
    '/api/auth/me',
  ],
  authenticateJWT,
);
app.get(['/api/v1/auth/users', '/api/auth/users'], ...requireAdminAuth);
const identityProxy = createReverseProxy({
  serviceId: 'identity-service',
  serviceName: 'Identity Service',
  targetUrl: process.env.IDENTITY_SERVICE_URL,
  gatewayPrefix: '/api/v1/auth',
  downstreamPrefix: '/auth',
  fallbackApp: identityApp
});
app.use('/api/v1/auth', identityProxy);
app.use('/api/auth', identityProxy);

// 4.2 Catalog Service Proxy (Tours, Hotels, Flights, Combos, Destinations, Banners - Port 5002)
app.use(
  ['/api/v1/catalog', '/api/tours', '/api/combos', '/api/banners', '/api/flights'],
  requireAdminForCatalogMutationsAndDrafts,
);
const catalogProxy = createReverseProxy({
  serviceId: 'catalog-service',
  serviceName: 'Catalog Service',
  targetUrl: process.env.CATALOG_SERVICE_URL,
  gatewayPrefix: '/api/v1/catalog',
  downstreamPrefix: '/catalog',
  fallbackApp: catalogApp
});
app.use('/api/v1/catalog', catalogProxy);

// Legacy & Direct Tours Forwarding cho Frontend
const toursProxy = createReverseProxy({
  serviceId: 'catalog-service',
  serviceName: 'Catalog Service (Tours Direct)',
  targetUrl: process.env.CATALOG_SERVICE_URL,
  gatewayPrefix: '/api/tours',
  downstreamPrefix: '/tours',
  fallbackApp: catalogApp
});
app.use('/api/tours', toursProxy);

// Direct Combos Forwarding cho Frontend
const combosProxy = createReverseProxy({
  serviceId: 'catalog-service',
  serviceName: 'Catalog Service (Combos Direct)',
  targetUrl: process.env.CATALOG_SERVICE_URL,
  gatewayPrefix: '/api/combos',
  downstreamPrefix: '/combos',
  fallbackApp: catalogApp
});
app.use('/api/combos', combosProxy);

// Direct Banners Forwarding cho Frontend & Admin
const bannersProxy = createReverseProxy({
  serviceId: 'catalog-service',
  serviceName: 'Catalog Service (Banners Direct)',
  targetUrl: process.env.CATALOG_SERVICE_URL,
  gatewayPrefix: '/api/banners',
  downstreamPrefix: '/catalog/banners',
  fallbackApp: catalogApp
});
app.use('/api/banners', bannersProxy);

// Direct Flights Forwarding cho Frontend & Admin
const flightsProxy = createReverseProxy({
  serviceId: 'catalog-service',
  serviceName: 'Catalog Service (Flights Direct)',
  targetUrl: process.env.CATALOG_SERVICE_URL,
  gatewayPrefix: '/api/flights',
  downstreamPrefix: '/flights',
  fallbackApp: catalogApp
});
app.use('/api/flights', flightsProxy);

// 4.3 Itinerary Service Proxy (AI Planner, Circuit Breaker, Redis Cache - Port 5003)
const itineraryProxy = createReverseProxy({
  serviceId: 'itinerary-service',
  serviceName: 'Itinerary Service',
  targetUrl: process.env.ITINERARY_SERVICE_URL,
  gatewayPrefix: '/api/v1/itineraries',
  downstreamPrefix: '/itineraries',
  fallbackApp: itineraryApp,
  timeoutMs: Number(process.env.ITINERARY_PROXY_TIMEOUT_MS),
});
app.use('/api/v1/itineraries', itineraryProxy);

// 4.4 Booking Service Proxy (Orders, Redis Distributed Lock 15m - Port 5004)
app.post(
  [
    '/api/v1/bookings/checkout',
    '/api/bookings/checkout',
    '/api/v1/bookings/:id/cancel',
    '/api/bookings/:id/cancel',
    '/api/v1/bookings/:id/send-ticket',
    '/api/bookings/:id/send-ticket',
  ],
  authenticateJWT,
);
app.delete(['/api/v1/bookings/:id', '/api/bookings/:id'], authenticateJWT);
app.patch(['/api/v1/bookings/:id/status', '/api/bookings/:id/status'], ...requireAdminAuth);
app.use(['/api/v1/bookings', '/api/bookings'], requireAdminForBookingAdminOps);
const bookingProxy = createReverseProxy({
  serviceId: 'booking-service',
  serviceName: 'Booking Service',
  targetUrl: process.env.BOOKING_SERVICE_URL,
  gatewayPrefix: '/api/v1/bookings',
  downstreamPrefix: '/bookings',
  fallbackApp: bookingApp
});
app.use('/api/v1/bookings', bookingProxy);
app.use('/api/bookings', bookingProxy);

// 4.5 Payment Service Proxy (Transactions, PayOS, Pub/Sub - Port 5005)
app.get(
  [
    '/api/v1/payments/transactions',
    '/api/payments/transactions',
    '/api/v1/payments',
    '/api/payments',
  ],
  ...requireAdminAuth,
);
const paymentProxy = createReverseProxy({
  serviceId: 'payment-service',
  serviceName: 'Payment Service',
  targetUrl: process.env.PAYMENT_SERVICE_URL,
  gatewayPrefix: '/api/v1/payments',
  downstreamPrefix: '/payments',
  fallbackApp: paymentApp
});
app.use('/api/v1/payments', paymentProxy);
app.use('/api/payments', paymentProxy);

// ==========================================
// 5. SYSTEM MONITORING & TOPOLOGY ENDPOINTS
// ==========================================

// Giám sát các tuyến đường Reverse Proxy
app.get('/api/v1/system/proxy/routes', (req, res) => {
  res.json({
    success: true,
    totalRoutes: getProxyRoutesRegistry().length,
    routes: getProxyRoutesRegistry()
  });
});

// Giám sát lịch sử sự kiện trên Event Bus (Chỉ Admin)
app.get('/api/v1/system/events', ...requireAdminAuth, (req, res) => {
  res.json({
    success: true,
    totalEvents: eventBus.getHistory().length,
    events: eventBus.getHistory()
  });
});

// Bản đồ Topology hệ thống SOA & Reverse Proxy
app.get('/api/v1/system/topology', (req, res) => {
  res.json({
    success: true,
    architecture: 'Microservices / Service-Oriented Architecture (SOA)',
    gateway: {
      port: PORT,
      status: 'UP',
      proxyMode: process.env.IDENTITY_SERVICE_URL ? 'DISTRIBUTED_HTTP_PROXY' : 'IN_PROCESS_HYBRID'
    },
    services: [
      { id: 'identity-service', name: 'Identity Service', port: '5001', db: 'PostgreSQL (identity_db)', targetUrl: getOptionalEnv('IDENTITY_SERVICE_URL') ? getOptionalEnv('IDENTITY_SERVICE_URL') : 'Local Fallback', status: 'UP' },
      { id: 'catalog-service', name: 'Catalog Service', port: '5002', db: 'MongoDB (catalog_db)', targetUrl: getOptionalEnv('CATALOG_SERVICE_URL') ? getOptionalEnv('CATALOG_SERVICE_URL') : 'Local Fallback', status: 'UP' },
      { id: 'itinerary-service', name: 'Itinerary Service', port: '5003', db: 'MongoDB (itinerary_db)', cache: 'Redis Caching', targetUrl: getOptionalEnv('ITINERARY_SERVICE_URL') ? getOptionalEnv('ITINERARY_SERVICE_URL') : 'Local Fallback', status: 'UP' },
      { id: 'booking-service', name: 'Booking Service', port: '5004', db: 'PostgreSQL (booking_db)', lock: 'Redis Distributed Lock (15m)', targetUrl: getOptionalEnv('BOOKING_SERVICE_URL') ? getOptionalEnv('BOOKING_SERVICE_URL') : 'Local Fallback', status: 'UP' },
      { id: 'payment-service', name: 'Payment Service', port: '5005', db: 'PostgreSQL (payment_db)', pubsub: 'Redis Pub/Sub Bus', targetUrl: getOptionalEnv('PAYMENT_SERVICE_URL') ? getOptionalEnv('PAYMENT_SERVICE_URL') : 'Local Fallback', status: 'UP' }
    ],
    routes: getProxyRoutesRegistry(),
    broker: {
      type: 'Redis Pub/Sub Event Bus',
      events: ['ORDER_CREATED', 'PAYMENT_SUCCESS', 'PAYMENT_FAILED', 'ORDER_CONFIRMED']
    }
  });
});

// Gateway health checks
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    service: 'API Gateway (SOA Core & Reverse Proxy)',
    timestamp: new Date().toISOString()
  });
});

app.get('/health', (req, res) => {
  res.json({
    status: 'UP',
    service: 'API Gateway (SOA Core & Reverse Proxy)',
    port: PORT,
    timestamp: new Date().toISOString()
  });
});

// ==========================================
// 6. ERROR HANDLING
// ==========================================
app.use(notFound);
app.use(errorHandler);

// ==========================================
// 7. START GATEWAY SERVER
// ==========================================
const server = app.listen(PORT, '0.0.0.0', () => {
  if (process.env.NODE_ENV !== 'test') {
    console.log(`\n======================================================`);
    console.log(`[API Gateway SOA] Đang chạy tại: http://localhost:${PORT}`);
    console.log(`[Swagger / OpenAPI]:      http://localhost:${PORT}/api-docs`);
    console.log(`[Microservices Topology]: http://localhost:${PORT}/api/v1/system/topology`);
    console.log(`[Reverse Proxy Routes]:   http://localhost:${PORT}/api/v1/system/proxy/routes`);
    console.log(`[Event Bus Monitor]:     http://localhost:${PORT}/api/v1/system/events`);
    console.log(`======================================================\n`);
  }
});

export { app, server };
export default app;
