# Báo Cáo Tiến Độ Dự Án BambooTravel

> **Tên dự án:** Nền tảng Du lịch Kiến trúc Hướng Dịch vụ (SOA / Microservices) — **BambooTravel**  
> **Ngày lập báo cáo:** 11/12/2026  
> **Nhánh Git hiện tại:** Làm việc trực tiếp trên working tree (sau commit `ec8570d`: *"Noi backend ve may bay voi frontend + test luong dat ve va thanh toan thanh cong"*)  
> **Trạng thái tổng quan:** Hoàn thiện các luồng nghiệp vụ cốt lõi (Tour, Khách sạn, Vé máy bay, Combo động, Thanh toán PayOS VietQR, AI Trợ lý, Admin Portal); đang trong giai đoạn tinh chỉnh giao diện & rà soát chi tiết từng service trước khi đóng gói cuối kỳ.

---

## 1. Tổng Quan Kiến Trúc & Công Nghệ Đang Vận Hành

- **Frontend Client:** React 18, React Router DOM 7, Vite 5, Tailwind CSS 3 (`Editorial BambooTravel` design system: tông `bamboo`, `terracotta`, `cream` `#f6f2ea`, font `Fraunces` + `Be Vietnam Pro`).
- **API Gateway (`services/api-gateway/index.js` — Port `5000`):** Reverse proxy tới 5 microservices (hỗ trợ chạy Docker tách container lẫn In-Process fallback khi chạy `npm run dev` / `npm test`), xác thực JWT tập trung, RBAC (`ADMIN` / `CONSUMER`), gắn `Correlation ID`, Swagger UI (`/api-docs`), và giám sát topology/events (`/api/v1/system/topology`, `/api/v1/system/events`).
- **5 Backend Microservices & Lưu trữ (Database-per-Service):**
  - `identity-service` (Port `5001`) → PostgreSQL (`identity_db`)
  - `catalog-service` (Port `5002`) → MongoDB (`catalog_db`)
  - `itinerary-service` (Port `5003`) → MongoDB (`itinerary_db` schema) + Redis Cache + Google Gemini AI (`@google/genai`)
  - `booking-service` (Port `5004`) → PostgreSQL (`booking_db`) + Redis Distributed Lock + Redis Pub/Sub
  - `payment-service` (Port `5005`) → PostgreSQL (`payment_db`) + PayOS VietQR + Redis Pub/Sub
- **Hạ tầng Docker (`docker-compose.yml`):** 14 containers (PostgreSQL 16, MongoDB 7, Redis 7, 5 Microservices, API Gateway, Frontend Nginx, pgAdmin, Mongo Express, Redis Commander, Adminer).

---

## 2. Tiến Độ Chi Tiết Theo Từng Microservice (Backend)

