# BambooTravel — Nền Tảng Du Lịch Kiến Trúc Hướng Dịch Vụ (SOA)

Nền tảng đặt **Tour du lịch, Khách sạn & Resort, Vé máy bay, Combo tiết kiệm** tích hợp **Trợ lý AI gợi ý lịch trình**, xây dựng theo kiến trúc **Microservices / SOA**, giao tiếp sự kiện qua **Redis Pub/Sub** và nguyên tắc **Database-per-Service**.

- **Frontend:** React 18 · Vite 5 · React Router DOM 7 · Tailwind CSS 3 (`Editorial BambooTravel`) · Lucide Icons
- **Backend:** Node.js (Express.js ES Modules) · API Gateway (`Swagger UI`) · 5 Microservices
- **Lưu trữ & Tích hợp:** PostgreSQL 16 · MongoDB 7 · Redis 7 · Google Gemini AI (`@google/genai`) · PayOS VietQR · Gmail OAuth2

---

## Kiến trúc hệ thống

| Dịch vụ | Cổng | CSDL | Nhiệm vụ chính |
|---|:---:|---|---|
| **API Gateway** | `5000` | — | Reverse Proxy, xác thực JWT, phân quyền RBAC, Swagger UI (`/api-docs`), SSE streaming proxy |
| **Identity Service** | `5001` | PostgreSQL (`identity_db`) | Đăng nhập Email/SĐT, Google OAuth, đổi mật khẩu, quên mật khẩu OTP qua Gmail OAuth2 |
| **Catalog Service** | `5002` | MongoDB (`catalog_db`) | Quản lý Tour (tìm 63 tỉnh thành, Flash Sale), Khách sạn, Vé máy bay & Combo giá động, Banner |
| **Itinerary Service** | `5003` | MongoDB (`itinerary_db`) + Redis | AI Chatbot SSE (`gemini-3.5-flash-lite`) cân đối 3 mức ngân sách, Circuit Breaker, lưu lịch trình |
| **Booking Service** | `5004` | PostgreSQL (`booking_db`) + Redis | Đặt chỗ song song theo tồn kho thật, Redis Lock 15p (chỗ cuối/phòng đơn), gửi vé điện tử |
| **Payment Service** | `5005` | PostgreSQL (`payment_db`) | Tạo link & mã QR VietQR PayOS, xác thực Webhook HMAC-SHA256, phát sự kiện thanh toán |

---

## Cấu trúc thư mục

```text
du_lich/
├── client/          # React 18 + Vite + Tailwind CSS + Nginx config
├── services/        # api-gateway, 5 microservices & shared/ (env, redis, eventBus, mailer, vietnamGeo)
├── database/        # SQL schema Postgres + script khởi tạo & JSON schema MongoDB
├── docs/            # Tài liệu kiến trúc, OpenAPI 3.0, ERD, sơ đồ UML, báo cáo & kịch bản demo
├── tests/           # Bộ kiểm thử tích hợp SOA (tests/soa-integration.test.js) & smoke tests
├── docker-compose.yml
└── package.json
```

---

## Hướng dẫn cài đặt & khởi chạy

### 1. Cấu hình biến môi trường (`.env`)
Sao chép [`.env.example`](.env.example) thành `.env` ở thư mục gốc (`cp .env.example .env` hoặc `Copy-Item .env.example .env` trên PowerShell), rồi điền các khóa tích hợp (nếu dùng AI Gemini, Gmail OTP, PayOS thật; để trống vẫn chạy chế độ fallback/mô phỏng):
- **Gateway & Auth:** `JWT_SECRET`, `GOOGLE_LOGIN_CLIENT_IDS`, `CLIENT_ORIGIN`, `CLIENT_URL`, các cổng `5000–5005`.
- **Database & Redis:** `POSTGRES_*`, `IDENTITY_DB_NAME`, `BOOKING_DB_NAME`, `PAYMENT_DB_NAME`, `CATALOG_MONGO_*`, `ITINERARY_MONGO_*`, `REDIS_*`.
- **Tích hợp AI & Email:** `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_CHAT_MODEL`, `EMAIL_USER`, `CLIENT_ID`, `CLIENT_SECRET`, `REFRESH_TOKEN`.
- **Thanh toán PayOS:** `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYMENT_TIMEOUT_MS`.

### 2. Chạy toàn bộ hệ thống bằng Docker Compose (14 containers — khuyên dùng)
```bash
docker compose up --build -d
```
- **Web App:** `http://localhost` *(hoặc `http://localhost:5173`)*
- **API Gateway & Swagger UI:** `http://localhost:5000/api-docs`
- **Database Viewers:** `pgAdmin :5050` · `Mongo Express :8081` · `Redis Commander :8082` · `Adminer :8083`

### 3. Chạy phát triển với Vite Hot-Reload
- **Backend/DB trên Docker + Frontend Vite local:**
  ```bash
  docker compose up -d --build --scale frontend=0
  npm run client
  ```
- **Hoặc chạy hoàn toàn local (API Gateway In-Process + Vite, có In-Memory Fallback):**
  ```bash
  npm run install:all
  npm run dev
  ```

### 4. Kiểm thử & Build
```bash
npm --prefix client run build   # Build production frontend
npm test                        # Chạy bộ kiểm thử tích hợp SOA (tests/soa-integration.test.js)
```

---

## Tài liệu chi tiết (`docs/`)

- Báo cáo kiến trúc SOA: [docs/architecture-report.md](docs/architecture-report.md)
- Thiết kế CSDL & sơ đồ luồng: [docs/database-design.md](docs/database-design.md) · [docs/sequence-diagram.md](docs/sequence-diagram.md) · [docs/use-case-diagram.md](docs/use-case-diagram.md)
- Đặc tả API OpenAPI 3.0 & Design System: [docs/openapi-specification.json](docs/openapi-specification.json) · [docs/design-system.md](docs/design-system.md)
