# 🔄 MÔ HÌNH HÓA MỤC TIÊU & PHÂN BỔ DỊCH VỤ (GOAL-SERVICE MODELING)

Tài liệu này mô tả chi tiết 2 cơ chế giao tiếp cốt lõi giữa các Microservices:
1. **Luồng giao tiếp Đồng bộ (Synchronous - HTTP/REST)**
2. **Luồng giao tiếp Bất đồng bộ (Asynchronous - Event-Driven qua Redis Pub/Sub)**

---

## ⚡ 1. Luồng Giao Tiếp Đồng Bộ (Synchronous Communication)

> **Kịch bản**: Khách hàng (ReactJS) yêu cầu tạo lịch trình tự động đi Đà Nẵng 3 ngày 2 đêm với ngân sách tầm trung.
> - **ReactJS** gọi **API Gateway**.
> - **API Gateway** định tuyến sang **Itinerary Service**.
> - **Itinerary Service** thực hiện cuộc gọi nội bộ (inter-service REST call) sang **Catalog Service** để truy vấn danh sách tour, khách sạn và điểm đến tương ứng.
> - **Itinerary Service** tính toán sắp xếp hoạt động theo khung giờ từng ngày và trả về JSON lịch trình hoàn chỉnh.

```mermaid
sequenceDiagram
    autonumber
    actor Client as ReactJS Client (Frontend)
    participant Gateway as API Gateway (Port 5000)
    participant Itin as Itinerary Service (Port 5003)
    participant Cat as Catalog Service (Port 5002)

    Client->>Gateway: POST /api/v1/itineraries/generate<br/>{ city: "Đà Nẵng", days: 3, budget: "medium" }
    activate Gateway
    Gateway->>Itin: HTTP POST /itineraries/generate
    activate Itin

    Note over Itin,Cat: Inter-service Synchronous REST Call
    Itin->>Cat: HTTP GET /catalog/hotels?city=Đà Nẵng&stars=4
    activate Cat
    Cat-->>Itin: 200 OK: Danh sách Hotels JSON (từ MongoDB catalog_db)
    deactivate Cat

    Itin->>Cat: HTTP GET /catalog/destinations
    activate Cat
    Cat-->>Itin: 200 OK: Danh sách Destinations JSON (từ MongoDB catalog_db)
    deactivate Cat

    Note over Itin: Thuật toán tổng hợp các điểm tham quan &<br/>khách sạn theo từng ngày (Days & Activities)

    Itin-->>Gateway: 200 OK: JSON Lịch trình hoàn chỉnh (Itinerary Document)
    deactivate Itin
    Gateway-->>Client: 200 OK: Hiển thị giao diện Lịch trình chi tiết cho khách
    deactivate Gateway
```

---

## 📬 2. Luồng Giao Tiếp Bất Đồng Bộ (Asynchronous Event-Driven via Redis Pub/Sub)

> **Kịch bản**: Khách hàng tiến hành Đặt chỗ và Thanh toán.
> 1. Khi đơn hàng được tạo, **Booking Service** kiểm tra chỗ trống tại Catalog, giữ khóa Redis 15 phút (với phòng đơn lẻ hoặc chỗ cuối cùng), lưu PostgreSQL trạng thái `PENDING_PAYMENT` và phát `ORDER_CREATED` (`Catalog Service` trừ chỗ, `Payment Service` khởi tạo giao dịch).
> 2. Khách hàng thanh toán qua mã VietQR PayOS.
> 3. **Payment Service** xác nhận giao dịch thành công, cập nhật `SUCCESS` và phát `PAYMENT_SUCCESS`.
> 4. **Booking Service** lắng nghe `PAYMENT_SUCCESS`, cập nhật đơn sang `CONFIRMED`, giải phóng ngay khóa Redis Lock và phát `ORDER_CONFIRMED`.
> 5. Trường hợp thanh toán thất bại/quá hạn 15 phút (`PAYMENT_FAILED` / `ORDER_CANCELLED`), đơn chuyển sang `CANCELLED`, giải phóng khóa và `Catalog Service` hoàn trả số ghế/phòng trống.