| Service | Trạng thái | Nghiệp vụ đã hoàn thành | Cơ sở dữ liệu & Dữ liệu thực | Điểm tồn đọng / Lưu ý kỹ thuật |
| :--- | :---: | :--- | :--- | :--- |
| **API Gateway** (`5000`) | **Hoàn thành** | Reverse proxy chuẩn SOA, ép `authenticateJWT` & `requireRole('ADMIN')` cho Admin/Catalog mutations/Booking ops, gắn `Correlation ID`, Swagger OpenAPI `/api-docs`. | Không giữ DB riêng | Khi chạy Docker song song với `npm run client`, cần `--build` để Gateway/Catalog container nhận route mới. |
| **Identity Service** (`5001`) | **Hoàn thành** | Đăng nhập Email/SĐT + JWT HMAC-SHA256, Đăng ký ép role `CONSUMER` (lưu địa chỉ Tỉnh/Phường), Google OAuth, Đổi mật khẩu, Quên mật khẩu OTP qua Gmail OAuth2 (`password_resets`), bảo vệ chống IDOR, loại bỏ hoàn toàn role `PROVIDER`. | PostgreSQL `identity_db` (`users`, `roles`, `permissions`, `user_roles`, `role_permissions`, `password_resets`) | — |
| **Catalog Service** (`5002`) | **Cơ bản hoàn thành** | **Tour:** CRUD Admin, cờ `isFlashSale`, `/catalog/tours/options`, tìm kiếm linh hoạt theo tên tour, điểm nổi bật, địa danh và 63 tỉnh thành Việt Nam (`VIETNAM_PROVINCE_ALIASES`).<br>**Khách sạn:** CRUD Admin, lọc theo thành phố/sao/giá.<br>**Vé máy bay:** Sinh lịch bay thực tế, công thức giá động (`flightPricing.js`) theo chặng/hãng/khung giờ/cận ngày, CRUD Admin.<br>**Combo:** Chỉ giữ Combo máy bay, định giá động liên kết trực tiếp `hotels` + `flights` DB (`comboPricing.js`), xóa sạch combo đường bộ (`Xe`).<br>**Banner:** CRUD Banner động.<br>**Điểm đến:** CRUD API (`/catalog/destinations`). | MongoDB `catalog_db` đã đồng bộ thực tế:<br>• `hotels`: **22**<br>• `destinations`: **8**<br>• `tours`: **9**<br>• `combos`: **4**<br>• `banners`: **3**<br>• `flights`: **354** | • `destinations.seed.js` vẫn còn 2 cặp trùng `id` (`dest_pq`, `dest_dl`) trong file seed. |
| **Itinerary Service** (`5003`) | **Hoàn thành (có fallback)** | Sinh lịch trình tự động (`POST /itineraries/generate`) gọi chéo `catalog-service` qua **Circuit Breaker** + **Redis Cache** (`TTL 600s`); Trợ lý AI Du lịch (`POST /itineraries/chat`) dùng `@google/genai` kèm fallback tư vấn dữ liệu Catalog cục bộ & cache Redis (`TTL 300s`). | Redis Cache + In-Memory `itineraries` | Schema `itinerary_db` đã định nghĩa trong `database/mongo/01_init_catalog_itinerary.js`, tuy nhiên `itineraries.routes.js` hiện lưu bản nháp lịch trình vào mảng In-Memory + Redis Cache chứ chưa ghi collection `itineraries` trên MongoDB. |
| **Booking Service** (`5004`) | **Hoàn thành** | Checkout đa dịch vụ (Tour, Khách sạn, Vé máy bay, Combo), giữ chỗ chống trùng bằng **Redis Distributed Lock (15 phút)**, phát sự kiện `ORDER_CREATED`, tự động lắng nghe `PAYMENT_SUCCESS` / `PAYMENT_FAILED` để chuyển `CONFIRMED` / `CANCELLED` và giải phóng khóa Redis, gửi vé điện tử qua email (`POST /bookings/:id/send-ticket`). | PostgreSQL `booking_db` (`orders`, `order_items`) | — |
| **Payment Service** (`5005`) | **Hoàn thành** | Sinh link & mã VietQR qua **PayOS**, xác minh chữ ký Webhook HMAC-SHA256, đối soát trạng thái giao dịch (`INITIATED`, `SUCCESS`, `FAILED`), phát `PAYMENT_SUCCESS` / `PAYMENT_FAILED` và đồng bộ trạng thái về `booking-service`. | PostgreSQL `payment_db` (`transactions`) | — |

---

## 3. Tiến Độ Chi Tiết Frontend (`client/src`) & Các Trang React Router

Toàn bộ luồng điều hướng đã gắn đầy đủ **React Router** (`client/src/App.jsx`), hỗ trợ tải lại trang (F5) giữ nguyên truy vấn và tự động cuộn lên đầu trang khi chuyển route.

### 3.1. Phân hệ Khách hàng (Consumer)
- **Trang chủ (`/` — `HomePage.jsx`):**
  - Slider `HeroPromoBanners` kết nối API `/api/banners` (nút điều hướng `< >`, chấm/viên thuốc căn đáy, tự chuyển mỗi 5s, bỏ thanh progress chạy).
  - Bỏ dải `ServicesStrip` trùng lặp trên desktop, giữ gọn cho mobile/tablet.
  - Khối Tour trọn gói (`AllInclusiveToursSection`), Ưu đãi giờ chót tách riêng bằng cờ `isFlashSale` (`FlashSaleSection`), Combo vé + phòng (`CombosSection`), Về chúng tôi (`AboutUsSection`), và Widget Trợ lý AI nổi (`AiAssistantWidget`).
- **Luồng Tour (`/tours`, `/tours/search`, `/tours/:id`):**
  - `TourSearchWidget`: Ô `Điểm khởi hành` mặc định `"Tất cả"` (hiển thị placeholder `"Địa điểm bất kỳ..."` ở ô trên, dropdown icon `MapPin` + dòng kẻ mảnh đồng bộ độ rộng với ô trên, kèm fallback sang `/tours` khi container cũ chưa cập nhật `/tours/options`); Ô `Điểm đến` cho phép gõ trực tiếp tên tour / điểm nổi bật / 63 tỉnh thành Việt Nam ngay trong ô (bỏ viền focus đen dày `:focus-visible`, bỏ mục `"Tất cả điểm đến"`, bỏ `"Điểm tham quan"`, giữ tối đa 4 gợi ý ảnh tròn gọn vừa màn hình).
  - `TourSearchResultsView`: Đồng bộ bộ lọc API + URL query + sidebar (lịch khởi hành tháng thực tế, điểm đi/điểm đến, phương tiện, mức giá) và truyền đúng ngày khởi hành đã chọn sang trang đặt tour.
