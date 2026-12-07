-- ========================================================
-- DATABASE 1: IDENTITY DB (PostgreSQL)
-- Quản lý Users, Roles, Permissions và Phân quyền RBAC
-- ========================================================

\c identity_db;

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Bảng ROLES (Vai trò)
CREATE TABLE IF NOT EXISTS roles (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,      -- 'ADMIN', 'CONSUMER', 'PROVIDER'
    name VARCHAR(100) NOT NULL,            -- 'Quản trị viên', 'Khách hàng', 'Đối tác'
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Bảng PERMISSIONS (Quyền hạn chi tiết)
CREATE TABLE IF NOT EXISTS permissions (
    id SERIAL PRIMARY KEY,
    code VARCHAR(100) UNIQUE NOT NULL,     -- vd: 'CATALOG:WRITE', 'BOOKING:MANAGE'
    name VARCHAR(150) NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Bảng ROLE_PERMISSIONS (Bảng nối n-n giữa Role và Permission)
CREATE TABLE IF NOT EXISTS role_permissions (
    role_id INT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id INT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

-- 4. Bảng USERS (Người dùng)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
    phone VARCHAR(50),
    province VARCHAR(150),
    district VARCHAR(150),
    address TEXT,
    avatar_url TEXT,
    google_id VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Bảng USER_ROLES (Gán vai trò cho người dùng)
CREATE TABLE IF NOT EXISTS user_roles (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id INT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, role_id)
);

-- 6. Bảng PASSWORD_RESETS (Quản lý mã xác nhận đặt lại mật khẩu và thời gian hết hạn)
CREATE TABLE IF NOT EXISTS password_resets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    is_used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes tối ưu truy vấn
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id);
CREATE INDEX IF NOT EXISTS idx_password_resets_token_hash ON password_resets(token_hash);
CREATE INDEX IF NOT EXISTS idx_password_resets_user_id ON password_resets(user_id);

-- Seed Dữ liệu mẫu (RBAC)
INSERT INTO roles (id, code, name, description) VALUES
(1, 'ADMIN', 'Quản trị viên', 'Toàn quyền kiểm soát hệ thống và dữ liệu'),
(2, 'CONSUMER', 'Khách hàng', 'Tìm kiếm, đặt tour, xem lịch trình và thanh toán'),
(3, 'PROVIDER', 'Đối tác / Nhà cung cấp', 'Đăng tải và quản lý khách sạn, nhà hàng')
ON CONFLICT (code) DO NOTHING;

INSERT INTO permissions (id, code, name, description) VALUES
(1, 'CATALOG:READ', 'Xem danh mục', 'Xem khách sạn, nhà hàng, điểm đến'),
(2, 'CATALOG:WRITE', 'Quản lý danh mục', 'Tạo, sửa, xoá khách sạn/nhà hàng'),
(3, 'ITINERARY:GENERATE', 'Sinh lịch trình', 'Sử dụng dịch vụ sinh lịch trình tự động'),
(4, 'BOOKING:CREATE', 'Tạo đơn đặt', 'Tạo đơn đặt chỗ và giữ chỗ'),
(5, 'BOOKING:MANAGE', 'Quản lý đơn', 'Cập nhật, phê duyệt đơn hàng'),
(6, 'SYSTEM:ADMIN', 'Quản trị hệ thống', 'Quản lý người dùng, phân quyền')
ON CONFLICT (code) DO NOTHING;

-- Seed Danh sách Người dùng mẫu (Users)
INSERT INTO users (id, full_name, email, password_hash, phone, avatar_url, is_active) VALUES
('a0000000-0000-0000-0000-000000000001', 'Trần Quản Trị (Admin)', 'admin@dulich.vn', 'admin', '0901112222', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200', true),
('b0000000-0000-0000-0000-000000000001', 'Lê Văn Đối Tác (Marriott Danang)', 'provider@danang.vn', 'provider', '0903334444', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200', true),
('c0000000-0000-0000-0000-000000000001', 'Nguyễn Văn An (Khách Hàng)', 'khachhang@gmail.com', '123', '0905556666', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200', true)
ON CONFLICT (email) DO NOTHING;

-- Gán Vai trò cho Người dùng (User Roles)
INSERT INTO user_roles (user_id, role_id) VALUES
('a0000000-0000-0000-0000-000000000001', 1), -- Admin
('b0000000-0000-0000-0000-000000000001', 3), -- Provider
('c0000000-0000-0000-0000-000000000001', 2)  -- Consumer
ON CONFLICT (user_id, role_id) DO NOTHING;