```mermaid
sequenceDiagram
    autonumber
    actor Client as ReactJS Client
    participant Gateway as API Gateway
    participant Booking as Booking Service (Port 5004)
    participant Broker as Event Bus / Redis Pub-Sub
    participant Payment as Payment Service (Port 5005)

    Client->>Gateway: POST /api/v1/bookings/checkout
    Gateway->>Booking: Chuyển tiếp yêu cầu Checkout
    activate Booking

    Note over Booking: Ghi đơn hàng vào PostgreSQL booking_db<br/>(status: PENDING_PAYMENT)
    Booking-)Broker: PUBLISH EVENT: ORDER_CREATED<br/>{ orderId, userId, totalAmount, items }
    Booking-->>Gateway: 201 Created: { orderId: "ORD-9901", status: "PENDING_PAYMENT" }
    deactivate Booking
    Gateway-->>Client: Trả về mã đơn hàng & Mã VietQR để quét

    activate Broker
    Broker-)Payment: SUBSCRIBE RECEIVE: ORDER_CREATED
    deactivate Broker
    activate Payment
    Note over Payment: Khởi tạo bản ghi Transaction<br/>(status: INITIATED) trong payment_db

    Client->>Gateway: POST /api/v1/payments/process { orderId, method: "VIETQR" }
    Gateway->>Payment: Chuyển tiếp lệnh xác nhận thanh toán
    Note over Payment: Kiểm tra tiền vào tài khoản thành công.<br/>Cập nhật transaction -> SUCCESS

    Payment-)Broker: PUBLISH EVENT: PAYMENT_SUCCESS<br/>{ orderId: "ORD-9901", transactionId: "TX-5541", amount }
    Payment-->>Gateway: 200 OK { message: "Thanh toán thành công" }
    deactivate Payment

    activate Broker
    Broker-)Booking: SUBSCRIBE RECEIVE: PAYMENT_SUCCESS
    deactivate Broker
    activate Booking
    Note over Booking: Cập nhật Orders (status: CONFIRMED) trong PostgreSQL
    deactivate Booking

    Client->>Gateway: GET /api/v1/bookings/ORD-9901
    Gateway->>Booking: Truy vấn trạng thái mới nhất
    Booking-->>Gateway: Trả về trạng thái: CONFIRMED
    Gateway-->>Client: Hiển thị vé điện tử đã xác nhận!
```

---

## 🏷️ 3. Quy Ước Danh Mục Event (Event Dictionary)

| Tên Event | Service phát tán (Producer) | Service tiếp nhận (Consumer) | Ý nghĩa nghiệp vụ |
|---|---|---|---|
| `ORDER_CREATED` | **Booking Service** | **Catalog Service**, **Payment Service** | Thông báo đơn đặt chỗ mới vừa được tạo: Catalog trừ tạm chỗ trống, Payment khởi tạo giao dịch `INITIATED` |
| `PAYMENT_SUCCESS` | **Payment Service** | **Booking Service** | Thông báo giao dịch đã nhận tiền thành công; Booking chuyển đơn sang `CONFIRMED` và giải phóng ngay Redis Lock |
| `PAYMENT_FAILED` | **Payment Service** | **Booking Service**, **Catalog Service** | Thông báo thanh toán thất bại/hết hạn; Booking chuyển đơn sang `CANCELLED` + giải phóng Lock, Catalog hoàn chỗ |
| `ORDER_CANCELLED` | **Booking Service** | **Catalog Service**, **Payment Service** | Hoàn trả `availableSeats` / `availableRooms` tại Catalog và đồng bộ hủy giao dịch chờ khi khách hủy hoặc quá hạn |
| `ORDER_CONFIRMED` | **Booking Service** | Hệ thống giám sát (`EventsTab`) | Xác nhận đơn hàng đã hoàn tất sau khi thanh toán thành công |

