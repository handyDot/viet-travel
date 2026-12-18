# 🏛️ PHÂN RÃ NGHIỆP VỤ & SƠ ĐỒ USE CASE TỔNG THỂ (DOMAIN DECOMPOSITION)

Hệ thống được phân rã thành **5 Microservices lõi** độc lập theo nguyên tắc **Single Responsibility Principle (SRP)** và **Bounded Context** trong Domain-Driven Design (DDD).

---

## 👥 1. Phân Loại 2 Nhóm Tác Nhân (Actors)

1. **Khách hàng (Consumer / Traveler)**:
   - Đăng ký, đăng nhập và quản lý thông tin cá nhân.
   - Tìm kiếm, tra cứu danh mục Tour, Khách sạn, Vé máy bay, Combo, Điểm đến du lịch.
   - Sử dụng tính năng sinh lịch trình tự động (Auto-generated Itinerary) & Trợ lý AI.
   - Thêm dịch vụ vào giỏ hàng, tạo đơn đặt chỗ (Booking/Order).
   - Thanh toán trực tuyến (VietQR / PayOS), nhận xác nhận đơn hàng.

2. **Quản trị viên hệ thống (Admin)**:
   - Quản trị tài khoản người dùng, phân quyền (RBAC: Roles, Permissions).
   - Quản lý danh mục Tour, Khách sạn, Combo, Điểm đến, Banner trang chủ trên Catalog.
   - Giám sát toàn bộ đơn hàng (Orders) và giao dịch tài chính (Transactions).
   - Giám sát sức khỏe vận hành (Health Check & Topology) của 5 Microservices lõi.

---

## 📊 2. Sơ Đồ Use Case Tổng Thể (Mermaid Diagram)

```mermaid
flowchart LR
    %% Actors
    subgraph Actors [Tác Nhân Hệ Thống]
        C((Khách hàng<br/>Consumer))
        A((Quản trị viên<br/>Admin))
    end

    %% Microservice 1: Identity Service
    subgraph MS1 [1. Identity Service - Auth & Users]
        UC_Auth1([Đăng ký / Đăng nhập JWT])
        UC_Auth2([Quản lý Thông tin cá nhân])
        UC_Auth3([Phân quyền RBAC Roles/Permissions])
    end

    %% Microservice 2: Catalog Service
    subgraph MS2 [2. Catalog Service - Tour / Khách sạn / Vé bay / Combo]
        UC_Cat1([Tra cứu Tour, Khách sạn, Vé bay, Combo])
        UC_Cat2([Quản lý Tour, Khách sạn, Chuyến bay, Combo])
        UC_Cat3([Cập nhật chỗ trống / giá động])
        UC_Cat4([Quản lý Banner & Điểm đến])
    end

    %% Microservice 3: Itinerary Service
    subgraph MS3 [3. Itinerary Service - AI Lịch trình]
        UC_Itin1([Chat AI SSE & cân đối 3 mức ngân sách])
        UC_Itin2([Lưu, xem & xóa lịch trình cá nhân])
    end

    %% Microservice 4: Booking Service
    subgraph MS4 [4. Booking Service - Đơn hàng & Đặt chỗ]
        UC_Book1([Thêm dịch vụ / lịch trình vào Đơn hàng])
        UC_Book2([Tạo đơn đặt chỗ - Order])
        UC_Book3([Tra cứu lịch sử đơn hàng])
        UC_Book4([Huỷ hoặc cập nhật trạng thái đơn])
    end

    %% Microservice 5: Payment Service
    subgraph MS5 [5. Payment Service - Thanh toán & Giao dịch]
        UC_Pay1([Tạo giao dịch thanh toán VietQR / Thẻ])
        UC_Pay2([Xác nhận thanh toán thành công Webhook])
        UC_Pay3([Đối soát & thống kê giao dịch])
    end

    %% Consumer Associations
    C --> UC_Auth1
    C --> UC_Auth2
    C --> UC_Cat1
    C --> UC_Itin1
    C --> UC_Itin2
    C --> UC_Book1
    C --> UC_Book2
    C --> UC_Book3
    C --> UC_Pay1

    %% Admin Associations
    A --> UC_Auth3
    A --> UC_Cat2
    A --> UC_Cat3
    A --> UC_Cat4
    A --> UC_Book4
    A --> UC_Pay3
```

---

## 🎯 3. Bảng Ánh Xạ Nghiệp Vụ - 5 Microservices Lõi

| STT | Microservice | Trách nhiệm nghiệp vụ chính | Cơ sở dữ liệu | Giao thức truyền thông |
|:---:|---|---|---|---|
| **1** | **Identity Service** | Quản lý Users, Roles, Permissions, xác thực JWT, bảo mật RBAC | **PostgreSQL** (`identity_db`) | Đồng bộ: REST API (Port 5001) |
| **2** | **Catalog Service** | Quản lý danh mục: Tour, Khách sạn, Vé máy bay, Combo, Điểm đến, Banner trang chủ | **MongoDB** (`catalog_db`) | Đồng bộ: REST API (Port 5002) |
| **3** | **Itinerary Service**| Trợ lý AI Gemini (SSE Streaming), tự động cân đối 3 mức ngân sách, lưu & quản lý lịch trình | **MongoDB** (`itinerary_db`) | Đồng bộ: Gọi Catalog Service qua REST (Port 5003) |
| **4** | **Booking Service**  | Quản lý vòng đời đơn hàng, kiểm tra tồn kho Catalog, Redis Lock 15p & gửi vé điện tử | **PostgreSQL** (`booking_db`) | REST (Port 5004) & Event Pub/Sub (`ORDER_CREATED`, `ORDER_CANCELLED`, `ORDER_CONFIRMED`) |
| **5** | **Payment Service**  | Khởi tạo thanh toán VietQR / PayOS, xác thực Webhook, đối soát giao dịch | **PostgreSQL** (`payment_db`) | REST (Port 5005) & Event Pub/Sub (`PAYMENT_SUCCESS`, `PAYMENT_FAILED`) |

