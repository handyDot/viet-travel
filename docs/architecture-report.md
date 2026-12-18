# 📘 BÁO CÁO THUYẾT MINH KIẾN TRÚC HỆ THỐNG DU LỊCH HƯỚNG DỊCH VỤ (SOA)
**Môn học: Phát Triển Phần Mềm Hướng Dịch Vụ (Service-Oriented Software Engineering)**  
**Đề tài: Xây Dựng Nền Tảng Đặt Tour & Lịch Trình Du Lịch Thông Minh Theo Kiến Trúc Microservices**  
**Công nghệ:** Node.js / Express.js, React.js (Vite), Tailwind CSS, Redis Pub/Sub, PostgreSQL, MongoDB, OpenAPI/Swagger 3.0.

---

## CHƯƠNG 1: GIỚI THIỆU BÀI TOÁN & MỤC TIÊU KIẾN TRÚC

### 1.1 Bài toán đặt ra
Trong các hệ thống đặt tour du lịch truyền thống theo mô hình **Monolithic (Nguyên khối)**:
- Toàn bộ chức năng quản lý người dùng, tra cứu khách sạn, sinh lịch trình, thanh toán và giỏ hàng nằm chung trong một ứng dụng duy nhất và dùng chung một cơ sở dữ liệu.
- **Hạn chế của Monolith:**
  - *Điểm nghẽn đơn lẻ (Single Point of Failure):* Một module thanh toán hoặc sinh lịch trình bị quá tải có thể làm sập toàn bộ hệ thống.
  - *Khó mở rộng quy mô độc lập (Scalability bottleneck):* Dịch vụ tra cứu Catalog có lượng truy cập gấp hàng chục lần dịch vụ thanh toán, nhưng Monolith bắt buộc phải nhân bản toàn bộ ứng dụng.
  - *Ràng buộc công nghệ (Technology lock-in):* Bắt buộc phải chọn duy nhất 1 hệ quản trị CSDL, trong khi dữ liệu du lịch gồm cả quan hệ (Users, Orders, Transactions) lẫn phi cấu trúc (Reviews, Amenities, mảng hình ảnh).

### 1.2 Mục tiêu kiến trúc hướng dịch vụ (SOA / Microservices)
Chuyển đổi toàn diện sang kiến trúc phân tán với các tiêu chí:
1. **Phân rã nghiệp vụ độc lập:** 5 Microservices lõi với Bounded Context rõ ràng.
2. **Database-per-service:** Sử dụng Polyglot Persistence (PostgreSQL cho quan hệ chặt chẽ; MongoDB cho dữ liệu phi cấu trúc).
3. **Chuẩn hoá API Contract:** OpenAPI 3.0 / Swagger UI.
4. **Kết hợp linh hoạt giao tiếp:**
   - Đồng bộ (Synchronous HTTP/REST) cho các tác vụ cần dữ liệu ngay (Sinh lịch trình).
   - Bất đồng bộ (Asynchronous Event-Driven) qua Redis Pub/Sub cho chu trình Đặt chỗ - Thanh toán.
5. **Khả năng chịu lỗi cao:** Tích hợp Circuit Breaker, Correlation ID và Fallback.

---

## CHƯƠNG 2: PHÂN RÃ NGHIỆP VỤ & SƠ ĐỒ USE CASE

### 2.1 Ma trận phân quyền 2 nhóm tác nhân (RBAC)

| Nhóm chức năng | Khách hàng (Consumer) | Quản trị viên (Admin) |
|---|:---:|:---:|
| Tra cứu Tour & Khách sạn | ✅ Xem | ✅ Xem |
| Quản lý Tour / Khách sạn / Catalog | ❌ | ✅ Tạo & Quản lý |
| Sinh lịch trình tự động (AI) | ✅ Tạo & Lưu | ✅ Giám sát |
| Đặt chỗ & Thanh toán VietQR | ✅ Thực hiện | ✅ Quản lý |
| Quản lý Users & RBAC | ❌ | ✅ Toàn quyền |
| Giám sát Event Bus Redis | ❌ | ✅ Xem thời gian thực |

### 2.2 Sơ đồ Use Case tổng thể

