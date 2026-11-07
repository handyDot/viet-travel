-- ========================================================
-- DATABASE 3: PAYMENT DB (PostgreSQL)
-- Quản lý Transactions (Giao dịch) và Lịch sử thanh toán
-- ========================================================

\c payment_db;

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Bảng TRANSACTIONS (Giao dịch tài chính)
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_code VARCHAR(50) UNIQUE NOT NULL, -- vd: 'TX-20261106-991'
    order_id UUID NOT NULL,                       -- Mã đơn hàng từ Booking DB
    user_id UUID NOT NULL,                        -- ID khách thanh toán từ Identity DB
    amount NUMERIC(15, 2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'VND',
    payment_method VARCHAR(30) NOT NULL,          -- 'VIETQR', 'MOMO', 'CREDIT_CARD', 'CASH'
    bank_code VARCHAR(30) DEFAULT 'MB_BANK',      -- Ngân hàng thụ hưởng
    account_number VARCHAR(50) DEFAULT '090123456789',
    transaction_ref VARCHAR(100),                 -- Mã FT của ngân hàng
    status VARCHAR(30) NOT NULL DEFAULT 'INITIATED',
    -- Trạng thái: 'INITIATED', 'SUCCESS', 'FAILED', 'EXPIRED', 'REFUNDED'
    gateway_response JSONB DEFAULT '{}'::jsonb,   -- Payload log nhận từ Webhook ngân hàng
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE
);

-- Indexes tối ưu đối soát và báo cáo
CREATE INDEX IF NOT EXISTS idx_trans_order_id ON transactions(order_id);
CREATE INDEX IF NOT EXISTS idx_trans_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_trans_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_trans_code ON transactions(transaction_code);

-- Seed Giao dịch tài chính mẫu (Transactions)
INSERT INTO transactions (id, transaction_code, order_id, user_id, amount, currency, payment_method, bank_code, account_number, transaction_ref, status, completed_at) VALUES
('f0000000-0000-0000-0000-000000000001', 'TX-20261106-001', 'd0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 2850000.00, 'VND', 'VIETQR', 'MB_BANK', '090123456789', 'FT2026110698765', 'SUCCESS', CURRENT_TIMESTAMP)
ON CONFLICT (transaction_code) DO NOTHING;


