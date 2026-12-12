/**
 * =========================================================================
 * BỘ KIỂM THỬ TÍCH HỢP TỰ ĐỘNG CHO 5 MICROSERVICES (SOA INTEGRATION TEST)
 * Kiểm tra:
 *   1. Health Check & Microservices Topology
 *   2. Identity Service: Đăng ký, Đăng nhập & Tạo JWT Token
 *   3. API Gateway: Middleware xác thực JWT (401 Unauthorized khi thiếu/sai token, 200 OK khi hợp lệ)
 *   4. API Gateway: Middleware phân quyền RBAC (403 Forbidden)
 *   5. Catalog Service: CRUD Khách sạn, Địa điểm, Nhà hàng (POST, PUT, DELETE)
 *   6. Catalog Service: Bộ lọc đa tiêu chí theo Giá & Đánh giá
 *   7. Itinerary Service: Cuộc gọi Đồng bộ có Circuit Breaker
 *   8. Booking + Payment: Luồng Bất Đồng Bộ qua Redis Pub/Sub Event Bus
 * =========================================================================
 */

process.env.PORT = '5055';
process.env.NODE_ENV = 'test';
process.env.SKIP_MAIL = 'true';

import http from 'http';
import { signPayosWebhookData } from '../services/payment-service/utils/payos.js';
import { expireTimedOutOrders } from '../services/booking-service/db.js';

const PORT = 5055;
const BASE_URL = `http://127.0.0.1:${PORT}/api/v1`;

// Helper gửi request HTTP dạng Promise hỗ trợ Custom Headers
function request(method, path, body = null, customHeaders = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE_URL + path);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        ...customHeaders
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = data ? JSON.parse(data) : {};
          resolve({ status: res.statusCode, data: parsed });
        } catch {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    });

    req.on('error', reject);
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

// Bảng màu console
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m'
};