```mermaid
flowchart TD
    subgraph Actors [Tác Nhân]
        C[👤 Khách Hàng - Consumer]
        A[🛡️ Quản Trị Viên - Admin]
    end

    subgraph CoreServices [5 Microservices Lõi]
        S1(1. Identity Service<br/>PostgreSQL)
        S2(2. Catalog Service<br/>MongoDB)
        S3(3. Itinerary Service<br/>MongoDB)
        S4(4. Booking Service<br/>PostgreSQL)
        S5(5. Payment Service<br/>PostgreSQL)
    end

    C -->|Đăng nhập JWT, Đặt tour| S1
    C -->|Tra cứu Tour, Khách sạn, Vé bay, Combo| S2
    C -->|Yêu cầu sinh lịch trình| S3
    C -->|Tạo đơn đặt chỗ| S4
    C -->|Quét mã VietQR| S5

    A -->|Quản trị Users & RBAC| S1
    A -->|Quản lý Tour, Khách sạn, Banner| S2
    A -->|Giám sát đơn hàng & CSDL| S4
    A -->|Đối soát giao dịch| S5
    A -->|Giám sát Event Bus & Topology| CoreServices
```

---

## CHƯƠNG 3: MÔ HÌNH TRAO ĐỔI THÔNG TIN VÀ GIAO THỨC

### 3.1 Giao tiếp Đồng bộ (Synchronous HTTP/REST với Circuit Breaker)
Khi khách hàng yêu cầu sinh lịch trình:
1. `ReactJS` gửi `POST /api/v1/itineraries/generate` đến `API Gateway`.
2. `API Gateway` chuyển tiếp sang `Itinerary Service`.
3. `Itinerary Service` kích hoạt `Circuit Breaker` thực hiện cuộc gọi nội bộ HTTP REST sang `Catalog Service` (`GET /catalog/hotels?city=...`).
4. Nếu `Catalog Service` phản hồi tốt: Nhận dữ liệu thực tế và sắp xếp lịch trình.
5. Nếu `Catalog Service` gặp sự cố (quá tải/ngắt mạng): `Circuit Breaker` phát hiện và kích hoạt **Fallback**, sử dụng dữ liệu mẫu dự phòng để trả về kết quả cho khách mà không làm sập ứng dụng.

### 3.2 Giao tiếp Bất đồng bộ (Asynchronous Event-Driven qua Redis Pub/Sub)
Chu trình Đặt hàng và Thanh toán áp dụng mô hình **Saga Choreography**:

```
[Khách hàng]
     │ (1) Checkout
     ▼
[Booking Service] ────(Ghi DB: PENDING_PAYMENT)
     │
     │ (2) Publish Event: ORDER_CREATED
     ▼
[Redis Pub/Sub Bus]
     │
     │ (3) Subscribe Event: ORDER_CREATED
     ▼
[Payment Service] ────(Khởi tạo Transaction: INITIATED & Sinh mã VietQR)
     │
     │ (4) Khách quét mã VietQR -> Webhook ngân hàng xác nhận
     │ (5) Cập nhật Transaction: SUCCESS
     │
     │ (6) Publish Event: PAYMENT_SUCCESS
     ▼
[Redis Pub/Sub Bus]
     │
     │ (7) Subscribe Event: PAYMENT_SUCCESS
     ▼
[Booking Service] ────(Cập nhật Orders: CONFIRMED)
     │
     │ (8) Publish Event: ORDER_CONFIRMED
     ▼
[Khách hàng] ─────────(Nhận vé điện tử đã xác nhận)
```

---

## CHƯƠNG 4: THIẾT KẾ CƠ SỞ DỮ LIỆU PHÂN TÁN (DATABASE-PER-SERVICE)

