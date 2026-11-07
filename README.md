# 🌟 HỆ THỐNG DU LỊCH THEO KIẾN TRÚC HƯỚNG DỊCH VỤ (SOA / MICROSERVICES)
**Môn học: Phát Triển Phần Mềm Hướng Dịch Vụ**  
**Công nghệ:** Express.js (API Gateway & Microservices) + React.js + Tailwind CSS + Redis Pub/Sub + PostgreSQL + MongoDB

---

## 📑 MỤC LỤC
1. [Mục 1: Phân Rã Nghiệp Vụ (Domain Decomposition)](#1-phân-rã-nghiệp-vụ-domain-decomposition)
2. [Mục 2: Mô Hình Hóa Mục Tiêu & Phân Bổ Dịch Vụ (Goal-Service Modeling)](#2-mô-hình-hóa-mục-tiêu--phân-bổ-dịch-vụ-goal-service-modeling)
3. [Mục 3: Phân Tích Hệ Thống Con & Thiết Kế CSDL (Database-per-Service)](#3-phân-tích-hệ-thống-con--thiết-kế-cơ-sở-dữ-liệu-subsystem-analysis)
4. [Hướng Dẫn Cài Đặt & Trải Nghiệm Dự Án](#4-hướng-dẫn-cài-đặt--khởi-chạy)

---

## 1. PHÂN RÃ NGHIỆP VỤ (DOMAIN DECOMPOSITION)

Hệ thống được chia tách thành **5 Microservices lõi** độc lập và phục vụ **3 nhóm tác nhân chính (Actors)**:

### 👥 3 Nhóm Người Dùng (Actors)
1. **Khách hàng (Consumer / Traveler)**:
   - Tra cứu danh mục Khách sạn, Nhà hàng, Điểm đến.
   - Sử dụng tính năng sinh lịch trình tự động (Auto-generated Itinerary).
   - Đặt chỗ (Booking/Order) và thanh toán qua mã VietQR / Ngân hàng.
2. **Đối tác / Nhà cung cấp (Service Provider - Hotel/Restaurant Owner)**:
   - Đăng ký tài khoản doanh nghiệp.
   - Đăng tải và quản lý thông tin cơ sở Khách sạn / Nhà hàng vào Catalog.
   - Cập nhật số phòng, bàn trống và giá dịch vụ.
3. **Quản trị viên (Admin)**:
   - Quản trị tài khoản người dùng, phân quyền RBAC (Roles & Permissions).
   - Giám sát toàn bộ Đơn hàng (Orders) và Giao dịch thanh toán (Transactions).
   - Giám sát luồng sự kiện Redis Pub/Sub thời gian thực và tình trạng 5 Microservices.

### 🏛️ 5 Microservices Lõi
| STT | Tên Microservice | Trách nhiệm chính | CSDL Độc Lập |
|:---:|---|---|---|
| **1** | **Identity Service** | Quản lý Users, Roles, Permissions, xác thực JWT, RBAC | **PostgreSQL** (`identity_db`) |
| **2** | **Catalog Service** | Quản lý Khách sạn, Nhà hàng, Điểm đến, hình ảnh & reviews | **MongoDB** (`catalog_db`) |
| **3** | **Itinerary Service**| Thuật toán sinh lịch trình tự động tối ưu theo ngày & sở thích | **MongoDB** (`itinerary_db`) |
| **4** | **Booking Service**  | Quản lý giỏ hàng, đặt chỗ, vòng đời đơn hàng (Orders, OrderItems) | **PostgreSQL** (`booking_db`) |
| **5** | **Payment Service**  | Khởi tạo thanh toán VietQR, xử lý đối soát & phát sự kiện | **PostgreSQL** (`payment_db`) |

> 📄 Xem chi tiết tại: [docs/use-case-diagram.md](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/docs/use-case-diagram.md)

---

## 2. MÔ HÌNH HÓA MỤC TIÊU & PHÂN BỔ DỊCH VỤ (GOAL-SERVICE MODELING)

### 📖 RESTful API Contract (Swagger / OpenAPI 3.0)
Toàn bộ 5 Microservices được chuẩn hóa API Contract qua tài liệu OpenAPI 3.0.
- **Interactive Swagger UI**: [http://localhost:5000/api-docs](http://localhost:5000/api-docs)
- **File đặc tả JSON**: [docs/openapi-specification.json](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/docs/openapi-specification.json)

### ⚡ Luồng Giao Tiếp Đồng Bộ (Synchronous Communication)
- **ReactJS Client** $\rightarrow$ **API Gateway** $\rightarrow$ **Itinerary Service** (Port 5003) $\rightarrow$ gọi HTTP/REST sang **Catalog Service** (Port 5002) để lấy danh sách khách sạn 4 sao và nhà hàng đặc sản $\rightarrow$ Itinerary Service tính toán sắp xếp hoạt động theo từng ngày và trả về JSON lịch trình hoàn chỉnh.

### 📬 Luồng Giao Tiếp Bất Đồng Bộ (Asynchronous Event-Driven qua Redis Pub/Sub)
- **Khi tạo đơn hàng**: `Booking Service` lưu đơn (status `PENDING_PAYMENT`) $\rightarrow$ phát tán event `ORDER_CREATED` qua Redis Pub/Sub $\rightarrow$ `Payment Service` lắng nghe và chuẩn bị bản ghi giao dịch (status `INITIATED`).
- **Khi thanh toán thành công**: Khách quét mã VietQR $\rightarrow$ Webhook ngân hàng gọi vào `Payment Service` $\rightarrow$ `Payment Service` cập nhật transaction `SUCCESS` và phát tán event `PAYMENT_SUCCESS` $\rightarrow$ `Booking Service` tự động tiêu thụ event và chuyển đơn hàng sang `CONFIRMED`.
- **Khi thanh toán thất bại**: `Payment Service` phát tán `PAYMENT_FAILED` $\rightarrow$ `Booking Service` cập nhật đơn hàng thành `CANCELLED`.

> 📄 Xem sơ đồ Sequence Diagram tại: [docs/sequence-diagram.md](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/docs/sequence-diagram.md)

---

## 3. PHÂN TÍCH HỆ THỐNG CON & THIẾT KẾ CƠ SỞ DỮ LIỆU (SUBSYSTEM ANALYSIS)

Dự án áp dụng triệt để nguyên tắc **Database-per-service**:

### 🐘 1. PostgreSQL (Cho Identity, Booking, Payment Service)
- **Identity DB (`identity_db`)**:
  - Bảng `users`, `roles`, `permissions`, `user_roles`, `role_permissions` (Mô hình RBAC chuẩn).
  - File SQL DDL: [database/postgres/01_identity_db.sql](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/database/postgres/01_identity_db.sql)
- **Booking DB (`booking_db`)**:
  - Bảng `orders`, `order_items` (Quan hệ 1-n, trạng thái đơn: `PENDING_PAYMENT`, `CONFIRMED`, `CANCELLED`).
  - File SQL DDL: [database/postgres/02_booking_db.sql](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/database/postgres/02_booking_db.sql)
- **Payment DB (`payment_db`)**:
  - Bảng `transactions` (Lưu vết giao dịch VietQR, số tiền, mã tham chiếu ngân hàng FT, trạng thái `INITIATED`, `SUCCESS`, `FAILED`).
  - File SQL DDL: [database/postgres/03_payment_db.sql](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/database/postgres/03_payment_db.sql)

### 🍃 2. MongoDB (Cho Catalog, Itinerary Service)
- **Catalog DB (`catalog_db`)**:
  - Collection `hotels`: Lưu tên, địa chỉ, số sao, giá phòng, mảng hình ảnh `images`, mảng `amenities`, và mảng reviews phi cấu trúc.
  - Collection `restaurants`: Lưu tên, địa chỉ, phong cách ẩm thực, mảng `specialties`, chi phí trung bình.
  - Schema JSON: [database/mongo/catalog_schema.json](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/database/mongo/catalog_schema.json)
- **Itinerary DB (`itinerary_db`)**:
  - Collection `itineraries`: Cấu trúc lồng ghép nhiều tầng: lưu mảng `days`, trong mỗi ngày lưu mảng `activities` (khung giờ `timeSlot`, loại hoạt động `activityType`, chi phí ước tính).
  - Schema JSON: [database/mongo/itinerary_schema.json](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/database/mongo/itinerary_schema.json)

---

## 4. HƯỚNG DẪN CÀI ĐẶT & KHỞI CHẠY

### Khởi chạy nhanh ứng dụng
Chạy một lệnh duy nhất tại thư mục gốc:
```bash
npm run dev
```

- 🖥️ **Giao diện Web (ReactJS + Tailwind CSS)**: [http://localhost:5173](http://localhost:5173)
  - Thanh trên cùng cho phép chuyển đổi tức thì giữa 3 Actor:
    - 👤 **Khách hàng (Consumer)**: Tìm kiếm tour, trải nghiệm Sinh lịch trình tự động, quét mã VietQR.
    - 🏢 **Đối tác (Service Provider)**: Đăng tải Khách sạn / Nhà hàng mới vào Catalog DB.
    - 🛡️ **Quản trị viên (Admin & SOA Monitor)**: Xem sơ đồ 5 Microservices, xem nhật ký thời gian thực các event Redis Pub/Sub, quản lý Đơn hàng & Users RBAC.
- 📖 **Swagger / OpenAPI Contract UI**: [http://localhost:5000/api-docs](http://localhost:5000/api-docs)
- ⚙️ **API Gateway**: [http://localhost:5000](http://localhost:5000)
- 🔍 **Topology Kiểm tra Microservices**: [http://localhost:5000/api/v1/system/topology](http://localhost:5000/api/v1/system/topology)

---

## 5. TRIỂN KHAI VỚI DOCKER & DOCKER COMPOSE (10 CONTAINERS)

Hệ thống được đóng gói hoàn chỉnh bằng Docker với **10 containers độc lập** kết nối qua mạng `dulich-network`:

### 📦 Danh sách 10 Containers:
1. `dulich_postgres` (PostgreSQL 16) - CSDL quan hệ cho Identity, Booking, Payment.
2. `dulich_mongodb` (MongoDB 7) - CSDL tài liệu cho Catalog, Itinerary.
3. `dulich_redis` (Redis 7) - Message Broker cho Redis Pub/Sub Event Bus.
4. `dulich_identity_service` (Node.js 20 Alpine) - Port 5001.
5. `dulich_catalog_service` (Node.js 20 Alpine) - Port 5002.
6. `dulich_itinerary_service` (Node.js 20 Alpine) - Port 5003.
7. `dulich_booking_service` (Node.js 20 Alpine) - Port 5004.
8. `dulich_payment_service` (Node.js 20 Alpine) - Port 5005.
9. `dulich_api_gateway` (Node.js 20 Alpine) - Port 5000 (Swagger UI + Reverse Proxy).
10. `dulich_frontend` (Nginx Alpine) - Port 80 & 5173 (ReactJS Client).

### 🚀 Lệnh khởi chạy Docker toàn bộ hệ thống:
```bash
# Build và chạy ngầm toàn bộ 10 containers
docker compose up --build -d

# Xem log các container
docker compose logs -f

# Dừng hệ thống
docker compose down
```

Truy cập:
- Frontend: [http://localhost](http://localhost) hoặc [http://localhost:5173](http://localhost:5173)
- API Gateway & Swagger UI: [http://localhost:5000/api-docs](http://localhost:5000/api-docs)
- Giám sát Microservices Topology: [http://localhost:5000/api/v1/system/topology](http://localhost:5000/api/v1/system/topology)

---

## 6. GIAO DIỆN QUẢN LÝ CƠ SỞ DỮ LIỆU (DATABASE VIEWERS)

Hệ thống tích hợp sẵn **4 công cụ Web GUI trực quan** để theo dõi và quản lý dữ liệu Database-per-service:

| Công cụ Viewer | Cổng Port | Mục đích sử dụng | Thông tin đăng nhập |
|---|:---:|---|---|
| **pgAdmin 4** | [http://localhost:5050](http://localhost:5050) | Quản lý PostgreSQL (`identity_db`, `booking_db`, `payment_db`), xem ERD, tables, chạy SQL queries | **Email:** `admin@dulich.vn`<br/>**Password:** `admin`<br/>*(Đã cấu hình sẵn server connection)* |
| **Mongo Express** | [http://localhost:8081](http://localhost:8081) | Quản lý MongoDB (`catalog_db`, `itinerary_db`), xem collections, documents JSON, reviews, mảng hình ảnh | Mở trực tiếp *(No Auth)* |
| **Redis Commander** | [http://localhost:8082](http://localhost:8082) | Quản lý Redis, theo dõi keys, xem dữ liệu Pub/Sub Event Bus | Mở trực tiếp *(Tự động kết nối)* |
| **Adminer** | [http://localhost:8083](http://localhost:8083) | Công cụ Web GUI siêu nhẹ cho PostgreSQL | **System:** PostgreSQL<br/>**Server:** `postgres`<br/>**Username:** `postgres`<br/>**Password:** `password123` |