- **Luồng Khách sạn (`/hotels`, `/hotels/search`, `/hotels/:id`):**
  - Kết nối dữ liệu MongoDB (`22` khách sạn/resort), hỗ trợ lọc địa điểm/hạng sao/giá, chọn hạng phòng và tính tiền theo số đêm × số phòng tại `BookingPage`.
- **Luồng Vé máy bay (`/flights`, `/flights/search`, `/flights/booking`, `/booking/flight/:id`):**
  - Chuyển hẳn quy trình đặt vé từ popup tràn màn hình sang trang riêng `FlightBookingPage` nối React Router, hỗ trợ khứ hồi/một chiều, tính giá động theo hành khách (người lớn/trẻ em/em bé), giữ chỗ và chuyển thanh toán PayOS.
- **Luồng Combo tiết kiệm (`/combos`, `/combos/search`, `/combos/:id`):**
  - Chỉ còn Combo kèm vé máy bay liên kết thật với `hotels` + `flights` DB, tính giá động theo `departDate`, hiển thị chi tiết giá vé + phòng + chiết khấu trên `ComboDetailPage` và truyền `departDate` sang `BookingPage`.
- **Đặt chỗ & Thanh toán (`/booking`, `/booking/:type/:id`, `/payment/:orderId`):**
  - Giao diện `PaymentPage` đã tinh gọn bỏ khối thông tin tài khoản/nội dung chuyển khoản thủ công dưới mã QR PayOS; `BookingAside` / các trang đặt chỗ đã bỏ các dòng ghi chú footer nhỏ thừa.
- **Xác thực & Tài khoản (`/account/:tab`):**
  - `AuthModal` thiết kế gọn theo hệ thống màu Editorial (đăng nhập, đăng ký, Google OAuth, quên mật khẩu OTP tối giản 3 bước, tắt tự điền / xóa sạch state khi đóng mở hoặc đăng xuất; chặn click ra ngoài làm mất form).
  - Header (`MainHeader`) hiển thị gọn avatar tròn cho người dùng/admin; mục chọn thành phố khởi hành ở thanh trên cùng đã có dropdown chọn nhanh.

### 3.2. Phân hệ Quản trị Admin (`/admin` & `/admin/:tab`)
- Cổng quản trị riêng (`AdminPage.jsx` + `AdminSidebar.jsx`) gồm **10 tab hoạt động**:
  1. `orders` — Quản lý đơn hàng (`OrdersTab`)
  2. `transactions` — Đối soát giao dịch PayOS (`TransactionsTab`)
  3. `users` — Quản lý người dùng & RBAC (`UsersTab`, đã dọn sạch `PROVIDER`)
  4. `tours` — CRUD Tour, giá gốc, lịch khởi hành, cờ Flash Sale (`ToursTab`, `TourFormModal`)
  5. `hotels` — CRUD Khách sạn & hạng phòng (`HotelsTab`, `HotelFormModal`)
  6. `flights` — CRUD Lịch bay, hãng bay, giá gốc chặng, số ghế, ẩn/hiện (`FlightsTab`, `FlightFormModal`)
  7. `combos` — CRUD Combo liên kết DB Khách sạn/Phòng/Sân bay/Hãng bay + form nhập phần trăm giảm giá (`CombosTab`, `ComboFormModal`)
  8. `banners` — CRUD Banner trang chủ (`BannersTab`, `BannerFormModal`)
  9. `topology` — Trạng thái kết nối 5 Microservices (`TopologyTab`)
  10. `events` — Nhật ký sự kiện Redis Pub/Sub (`EventsTab`)
- **Đã gỡ bỏ tab `Điểm đến` (`destinations`)** khỏi menu & trang quản trị Admin để tránh trùng lặp với chức năng quản lý Tour (API `/api/v1/catalog/destinations` và trang `/destinations/:id` vẫn giữ nguyên ở backend/router).

---

## 4. Kết Quả Kiểm Chứng Hiện Tại (Xác Minh Ngày 11/12/2026)

