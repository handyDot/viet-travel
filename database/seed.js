/**
 * SCRIPT KHỞI TẠO & SEED DỮ LIỆU MẪU CHO 5 MICROSERVICES
 * Sử dụng khi cần nạp dữ liệu vào PostgreSQL & MongoDB
 */

export const seedData = {
  identity: {
    usersCount: 3,
    roles: ['ADMIN', 'CONSUMER', 'PROVIDER'],
    permissionsCount: 6
  },
  catalog: {
    hotels: [
      { name: 'Danang Marriott Resort & Spa', city: 'Đà Nẵng', stars: 5, price: 2850000 },
      { name: 'Khách Sạn Sông Hàn Riverside', city: 'Đà Nẵng', stars: 4, price: 1200000 },
      { name: 'Hạ Long Heritage Grand Cruise', city: 'Hạ Long', stars: 5, price: 3500000 },
      { name: 'Sapa Jade Hill Resort & Spa', city: 'Sa Pa', stars: 4, price: 1850000 }
    ],
    restaurants: [
      { name: 'Nhà Hàng Bếp Vy - Đặc Sản Xứ Quảng', city: 'Đà Nẵng', cuisine: 'Ẩm thực Miền Trung' },
      { name: 'Hải Sản Biển Ngọc Hạ Long', city: 'Hạ Long', cuisine: 'Hải sản tươi sống' }
    ],
    destinations: ['Đà Nẵng - Hội An', 'Vịnh Hạ Long', 'Sa Pa - Fansipan']
  },
  booking: {
    initialOrders: 1
  },
  payment: {
    initialTransactions: 1
  }
};

console.log('✅ Dữ liệu mẫu khởi tạo đã sẵn sàng.');

