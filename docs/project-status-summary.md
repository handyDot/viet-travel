# 📊 BÁO CÁO TỔNG QUAN & HIỆN TRẠNG DỰ ÁN BAMBOOTRAVEL
> **Hệ Thống Đặt Tour & Dịch Vụ Du Lịch Kiến Trúc Hướng Dịch Vụ (SOA Microservices Fullstack)**  
> **Cập nhật:** Tháng 12/2026 | **Phiên bản:** 1.0.0

---

## 1. 🏛️ Tổng Quan Kiến Trúc Hệ Thống (Architecture Overview)

Dự án áp dụng mô hình **Kiến trúc Hướng Dịch vụ (Service-Oriented Architecture - SOA)** kết hợp **Hệ thống Hướng Sự kiện (Event-Driven Architecture)**, phân tách hoàn toàn giữa tầng Frontend, API Gateway và 5 Microservices nghiệp vụ độc lập:

```mermaid
flowchart TD
    Client["Frontend Client\n(React 18 + Vite + Tailwind CSS)"] -->|HTTP / REST| Gateway["API Gateway\n(Node.js / Express - Port 5000)"]
    
    Gateway -->|JWT / RBAC / Reverse Proxy| IdS["1. Identity Service\n(Port 5001)"]
    Gateway -->|Reverse Proxy| CatS["2. Catalog Service\n(Port 5002)"]
    Gateway -->|Reverse Proxy / Circuit Breaker| ItinS["3. Itinerary Service\n(Port 5003)"]
    Gateway -->|Reverse Proxy| BookS["4. Booking Service\n(Port 5004)"]
    Gateway -->|Reverse Proxy| PayS["5. Payment Service\n(Port 5005)"]
    
    BookS -.->|Publish: ORDER_CREATED| Redis[("Redis 7 Pub/Sub Bus\n(Port 6379)")]
    Redis -.->|Subscribe| PayS
    PayS -.->|Publish: PAYMENT_SUCCESS / FAILED| Redis
    Redis -.->|Subscribe| BookS

    IdS --- PG1[("Postgres: identity_db")]
    BookS --- PG2[("Postgres: booking_db")]
    PayS --- PG3[("Postgres: payment_db")]
    CatS --- MG1[("MongoDB: catalog_db")]
    ItinS --- MG2[("MongoDB: itinerary_db")]
```

### Điểm nhấn kiến trúc:
1. **API Gateway (`Port 5000`)**:
   - Điểm tiếp nhận yêu cầu tập trung duy nhất (Single Entry Point).
   - Module **Reverse Proxy** định tuyến chuẩn SOA đến 5 microservices.
   - Xác thực tập trung JWT Bearer Token, kiểm tra quyền hạn **RBAC** (`CONSUMER`, `ADMIN`).
   - Tích hợp tài liệu đặc tả chuẩn quốc tế **OpenAPI 3.0 / Swagger UI** tại `/api-docs`.
   - Gắn mã truy vết `Correlation ID` xuyên suốt qua các tầng dịch vụ.

2. **Cơ chế lưu trữ đa dạng (Polyglot Persistence)**:
   - **PostgreSQL 16**: Quản lý dữ liệu giao dịch và quan hệ chặt chẽ (`identity_db`, `booking_db`, `payment_db`).
   - **MongoDB 7**: Lưu trữ cấu trúc document phi cấu trúc linh hoạt (`catalog_db`, `itinerary_db`).
   - **Redis 7**: Làm Message Broker cho Pub/Sub Bus, bộ nhớ đệm (Cache), và khóa phân tán (Distributed Lock).
   - **In-Memory Fallback Mechanism**: Toàn bộ microservices và Event Bus đều hỗ trợ tự động chuyển sang chế độ Mock In-Memory khi môi trường chưa kết nối Database vật lý, giúp kiểm thử và chạy dev độc lập siêu tốc.

---

## 2. ⚙️ Chi Tiết 5 Backend Microservices

