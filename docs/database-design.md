# 🗄️ THIẾT KẾ CƠ SỞ DỮ LIỆU RIÊNG BIỆT (DATABASE-PER-SERVICE)

Mỗi Microservice sở hữu **cơ sở dữ liệu độc lập hoàn toàn**. Không service nào được phép truy cập trực tiếp vào DB của service khác; mọi trao đổi dữ liệu bắt buộc phải qua API hoặc Event Bus.

---

## 🐘 PHẦN A: CƠ SỞ DỮ LIỆU QUAN HỆ (POSTGRESQL)

### 1. Identity DB (`identity_db`) - Sơ đồ ERD
Phục vụ quản lý định danh người dùng, xác thực tài khoản và phân quyền truy cập đa cấp bậc (RBAC).

```mermaid
erDiagram
    ROLES ||--o{ USER_ROLES : "assigned to"
    USERS ||--o{ USER_ROLES : "has"
    ROLES ||--o{ ROLE_PERMISSIONS : "contains"
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "granted to"

    USERS {
        uuid id PK "Khóa chính UUID"
        varchar full_name "Họ và tên"
        varchar email UK "Email đăng nhập duy nhất"
        varchar password_hash "Mật khẩu mã hoá bcrypt"
        varchar phone "Số điện thoại"
        boolean is_active "Trạng thái kích hoạt"
        timestamp created_at "Thời điểm tạo"
        timestamp updated_at "Thời điểm cập nhật"
    }

    ROLES {
        int id PK "Mã vai trò"
        varchar code UK "ADMIN / CONSUMER / PROVIDER"
        varchar name "Tên hiển thị vai trò"
        text description "Mô tả quyền hạn"
    }

    PERMISSIONS {
        int id PK "Mã quyền"
        varchar code UK "vd: CATALOG_CREATE, BOOKING_MANAGE"
        varchar description "Mô tả hành vi"
    }

    USER_ROLES {
        uuid user_id PK, FK "Liên kết USERS"
        int role_id PK, FK "Liên kết ROLES"
        timestamp assigned_at "Thời điểm gán"
    }

    ROLE_PERMISSIONS {
        int role_id PK, FK "Liên kết ROLES"
        int permission_id PK, FK "Liên kết PERMISSIONS"
    }
```

---

### 2. Booking DB (`booking_db`) - Sơ đồ ERD
Quản lý chu trình đặt chỗ, giỏ hàng, đơn hàng và các hạng mục chi tiết trong đơn.

```mermaid
erDiagram
    ORDERS ||--|{ ORDER_ITEMS : "gồm nhiều"

    ORDERS {
        uuid id PK "Mã đơn hàng ORD-xxxxx"
        uuid user_id "ID khách hàng (từ Identity Service)"
        decimal total_amount "Tổng số tiền cần thanh toán"
        varchar currency "VND / USD"
        varchar status "PENDING_PAYMENT / CONFIRMED / CANCELLED / COMPLETED"
        text customer_note "Ghi chú của khách hàng"
        timestamp created_at "Thời điểm tạo đơn"
        timestamp updated_at "Thời điểm thay đổi trạng thái"
    }

    ORDER_ITEMS {
        uuid id PK "Mã chi tiết"
        uuid order_id FK "Liên kết ORDERS"
        varchar item_type "HOTEL / RESTAURANT / TOUR / ITINERARY"
        varchar item_id "Mã định danh của dịch vụ trong Catalog/Itinerary"
        varchar item_name "Tên dịch vụ hiển thị"
        decimal unit_price "Đơn giá tại thời điểm đặt"
        int quantity "Số lượng (khách / phòng / bàn)"
        decimal subtotal "Thành tiền (unit_price * quantity)"
        date check_in_date "Ngày bắt đầu sử dụng dịch vụ"
        jsonb metadata "Thuộc tính mở rộng dạng JSON"
    }
```

---

### 3. Payment DB (`payment_db`) - Sơ đồ ERD
Ghi vết toàn bộ nhật ký giao dịch tài chính, mã tham chiếu ngân hàng, trạng thái thanh toán và webhook response.

```mermaid
erDiagram
    TRANSACTIONS {
        uuid id PK "Mã định danh giao dịch TX-xxxxx"
        uuid order_id "Mã đơn hàng liên kết (từ Booking Service)"
        uuid user_id "Mã khách hàng thực hiện thanh toán"
        decimal amount "Số tiền giao dịch thực tế"
        varchar payment_method "VIETQR / MOMO / CREDIT_CARD / CASH"
        varchar transaction_ref "Mã tham chiếu ngân hàng (FT26...)"
        varchar status "INITIATED / SUCCESS / FAILED / REFUNDED"
        jsonb gateway_response "Phản hồi thô từ cổng thanh toán / ngân hàng"
        timestamp created_at "Thời điểm khởi tạo"
        timestamp completed_at "Thời điểm ngân hàng xác nhận tiền về"
    }
```

---

## 🍃 PHẦN B: CƠ SỞ DỮ LIỆU TÀI LIỆU (MONGODB)

Phù hợp tối đa với dữ liệu phi cấu trúc, cấu trúc thay đổi linh hoạt, mảng hình ảnh nhiều kích thước và đánh giá (reviews) đa chiều.

### 1. Catalog DB (`catalog_db`)

