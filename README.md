# BambooTravel — Nền Tảng Du Lịch Kiến Trúc Hướng Dịch Vụ (SOA / Microservices)

**Môn học:** Phát Triển Phần Mềm Hướng Dịch Vụ  
**Công nghệ lõi:** Express.js (API Gateway & 5 Microservices) · React 18 · Vite · Tailwind CSS · PostgreSQL 16 · MongoDB 7 · Redis 7 · Google Gemini AI · PayOS VietQR

BambooTravel là nền tảng đặt **Tour du lịch, Khách sạn & Resort, Vé máy bay, Combo tiết kiệm** và **Trợ lý AI gợi ý lịch trình**, được xây dựng theo mô hình **Kiến trúc Hướng Dịch vụ (SOA)** kết hợp **Event-Driven Architecture** qua Redis Pub/Sub và nguyên tắc **Database-per-Service**.

---

## Mục lục

1. [Kiến trúc tổng thể & 5 Microservices lõi](#1-kiến-trúc-tổng-thể--5-microservices-lõi)
2. [Giao tiếp đồng bộ, bất đồng bộ & API Gateway](#2-giao-tiếp-đồng-bộ-bất-đồng-bộ--api-gateway)
3. [Thiết kế Cơ sở dữ liệu (Database-per-Service)](#3-thiết-kế-cơ-sở-dữ-liệu-database-per-service)
4. [Giao diện người dùng & Tính năng chính](#4-giao-diện-người-dùng--tính-năng-chính)
5. [Cấu trúc thư mục dự án](#5-cấu-trúc-thư-mục-dự-án)
6. [Cài đặt, biến môi trường & khởi chạy](#6-cài-đặt-biến-môi-trường--khởi-chạy)
7. [Triển khai Docker Compose (14 Containers) & Database Viewers](#7-triển-khai-docker-compose-14-containers--database-viewers)
8. [Kiểm thử & Tài liệu chi tiết](#8-kiểm-thử--tài-liệu-chi-tiết)

---

## 1. Kiến trúc tổng thể & 5 Microservices lõi

```mermaid
flowchart TD
    Client["Frontend Client\n(React 18 + Vite + Tailwind CSS)"] -->|HTTP / REST| Gateway["API Gateway\n(Express - Port 5000)"]

    Gateway -->|JWT / RBAC / Reverse Proxy| IdS["1. Identity Service\n(Port 5001)"]
    Gateway -->|Reverse Proxy| CatS["2. Catalog Service\n(Port 5002)"]
    Gateway -->|Reverse Proxy| ItinS["3. Itinerary Service\n(Port 5003)"]
    Gateway -->|Reverse Proxy| BookS["4. Booking Service\n(Port 5004)"]
    Gateway -->|Reverse Proxy| PayS["5. Payment Service\n(Port 5005)"]

    ItinS -->|HTTP + Circuit Breaker| CatS
    ItinS -.->|Cache & Chat| Redis[("Redis 7\n(Port 6379)\nPub/Sub · Cache · Lock")]
    BookS -.->|Distributed Lock 15m\nPublish ORDER_CREATED| Redis
    Redis -.->|Subscribe| PayS
    PayS -.->|Publish PAYMENT_SUCCESS / FAILED| Redis
    Redis -.->|Subscribe| BookS

    IdS --- PG1[("PostgreSQL\nidentity_db")]
    BookS --- PG2[("PostgreSQL\nbooking_db")]
    PayS --- PG3[("PostgreSQL\npayment_db")]
    CatS --- MG1[("MongoDB\ncatalog_db")]
    ItinS --- MG2[("MongoDB\nitinerary_db")]
```

### Nhóm người dùng (Actors) & Phân quyền RBAC
- **Khách hàng (`CONSUMER`)**: Tra cứu tour, khách sạn, vé máy bay, combo; trò chuyện với Trợ lý AI; đặt chỗ, thanh toán mã VietQR qua PayOS và quản lý đơn hàng cá nhân.
- **Quản trị viên (`ADMIN`)**: Truy cập cổng `/admin` gồm **10 phân hệ quản trị** (`orders`, `transactions`, `users`, `tours`, `hotels`, `flights`, `combos`, `banners`, `topology`, `events`).

### Danh sách 5 Microservices

| STT | Microservice | Port | CSDL Độc Lập | Trách nhiệm & Cơ chế kỹ thuật |
|:---:|---|:---:|---|---|
| **1** | **Identity Service** | `5001` | PostgreSQL (`identity_db`) | Quản lý người dùng, RBAC (`ADMIN`, `CONSUMER`), đăng nhập Email/SĐT + JWT, **Google OAuth**, đổi mật khẩu và khôi phục mật khẩu qua **OTP gửi Gmail OAuth2**. |
| **2** | **Catalog Service** | `5002` | MongoDB (`catalog_db`) | Quản lý **Tour** (cờ `isFlashSale`, khớp tên tour & 63 tỉnh thành Việt Nam), **Khách sạn**, **Vé máy bay** (giá động theo chặng/hãng/khung giờ/cận ngày), **Combo máy bay** liên kết DB Khách sạn + Vé bay, **Điểm đến** và **Banner trang chủ động** (tự làm mới `catalog:version` trên Redis). |
| **3** | **Itinerary Service** | `5003` | MongoDB (`itinerary_db`) | Lập lịch trình du lịch & **AI Chatbot (`@google/genai`)** tư vấn theo dữ liệu Catalog thật; lưu trữ lịch trình xuống MongoDB `itinerary_db.itineraries`, áp dụng **Circuit Breaker** và **Redis Cache** tự đồng bộ theo `catalog:version`. |
| **4** | **Booking Service** | `5004` | PostgreSQL (`booking_db`) | Xử lý đặt chỗ & đơn hàng (`PENDING_PAYMENT`, `CONFIRMED`, `CANCELLED`); dùng **Redis Distributed Lock (15 phút)** chống đặt trùng, gửi vé điện tử qua email và phát sự kiện `ORDER_CREATED`. |
| **5** | **Payment Service** | `5005` | PostgreSQL (`payment_db`) | Tích hợp **PayOS / VietQR**, xác minh chữ ký webhook & đối soát giao dịch (`INITIATED`, `SUCCESS`, `FAILED`), phát sự kiện `PAYMENT_SUCCESS` / `PAYMENT_FAILED`. |

> **Chế độ In-Memory Fallback:** Cả 5 microservices và Event Bus đều hỗ trợ fallback sang dữ liệu trong bộ nhớ khi chưa kết nối PostgreSQL, MongoDB hoặc Redis, giúp chạy phát triển cục bộ hoặc kiểm thử nhanh chỉ với một lệnh.

---

## 2. Giao tiếp đồng bộ, bất đồng bộ & API Gateway

### API Gateway (`services/api-gateway/index.js` — Port `5000`)
- **Single Entry Point & Reverse Proxy:** Định tuyến tới 5 microservices qua HTTP Proxy (trong Docker) hoặc **In-Process Hybrid Fallback** (khi chạy gộp bằng Node cục bộ).
- **Bảo mật tập trung:** Middleware `authenticateJWT` / `optionalJWT` xác thực JWT Bearer Token và `requireRole('ADMIN')` kiểm tra quyền ở các route quản trị và thao tác đơn hàng/danh mục.
- **Tracing & Tài liệu API:** Gắn `Correlation ID` xuyên suốt request và cung cấp **Swagger UI (OpenAPI 3.0)**:
  - Interactive Swagger UI: `http://localhost:5000/api-docs`
  - Đặc tả JSON: [docs/openapi-specification.json](docs/openapi-specification.json)
  - Topology & Monitoring: `/api/v1/system/topology`, `/api/v1/system/proxy/routes`, `/api/v1/system/events` (Admin).

### Giao tiếp đồng bộ (Synchronous HTTP/REST)
- **Client → API Gateway → Itinerary Service (`5003`) → Catalog Service (`5002`)**: Lấy dữ liệu tour/khách sạn/chuyến bay/combo/điểm đến qua **Circuit Breaker** để tổng hợp lịch trình chi tiết và tư vấn bằng Gemini AI.
- **Payment Service (`5005`) → Booking Service (`5004`)**: Đồng bộ bổ sung trạng thái đơn hàng sang `CONFIRMED` khi thanh toán xác nhận thành công.

### Giao tiếp bất đồng bộ (Event-Driven qua Redis Pub/Sub)
- **Tạo đơn hàng:** `Booking Service` tạo đơn (`PENDING_PAYMENT`) → phát `ORDER_CREATED` → `Payment Service` chuẩn bị bản ghi giao dịch (`INITIATED`).
- **Thanh toán thành công:** Khách hàng quét QR PayOS → webhook/đối soát cập nhật giao dịch `SUCCESS` → phát `PAYMENT_SUCCESS` → `Booking Service` chuyển đơn sang `CONFIRMED`.
- **Thanh toán thất bại / hủy:** Phát `PAYMENT_FAILED` → `Booking Service` cập nhật đơn sang `CANCELLED` và giải phóng khóa giữ chỗ.

> Xem chi tiết luồng tuần tự tại [docs/sequence-diagram.md](docs/sequence-diagram.md) và ca sử dụng tại [docs/use-case-diagram.md](docs/use-case-diagram.md).

---

## 3. Thiết kế Cơ sở dữ liệu (Database-per-Service)

### PostgreSQL 16 (3 Database độc lập)
- **`identity_db`** ([database/postgres/01_identity_db.sql](database/postgres/01_identity_db.sql)): `users`, `roles`, `permissions`, `user_roles`, `role_permissions`, `password_resets`.
- **`booking_db`** ([database/postgres/02_booking_db.sql](database/postgres/02_booking_db.sql)): `orders`, `order_items`.
- **`payment_db`** ([database/postgres/03_payment_db.sql](database/postgres/03_payment_db.sql)): `transactions`.

### MongoDB 7 (2 Database độc lập)
- **`catalog_db`** ([database/mongo/catalog_schema.json](database/mongo/catalog_schema.json)): Collections `tours`, `hotels`, `flights`, `combos`, `destinations`, `banners`.
- **`itinerary_db`** ([database/mongo/itinerary_schema.json](database/mongo/itinerary_schema.json)): Collection `itineraries` lưu lịch trình theo ngày và khung giờ hoạt động.

---

## 4. Giao diện người dùng & Tính năng chính

Frontend xây dựng bằng **React 18 + Vite + Tailwind CSS + Lucide React** theo hệ thống thiết kế **Editorial BambooTravel** ([docs/design-system.md](docs/design-system.md)):
- **Nhận diện & Bảng màu ([client/tailwind.config.js](client/tailwind.config.js), [client/src/index.css](client/src/index.css)):** Tông chủ đạo xanh tre (`bamboo`), điểm nhấn đất nung (`terracotta`), phụ trợ `lagoon`, nền kem ấm `cream` (`#f6f2ea`); kết hợp font serif `Fraunces` cho tiêu đề/giá và `Be Vietnam Pro` cho nội dung.
- **Bộ khung giao diện dùng chung ([client/src/components/layout/](client/src/components/layout/index.js)):** `BrandMark`, `MainHeader`, `MainFooter`, `SectionHeading`, `LayeredPromoCard`, `HorizontalCarousel`, `DetailPageShell`, `DetailGallery`, `BookingAside` (kèm `MobileBookBar`), `CheckoutSteps`.
- **Các màn hình chính ([client/src/App.jsx](client/src/App.jsx)):**
  - **Trang chủ (`/`):** Slider banner khuyến mãi động (`/api/v1/catalog/banners`), lối tắt nhanh 4 dịch vụ trên mobile/tablet, mục `01` Tour trọn gói lọc theo vùng miền động (kèm menu `Khác ▾` khi Admin thêm vùng mới), `02` Ưu đãi giờ chót (`isFlashSale`), `03` Combo vé bay + phòng, `04` Về chúng tôi.
  - **Tìm kiếm & Chi tiết dịch vụ:** `/tours`, `/tours/search`, `/tours/:id`, `/hotels`, `/hotels/search`, `/hotels/:id`, `/flights`, `/flights/search`, `/flights/booking`, `/booking/flight/:id`, `/combos`, `/combos/search`, `/combos/:id`, `/destinations/:id`. Toàn bộ bộ lọc Tour, Khách sạn, Vé máy bay, Combo đều đồng bộ tùy chọn & ngày mặc định động từ Backend API và có phân trang dùng chung (`Pagination`).
  - **Đặt chỗ & Thanh toán PayOS:** `/booking`, `/booking/:type/:id`, `/booking/flight/:id`, `/payment/:orderId` hỗ trợ sinh mã QR VietQR từ PayOS, đếm ngược giữ chỗ và kiểm tra trạng thái thanh toán tự động.
  - **Xác thực & Tài khoản (`/account/:tab`):** `AuthModal` hỗ trợ Đăng nhập, Đăng ký (kèm chọn Tỉnh/Thành & Quận/Huyện), Google OAuth một chạm, Khôi phục mật khẩu OTP qua email (3 bước); trang tài khoản quản lý hồ sơ, đơn hàng và đổi mật khẩu.
  - **Trợ lý AI Du lịch (`AiAssistantWidget`):** Hộp chat nổi ở góc dưới phải, kết nối `/api/v1/itineraries/chat` tư vấn lịch trình từng buổi và dẫn trực tiếp tới dịch vụ phù hợp.
  - **Cổng Quản trị (`/admin/:tab`):** Giao diện riêng kèm `AdminSidebar` gồm **10 tab**: `orders`, `transactions`, `users`, `tours`, `hotels`, `flights`, `combos`, `banners`, `topology`, `events`.

---

## 5. Cấu trúc thư mục dự án

```text
du_lich/
├── client/                         # Frontend React 18 + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/             # layout/, home/, tour/, hotel/, transport/, combo/, auth/, itinerary/, admin/
│   │   ├── pages/                  # HomePage, *DetailPage, SearchResultsPages, BookingPage, FlightBookingPage, PaymentPage, AccountPage, AdminPage
│   │   ├── utils/                  # catalogSearchUtils.js (đồng bộ tùy chọn tìm kiếm & ngày động)
│   │   ├── data/                   # Dữ liệu hành chính Việt Nam (Tỉnh/Thành, Phường/Xã)
│   │   ├── App.jsx                 # React Router & Global Modals
│   │   └── index.css               # Design tokens & editorial utility classes
│   ├── Dockerfile
│   └── tailwind.config.js
├── services/
│   ├── api-gateway/                # Express API Gateway, JWT/RBAC, Reverse Proxy, Swagger UI (Port 5000)
│   ├── identity-service/           # Auth, RBAC, Google OAuth, Gmail OTP Mailer (Port 5001)
│   ├── catalog-service/            # Tours, Hotels, Flights (flightPricing.js), Combos (comboPricing.js), Banners (Port 5002)
│   ├── itinerary-service/          # AI Gemini Planner, Circuit Breaker, Redis Cache (Port 5003)
│   ├── booking-service/            # Checkout, Redis Distributed Lock, E-Ticket Mailer (Port 5004)
│   ├── payment-service/            # PayOS VietQR, Webhook Verification, Event Bus (Port 5005)
│   └── shared/                     # Redis client, EventBus, CircuitBreaker, Shared Gmail OAuth2 Mailer
├── database/
│   ├── postgres/                   # SQL DDL & cấu hình pgAdmin servers.json
│   ├── mongo/                      # Init script & JSON schemas cho Catalog / Itinerary
│   └── seed.js
├── docs/                           # Tài liệu thiết kế, OpenAPI 3.0, sơ đồ UML & Design System
├── tests/                          # SOA Integration Test & Docker Smoke Test scripts
├── docker-compose.yml              # Cấu hình chạy 14 containers
└── package.json
```

---

## 6. Cài đặt, biến môi trường & khởi chạy

### Biến môi trường (`.env`)
Toàn bộ cấu hình cổng, kết nối CSDL, khóa bảo mật và tích hợp ngoài được tập trung trong file `.env` ở thư mục gốc (nạp thống nhất qua `services/shared/env.js`):

```env
JWT_SECRET=...
GOOGLE_LOGIN_CLIENT_IDS=...

# Cổng Gateway & Microservices (chế độ In-Process / local)
GATEWAY_PORT=5000
IDENTITY_PORT=5001
CATALOG_PORT=5002
ITINERARY_PORT=5003
BOOKING_PORT=5004
PAYMENT_PORT=5005
CLIENT_ORIGIN=http://localhost:5173
CLIENT_URL=http://localhost:5173

# PostgreSQL, MongoDB & Redis
POSTGRES_HOST=127.0.0.1
POSTGRES_PORT=5432
POSTGRES_USER=postgres
POSTGRES_PASSWORD=password123
IDENTITY_DB_NAME=identity_db
BOOKING_DB_NAME=booking_db
PAYMENT_DB_NAME=payment_db
CATALOG_MONGO_URI=mongodb://127.0.0.1:27017/catalog_db
CATALOG_MONGO_DB_NAME=catalog_db
ITINERARY_MONGO_URI=mongodb://127.0.0.1:27017/itinerary_db
ITINERARY_MONGO_DB_NAME=itinerary_db
REDIS_HOST=127.0.0.1
REDIS_PORT=6379

# Gmail OAuth2 (gửi mã OTP đặt lại mật khẩu & vé điện tử)
EMAIL_USER=...
CLIENT_ID=...
CLIENT_SECRET=...
REDIRECT_URI=...
REFRESH_TOKEN=...

# Google Gemini AI (Trợ lý lịch trình thông minh)
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_CHAT_MODEL=gemini-3.5-flash-lite
GEMINI_TIMEOUT_MS=28000
GEMINI_THINKING_LEVEL=low
ITINERARY_PROXY_TIMEOUT_MS=40000

# PayOS & Sweeper quá hạn giữ chỗ
PAYOS_CLIENT_ID=...
PAYOS_API_KEY=...
PAYOS_CHECKSUM_KEY=...
PAYOS_API_BASE=https://api-merchant.payos.vn/v2/payment-requests
PAYMENT_TIMEOUT_MS=900000
BOOKING_SWEEPER_INTERVAL_MS=60000
PAYMENT_SWEEPER_INTERVAL_MS=60000
```

### Khởi chạy phát triển cục bộ

**Cách A — Chạy toàn bộ API Gateway + 5 Services In-Process & Vite trên máy (không bật Docker `api-gateway`):**
```bash
# 1. Cài đặt dependencies cho cả root (backend) và client (frontend)
npm run install:all

# 2. Chạy đồng thời API Gateway (5000) và Vite Client (5173)
npm run dev
```

**Cách B — Chạy Backend/DB bằng Docker + Frontend Vite hot-reload (`npm run client`):**
```bash
# Build lại các container backend (không chạy container frontend để nhường cổng 5173 cho Vite)
docker compose up -d --build --scale frontend=0

# Chỉ chạy Vite dev server cho client/ (không dùng npm run dev để tránh trùng cổng 5000 với Docker api-gateway)
npm run client
```

Các lệnh hữu ích khác trong `package.json`:
- `npm run server` / `npm run gateway`: Chỉ chạy API Gateway (tích hợp sẵn 5 services in-process fallback).
- `npm run client`: Chỉ chạy Vite dev server cho `client/`.
- `npm run build`: Build production bundle cho frontend (`client/dist`).

**Địa chỉ truy cập khi chạy local:**
- Giao diện Web: `http://localhost:5173`
- API Gateway: `http://localhost:5000`
- Swagger / OpenAPI UI: `http://localhost:5000/api-docs`
- Topology hệ thống: `http://localhost:5000/api/v1/system/topology`

---

## 7. Triển khai Docker Compose (14 Containers) & Database Viewers

Hệ thống được cấu hình đầy đủ trong [docker-compose.yml](docker-compose.yml) với **14 containers** trên mạng `dulich-network`:

```bash
# Build và khởi chạy toàn bộ 14 containers
docker compose up --build -d

# Theo dõi log
docker compose logs -f

# Dừng và gỡ containers
docker compose down
```

### Danh sách 14 Containers

| Nhóm | Container | Service / Image | Cổng Host |
|---|---|---|:---:|
| **Database & Broker** | `dulich_postgres` | PostgreSQL 16 Alpine (`identity_db`, `booking_db`, `payment_db`) | `5432` |
| | `dulich_mongodb` | MongoDB 7 Jammy (`catalog_db`, `itinerary_db`) | `27017` |
| | `dulich_redis` | Redis 7 Alpine (Pub/Sub, Cache, Distributed Lock) | `6379` |
| **Microservices** | `dulich_identity_service` | Identity Service | `5001` |
| | `dulich_catalog_service` | Catalog Service | `5002` |
| | `dulich_itinerary_service` | Itinerary Service | `5003` |
| | `dulich_booking_service` | Booking Service | `5004` |
| | `dulich_payment_service` | Payment Service | `5005` |
| **Gateway & Web** | `dulich_api_gateway` | API Gateway + Swagger UI | `5000` |
| | `dulich_frontend` | React Production Bundle (Nginx) | `80`, `5173` |
| **DB Viewers** | `dulich_pgadmin` | pgAdmin 4 | `5050` |
| | `dulich_mongo_express` | Mongo Express | `8081` |
| | `dulich_redis_commander` | Redis Commander | `8082` |
| | `dulich_adminer` | Adminer | `8083` |

### Truy cập Database Viewers (trong Docker Compose)

| Công cụ | URL | Thông tin truy cập mặc định |
|---|---|---|
| **pgAdmin 4** | `http://localhost:5050` | Email: `admin@dulich.vn` · Password: `admin` *(đã mount `database/postgres/servers.json`)* |
| **Mongo Express** | `http://localhost:8081` | Mở trực tiếp *(tắt Basic Auth)* |
| **Redis Commander** | `http://localhost:8082` | Mở trực tiếp *(tự kết nối `redis:6379`)* |
| **Adminer** | `http://localhost:8083` | System: PostgreSQL · Server: `postgres` · User: `postgres` · Password: `password123` |

---

## 8. Kiểm thử & Tài liệu chi tiết

### Kiểm thử tích hợp & Smoke Test
```bash
# Chạy bộ kiểm thử tích hợp SOA (tests/soa-integration.test.js)
npm test
```
Ngoài ra dự án có sẵn script kiểm tra Docker container:
- Windows PowerShell: `tests/docker-smoke-test.ps1`
- Linux/macOS Bash: `tests/docker-smoke-test.sh`

### Tài liệu tham khảo trong `docs/`
- Báo cáo tiến độ hiện tại: [docs/bao-cao-tien-do.md](docs/bao-cao-tien-do.md)
- Báo cáo kiến trúc tổng quan: [docs/architecture-report.md](docs/architecture-report.md)
- Tổng quan hiện trạng dự án: [docs/project-status-summary.md](docs/project-status-summary.md)
- Thiết kế CSDL chi tiết: [docs/database-design.md](docs/database-design.md)
- Quy chuẩn giao diện BambooTravel: [docs/design-system.md](docs/design-system.md)
- Đặc tả OpenAPI 3.0: [docs/openapi-specification.json](docs/openapi-specification.json)
- Sơ đồ Sequence & Use Case: [docs/sequence-diagram.md](docs/sequence-diagram.md) · [docs/use-case-diagram.md](docs/use-case-diagram.md)