| Service | Port | Database Chính | Vai Trò & Tính Năng Trọng Tâm |
| :--- | :---: | :---: | :--- |
| **Identity Service** | `5001` | PostgreSQL / In-Memory | Quản lý người dùng, phân quyền RBAC (`CONSUMER`, `ADMIN`), xác thực JWT Bearer, đăng nhập nhanh qua Google OAuth (Google Identity Services token verification), đổi mật khẩu, khôi phục mật khẩu qua mã OTP gửi về Email. |
| **Catalog Service** | `5002` | MongoDB (`catalog_db`) | Quản lý danh mục: Tour trọn gói (`isFlashSale`), Khách sạn/Resort, Vé máy bay (giá động), Combo máy bay (liên kết DB Khách sạn + Vé bay), Điểm đến và **Banner khuyến mãi trang chủ động**. Hỗ trợ tìm kiếm theo 63 tỉnh thành Việt Nam, lọc theo giá, thời lượng, hạng sao, vị trí địa lý. |
| **Itinerary Service** | `5003` | MongoDB (`itinerary_db`) | Lập lịch trình cá nhân hóa & Trợ lý AI Gemini (`@google/genai`), lưu xuống MongoDB `itinerary_db.itineraries`, tích hợp **Circuit Breaker** và **Redis Cache** tự làm mới theo `catalog:version`. |
| **Booking Service** | `5004` | PostgreSQL / In-Memory | Xử lý tạo và quản lý đơn đặt chỗ (Tour, Vé máy bay, Khách sạn). Áp dụng **Redis Distributed Lock** giữ chỗ trong 15 phút chống đặt trùng chỗ (overbooking). Đóng vai trò **Event Producer** phát sự kiện `ORDER_CREATED`. |
| **Payment Service** | `5005` | PostgreSQL / In-Memory | Quản lý đối soát và xử lý giao dịch. Tự động sinh mã **VietQR** chuyển khoản chính xác theo đơn, tích hợp cổng **PayOS**. Đóng vai trò **Event Consumer** lắng nghe `ORDER_CREATED` và **Event Producer** phát sự kiện `PAYMENT_SUCCESS` / `PAYMENT_FAILED`. |

---

## 3. 💻 Phân Hệ Giao Diện Người Dùng (Frontend Client)

Xây dựng trên nền tảng **React 18 + Vite + Tailwind CSS**, hỗ trợ thiết kế Responsive đa nền tảng (Desktop, Tablet, Mobile).

### 3.1. Các Phân Trang Người Dùng (Customer Routes)
* **`/` (Trang Chủ)**:
  * **HeroPromoBanners động**: Banners khuyến mãi lấy trực tiếp từ API `/api/banners`, hiển thị nhãn nổi bật, hình ảnh sắc nét. Khi click, tự động mở chi tiết tour tương ứng để khách hàng xem thông tin và đặt chỗ.
  * Form tìm kiếm tổng hợp: Tour, Vé máy bay, Khách sạn, Combo.
  * Các khối nội dung: *Tour trọn gói nổi bật*, *Flash Sale chớp nhoáng*, *Combo tiết kiệm*, *Về chúng tôi*.
* **`/tours`**: Bộ lọc tour chuyên sâu (điểm đi, điểm đến, ngày khởi hành, khoảng giá), xem nhanh chi tiết tour qua modal và tiến hành đặt chỗ.
* **`/flights`**: Tìm kiếm vé máy bay, chọn chuyến bay, hãng bay, hạng vé, đặt vé máy bay trực tiếp qua modal.
* **`/hotels`**: Tra cứu khách sạn/resort theo địa phương, hạng sao, giá phòng.
* **`/combos`**: Các gói combo du lịch kết hợp linh hoạt.
* **`/account`**: Quản lý thông tin tài khoản:
  * **Sticky Sidebar**: Thanh bên trượt êm ái theo màn hình khi cuộn trang, giữ khoảng cách cố định đỉnh trang, không đè lên footer.
  * Quản lý thông tin cá nhân (họ tên, email, số điện thoại).
  * Lịch sử đơn hàng & tour đã đặt (hỗ trợ mở lại popup VietQR để thanh toán tiếp các đơn đang chờ).
  * Đổi mật khẩu đăng nhập an toàn.

### 3.2. Hệ Thống Modal Toàn Cục (Global Modals)
* **`AuthModal`**: Đăng nhập, Đăng ký, Quên mật khẩu qua OTP email, Đăng nhập Google một chạm. Mã nguồn đã được gộp gọn, ẩn token dev, form có placeholder tự nhiên.
* **`BookingModal`**: Nhập thông tin hành khách, lựa chọn phương thức thanh toán.
* **`VietQRPaymentModal`**: Quét mã QR thanh toán ngân hàng tự động kèm thời gian đếm ngược.
* **`TourQuickViewModal`**: Xem nhanh thông tin chi tiết lịch trình tour.

### 3.3. Phân Hệ Quản Trị Hệ Thống (`/admin` & `/admin/:tab`)
* **`AdminPage.jsx`** + **`AdminSidebar.jsx`**:
  * Giao diện quản trị riêng gồm **10 tab hoạt động**: `orders` (Đơn hàng), `transactions` (Giao dịch PayOS), `users` (Người dùng & RBAC), `tours` (Tour du lịch), `hotels` (Khách sạn & Resort), `flights` (Vé máy bay), `combos` (Combo tiết kiệm), `banners` (Banner trang chủ), `topology` (Trạng thái dịch vụ) và `events` (Nhật ký hệ thống Redis Pub/Sub).
  * Cung cấp lối tắt về Trang chủ, Swagger API Docs (`/api-docs`), tự động đếm số lượng từng phân hệ và cập nhật trạng thái microservices.