#### Collection: `hotels`
```json
{
  "_id": "htl_danang_marriott_01",
  "name": "Danang Marriott Resort & Spa",
  "city": "Đà Nẵng",
  "address": "7 Trường Sa, Hoà Hải, Ngũ Hành Sơn, Đà Nẵng",
  "stars": 5,
  "pricePerNight": 2850000,
  "providerId": "usr_provider_99",
  "availableRooms": 14,
  "images": [
    "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800",
    "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800"
  ],
  "amenities": ["Hồ bơi vô cực", "Bãi biển riêng", "Bữa sáng buffet miễn phí", "Spa", "Gym 24/7"],
  "reviews": [
    {
      "reviewId": "rev_01",
      "userName": "Trần Thị Mai",
      "rating": 5,
      "comment": "Dịch vụ xuất sắc, hồ bơi nhìn thẳng ra biển Non Nước cực đẹp!",
      "createdAt": "2026-11-01T08:30:00Z"
    }
  ],
  "createdAt": "2026-10-15T09:00:00Z"
}
```

#### Collection: `restaurants`
```json
{
  "_id": "res_hoi_an_vy_01",
  "name": "Nhà Hàng Bếp Vy - Ẩm Thực Xứ Quảng",
  "city": "Hội An",
  "address": "45 Nguyễn Thái Học, Phường Minh An, Hội An",
  "cuisineType": "Đặc sản Miền Trung (Cao lầu, Bánh bao vạc, Mì Quảng)",
  "averageCostPerPerson": 150000,
  "images": [
    "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800"
  ],
  "specialties": ["Cao Lầu Hội An", "Mì Quảng Tôm Thịt", "Bánh Đập Hến Xào"],
  "reviews": [
    {
      "reviewId": "rev_02",
      "userName": "Lê Văn Hùng",
      "rating": 4.8,
      "comment": "Mì quảng chuẩn vị truyền thống, không gian nhà cổ đèn lồng rất ấm cúng.",
      "createdAt": "2026-11-02T12:15:00Z"
    }
  ]
}
```

---

### 2. Itinerary DB (`itinerary_db`)

#### Collection: `itineraries`
Cấu trúc phân cấp nhiều tầng: 1 Lịch trình gồm nhiều Ngày (`days`), mỗi Ngày gồm chuỗi các Hoạt động (`activities`) theo dòng thời gian.

```json
{
  "_id": "itin_danang_3d2n_001",
  "userId": "usr_consumer_101",
  "title": "Hành Trình Khám Phá Đà Nẵng - Hội An Di Sản",
  "destinationCity": "Đà Nẵng",
  "durationDays": 3,
  "budgetCategory": "medium",
  "estimatedCost": 4850000,
  "hotelRecommendation": {
    "hotelId": "htl_danang_marriott_01",
    "name": "Danang Marriott Resort & Spa",
    "pricePerNight": 2850000
  },
  "days": [
    {
      "dayNumber": 1,
      "theme": "Chạm ngõ Đà Nẵng & Thưởng ngoạn Bán đảo Sơn Trà",
      "activities": [
        {
          "timeSlot": "08:30 - 11:30",
          "activityType": "attraction",
          "name": "Chiêm bái Chùa Linh Ứng & Bán đảo Sơn Trà",
          "cost": 0,
          "notes": "Ngắm tượng Phật Bà Quan Âm cao 67m hướng biển"
        },
        {
          "timeSlot": "12:00 - 13:30",
          "activityType": "restaurant",
          "name": "Ăn trưa đặc sản Bánh tráng cuốn thịt heo Đại Lộc",
          "cost": 120000
        },
        {
          "timeSlot": "14:30 - 17:00",
          "activityType": "hotel",
          "name": "Nhận phòng khách sạn & Tắm biển Mỹ Khê",
          "cost": 0
        },
        {
          "timeSlot": "19:00 - 21:30",
          "activityType": "entertainment",
          "name": "Dạo phố đêm ngắm Cầu Rồng phun lửa và phun nước",
          "cost": 50000
        }
      ]
    },
    {
      "dayNumber": 2,
      "theme": "Chinh phục đỉnh Bà Nà Hills & Cầu Vàng",
      "activities": [
        {
          "timeSlot": "08:00 - 16:00",
          "activityType": "tour",
          "name": "Khu du lịch Sun World Ba Na Hills",
          "cost": 950000,
          "notes": "Bao gồm vé cáp treo và buffet trưa"
        },
        {
          "timeSlot": "18:30 - 21:00",
          "activityType": "restaurant",
          "name": "Khám phá Chợ Đêm Helio thưởng thức hải sản",
          "cost": 250000
        }
      ]
    },
    {
      "dayNumber": 3,
      "theme": "Phố cổ Hội An lung linh đèn lồng & Mua sắm",
      "activities": [
        {
          "timeSlot": "09:00 - 12:00",
          "activityType": "attraction",
          "name": "Dạo bộ Phố Cổ Hội An, Chùa Cầu, Nhà cổ Phùng Hưng",
          "cost": 150000
        },
        {
          "timeSlot": "12:30 - 14:00",
          "activityType": "restaurant",
          "name": "Ăn trưa tại Nhà Hàng Bếp Vy",
          "cost": 150000
        },
        {
          "timeSlot": "16:00",
          "activityType": "departure",
          "name": "Trả phòng, di chuyển ra sân bay Đà Nẵng",
          "cost": 0
        }
      ]
    }
  ],
  "createdAt": "2026-11-06T12:00:00Z"
}
```

