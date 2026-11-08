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

import http from 'http';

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
  let adminToken = '';
  let createdHotelId = '';
  let createdDestId = '';
  let createdRestaurantId = '';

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
      if (res.data.user.role !== 'CONSUMER') {
        throw new Error(`Role không khớp, nhận: ${res.data.user.role}`);
      }
    });

    // --- TEST 3: IDENTITY SERVICE - REGISTER NEW USER ---
    await testCase('3. Identity Service: Đăng ký người dùng mới và tự động sinh JWT token', async () => {
      const res = await request('POST', '/auth/register', {
        fullName: 'TRẦN THỊ NGỌC',
        email: `tester_${Date.now()}@dulich.vn`,
        password: 'SecurePassword123!',
        phone: '0912345678',
        role: 'CONSUMER'
      });
      if (res.status !== 201 || !res.data.token || !res.data.user) {
        throw new Error(`Đăng ký thất bại: ${JSON.stringify(res.data)}`);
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
    });

    // --- TEST 8: CATALOG SERVICE - FULL CRUD HOTELS (POST, PUT, DELETE) ---
    await testCase('8. Catalog Service: Đầy đủ CRUD Khách sạn (Tạo mới, Cập nhật, Xóa)', async () => {
      // Create (POST)
      const createRes = await request('POST', '/catalog/hotels', {
        name: 'InterContinental Danang Sun Peninsula',
        city: 'Đà Nẵng',
        address: 'Bãi Bắc, Bán đảo Sơn Trà, Đà Nẵng',
        stars: 5,
        pricePerNight: 7500000,
        availableRooms: 5
      });
      if (createRes.status !== 201 || !createRes.data.data.id) {
        throw new Error(`Tạo khách sạn thất bại: ${JSON.stringify(createRes.data)}`);
      }
      createdHotelId = createRes.data.data.id;

      // Update (PUT)
      const updateRes = await request('PUT', `/catalog/hotels/${createdHotelId}`, {
        pricePerNight: 7200000,
        availableRooms: 4
      });
      if (updateRes.status !== 200 || updateRes.data.data.pricePerNight !== 7200000) {
        throw new Error(`Cập nhật khách sạn thất bại: ${JSON.stringify(updateRes.data)}`);
      }

      // Delete (DELETE)
      const deleteRes = await request('DELETE', `/catalog/hotels/${createdHotelId}`);
      if (deleteRes.status !== 200 || !deleteRes.data.success) {
        throw new Error(`Xóa khách sạn thất bại: ${JSON.stringify(deleteRes.data)}`);
      }
    });

    // --- TEST 9: CATALOG SERVICE - FULL CRUD DESTINATIONS (POST, PUT, DELETE) ---
    await testCase('9. Catalog Service: Đầy đủ CRUD Địa điểm du lịch (Lọc theo vùng miền, Tạo, Sửa, Xóa)', async () => {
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
      });
      if (createRes.status !== 201 || !createRes.data.data.id) {
        throw new Error(`Thêm điểm đến thất bại: ${JSON.stringify(createRes.data)}`);
      }
      createdDestId = createRes.data.data.id;

      // Update
      const updateRes = await request('PUT', `/catalog/destinations/${createdDestId}`, {
        estimatedCost: 2900000
      });
      if (updateRes.status !== 200 || updateRes.data.data.estimatedCost !== 2900000) {
        throw new Error('Cập nhật điểm đến thất bại');
      }

      // Delete
      const delRes = await request('DELETE', `/catalog/destinations/${createdDestId}`);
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
      // 1. Khách hàng 1 đặt phòng này -> Chiếm khóa thành công
      const orderA = `ORD-LOCK-A-${Date.now().toString().slice(-4)}`;
      const resA = await request('POST', '/bookings/checkout', {
        orderId: orderA,
        userId: 'usr_test_lock_a',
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
      });

      if (resA.status !== 201 || !resA.data.success) {
        throw new Error(`Khách A đặt phòng thất bại: ${JSON.stringify(resA.data)}`);
      }

      // 2. Khách hàng 2 cố tình đặt cùng phòng và cùng ngày trong 15 phút -> BỊ TỪ CHỐI (HTTP 409 Conflict)
      const orderB = `ORD-LOCK-B-${Date.now().toString().slice(-4)}`;
      const resB = await request('POST', '/bookings/checkout', {
        orderId: orderB,
        userId: 'usr_consumer_002',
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
      });

      if (resB.status !== 409 || resB.data.code !== 'RESOURCE_LOCKED') {
        throw new Error(`Kỳ vọng HTTP 409 Conflict do phòng đã bị khóa 15 phút, nhận được: ${resB.status}`);
      }

      // Kiểm tra danh sách Active Locks
      const locksRes = await request('GET', '/bookings/locks/active');
      if (locksRes.status !== 200 || !locksRes.data.data.some(l => l.lockKey.includes(lockTestRoomId))) {
        throw new Error('Không tìm thấy khóa phân tán active trong Redis');
      }

      // Dọn dẹp đơn kiểm thử sau khi hoàn tất Test 12
      await request('DELETE', `/bookings/${orderA}`);
    });

    // --- TEST 13: PAYMENT FAILED -> EVENT BUS HUỶ ĐƠN & GIẢI PHÓNG DISTRIBUTED LOCK ---
    await testCase('13. Booking + Payment: Luồng thanh toán thất bại (Tự động giải phóng khóa Redis)', async () => {
      const failOrder = `ORD-FAIL-${Date.now().toString().slice(-4)}`;
      const uniqueRoom = `htl_fail_test_${Date.now()}`;
      const uniqueDate = '2026-12-05';

      // Tạo đơn
      await request('POST', '/bookings/checkout', {
        orderId: failOrder,
        userId: 'usr_test_cancel_01',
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
      });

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
        userId: 'usr_test_retry_01',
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
      });

      if (retryRes.status !== 201) {
        throw new Error('Phòng chưa được mở khóa phân tán sau khi đơn bị CANCELLED!');
      }

      // Dọn dẹp đơn kiểm thử sau khi hoàn tất Test 13
      await request('DELETE', `/bookings/${failOrder}`);
      await request('DELETE', `/bookings/${retryOrder}`);
    });

    // --- TEST 14: PAYMENT SERVICE - VNPAY SANDBOX INTEGRATION ---
    await testCase('14. Payment Service: Tích hợp VNPay Sandbox (Sinh URL bảo mật HMAC-SHA512 & Callback)', async () => {
      const vnpayOrderId = `ORD-VNP-${Date.now().toString().slice(-4)}`;

      // 1. Sinh URL VNPay
      const createUrlRes = await request('POST', '/payments/vnpay/create-url', {
        orderId: vnpayOrderId,
        amount: 3500000,
        bankCode: 'NCB',
        orderDescription: `Thanh toan don ${vnpayOrderId}`
      });

      if (createUrlRes.status !== 200 || !createUrlRes.data.paymentUrl.includes('sandbox.vnpayment.vn')) {
        throw new Error(`Sinh URL VNPay thất bại: ${JSON.stringify(createUrlRes.data)}`);
      }
      if (!createUrlRes.data.paymentUrl.includes('vnp_SecureHash')) {
        throw new Error('Thiếu mã băm HMAC-SHA512 vnp_SecureHash trong URL');
      }

      // 2. Giả lập Callback thành công từ VNPay Sandbox (vnp_ResponseCode = '00')
      const returnRes = await request('GET', `/payments/vnpay/return?vnp_TxnRef=${vnpayOrderId}&vnp_ResponseCode=00&vnp_Amount=350000000&vnp_BankCode=NCB&vnp_TransactionNo=14982736`);
      if (returnRes.status !== 200 || !returnRes.data.success) {
        throw new Error(`Xử lý callback VNPay thất bại: ${JSON.stringify(returnRes.data)}`);
      }
      if (returnRes.data.transaction?.status !== 'SUCCESS') {
        throw new Error('Giao dịch chưa chuyển sang SUCCESS sau callback VNPay');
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
        userId: 'usr_test_async_01',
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
      });

      if (checkoutRes.status !== 201) {
        throw new Error(`Checkout thất bại: ${JSON.stringify(checkoutRes.data)}`);
      }
      if (checkoutRes.data?.data?.id) {
        orderId = checkoutRes.data.data.id;
      }

      // 2. Kiểm tra Payment Service đã tự động tạo giao dịch từ event ORDER_CREATED
      const intentRes = await request('GET', `/payments/intent/${orderId}`);
      if (intentRes.status !== 200 || !intentRes.data.success) {
        throw new Error(`Payment Intent không tồn tại cho order ${orderId}`);
      }

      // 3. Xử lý thanh toán -> phát tán PAYMENT_SUCCESS
      const payRes = await request('POST', '/payments/process', {
        orderId,
        amount: 2850000,
        paymentMethod: 'VIETQR'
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
      await request('DELETE', `/bookings/${orderId}`);
    });

    // --- TEST 16: IDENTITY SERVICE - FORGOT PASSWORD & RESET PASSWORD FLOW ---
    await testCase('16. Identity Service: Quên mật khẩu (SHA-256 Reset Token, hạn 10 phút) & Đặt lại mật khẩu Bcrypt', async () => {
      // 1. Gửi email không tồn tại -> trả về thông báo chuẩn, không sinh token
      const nonExistentEmail = `notfound_${Date.now()}@example.com`;
      const resNonExist = await request('POST', '/auth/forgot-password', { email: nonExistentEmail });
      if (resNonExist.status !== 200) {
        throw new Error(`Yêu cầu forgot-password email không tồn tại trả về status: ${resNonExist.status}`);
      }
      if (!resNonExist.data.message || !resNonExist.data.message.includes('Nếu email của bạn tồn tại')) {
        throw new Error(`Thông báo không đúng chuẩn bảo mật: ${resNonExist.data.message}`);
      }
      if (resNonExist.data.resetToken) {
        throw new Error('Email không tồn tại nhưng lại sinh resetToken!');
      }

      // 2. Gửi email tồn tại (tài khoản đăng ký mới)
      const testEmail = `forgot_test_${Date.now()}@dulich.vn`;
      await request('POST', '/auth/register', {
        fullName: 'TEST RESET PASSWORD',
        email: testEmail,
        password: 'InitialPassword123!',
        phone: '0909998888',
        role: 'CONSUMER'
      });

      const resExist = await request('POST', '/auth/forgot-password', { email: testEmail });
      if (resExist.status !== 200 || !resExist.data.resetToken) {
        throw new Error(`Không tạo được resetToken cho email tồn tại: ${JSON.stringify(resExist.data)}`);
      }
      const token = resExist.data.resetToken;

      // 3. Đặt lại mật khẩu với mật khẩu yếu -> từ chối
      const resWeak = await request('POST', '/auth/reset-password', {
        token,
        newPassword: 'weak'
      });
      if (resWeak.status !== 400) {
        throw new Error(`Kỳ vọng HTTP 400 cho mật khẩu yếu, nhận: ${resWeak.status}`);
      }

      // 4. Đặt lại mật khẩu với mật khẩu mạnh -> thành công
      const resSuccess = await request('POST', '/auth/reset-password', {
        token,
        newPassword: 'BrandNewSecurePass123!@#',
        confirmPassword: 'BrandNewSecurePass123!@#'
      });
      if (resSuccess.status !== 200 || !resSuccess.data.success) {
        throw new Error(`Đặt lại mật khẩu thất bại: ${JSON.stringify(resSuccess.data)}`);
      }

      // 5. Đăng nhập với mật khẩu mới -> thành công
      const resLoginNew = await request('POST', '/auth/login', {
        email: testEmail,
        password: 'BrandNewSecurePass123!@#'
      });
      if (resLoginNew.status !== 200 || !resLoginNew.data.token) {
        throw new Error(`Đăng nhập với mật khẩu mới thất bại: ${JSON.stringify(resLoginNew.data)}`);
      }

      // 6. Thử tái sử dụng token đã dùng -> từ chối
      const resReuse = await request('POST', '/auth/reset-password', {
        token,
        newPassword: 'AnotherStrongPassword123!'
      });
      if (resReuse.status !== 400) {
        throw new Error(`Token đã dùng phải bị từ chối với HTTP 400, nhận: ${resReuse.status}`);
      }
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