---

## 4. 🧹 Những Cải Tiến & Dọn Dẹp Mã Nguồn Gần Đây

1. **Chuẩn hóa xác thực (Auth)**:
   - Loại bỏ file dư thừa `AuthView.jsx` (trùng lặp code với `AuthModal.jsx`), hợp nhất toàn bộ luồng vào `AuthModal.jsx`.
   - Bổ sung placeholder đầy đủ, tự nhiên cho các ô nhập liệu.
   - Xóa bỏ biến `devResetToken` trong client state để tránh rò rỉ token trên React DevTools.
2. **Tối ưu trang Account**:
   - Sử dụng sticky sidebar bám theo màn hình khi cuộn, kéo gọn nút đăng xuất lên trên, loại bỏ khoảng trắng dư thừa.
3. **Động hóa HeroBanner**:
   - Chuyển dữ liệu banner từ hard-code tĩnh sang API động `/api/banners`.
   - Xây dựng form quản trị Banner trong Admin Portal cho phép tùy biến ảnh, tiêu đề, nhãn và liên kết tới tour.
4. **Tái cấu trúc Admin Portal**:
   - Loại bỏ `AdminHeader.jsx` cồng kềnh, chuyển các lối tắt Trang chủ và Swagger xuống Sidebar.
   - Tách thanh điều hướng thành file riêng `AdminSidebar.jsx` để dễ bảo trì.
   - Xóa bỏ file trùng lặp `AdminSiderbar.jsx` (do lỗi chính tả), chuẩn hóa duy nhất một file `AdminSidebar.jsx`.
   - Đưa nút "Đổi vai trò" xuống đáy sidebar và xóa bỏ khối Admin User Profile theo yêu cầu.
5. **Sửa lỗi API thanh toán**:
   - Bổ sung alias route `/payments/transactions` trong Payment Service để tránh lỗi 404 khi Admin tra cứu lịch sử giao dịch.

---

## 5. 🚀 Hướng Dẫn Vận Hành & Kiểm Thử

### 5.1. Khởi Chạy Môi Trường Cục Bộ (In-Memory Development)
Không cần cài đặt cơ sở dữ liệu vật lý:
```bash
# Cài đặt tất cả phụ thuộc
npm run install:all

# Khởi chạy đồng thời API Gateway (5000) và Client (5173)
npm run dev
```

### 5.2. Khởi Chạy Toàn Bộ 14 Containers Bằng Docker Compose
Triển khai hệ thống đầy đủ bao gồm Microservices, DBs, Cache và Web Viewers:
```bash
docker compose up -d --build
```
* **Frontend Web**: `http://localhost:5173` (hoặc `http://localhost:80`)
* **API Gateway & Swagger API Docs**: `http://localhost:5000/api-docs`
* **pgAdmin 4 (Postgres Viewer)**: `http://localhost:5050`
* **Mongo Express (Mongo Viewer)**: `http://localhost:8081`
* **Redis Commander (Redis Viewer)**: `http://localhost:8082`
* **Adminer (Universal DB Viewer)**: `http://localhost:8083`

### 5.3. Kiểm Thử Tự Động (Integration Testing)
Tệp `tests/soa-integration.test.js` chứa 8 kịch bản kiểm thử tích hợp xuyên suốt:
1. Health Check & Microservices Topology.
2. Identity Service: Đăng nhập & sinh JWT token.
3. Identity Service: Đăng ký người dùng mới.
4. API Gateway: Xác thực JWT token tại middleware (401 vs 200).
5. API Gateway: Phân quyền RBAC (403 Forbidden).
6. Catalog Service: CRUD địa điểm, khách sạn, tour.
7. Itinerary Service: Ngắt mạch Circuit Breaker.
8. Booking + Payment: Luồng Pub/Sub bất đồng bộ qua Redis Event Bus.

---

## 6. 📋 Trạng Thái Tổng Kết

* **Frontend**: Codebase sạch, tuân thủ kiến trúc component hóa cao, build Vite production thành công 100% (`npm run build --prefix client`).
* **Backend**: 5 Microservices hoạt động độc lập, liên kết chặt chẽ qua API Gateway và Event Bus, có fallback in-memory mạnh mẽ.
* **Tài liệu & Đặc tả**: Swagger OpenAPI 3.0 đầy đủ, sơ đồ kiến trúc và cơ sở dữ liệu đồng bộ.
