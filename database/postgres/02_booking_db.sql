-- ========================================================
-- DATABASE 2: BOOKING DB (PostgreSQL)
-- Quản lý Orders (Đơn hàng) và OrderItems (Chi tiết đơn)
-- ========================================================

\c booking_db;

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Bảng ORDERS (Đơn hàng đặt chỗ)
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_code VARCHAR(30) UNIQUE NOT NULL,      -- vd: 'ORD-20261106-001'
    user_id UUID NOT NULL,                       -- ID khách hàng (Loose coupling từ Identity DB)
    customer_name VARCHAR(150) NOT NULL,
    customer_email VARCHAR(150) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    total_amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    currency VARCHAR(10) DEFAULT 'VND',
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING_PAYMENT',
    -- Trạng thái: 'PENDING_PAYMENT', 'CONFIRMED', 'CANCELLED', 'COMPLETED'
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Bảng ORDER_ITEMS (Chi tiết các mục trong đơn hàng)
CREATE TABLE IF NOT EXISTS order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    item_type VARCHAR(50) NOT NULL,             -- 'HOTEL', 'TOUR', 'FLIGHT', 'COMBO', 'ITINERARY'
    item_id VARCHAR(100) NOT NULL,              -- Mã ID dịch vụ bên Catalog/Itinerary Service
    item_name VARCHAR(255) NOT NULL,
    unit_price NUMERIC(15, 2) NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    subtotal NUMERIC(15, 2) NOT NULL,
    check_in_date DATE NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,         -- Lưu thông tin phụ: loại phòng, số khách, v.v.
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes tối ưu hiệu năng tra cứu
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_code ON orders(order_code);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);

-- Seed Đơn hàng mẫu (Orders & Items)
INSERT INTO orders (id, order_code, user_id, customer_name, customer_email, customer_phone, total_amount, currency, status, notes) VALUES
('d0000000-0000-0000-0000-000000000001', 'ORD-20261106-001', 'c0000000-0000-0000-0000-000000000001', 'Nguyễn Văn An', 'khachhang@gmail.com', '0905556666', 2850000.00, 'VND', 'CONFIRMED', 'Kỳ nghỉ dưỡng cuối tuần tại Đà Nẵng')
ON CONFLICT (order_code) DO NOTHING;

INSERT INTO order_items (id, order_id, item_type, item_id, item_name, unit_price, quantity, subtotal, check_in_date, metadata) VALUES
('e0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 'HOTEL', 'htl_dn_01', 'Danang Marriott Resort & Spa', 2850000.00, 1, 2850000.00, '2026-11-20', '{"stars": 5, "city": "Đà Nẵng"}')
ON CONFLICT (id) DO NOTHING;