| Hạng mục kiểm tra | Lệnh thực thi | Kết quả quan sát thực tế |
| :--- | :--- | :--- |
| **Build Frontend Production** | `npm --prefix client run build` | **Đạt (Exit Code `0`):** `1738 modules transformed`, build hoàn tất trong `8.04s` (`dist/assets/index-CxEUhnEH.js`, `dist/assets/index-DvQSjp7R.css`). |
| **Kiểm thử Tích hợp 5 Microservices** | `npm test` (`tests/soa-integration.test.js`) | **Đạt `21 PASSED \| 0 FAILED` (Duration: `49s`, Exit Code `0`)** trên MongoDB (`catalog_db`), PostgreSQL (`identity_db`, `booking_db`, `payment_db`) và Redis (`127.0.0.1:6379`). |

### Phạm vi 21 ca kiểm thử tích hợp đã vượt qua:
1. API Gateway & Topology 5 Microservices.
2. Identity Service: Đăng nhập & sinh JWT HMAC-SHA256.
3. Identity Service: Đăng ký ép role `CONSUMER` & lưu PostgreSQL.
4. API Gateway: Từ chối request thiếu JWT (HTTP `401`).
5. API Gateway: Cho phép truy cập khi Bearer Token hợp lệ (HTTP `200`).
6. API Gateway: Phân quyền RBAC (`CONSUMER` bị `403`, `ADMIN` đạt `200`).
7. Catalog Service: Lọc Khách sạn theo khoảng giá & hạng sao.
8. Catalog Service: CRUD Khách sạn (POST/PUT/DELETE).
9. Catalog Service: CRUD Địa điểm du lịch (lọc vùng miền, POST/PUT/DELETE).
10. Itinerary Service: Sinh lịch trình tự động gọi đồng bộ Catalog Service (fallback rule-based khi offline trong sandbox).
11. Itinerary Service: Redis Caching (`Cache MISS` → `Cache HIT`).
12. Booking Service: Khóa phân tán Redis Lock 15 phút chống đặt trùng.
13. Booking + Payment: Thanh toán thất bại tự động nhả khóa Redis & hủy đơn.
14. Payment Service: Tích hợp PayOS (tạo link, xác thực Webhook HMAC-SHA256 & Verify).
15. Booking + Payment: Luồng bất đồng bộ `ORDER_CREATED` → `PAYMENT_SUCCESS` qua Redis Pub/Sub.
16. Security: Chống IDOR trên `/auth/profile`, `/auth/me` & bảo mật OTP Quên mật khẩu.
17. Itinerary Service: API AI Trợ lý Du lịch `/itineraries/chat` phản hồi có cấu trúc.
18. Booking Service: API gửi vé điện tử xác nhận qua email `/bookings/:id/send-ticket`.
19. Catalog Service: Danh mục Chuyến bay, công thức giá động & CRUD Admin.
20. Catalog Service: Combo liên kết Hotels + Flights DB, định giá động & CRUD Admin.
21. Catalog Service: Tour Options & khớp tìm kiếm linh hoạt tên địa danh / tỉnh thành Việt Nam (`Đà Nẵng - Hội An`, `Đà Lạt - Thành Phố Mộng Mơ`, `Sa Pa - Fansipan`, `Quảng Ninh`, `Lâm Đồng`, `Quảng Nam`, `Hải Phòng`).

---

## 5. Việc Cần Làm Tiếp Theo & Khuyến Nghị

1. **Đồng bộ môi trường chạy (Docker + Vite):**
   - Nếu chạy backend bằng Docker và frontend bằng Vite local: không dùng `npm run dev` (trùng cổng `5000` với `api-gateway` Docker), mà chạy:
     - `docker compose up -d --build --scale frontend=0`
     - `npm run client`
   - Hoặc chạy toàn bộ bằng Docker khi nghiệm thu: `docker compose up -d --build`.
2. **Dọn dẹp & Hoàn thiện nhỏ còn lại (tùy nhu cầu nghiệm thu):**
   - Kiểm tra ngày mặc định ở `HotelSearchWidget.jsx` / `SearchResultsPages.jsx` (hiện đang mặc định `2026-11-14` / `2026-11-15`) và dữ liệu `departureDates` trong `tours.seed.js` (nếu cần đồng bộ mốc ngày tương lai linh hoạt hơn).
   - Đồng bộ tài liệu cũ `docs/project-status-summary.md` và `README.md` (hiện vẫn ghi 10 tab Admin gồm `destinations` và chưa phản ánh đầy đủ nâng cấp Vé máy bay/Combo động/bỏ `Điểm đến` trong Admin).
   - Quyết định có cần dọn trùng ID trong `destinations.seed.js` (module `restaurants` đã được gỡ bỏ hoàn toàn khỏi dự án vì hệ thống tập trung 4 sản phẩm chính: Tour, Khách sạn, Vé máy bay, Combo).
   - Thực hiện `git add` & `git commit` cho các thay đổi hiện đang ở trạng thái working tree sau khi nghiệm thu giao diện xong.