| Tên Dịch Vụ | Hệ Quản Trị CSDL | Tên CSDL | Thực Thể / Collection Chính | Lý Do Lựa Chọn CSDL |
|---|:---:|---|---|---|
| **Identity Service** | PostgreSQL | `identity_db` | `users`, `roles`, `permissions`, `user_roles` | Tuân thủ ACID, mô hình phân quyền quan hệ chặt chẽ (RBAC) |
| **Catalog Service** | MongoDB | `catalog_db` | `tours`, `hotels`, `flights`, `combos`, `destinations`, `banners` | Dữ liệu phi cấu trúc, mảng hình ảnh nhiều kích cỡ, reviews không cố định schema |
| **Itinerary Service** | MongoDB | `itinerary_db` | `itineraries` | Cấu trúc tài liệu lồng ghép phân cấp (Lịch trình -> Mảng Ngày -> Mảng Hoạt động) |
| **Booking Service** | PostgreSQL | `booking_db` | `orders`, `order_items` | Đòi hỏi tính toàn vẹn giao dịch tài chính, trạng thái đơn hàng nghiêm ngặt |
| **Payment Service** | PostgreSQL | `payment_db` | `transactions` | Lưu vết đối soát tài chính, không cho phép sai lệch số dư hay mất dữ liệu giao dịch |

---

## CHƯƠNG 5: CÂU HỎI VẤN ĐÁP BẢO VỆ ĐỒ ÁN (DEFENSE Q&A GUIDE)

### Q1: Tại sao hệ thống lại dùng cả PostgreSQL và MongoDB (Polyglot Persistence)?
> **Trả lời:** Theo nguyên tắc Database-per-service trong kiến trúc Microservices, mỗi dịch vụ tự do lựa chọn CSDL phù hợp nhất với đặc thù nghiệp vụ. 
> - *Identity, Booking và Payment* cần tính toàn vẹn giao dịch (ACID), khoá ngoại và sự nhất quán tuyệt đối nên sử dụng **PostgreSQL**.
> - *Catalog và Itinerary* cần lưu trữ mảng hình ảnh, mảng reviews thay đổi liên tục, và cấu trúc lịch trình lồng nhau nhiều tầng (Document hierarchy) nên sử dụng **MongoDB** giúp đọc/ghi nhanh và không tốn chi phí Migration schema.

### Q2: Luồng bất đồng bộ qua Redis Pub/Sub giải quyết vấn đề gì so với gọi REST trực tiếp?
> **Trả lời:** Nếu Booking Service gọi trực tiếp Payment Service qua REST (đồng bộ), khi cổng ngân hàng bị chậm hoặc Payment Service bảo trì, toàn bộ tiến trình đặt hàng của người dùng sẽ bị treo hoặc lỗi 504 Gateway Timeout. 
> Bằng cách sử dụng **Redis Pub/Sub Event Bus**, Booking Service chỉ cần lưu đơn ở trạng thái `PENDING_PAYMENT` và phát tán event `ORDER_CREATED` rồi lập tức phản hồi cho khách. Các service khác tiêu thụ sự kiện hoàn toàn độc lập, giúp hệ thống **giảm tải (Loose coupling)** và **mở rộng quy mô cực cao**.

### Q3: Circuit Breaker bảo vệ hệ thống như thế nào?
> **Trả lời:** Khi `Itinerary Service` gọi `Catalog Service`, nếu Catalog bị lỗi liên tiếp 3 lần, Circuit Breaker sẽ chuyển từ `CLOSED` sang `OPEN`. Mọi yêu cầu tiếp theo sẽ lập tức được trả về dữ liệu dự phòng (Fallback) mà không gửi request sang Catalog nữa, giúp Catalog có thời gian hồi phục và tránh hiện tượng sập đổ dây chuyền (Cascading Failure). Sau 6 giây chờ (Cooldown), mạch chuyển sang `HALF-OPEN` để thăm dò phục hồi.

---

## KẾT LUẬN
Dự án đã hiện thực hoá đầy đủ các nguyên lý cốt lõi của **Phát Triển Phần Mềm Hướng Dịch Vụ**:
- Phân rã nghiệp vụ chuẩn mực cho 2 nhóm tác nhân (`CONSUMER`, `ADMIN`).
- 5 Microservices lõi giao tiếp đồng bộ (REST + Circuit Breaker) và bất đồng bộ (Redis Pub/Sub + Distributed Lock giải phóng ngay khi thanh toán xong).
- Chuẩn hoá hợp đồng dịch vụ bằng OpenAPI 3.0 / Swagger UI và giao diện BambooTravel tối ưu cho cả khách hàng lẫn quản trị viên.
- Kiểm chứng qua bộ kiểm thử tích hợp SOA gồm **22 kịch bản** (`tests/soa-integration.test.js`).