async function runTests() {
  console.log(`\n${colors.bold}${colors.cyan}==============================================================${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}  BẮT ĐẦU KIỂM THỬ TÍCH HỢP 5 MICROSERVICES (SOA ARCHITECTURE)${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}==============================================================${colors.reset}\n`);

  // Import động để nhận đúng PORT=5055 từ API Gateway chuẩn SOA
  const { server } = await import('../services/api-gateway/index.js');

  let passed = 0;
  let failed = 0;

  async function testCase(name, fn) {
    try {
      await fn();
      console.log(`  ${colors.green}✔ [PASS]${colors.reset} ${name}`);
      passed++;
    } catch (err) {
      console.error(`  ${colors.red}✖ [FAIL]${colors.reset} ${name}`);
      console.error(`     └─ Lý do: ${err?.message || err?.code || err}`);
      failed++;
    }
  }

  let consumerToken = '';
  let consumerUserId = '';
  let adminToken = '';
  let createdHotelId = '';
  let createdDestId = '';

  try {
    // --- TEST 1: SỨC KHOẺ HỆ THỐNG & TOPOLOGY ---
    await testCase('1. API Gateway & Microservices Topology sẵn sàng (5 Services)', async () => {
      const res = await request('GET', '/system/topology');
      if (res.status !== 200 || !res.data.success) {
        throw new Error(`Topology trả về status ${res.status}`);
      }
      if (res.data.services.length !== 5) {
        throw new Error(`Kỳ vọng 5 microservices, thực tế: ${res.data.services.length}`);
      }
    });

    // --- TEST 2: IDENTITY SERVICE - LOGIN & JWT GENERATION ---
    await testCase('2. Identity Service: Đăng nhập thành công và sinh JWT token chuẩn HMAC-SHA256', async () => {
      const res = await request('POST', '/auth/login', {
        email: 'khachhang@gmail.com',
        password: '123'
      });
      if (res.status !== 200 || !res.data.token) {
        throw new Error(`Đăng nhập thất bại: ${JSON.stringify(res.data)}`);
      }
      consumerToken = res.data.token;
      consumerUserId = res.data.user.id;
      if (res.data.user.role !== 'CONSUMER') {
        throw new Error(`Role không khớp, nhận: ${res.data.user.role}`);
      }
    });

    // --- TEST 3: IDENTITY SERVICE - REGISTER NEW USER ---
    let registeredEmail = `tester_${Date.now()}@dulich.vn`;
    let registeredToken = '';
    await testCase('3. Identity Service: Đăng ký mới ép role CONSUMER, lưu địa chỉ vào PostgreSQL và sinh JWT', async () => {
      const res = await request('POST', '/auth/register', {
        fullName: 'TRẦN THỊ NGỌC',
        email: registeredEmail,
        password: 'SecurePassword123!',
        phone: '0912345678',
        role: 'ADMIN', // Cố tình truyền ADMIN để kiểm tra chặn leo thang đặc quyền
        province: 'Đà Nẵng',
        district: 'Hải Châu',
      });
      if (res.status !== 201 || !res.data.token || !res.data.user) {
        throw new Error(`Đăng ký thất bại: ${JSON.stringify(res.data)}`);
      }
      if (res.data.user.role !== 'CONSUMER') {
        throw new Error(`Lỗ hổng leo thang quyền: kỳ vọng CONSUMER, nhận ${res.data.user.role}`);
      }
      registeredToken = res.data.token;

      // Đăng nhập lại để kiểm tra DB thực sự lưu province/district/address
      const loginAgain = await request('POST', '/auth/login', {
        email: registeredEmail,
        password: 'SecurePassword123!',
      });
      if (
        loginAgain.status !== 200 ||
        loginAgain.data.user?.province !== 'Đà Nẵng' ||
        loginAgain.data.user?.district !== 'Hải Châu'
      ) {
        throw new Error(`Địa chỉ không được đồng bộ vào PostgreSQL: ${JSON.stringify(loginAgain.data)}`);
      }
    });

    // Đăng nhập Admin lấy token
    const adminLoginRes = await request('POST', '/auth/login', {
      email: 'admin@dulich.vn',
      password: 'admin'
    });
    adminToken = adminLoginRes.data.token;

    // --- TEST 4: API GATEWAY - AUTH MIDDLEWARE DENIAL (401) ---
    await testCase('4. API Gateway: Middleware kiểm tra JWT từ chối request thiếu Token (HTTP 401)', async () => {
      const res = await request('GET', '/auth/protected-profile');
      if (res.status !== 401) {
        throw new Error(`Kỳ vọng status 401 Unauthorized, thực tế nhận: ${res.status}`);
      }
    });

    // --- TEST 5: API GATEWAY - AUTH MIDDLEWARE ALLOW (200) ---
    await testCase('5. API Gateway: Middleware kiểm tra JWT cho phép truy cập khi có Bearer Token hợp lệ (HTTP 200)', async () => {
      const res = await request('GET', '/auth/protected-profile', null, {
        Authorization: `Bearer ${consumerToken}`
      });
      if (res.status !== 200 || !res.data.success) {
        throw new Error(`Xác thực token thất bại: ${JSON.stringify(res.data)}`);
      }
      if (res.data.authenticatedUser.email !== 'khachhang@gmail.com') {
        throw new Error(`Token giải mã không đúng user: ${res.data.authenticatedUser.email}`);
      }
    });

    // --- TEST 6: API GATEWAY - RBAC FORBIDDEN (403) & ADMIN ALLOW (200) ---
    await testCase('6. API Gateway: Phân quyền RBAC từ chối Consumer (HTTP 403) và cho phép Admin (HTTP 200)', async () => {
      // 1. Thử truy cập bằng Consumer Token -> Phải bị 403 Forbidden
      const resConsumer = await request('GET', '/admin/dashboard', null, {
        Authorization: `Bearer ${consumerToken}`
      });
      if (resConsumer.status !== 403) {
        throw new Error(`Consumer không được phép vào admin dashboard, nhưng status là: ${resConsumer.status}`);
      }

      // 2. Thử truy cập bằng Admin Token -> Phải thành công 200 OK
      const resAdmin = await request('GET', '/admin/dashboard', null, {
        Authorization: `Bearer ${adminToken}`
      });
      if (resAdmin.status !== 200) {
        throw new Error(`Admin truy cập thất bại với status: ${resAdmin.status}`);
      }

      // 3. Chặn các endpoint quản trị nhạy cảm khi thiếu token (401) hoặc dùng Consumer token (403)
      const adminOnlyReads = ['/auth/users', '/bookings?scope=admin', '/payments/transactions', '/system/events'];
      for (const path of adminOnlyReads) {
        const guestRes = await request('GET', path);
        if (guestRes.status !== 401) {
          throw new Error(`Kỳ vọng 401 cho Guest tại ${path}, thực tế: ${guestRes.status}`);
        }
        const userRes = await request('GET', path, null, {
          Authorization: `Bearer ${consumerToken}`
        });
        if (userRes.status !== 403) {
          throw new Error(`Kỳ vọng 403 cho Consumer tại ${path}, thực tế: ${userRes.status}`);
        }
      }
      const unauthWrite = await request('POST', '/catalog/hotels', { name: 'Hack Hotel' });
      if (unauthWrite.status !== 401) {
        throw new Error(`Kỳ vọng 401 khi tạo Catalog không có token, thực tế: ${unauthWrite.status}`);
      }
      const consumerWrite = await request('POST', '/catalog/hotels', { name: 'Hack Hotel' }, {
        Authorization: `Bearer ${consumerToken}`
      });
      if (consumerWrite.status !== 403) {
        throw new Error(`Kỳ vọng 403 khi Consumer ghi Catalog, thực tế: ${consumerWrite.status}`);
      }
    });

    // --- TEST 7: CATALOG SERVICE - FILTER HOTELS BY PRICE & RATING ---
    await testCase('7. Catalog Service: Lọc danh sách Khách sạn theo khoảng giá và xếp hạng (stars/rating)', async () => {
      const res = await request('GET', '/catalog/hotels?city=Đà Nẵng&minPrice=1000000&maxPrice=3000000&minStars=4');
      if (res.status !== 200 || !res.data.success) {
        throw new Error(`Lọc khách sạn thất bại: ${JSON.stringify(res.data)}`);
      }
      if (res.data.data.length === 0) {
        throw new Error('Kỳ vọng tìm thấy khách sạn tại Đà Nẵng thoả mãn điều kiện lọc');
      }
      res.data.data.forEach(h => {
        if (h.pricePerNight < 1000000 || h.pricePerNight > 3000000) {
          throw new Error(`Khách sạn ${h.name} có giá ${h.pricePerNight} nằm ngoài khoảng 1M - 3M`);
        }
      });

      const optRes = await request('GET', '/catalog/hotels/options');
      if (
        optRes.status !== 200 ||
        !optRes.data.success ||
        !Array.isArray(optRes.data.destinations) ||
        optRes.data.destinations.length === 0
      ) {
        throw new Error(`Endpoint /catalog/hotels/options không hợp lệ: ${JSON.stringify(optRes.data)}`);
      }
    });

    // --- TEST 8: CATALOG SERVICE - FULL CRUD HOTELS (POST, PUT, DELETE) ---
    await testCase('8. Catalog Service: Đầy đủ CRUD Khách sạn (Tạo mới, Cập nhật, Xóa)', async () => {
      const adminHeaders = { Authorization: `Bearer ${adminToken}` };
      // Create (POST)
      const createRes = await request('POST', '/catalog/hotels', {
        name: 'InterContinental Danang Sun Peninsula',
        city: 'Đà Nẵng',
        address: 'Bãi Bắc, Bán đảo Sơn Trà, Đà Nẵng',
        stars: 5,
        pricePerNight: 7500000,
        availableRooms: 5
      }, adminHeaders);
      if (createRes.status !== 201 || !createRes.data.data.id) {
        throw new Error(`Tạo khách sạn thất bại: ${JSON.stringify(createRes.data)}`);
      }
      createdHotelId = createRes.data.data.id;

      // Update (PUT)
      const updateRes = await request('PUT', `/catalog/hotels/${createdHotelId}`, {
        pricePerNight: 7200000,
        availableRooms: 4
      }, adminHeaders);
      if (updateRes.status !== 200 || updateRes.data.data.pricePerNight !== 7200000) {
        throw new Error(`Cập nhật khách sạn thất bại: ${JSON.stringify(updateRes.data)}`);
      }

      // Delete (DELETE)
      const deleteRes = await request('DELETE', `/catalog/hotels/${createdHotelId}`, null, adminHeaders);
      if (deleteRes.status !== 200 || !deleteRes.data.success) {
        throw new Error(`Xóa khách sạn thất bại: ${JSON.stringify(deleteRes.data)}`);
      }
    });

    // --- TEST 9: CATALOG SERVICE - FULL CRUD DESTINATIONS (POST, PUT, DELETE) ---
    await testCase('9. Catalog Service: Đầy đủ CRUD Địa điểm du lịch (Lọc theo vùng miền, Tạo, Sửa, Xóa)', async () => {
      const adminHeaders = { Authorization: `Bearer ${adminToken}` };
      // Read with filters
      const listRes = await request('GET', '/catalog/destinations?region=Miền Trung&minRating=4.8');
      if (listRes.status !== 200 || listRes.data.data.length === 0) {
        throw new Error('Không thể lọc danh sách điểm đến miền Trung');
      }

      // Create
      const createRes = await request('POST', '/catalog/destinations', {
        name: 'Cố Đô Huế',
        province: 'Thừa Thiên Huế',
        region: 'Miền Trung',
        description: 'Kinh đô triều Nguyễn với Đại Nội nguy nga và lăng tẩm cổ kính.',
        estimatedCost: 2600000
      }, adminHeaders);
      if (createRes.status !== 201 || !createRes.data.data.id) {
        throw new Error(`Thêm điểm đến thất bại: ${JSON.stringify(createRes.data)}`);
      }
      createdDestId = createRes.data.data.id;

      // Update
      const updateRes = await request('PUT', `/catalog/destinations/${createdDestId}`, {
        estimatedCost: 2900000
      }, adminHeaders);
      if (updateRes.status !== 200 || updateRes.data.data.estimatedCost !== 2900000) {
        throw new Error('Cập nhật điểm đến thất bại');
      }

      // Delete
      const delRes = await request('DELETE', `/catalog/destinations/${createdDestId}`, null, adminHeaders);
      if (delRes.status !== 200) {
        throw new Error('Xóa điểm đến thất bại');
      }
    });

    // --- TEST 10: ITINERARY SERVICE - SYNC REST CALL (CIRCUIT BREAKER) ---
    await testCase('10. Itinerary Service: Sinh lịch trình tự động (Đồng bộ gọi Catalog Service)', async () => {
      const res = await request('POST', '/itineraries/generate', {
        destinationCity: 'Đà Nẵng',
        durationDays: 3,
        budgetCategory: 'medium',
        userId: 'usr_consumer_001'
      });
      if (res.status !== 201 || !res.data.success) {
        throw new Error(`Sinh lịch trình thất bại: ${JSON.stringify(res.data)}`);
      }
      if (!res.data.data.days || res.data.data.days.length !== 3) {
        throw new Error(`Kỳ vọng lịch trình 3 ngày, nhận được: ${res.data.data?.days?.length}`);
      }
    });

    // --- TEST 11: ITINERARY SERVICE - REDIS CACHING (CACHE HIT/MISS) ---
    await testCase('11. Itinerary Service: Kiểm tra cơ chế Caching Redis (Cache HIT khi gọi lại cùng tham số)', async () => {
      // Gọi lại lần 2 với cùng tham số Đà Nẵng 3 ngày medium
      const resCache = await request('POST', '/itineraries/generate', {
        destinationCity: 'Đà Nẵng',
        durationDays: 3,
        budgetCategory: 'medium',
        userId: 'usr_consumer_001'
      });
      if (resCache.status !== 201 || !resCache.data.success) {
        throw new Error(`Lấy lịch trình từ cache thất bại: ${JSON.stringify(resCache.data)}`);
      }
      if (!resCache.data.cached) {
        throw new Error('Kỳ vọng dữ liệu được trả về từ Redis Cache (cached: true)');
      }
    });

    // --- TEST 12: BOOKING SERVICE - REDIS DISTRIBUTED LOCK (15 PHÚT) ---
    const lockTestRoomId = `htl_lock_test_${Date.now()}`;
    const lockTestDate = '2026-12-01';

    await testCase('12. Booking Service: Khóa phân tán Redis Lock 15 phút (Chặn tranh chấp đặt trùng phòng)', async () => {
      // 0. Chưa đăng nhập gọi checkout phải bị từ chối HTTP 401
      const unauthOrderRes = await request('POST', '/bookings/checkout', {
        customerName: 'Khách Chưa Đăng Nhập',
        customerPhone: '0900000000',
        customerEmail: 'guest@example.com',
        items: [{ itemType: 'HOTEL', itemId: lockTestRoomId, itemName: 'Test', unitPrice: 1500000, quantity: 1, checkInDate: lockTestDate }],
      });
      if (unauthOrderRes.status !== 401) {
        throw new Error(`Kỳ vọng HTTP 401 khi đặt chỗ không có JWT, nhận: ${unauthOrderRes.status}`);
      }

      // 1. Khách hàng 1 đặt phòng này -> Chiếm khóa thành công
      const orderA = `ORD-LOCK-A-${Date.now().toString().slice(-4)}`;
      const resA = await request('POST', '/bookings/checkout', {
        orderId: orderA,
        customerName: 'Khách Hàng A',
        customerPhone: '0901111111',
        customerEmail: 'khachA@gmail.com',
        totalAmount: 1500000,
        items: [
          {
            itemType: 'HOTEL',
            itemId: lockTestRoomId,
            itemName: 'Phòng Deluxe Hướng Biển (Test Lock)',
            unitPrice: 1500000,
            quantity: 1,
            checkInDate: lockTestDate
          }
        ]
      }, { Authorization: `Bearer ${consumerToken}` });

      if (resA.status !== 201 || !resA.data.success) {
        throw new Error(`Khách A đặt phòng thất bại: ${JSON.stringify(resA.data)}`);
      }

      // 2. Khách hàng 2 cố tình đặt cùng phòng và cùng ngày trong 15 phút -> BỊ TỪ CHỐI (HTTP 409 Conflict)
      const orderB = `ORD-LOCK-B-${Date.now().toString().slice(-4)}`;
      const resB = await request('POST', '/bookings/checkout', {
        orderId: orderB,
        customerName: 'Khách Hàng B (Tranh chấp)',
        customerPhone: '0902222222',
        customerEmail: 'khachB@gmail.com',
        totalAmount: 1500000,
        items: [
          {
            itemType: 'HOTEL',
            itemId: lockTestRoomId,
            itemName: 'Phòng Deluxe Hướng Biển (Test Lock)',
            unitPrice: 1500000,
            quantity: 1,
            checkInDate: lockTestDate
          }
        ]
      }, { Authorization: `Bearer ${registeredToken}` });

      if (resB.status !== 409 || resB.data.code !== 'RESOURCE_LOCKED') {
        throw new Error(`Kỳ vọng HTTP 409 Conflict do phòng đã bị khóa 15 phút, nhận được: ${resB.status}`);
      }

      // Kiểm tra danh sách Active Locks
      const locksRes = await request('GET', '/bookings/locks/active');
      if (locksRes.status !== 200 || !locksRes.data.data.some(l => l.lockKey.includes(lockTestRoomId))) {
        throw new Error('Không tìm thấy khóa phân tán active trong Redis');
      }

      // Dọn dẹp đơn kiểm thử sau khi hoàn tất Test 12
      await request('DELETE', `/bookings/${orderA}`, null, { Authorization: `Bearer ${consumerToken}` });
    });

    // --- TEST 13: PAYMENT FAILED -> EVENT BUS HUỶ ĐƠN & GIẢI PHÓNG DISTRIBUTED LOCK ---
    await testCase('13. Booking + Payment: Luồng thanh toán thất bại (Tự động giải phóng khóa Redis)', async () => {
      const failOrder = `ORD-FAIL-${Date.now().toString().slice(-4)}`;
      const uniqueRoom = `htl_fail_test_${Date.now()}`;
      const uniqueDate = '2026-12-05';

      // Tạo đơn
      await request('POST', '/bookings/checkout', {
        orderId: failOrder,
        customerName: 'Khách Thử Hủy',
        customerPhone: '0903333333',
        customerEmail: 'test_cancel@dulich.vn',
        totalAmount: 1200000,
        items: [
          {
            itemType: 'HOTEL',
            itemId: uniqueRoom,
            itemName: 'Phòng Thử Hủy Lock',
            unitPrice: 1200000,
            quantity: 1,
            checkInDate: uniqueDate
          }
        ]
      }, { Authorization: `Bearer ${consumerToken}` });

      // Giả lập thanh toán thất bại
      const failPayRes = await request('POST', '/payments/process', {
        orderId: failOrder,
        simulateFailure: true
      });
      if (failPayRes.status !== 400) {
        throw new Error('Kỳ vọng thanh toán thất bại trả về 400');
      }

      // Chờ một chút để Redis Pub/Sub Event Bus bất đồng bộ giải phóng Distributed Lock
      await new Promise(r => setTimeout(r, 100));

      // Kiểm tra trạng thái đơn đã chuyển sang CANCELLED
      const checkOrder = await request('GET', `/bookings/${failOrder}`);
      if (checkOrder.data.data.status !== 'CANCELLED') {
        throw new Error(`Kỳ vọng đơn hàng CANCELLED, nhận được: ${checkOrder.data.data.status}`);
      }

      // Kiểm tra phòng đã được giải phóng -> Đơn mới có thể đặt lại phòng này ngay lập tức!
      const retryOrder = `ORD-RETRY-${Date.now().toString().slice(-4)}`;
      const retryRes = await request('POST', '/bookings/checkout', {
        orderId: retryOrder,
        customerName: 'Khách Đặt Lại Sau Khi Mở Khóa',
        customerPhone: '0904444444',
        customerEmail: 'test_retry@dulich.vn',
        totalAmount: 1200000,
        items: [
          {
            itemType: 'HOTEL',
            itemId: uniqueRoom,
            itemName: 'Phòng Thử Hủy Lock',
            unitPrice: 1200000,
            quantity: 1,
            checkInDate: uniqueDate
          }
        ]
      }, { Authorization: `Bearer ${registeredToken}` });

      if (retryRes.status !== 201) {
        throw new Error('Phòng chưa được mở khóa phân tán sau khi đơn bị CANCELLED!');
      }

      // Dọn dẹp đơn kiểm thử sau khi hoàn tất Test 13
      await request('DELETE', `/bookings/${failOrder}`, null, { Authorization: `Bearer ${adminToken}` });
      await request('DELETE', `/bookings/${retryOrder}`, null, { Authorization: `Bearer ${adminToken}` });
    });

    // --- TEST 14: PAYMENT SERVICE - PAYOS INTEGRATION (CREATE LINK + HMAC-SHA256 WEBHOOK + VERIFY) ---
    await testCase('14. Payment Service: Tích hợp PayOS (Tạo Payment Link, xác thực Webhook HMAC-SHA256 & Verify)', async () => {
      const payosTestOrderId = `ORD-PAYOS-${Date.now().toString().slice(-4)}`;

      // 1. Tạo link thanh toán PayOS
      const createLinkRes = await request('POST', '/payments/payos/create-link', {
        orderId: payosTestOrderId,
        amount: 3500000,
        description: `Thanh toan ${payosTestOrderId}`,
      });

      if (
        createLinkRes.status !== 200 ||
        !createLinkRes.data.success ||
        !createLinkRes.data.data?.orderCode ||
        !createLinkRes.data.data?.signature
      ) {
        throw new Error(`Tạo link PayOS thất bại: ${JSON.stringify(createLinkRes.data)}`);
      }

      const numericOrderCode = createLinkRes.data.data.orderCode;
      const webhookData = {
        orderCode: numericOrderCode,
        amount: 3500000,
        description: `Thanh toan ${payosTestOrderId}`,
        accountNumber: '090123456789',
        reference: `PAYOS_REF_${numericOrderCode}`,
        transactionDateTime: '2026-12-04 19:45:00',
        currency: 'VND',
        paymentLinkId: createLinkRes.data.data.paymentLinkId,
        code: '00',
        desc: 'success',
        counterAccountBankId: '970422',
        counterAccountBankName: 'MBBank',
        counterAccountName: 'NGUYEN VAN TEST',
        counterAccountNumber: '123456789',
      };

      // 2. Gửi webhook sai chữ ký -> phải bị từ chối 401
      const badWebhookRes = await request('POST', '/payments/payos/webhook', {
        code: '00',
        desc: 'success',
        success: true,
        data: webhookData,
        signature: 'invalid_hmac_signature_0000',
      });
      if (badWebhookRes.status !== 401) {
        throw new Error(`Kỳ vọng 401 cho Webhook PayOS sai chữ ký, nhận: ${badWebhookRes.status}`);
      }

      // 3. Gửi webhook đúng chữ ký HMAC-SHA256 -> thành công 200 & giao dịch chuyển SUCCESS
      const validSignature = signPayosWebhookData(webhookData);
      const webhookRes = await request('POST', '/payments/payos/webhook', {
        code: '00',
        desc: 'success',
        success: true,
        data: webhookData,
        signature: validSignature,
      });
      if (
        webhookRes.status !== 200 ||
        !webhookRes.data.success ||
        webhookRes.data.transaction?.status !== 'SUCCESS' ||
        webhookRes.data.transaction?.paymentMethod !== 'PAYOS'
      ) {
        throw new Error(`Xử lý PayOS Webhook thất bại: ${JSON.stringify(webhookRes.data)}`);
      }

      // 4. Kiểm tra GET /payments/payos/verify/:orderId trả về paid=true
      const verifyRes = await request('GET', `/payments/payos/verify/${payosTestOrderId}`);
      if (verifyRes.status !== 200 || !verifyRes.data.paid) {
        throw new Error(`Verify PayOS thất bại: ${JSON.stringify(verifyRes.data)}`);
      }

      // 5. Gọi lại create-link trên đơn đã thanh toán -> không báo lỗi, trả alreadyPaid=true
      const alreadyPaidLinkRes = await request('POST', '/payments/payos/create-link', {
        orderId: payosTestOrderId,
        amount: 3500000,
      });
      if (
        alreadyPaidLinkRes.status !== 200 ||
        !alreadyPaidLinkRes.data.alreadyPaid ||
        alreadyPaidLinkRes.data.data?.status !== 'PAID'
      ) {
        throw new Error(`Kỳ vọng alreadyPaid=true cho đơn đã thanh toán, nhận: ${JSON.stringify(alreadyPaidLinkRes.data)}`);
      }

      // 6. Kiểm tra webhook thất bại khi data.code != '00' (dù vỏ ngoài code='00') và tạo lại link sau FAILED
      const retryOrderId = `ORD-PAYOS-RETRY-${Date.now().toString().slice(-4)}`;
      const retryInitRes = await request('POST', '/payments/payos/create-link', {
        orderId: retryOrderId,
        amount: 2000000,
      });
      const failWebhookData = {
        ...webhookData,
        orderCode: retryInitRes.data.data.orderCode,
        amount: 2000000,
        code: '01',
        desc: 'failed',
      };
      const failWebhookRes = await request('POST', '/payments/payos/webhook', {
        code: '00',
        desc: 'outer ok',
        success: true,
        data: failWebhookData,
        signature: signPayosWebhookData(failWebhookData),
      });
      if (failWebhookRes.data?.transaction?.status !== 'FAILED') {
        throw new Error(`Kỳ vọng FAILED khi data.code='01', nhận: ${JSON.stringify(failWebhookRes.data)}`);
      }
      const recreateRes = await request('POST', '/payments/payos/create-link', {
        orderId: retryOrderId,
        amount: 2200000,
      });
      if (recreateRes.status !== 200 || !recreateRes.data.success) {
        throw new Error(`Tạo lại link sau FAILED thất bại: ${JSON.stringify(recreateRes.data)}`);
      }
      const verifyResetRes = await request('GET', `/payments/payos/verify/${retryOrderId}`);
      if (
        verifyResetRes.data?.transaction?.status !== 'INITIATED' ||
        verifyResetRes.data?.transaction?.amount !== 2200000
      ) {
        throw new Error(`Kỳ vọng status reset INITIATED và amount=2200000, nhận: ${JSON.stringify(verifyResetRes.data)}`);
      }
    });

    // --- TEST 15: BOOKING & PAYMENT - ASYNC EVENT BUS (REDIS PUB/SUB) ---
    let orderId = `ORD-${Date.now().toString().slice(-6)}`;
    const successTestRoomId = `htl_dn_async_${Date.now()}`;
    const successTestDate = '2026-11-28';

    await testCase('15. Booking + Payment: Luồng đặt chỗ và thanh toán bất đồng bộ qua Redis Event Bus', async () => {
      // 1. Tạo đơn đặt chỗ
      const checkoutRes = await request('POST', '/bookings/checkout', {
        orderId,
        customerName: 'Nguyễn Văn Kiểm Thử',
        customerPhone: '0988776655',
        customerEmail: 'tester@example.com',
        totalAmount: 2850000,
        items: [
          {
            itemType: 'HOTEL',
            itemId: successTestRoomId,
            itemName: 'Danang Marriott Resort & Spa',
            unitPrice: 2850000,
            quantity: 1,
            checkInDate: successTestDate
          }
        ]
      }, { Authorization: `Bearer ${consumerToken}` });

      if (checkoutRes.status !== 201) {
        throw new Error(`Checkout thất bại: ${JSON.stringify(checkoutRes.data)}`);
      }
      if (checkoutRes.data?.data?.id) {
        orderId = checkoutRes.data.data.id;
      }

      // 2. Kiểm tra Payment Service đã tự động tạo giao dịch từ event ORDER_CREATED
      const verifyInitRes = await request('GET', `/payments/payos/verify/${orderId}`);
      if (
        verifyInitRes.status !== 200 ||
        !verifyInitRes.data.success ||
        verifyInitRes.data.paid !== false ||
        verifyInitRes.data.transaction?.paymentMethod !== 'PAYOS'
      ) {
        throw new Error(`Payment Intent PayOS chưa được khởi tạo đúng cho order ${orderId}: ${JSON.stringify(verifyInitRes.data)}`);
      }

      // 3. Xử lý thanh toán qua PayOS -> phát tán PAYMENT_SUCCESS
      const payRes = await request('POST', '/payments/process', {
        orderId,
        amount: 2850000,
        paymentMethod: 'PAYOS'
      });
      if (payRes.status !== 200 || !payRes.data.success) {
        throw new Error(`Xử lý thanh toán thất bại: ${JSON.stringify(payRes.data)}`);
      }

      // 4. Kiểm tra Booking Service đã nhận PAYMENT_SUCCESS và cập nhật CONFIRMED
      const orderCheckRes = await request('GET', `/bookings/${orderId}`);
      if (orderCheckRes.status !== 200 || orderCheckRes.data.data.status !== 'CONFIRMED') {
        throw new Error(`Đơn hàng chưa chuyển sang CONFIRMED: ${orderCheckRes.data?.data?.status}`);
      }

      // Dọn dẹp đơn kiểm thử sau khi hoàn tất Test 15
      await request('DELETE', `/bookings/${orderId}`, null, { Authorization: `Bearer ${consumerToken}` });
    });

    // --- TEST 16: SECURITY - ACCOUNT IDOR PROTECTION & FORGOT PASSWORD OTP HARDENING ---
    await testCase('16. Security: Bảo vệ /auth/profile, /auth/me khỏi IDOR và bảo mật OTP Quên mật khẩu', async () => {
      // 1. Không có JWT phải bị 401 ở /auth/me, /auth/profile, /auth/change-password
      const unauthMe = await request('GET', '/auth/me');
      const unauthProfile = await request('PUT', '/auth/profile', { fullName: 'Hack' });
      const unauthChangePw = await request('PUT', '/auth/change-password', { newPassword: 'NewPassword123!' });
      if (unauthMe.status !== 401 || unauthProfile.status !== 401 || unauthChangePw.status !== 401) {
        throw new Error(`Kỳ vọng 401 khi thiếu JWT, nhận: me=${unauthMe.status}, profile=${unauthProfile.status}, pw=${unauthChangePw.status}`);
      }

      // 2. Gửi /auth/profile với token của user mới nhưng cố tình chèn email Admin trong body -> chỉ sửa đúng user của token
      const idorAttempt = await request('PUT', '/auth/profile', {
        id: 'a0000000-0000-0000-0000-000000000001',
        email: 'admin@dulich.vn',
        fullName: 'TRẦN THỊ NGỌC (Updated)',
      }, { Authorization: `Bearer ${registeredToken}` });
      if (idorAttempt.status !== 200 || idorAttempt.data.user?.email !== registeredEmail) {
        throw new Error(`Phản hồi /auth/profile không khớp user của JWT: ${JSON.stringify(idorAttempt.data)}`);
      }

      // 3. Kiểm tra /auth/me trả đủ thông tin province/district
      const meRes = await request('GET', '/auth/me', null, {
        Authorization: `Bearer ${registeredToken}`,
      });
      if (meRes.status !== 200 || meRes.data.user?.province !== 'Đà Nẵng') {
        throw new Error(`/auth/me thiếu thông tin địa chỉ: ${JSON.stringify(meRes.data)}`);
      }

      // 4. Kiểm tra /auth/forgot-password không lộ resetToken trong JSON response
      const forgotRes = await request('POST', '/auth/forgot-password', {
        email: registeredEmail,
      });
      if (forgotRes.status !== 200 || !forgotRes.data.success) {
        throw new Error(`Forgot password thất bại: ${JSON.stringify(forgotRes.data)}`);
      }
      if (forgotRes.data.resetToken !== undefined) {
        throw new Error('Lỗ hổng bảo mật: /auth/forgot-password vẫn trả về resetToken trong response!');
      }

      // 5. Kiểm tra verify-reset-token bắt buộc email và khóa OTP sau 5 lần nhập sai
      const missingEmailVerify = await request('POST', '/auth/verify-reset-token', {
        otp: '000000',
      });
      if (missingEmailVerify.status !== 400) {
        throw new Error(`Kỳ vọng 400 khi verify OTP thiếu email, nhận: ${missingEmailVerify.status}`);
      }

      let lockedMessage = '';
      for (let i = 1; i <= 5; i++) {
        const wrongVerify = await request('POST', '/auth/verify-reset-token', {
          email: registeredEmail,
          otp: '000001',
        });
        if (wrongVerify.status !== 400) {
          throw new Error(`Kỳ vọng 400 cho OTP sai lần ${i}, nhận: ${wrongVerify.status}`);
        }
        lockedMessage = wrongVerify.data?.message || '';
      }
      if (!lockedMessage.includes('quá 5 lần')) {
        throw new Error(`Kỳ vọng khóa OTP sau 5 lần sai, nhận message: "${lockedMessage}"`);
      }
    });

    // --- TEST 17: ITINERARY SERVICE - AI TRAVEL ASSISTANT CHAT ---
    await testCase('17. Itinerary Service: API AI Trợ lý Du lịch (/itineraries/chat) phản hồi có cấu trúc', async () => {
      const chatRes = await request('POST', '/itineraries/chat', {
        message: 'Gợi ý tour Đà Nẵng 3 ngày',
      });
      if (
        chatRes.status !== 200 ||
        !chatRes.data.success ||
        !chatRes.data.data?.reply ||
        !chatRes.data.data?.ctaPath
      ) {
        throw new Error(`Chat AI trợ lý thất bại: ${JSON.stringify(chatRes.data)}`);
      }
    });

    // --- TEST 18: BOOKING SERVICE - SEND E-TICKET BY EMAIL ---
    await testCase('18. Booking Service: API gửi vé điện tử xác nhận về email (/bookings/:id/send-ticket)', async () => {
      const notFoundRes = await request('POST', '/bookings/ORD-DOES-NOT-EXIST/send-ticket', {}, {
        Authorization: `Bearer ${consumerToken}`,
      });
      if (notFoundRes.status !== 404) {
        throw new Error(`Kỳ vọng 404 cho đơn không tồn tại, nhận: ${notFoundRes.status}`);
      }

      const ticketOrderId = `ORD-TKT-${Date.now().toString().slice(-4)}`;
      const ticketRoomId = `htl_tkt_${Date.now()}`;
      await request('POST', '/bookings/checkout', {
        orderId: ticketOrderId,
        customerName: 'Trần Minh Vé',
        customerPhone: '0909998887',
        customerEmail: 'ticket_tester@example.com',
        totalAmount: 1950000,
        items: [
          {
            itemType: 'TOUR',
            itemId: ticketRoomId,
            itemName: 'Tour Đà Nẵng - Hội An 3N2Đ',
            unitPrice: 1950000,
            quantity: 1,
            checkInDate: '2026-12-20',
          },
        ],
      }, { Authorization: `Bearer ${consumerToken}` });

      // Kiểm tra tra cứu giỏ hàng khớp cả userId khi email nhận vé khác email tài khoản đăng nhập
      const lookupByUserRes = await request(
        'GET',
        `/bookings?customerEmail=account_owner@example.com&userId=${encodeURIComponent(consumerUserId)}`,
      );
      if (
        lookupByUserRes.status !== 200 ||
        !lookupByUserRes.data.data?.some((o) => o.id === ticketOrderId)
      ) {
        throw new Error(`Không tìm thấy đơn ${ticketOrderId} theo userId khi email nhận vé khác email tài khoản`);
      }

      // Chưa thanh toán (PENDING_PAYMENT) -> từ chối 400
      const pendingSendRes = await request('POST', `/bookings/${ticketOrderId}/send-ticket`, {}, {
        Authorization: `Bearer ${consumerToken}`,
      });
      if (pendingSendRes.status !== 400) {
        throw new Error(`Kỳ vọng 400 cho đơn chưa thanh toán, nhận: ${pendingSendRes.status}`);
      }

      // Thanh toán thành công -> CONFIRMED
      const payRes = await request('POST', '/payments/process', {
        orderId: ticketOrderId,
        amount: 1950000,
        paymentMethod: 'PAYOS',
      });
      if (payRes.status !== 200 || !payRes.data.success) {
        throw new Error(`Thanh toán thất bại trước khi gửi vé: ${JSON.stringify(payRes.data)}`);
      }

      // Người dùng khác không có quyền -> 403
      const forbiddenRes = await request(
        'POST',
        `/bookings/${ticketOrderId}/send-ticket`,
        {},
        { Authorization: `Bearer ${registeredToken}` },
      );
      if (forbiddenRes.status !== 403) {
        throw new Error(`Kỳ vọng 403 khi user khác gửi vé, nhận: ${forbiddenRes.status}`);
      }

      // Gửi thành công với Admin hoặc đúng chủ đơn -> 200
      const sendRes = await request(
        'POST',
        `/bookings/${ticketOrderId}/send-ticket`,
        {},
        { Authorization: `Bearer ${adminToken}` },
      );
      if (
        sendRes.status !== 200 ||
        !sendRes.data.success ||
        sendRes.data.recipient !== 'ticket_tester@example.com'
      ) {
        throw new Error(`Gửi vé điện tử thất bại: ${JSON.stringify(sendRes.data)}`);
      }

      await request('DELETE', `/bookings/${ticketOrderId}`, null, {
        Authorization: `Bearer ${consumerToken}`,
      });
    });

    // --- TEST 19: CATALOG SERVICE - FLIGHTS, DYNAMIC PRICING & ADMIN CRUD ---
    await testCase('19. Catalog Service: Danh mục Chuyến bay, công thức giá động & CRUD Admin', async () => {
      const airportsRes = await request('GET', '/catalog/flights/airports');
      if (airportsRes.status !== 200 || !Array.isArray(airportsRes.data.airports) || airportsRes.data.airports.length !== 9) {
        throw new Error(`Kỳ vọng 9 sân bay, nhận được: ${JSON.stringify(airportsRes.data)}`);
      }

      const isoPlusDays = (days) => {
        const d = new Date(Date.now() + days * 86400000);
        return d.toISOString().split('T')[0];
      };
      const nearDate = isoPlusDays(2);
      const farDate = isoPlusDays(40);

      const farRes = await request(
        'GET',
        `/catalog/flights?origin=${encodeURIComponent('TP HCM (SGN)')}&destination=${encodeURIComponent('Hà Nội (HAN)')}&departDate=${farDate}&adults=2&children=1&infants=1`,
      );
      const nearRes = await request(
        'GET',
        `/catalog/flights?origin=SGN&destination=HAN&departDate=${nearDate}`,
      );

      if (farRes.status !== 200 || !Array.isArray(farRes.data.data) || farRes.data.data.length < 4) {
        throw new Error(`Không lấy được chuyến bay SGN->HAN: ${JSON.stringify(farRes.data)}`);
      }
      if (nearRes.status !== 200 || nearRes.data.data.length !== farRes.data.data.length) {
        throw new Error('Số lượng chuyến bay cận ngày và xa ngày không khớp');
      }

      const farSample = farRes.data.data.find((f) => f.flightNumber) || farRes.data.data[0];
      const nearSample = nearRes.data.data.find((f) => f.id === farSample.id);
      if (!nearSample || nearSample.price <= farSample.price) {
        throw new Error(`Giá cận ngày (${nearSample?.price}) phải cao hơn giá đặt sớm (${farSample?.price})`);
      }

      const expectedGroup =
        2 * farSample.price + farSample.childUnitPrice + farSample.infantUnitPrice;
      if (farSample.estimatedGroupTotal !== expectedGroup) {
        throw new Error(`Tổng tiền nhóm hành khách không khớp: ${farSample.estimatedGroupTotal} !== ${expectedGroup}`);
      }

      // Kiểm tra RBAC & CRUD chuyến bay
      const forbidCreate = await request(
        'POST',
        '/catalog/flights',
        { departureAirport: 'SGN', arrivalAirport: 'DAD', departureTime: '10:00', basePrice: 1100000 },
        { Authorization: `Bearer ${consumerToken}` },
      );
      if (forbidCreate.status !== 403) {
        throw new Error(`Kỳ vọng HTTP 403 khi Consumer tạo chuyến bay, nhận: ${forbidCreate.status}`);
      }

      const adminHeaders = { Authorization: `Bearer ${adminToken}` };
      const createRes = await request(
        'POST',
        '/catalog/flights',
        {
          departureAirport: 'SGN',
          arrivalAirport: 'DAD',
          airlineCode: 'VN',
          departureTime: '10:15',
          durationMinutes: 85,
          basePrice: 1200000,
        },
        adminHeaders,
      );
      if (createRes.status !== 201 || !createRes.data.data?.id) {
        throw new Error(`Admin tạo chuyến bay thất bại: ${JSON.stringify(createRes.data)}`);
      }
      const createdFlightId = createRes.data.data.id;

      const updateRes = await request(
        'PUT',
        `/catalog/flights/${createdFlightId}`,
        { basePrice: 1350000 },
        adminHeaders,
      );
      if (updateRes.status !== 200 || updateRes.data.data?.basePrice !== 1350000) {
        throw new Error(`Cập nhật chuyến bay thất bại: ${JSON.stringify(updateRes.data)}`);
      }

      const delRes = await request(
        'DELETE',
        `/catalog/flights/${createdFlightId}`,
        null,
        adminHeaders,
      );
      if (delRes.status !== 200 || !delRes.data.success) {
        throw new Error(`Xóa chuyến bay thất bại: ${JSON.stringify(delRes.data)}`);
      }
    });

    // --- TEST 20: CATALOG SERVICE - COMBO DYNAMIC PRICING FROM HOTELS + FLIGHTS DB & ADMIN CRUD ---
    await testCase('20. Catalog Service: Combo liên kết Hotels + Flights DB, định giá động & CRUD Admin', async () => {
      const optRes = await request('GET', '/catalog/combos/options');
      if (
        optRes.status !== 200 ||
        !Array.isArray(optRes.data.hotels) ||
        optRes.data.hotels.length < 10 ||
        !Array.isArray(optRes.data.airports) ||
        optRes.data.airports.length !== 9 ||
        !Array.isArray(optRes.data.departures) ||
        optRes.data.departures.length === 0 ||
        !Array.isArray(optRes.data.destinations) ||
        optRes.data.destinations.length === 0 ||
        !Array.isArray(optRes.data.comboTypes) ||
        optRes.data.comboTypes.length === 0
      ) {
        throw new Error(`Endpoint /catalog/combos/options không hợp lệ: ${JSON.stringify(optRes.data)}`);
      }

      const isoPlusDays = (days) => {
        const d = new Date(Date.now() + days * 86400000);
        return d.toISOString().split('T')[0];
      };
      const nearDate = isoPlusDays(2);
      const farDate = isoPlusDays(40);

      const listRes = await request('GET', `/catalog/combos?departDate=${farDate}`);
      if (listRes.status !== 200 || !Array.isArray(listRes.data.data) || listRes.data.data.length < 4) {
        throw new Error(`Không lấy được danh sách combo: ${JSON.stringify(listRes.data)}`);
      }
      if (listRes.data.data.some((c) => c.vehicle === 'Xe' || /^xe\s*\+/i.test(String(c.comboType || '')))) {
        throw new Error('Phát hiện combo đường bộ (Xe) không hợp lệ trong danh sách Combo vé máy bay');
      }

      const combo401Far = listRes.data.data.find((c) => Number(c.id) === 401);
      if (!combo401Far || combo401Far.pricingBreakdown?.pricingMode !== 'DYNAMIC_DB') {
        throw new Error(`Combo 401 chưa dùng DYNAMIC_DB pricing: ${JSON.stringify(combo401Far?.pricingBreakdown)}`);
      }
      if (!combo401Far.hotelDetails?.id || !combo401Far.flightDetails?.outboundFlight?.flightNumber || !combo401Far.flightDetails?.returnFlight?.flightNumber) {
        throw new Error('Combo 401 thiếu dữ liệu liên kết hotelDetails hoặc flightDetails khứ hồi');
      }

      const pb = combo401Far.pricingBreakdown;
      const expectedOriginal = pb.hotelPricePerGuest + pb.transportPricePerGuest + pb.extraAddonPerGuest;
      if (combo401Far.originalPrice !== expectedOriginal) {
        throw new Error(`Giá gốc combo 401 không khớp tổng DB (${combo401Far.originalPrice} !== ${expectedOriginal})`);
      }

      const nearDetailRes = await request('GET', `/catalog/combos/401?departDate=${nearDate}`);
      const nearCombo = nearDetailRes.data?.data;
      if (nearDetailRes.status !== 200 || !nearCombo || nearCombo.price <= combo401Far.price) {
        throw new Error(`Giá combo cận ngày (${nearCombo?.price}) phải cao hơn đặt sớm (${combo401Far.price})`);
      }

      // Kiểm tra RBAC & Admin CRUD cho Combo liên kết DB
      const forbidCreate = await request(
        'POST',
        '/catalog/combos',
        { title: 'Hack Combo', destination: 'Đà Nẵng' },
        { Authorization: `Bearer ${consumerToken}` },
      );
      if (forbidCreate.status !== 403) {
        throw new Error(`Kỳ vọng HTTP 403 khi Consumer tạo combo, nhận: ${forbidCreate.status}`);
      }

      const adminHeaders = { Authorization: `Bearer ${adminToken}` };
      const createRes = await request(
        'POST',
        '/catalog/combos',
        {
          title: 'Test Combo Liên Kết Marriott + Vietjet Đà Nẵng',
          departure: 'TP. Hồ Chí Minh',
          destination: 'Đà Nẵng',
          duration: '3 ngày 2 đêm',
          nights: 2,
          hotelId: 'htl_dn_01',
          vehicle: 'Máy bay',
          originAirport: 'SGN',
          destinationAirport: 'DAD',
          airlineCode: 'VJ',
          comboDiscountPercent: 20,
        },
        adminHeaders,
      );
      if (createRes.status !== 201 || !createRes.data.data?.id) {
        throw new Error(`Admin tạo combo thất bại: ${JSON.stringify(createRes.data)}`);
      }
      const created = createRes.data.data;
      if (
        created.pricingBreakdown?.pricingMode !== 'DYNAMIC_DB' ||
        created.hotelDetails?.id !== 'htl_dn_01' ||
        created.flightDetails?.outboundFlight?.airlineCode !== 'VJ'
      ) {
        throw new Error(`Combo vừa tạo không liên kết đúng hotel/flight DB: ${JSON.stringify(created)}`);
      }

      const updateRes = await request(
        'PUT',
        `/catalog/combos/${created.id}`,
        { comboDiscountPercent: 30 },
        adminHeaders,
      );
      if (updateRes.status !== 200 || updateRes.data.data?.price >= created.price) {
        throw new Error(`Cập nhật chiết khấu combo thất bại: ${JSON.stringify(updateRes.data)}`);
      }

      const delRes = await request(
        'DELETE',
        `/catalog/combos/${created.id}`,
        null,
        adminHeaders,
      );
      if (delRes.status !== 200 || !delRes.data.success) {
        throw new Error(`Xóa combo thất bại: ${JSON.stringify(delRes.data)}`);
      }
    });

    // --- TEST 21: CATALOG SERVICE - TOUR OPTIONS & FLEXIBLE DESTINATION MATCHING ---
    await testCase('21. Catalog Service: Tour Options & khớp tìm kiếm địa danh linh hoạt', async () => {
      const optRes = await request('GET', '/catalog/tours/options');
      if (
        optRes.status !== 200 ||
        !Array.isArray(optRes.data.departures) ||
        optRes.data.departures.length === 0 ||
        !Array.isArray(optRes.data.destinations) ||
        optRes.data.destinations.length === 0
      ) {
        throw new Error(`Endpoint /catalog/tours/options không hợp lệ: ${JSON.stringify(optRes.data)}`);
      }

      // Kiểm tra các chuỗi có dấu gạch ngang / hậu tố marketing / tên tỉnh thành Việt Nam vẫn khớp đúng Tour thật
      for (const queryDest of [
        'Đà Nẵng - Hội An',
        'Đà Lạt - Thành Phố Mộng Mơ',
        'Sa Pa - Fansipan',
        'Quảng Ninh',
        'Lâm Đồng',
        'Quảng Nam',
        'Hải Phòng',
      ]) {
        const res = await request(
          'GET',
          `/catalog/tours?destination=${encodeURIComponent(queryDest)}`,
        );
        if (res.status !== 200 || !Array.isArray(res.data.data) || res.data.data.length === 0) {
          throw new Error(`Tìm tour với điểm đến/tỉnh thành "${queryDest}" phải trả về >= 1 tour`);
        }
      }

      // Kiểm tra lọc transport=Xe cũng khớp được Tour Hạ Long ("Xe & Du thuyền")
      const transportRes = await request(
        'GET',
        `/catalog/tours?transport=${encodeURIComponent('Xe')}`,
      );
      const hasHaLong = (transportRes.data?.data || []).some((t) => Number(t.id) === 104);
      if (!hasHaLong) {
        throw new Error('Lọc transport=Xe phải bao gồm cả tour "Xe & Du thuyền"');
      }
    });

    // --- TEST 22: INVENTORY SYNC & TIMEOUT SWEEPER (RESERVE & RELEASE AVAILABLE SEATS) ---
    await testCase('22. Catalog + Booking + Payment: Giữ & hoàn trả availableSeats khi PayOS hủy/quá hạn', async () => {
      // 1. Tạo chuyến bay tạm với availableSeats = 10
      const createFlightRes = await request('POST', '/catalog/flights', {
        airline: 'Vietnam Airlines',
        airlineCode: 'VN',
        flightNumber: `VN-INV-${Date.now().toString().slice(-4)}`,
        departureCity: 'Hà Nội',
        departureAirport: 'HAN',
        arrivalCity: 'Đà Nẵng',
        arrivalAirport: 'DAD',
        departureTime: '09:00',
        arrivalTime: '10:20',
        duration: '1h 20p',
        cabinClass: 'Phổ thông (Economy)',
        basePrice: 1200000,
        price: 1200000,
        availableSeats: 10,
      }, { Authorization: `Bearer ${adminToken}` });

      if (createFlightRes.status !== 201 || !createFlightRes.data?.data?.id) {
        throw new Error(`Tạo chuyến bay kiểm thử thất bại: ${JSON.stringify(createFlightRes.data)}`);
      }
      const testFlightId = createFlightRes.data.data.id;
      const testDepartDate = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];

      // 2. Checkout 2 ghế -> availableSeats phải giảm 10 -> 8
      const failOrderId = `FLT-FAIL-${Date.now().toString().slice(-5)}`;
      const co1 = await request('POST', '/bookings/checkout', {
        orderId: failOrderId,
        customerName: 'Khách Kiểm Thử Ghế',
        customerPhone: '0901122334',
        customerEmail: 'seat_test@dulich.vn',
        items: [{
          itemType: 'FLIGHT',
          itemId: testFlightId,
          itemName: 'VN-INV Flight',
          unitPrice: 1200000,
          quantity: 1,
          checkInDate: testDepartDate,
          metadata: {
            totalPassengers: 2,
            passengers: { adults: 2, children: 0, infants: 0 },
          },
        }],
      }, { Authorization: `Bearer ${consumerToken}` });
      if (co1.status !== 201) {
        throw new Error(`Checkout chuyến bay thất bại: ${JSON.stringify(co1.data)}`);
      }

      await new Promise((r) => setTimeout(r, 120));
      const fAfterBook = await request('GET', `/catalog/flights/${encodeURIComponent(testFlightId)}`);
      if (fAfterBook.data?.data?.availableSeats !== 8) {
        throw new Error(`Kỳ vọng availableSeats = 8 sau checkout 2 ghế, nhận được: ${fAfterBook.data?.data?.availableSeats}`);
      }

      // 3. Thanh toán thất bại -> phải hủy đơn & hoàn 8 -> 10 ghế
      await request('POST', '/payments/process', {
        orderId: failOrderId,
        simulateFailure: true,
      });
      await new Promise((r) => setTimeout(r, 120));

      const fAfterFail = await request('GET', `/catalog/flights/${encodeURIComponent(testFlightId)}`);
      if (fAfterFail.data?.data?.availableSeats !== 10) {
        throw new Error(`Kỳ vọng availableSeats hoàn về 10 sau khi thanh toán thất bại, nhận được: ${fAfterFail.data?.data?.availableSeats}`);
      }

      // 4. Checkout lại 3 ghế (10 -> 7) rồi mô phỏng quá hạn thanh toán QR PayOS (timeout = 0ms)
      const expOrderId = `FLT-EXP-${Date.now().toString().slice(-5)}`;
      const co2 = await request('POST', '/bookings/checkout', {
        orderId: expOrderId,
        customerName: 'Khách Quá Hạn QR',
        customerPhone: '0905566778',
        customerEmail: 'seat_expire@dulich.vn',
        items: [{
          itemType: 'FLIGHT',
          itemId: testFlightId,
          itemName: 'VN-INV Flight Expire',
          unitPrice: 1200000,
          quantity: 1,
          checkInDate: testDepartDate,
          metadata: {
            totalPassengers: 3,
            passengers: { adults: 2, children: 1, infants: 0 },
          },
        }],
      }, { Authorization: `Bearer ${consumerToken}` });
      if (co2.status !== 201) {
        throw new Error(`Checkout lần 2 thất bại: ${JSON.stringify(co2.data)}`);
      }

      await new Promise((r) => setTimeout(r, 120));
      await expireTimedOutOrders(0, [expOrderId]);
      await new Promise((r) => setTimeout(r, 120));

      const ordExpCheck = await request('GET', `/bookings/${expOrderId}`);
      if (ordExpCheck.data?.data?.status !== 'CANCELLED') {
        throw new Error(`Kỳ vọng đơn quá hạn tự động chuyển CANCELLED, nhận: ${ordExpCheck.data?.data?.status}`);
      }

      const fAfterExpire = await request('GET', `/catalog/flights/${encodeURIComponent(testFlightId)}`);
      if (fAfterExpire.data?.data?.availableSeats !== 10) {
        throw new Error(`Kỳ vọng availableSeats hoàn về 10 sau khi quá hạn PayOS, nhận được: ${fAfterExpire.data?.data?.availableSeats}`);
      }

      // Dọn dẹp dữ liệu kiểm thử
      await request('DELETE', `/bookings/${failOrderId}`, null, { Authorization: `Bearer ${adminToken}` });
      await request('DELETE', `/bookings/${expOrderId}`, null, { Authorization: `Bearer ${adminToken}` });
      await request('DELETE', `/catalog/flights/${encodeURIComponent(testFlightId)}`, null, { Authorization: `Bearer ${adminToken}` });
    });

  } finally {
    if (server && server.close) {
      server.close();
    }
  }

  console.log(`\n--------------------------------------------------------------`);
  console.log(`  KẾT QUẢ KIỂM THỬ: ${colors.green}${passed} PASSED${colors.reset} | ${colors.red}${failed} FAILED${colors.reset}`);
  console.log(`==============================================================\n`);

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests().catch(err => {
  console.error('Lỗi khi chạy integration test:', err);
  process.exit(1);
});
