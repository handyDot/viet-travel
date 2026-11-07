# 🏛️ PHÂN RÃ NGHIỆP VỤ & SƠ ĐỒ USE CASE TỔNG THỂ (DOMAIN DECOMPOSITION)

Hệ thống được phân rã thành **5 Microservices lõi** độc lập theo nguyên tắc **Single Responsibility Principle (SRP)** và **Bounded Context** trong Domain-Driven Design (DDD).

---

## 👥 1. Phân Loại 3 Nhóm Tác Nhân (Actors)

1. **Khách hàng (Consumer / Traveler)**:
   - Đăng ký, đăng nhập và quản lý thông tin cá nhân.
   - Tìm kiếm, tra cứu danh mục Khách sạn, Nhà hàng, Điểm đến du lịch.
   - Sử dụng tính năng sinh lịch trình tự động (Auto-generated Itinerary).
   - Thêm dịch vụ vào giỏ hàng, tạo đơn đặt chỗ (Booking/Order).
   - Thanh toán trực tuyến (VietQR, Thẻ quốc tế, Ví điện tử), nhận xác nhận đơn hàng.

2. **Đối tác / Nhà cung cấp (Service Provider - Hotel/Restaurant Owner)**:
   - Đăng ký tài khoản doanh nghiệp / đối tác dịch vụ.
   - Đăng tải và quản lý thông tin Khách sạn, Nhà hàng, hình ảnh, tiện ích, bảng giá.
   - Cập nhật số lượng phòng / bàn trống theo thời gian thực.
   - Theo dõi doanh thu và lượt đặt dịch vụ của cơ sở mình.

3. **Quản trị viên hệ thống (Admin)**:
   - Quản trị tài khoản người dùng, phân quyền (RBAC: Roles, Permissions).
   - Phê duyệt danh sách khách sạn / nhà hàng do đối tác gửi lên Catalog.
   - Giám sát toàn bộ đơn hàng (Orders) và giao dịch tài chính (Transactions).
   - Giám sát sức khỏe vận hành (Health Check & Metrics) của 5 Microservices lõi.

---

## 📊 2. Sơ Đồ Use Case Tổng Thể (Mermaid Diagram)

```mermaid
flowchart LR
    %% Actors
    subgraph Actors [Tác Nhân Hệ Thống]
        C((Khách hàng<br/>Consumer))
        P((Nhà cung cấp<br/>Service Provider))
        A((Quản trị viên<br/>Admin))
    end

    %% Microservice 1: Identity Service
    subgraph MS1 [1. Identity Service - Auth & Users]
        UC_Auth1([Đăng ký / Đăng nhập JWT])
        UC_Auth2([Quản lý Thông tin cá nhân])
        UC_Auth3([Phân quyền RBAC Roles/Permissions])
    end

    %% Microservice 2: Catalog Service
    subgraph MS2 [2. Catalog Service - Khách sạn / Nhà hàng / Điểm đến]
        UC_Cat1([Tra cứu Khách sạn, Nhà hàng, Điểm đến])
        UC_Cat2([Đăng tải Khách sạn / Nhà hàng mới])
        UC_Cat3([Cập nhật phòng / bàn trống])
        UC_Cat4([Kiểm duyệt danh mục cơ sở])
    end

    %% Microservice 3: Itinerary Service
    subgraph MS3 [3. Itinerary Service - Lịch trình tự động]
        UC_Itin1([Sinh lịch trình tự động theo số ngày & ngân sách])
        UC_Itin2([Tuỳ biến & lưu lịch trình cá nhân])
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

    %% Provider Associations
    P --> UC_Auth1
    P --> UC_Cat2
    P --> UC_Cat3
    P --> UC_Book4

    %% Admin Associations
    A --> UC_Auth3
    A --> UC_Cat4
    A --> UC_Book4
    A --> UC_Pay3
```

---

## 🎯 3. Bảng Ánh Xạ Nghiệp Vụ - 5 Microservices Lõi

| STT | Microservice | Trách nhiệm nghiệp vụ chính | Cơ sở dữ liệu | Giao thức truyền thông |
|:---:|---|---|---|---|
| **1** | **Identity Service** | Quản lý Users, Roles, Permissions, xác thực JWT, bảo mật RBAC | **PostgreSQL** (`identity_db`) | Đồng bộ: REST API (Port 5001) |
| **2** | **Catalog Service** | Quản lý thông tin đa chiều: Khách sạn, Nhà hàng, Điểm đến, hình ảnh, reviews | **MongoDB** (`catalog_db`) | Đồng bộ: REST API (Port 5002) |
| **3** | **Itinerary Service**| Thuật toán gợi ý & sinh lịch trình tối ưu theo ngày và sở thích | **MongoDB** (`itinerary_db`) | Đồng bộ: Gọi Catalog Service qua REST (Port 5003) |
| **4** | **Booking Service**  | Quản lý vòng đời đơn hàng (Order, OrderItems), kiểm tra tồn kho | **PostgreSQL** (`booking_db`) | REST (Port 5004) & Event Pub/Sub (`ORDER_CREATED`) |
| **5** | **Payment Service**  | Khởi tạo thanh toán VietQR/MoMo, kiểm tra thanh toán, đối soát | **PostgreSQL** (`payment_db`) | REST (Port 5005) & Event Pub/Sub (`PAYMENT_SUCCESS`, `PAYMENT_FAILED`) |

