import express from 'express';
import { CircuitBreaker } from '../shared/circuitBreaker.js';
import { sharedRedis } from '../shared/redisClient.js';

const app = express();
app.use(express.json());

// In-memory MongoDB itinerary_db (Collection: itineraries) fallback & cache
const itineraries = [];

// Khởi tạo Circuit Breaker giám sát cuộc gọi đồng bộ sang Catalog Service
const catalogBreaker = new CircuitBreaker('CatalogService', {
  failureThreshold: 3,
  cooldownPeriod: 6000
});

/**
 * Helper phân loại ngân sách tự động từ số tiền người dùng nhập
 */
function resolveBudgetCategory(budget, days) {
  if (!budget || isNaN(Number(budget))) return 'medium';
  const dailyBudget = Number(budget) / Math.max(1, days);
  if (dailyBudget < 1500000) return 'economy';
  if (dailyBudget <= 3500000) return 'medium';
  return 'luxury';
}

/**
 * 🗺️ API SINH BẢN NHÁP LỊCH TRÌNH (ITINERARY GENERATION)
 * - Nhận dữ liệu từ user: destinationCity, startDate, endDate, durationDays, budget, preferences
 * - Áp dụng REDIS CACHING: Tra cứu cache trước khi gọi Catalog Service
 * - Gọi HTTP GET đồng bộ sang Catalog Service (có bảo vệ Circuit Breaker)
 * - Lưu bản nháp (DRAFT) vào MongoDB itinerary_db
 */
app.post('/itineraries/generate', async (req, res) => {
  try {
    const {
      destinationCity = 'Đà Nẵng',
      startDate,
      endDate,
      durationDays,
      budget,
      budgetCategory: rawCategory,
      preferences = [],
      userId = 'usr_consumer_001'
    } = req.body;

    // Tính toán số ngày từ startDate và endDate (nếu có)
    let daysCount = 3;
    if (durationDays) {
      daysCount = Math.max(1, Math.min(14, Number(durationDays)));
    } else if (startDate && endDate) {
      const d1 = new Date(startDate);
      const d2 = new Date(endDate);
      const diffDays = Math.ceil((d2 - d1) / (1000 * 60 * 60 * 24));
      daysCount = Math.max(1, Math.min(14, diffDays > 0 ? diffDays : 1));
    }

    // Tự động chuẩn hóa phân loại ngân sách
    const budgetCategory = rawCategory || resolveBudgetCategory(budget, daysCount);

    // =====================================================================
    // ⚡ BƯỚC 1: REDIS CACHING - Kiểm tra Cache trước khi gọi Catalog
    // =====================================================================
    const cacheKey = `itinerary:cache:${encodeURIComponent(destinationCity.toLowerCase())}:${daysCount}:${budgetCategory}`;
    const cachedItinerary = await sharedRedis.getCache(cacheKey);

    if (cachedItinerary) {
      console.log(`⚡ [Redis Caching] Cache HIT: Tìm thấy lịch trình ${destinationCity} trong Redis Cache! (${cacheKey})`);
      
      // Tạo bản sao mới với ID và timestamp mới cho người dùng hiện tại
      const userDraftItinerary = {
        ...cachedItinerary,
        id: `itin_${Date.now()}`,
        userId,
        startDate: startDate || new Date().toISOString().split('T')[0],
        endDate: endDate || new Date(Date.now() + daysCount * 86400000).toISOString().split('T')[0],
        status: 'DRAFT',
        fromCache: true,
        createdAt: new Date().toISOString()
      };

      itineraries.unshift(userDraftItinerary);
      res.setHeader('X-Cache', 'HIT');

      return res.status(201).json({
        success: true,
        message: 'Sinh bản nháp lịch trình thành công (từ Redis Cache)!',
        cached: true,
        data: userDraftItinerary
      });
    }

    console.log(`💾 [Redis Caching] Cache MISS: Chưa có cache cho ${cacheKey}. Đang gọi Catalog Service...`);
    console.log(`🔗 [Synchronous REST Call] Itinerary Service -> Catalog Service: GET /catalog/hotels?city=${destinationCity}`);

    // Base URL của Catalog Service (nội bộ microservice hoặc thông qua Gateway)
    const CATALOG_BASE_URL = process.env.CATALOG_SERVICE_URL 
      ? (process.env.CATALOG_SERVICE_URL.endsWith('/catalog') ? process.env.CATALOG_SERVICE_URL.replace(/\/catalog$/, '') : process.env.CATALOG_SERVICE_URL)
      : 'http://127.0.0.1:5000/api/v1';

    // =====================================================================
    // 🔗 BƯỚC 2: GIAO TIẾP ĐỒNG BỘ SANG CATALOG SERVICE (CIRCUIT BREAKER)
    // =====================================================================
    const catalogData = await catalogBreaker.execute(
      async () => {
        let hotel = null;
        let restaurant = null;
        let attractions = [];

        // 1. Gọi đồng bộ lấy Khách sạn
        try {
          const catalogRes = await fetch(`${CATALOG_BASE_URL}/catalog/hotels?city=${encodeURIComponent(destinationCity)}`);
          if (catalogRes.ok) {
            const hotelData = await catalogRes.json();
            if (hotelData.data && hotelData.data.length > 0) hotel = hotelData.data[0];
          }
        } catch (e) {
          console.warn('⚠️ Lỗi gọi Catalog Hotels:', e.message);
        }

        // 2. Gọi đồng bộ lấy Nhà hàng
        try {
          const resRes = await fetch(`${CATALOG_BASE_URL}/catalog/restaurants?city=${encodeURIComponent(destinationCity)}`);
          if (resRes.ok) {
            const resData = await resRes.json();
            if (resData.data && resData.data.length > 0) restaurant = resData.data[0];
          }
        } catch (e) {
          console.warn('⚠️ Lỗi gọi Catalog Restaurants:', e.message);
        }

        // 3. Gọi đồng bộ lấy Điểm đến & Hoạt động
        try {
          const destRes = await fetch(`${CATALOG_BASE_URL}/catalog/destinations`);
          if (destRes.ok) {
            const destData = await destRes.json();
            if (destData.data) attractions = destData.data;
          }
        } catch (e) {
          console.warn('⚠️ Lỗi gọi Catalog Destinations:', e.message);
        }

        return { hotel, restaurant, attractions, fromFallback: false };
      },
      // Fallback khi Catalog Service bị lỗi hoặc ngắt mạch (Circuit Open)
      (err) => {
        console.warn(`🛡️ [Fallback Triggered] Sử dụng dữ liệu Catalog dự phòng do:`, err?.message || 'Circuit Open');
        return {
          hotel: {
            id: 'htl_fallback_01',
            name: `${destinationCity} Grand Heritage Hotel (Dự Phòng)`,
            city: destinationCity,
            stars: budgetCategory === 'luxury' ? 5 : 4,
            pricePerNight: budgetCategory === 'luxury' ? 3200000 : 1500000
          },
          restaurant: {
            id: 'res_fallback_01',
            name: `Nhà Hàng Đặc Sản ${destinationCity} (Dự Phòng)`,
            averageCostPerPerson: 180000
          },
          attractions: [],
          fromFallback: true
        };
      }
    );

    const selectedHotel = catalogData.hotel;
    const selectedRestaurant = catalogData.restaurant;

    // =====================================================================
    // 📅 BƯỚC 3: XÂY DỰNG LỊCH TRÌNH CHI TIẾT THEO NGÀY & BUỔI
    // =====================================================================
    const days = [];
    const baseDailyCost = budgetCategory === 'luxury' ? 1800000 : budgetCategory === 'economy' ? 500000 : 850000;

    for (let i = 1; i <= daysCount; i++) {
      let theme = `Ngày ${i}: Trải nghiệm nét đẹp & ẩm thực ${destinationCity}`;
      let activities = [];

      if (i === 1) {
        theme = `Ngày 1: Check-in ${destinationCity} & Dạo biển ngắm hoàng hôn`;
        activities = [
          { timeSlot: '08:00 - 10:30', activityType: 'arrival', name: `Di chuyển đến ${destinationCity}`, cost: 0 },
          { timeSlot: '11:30 - 13:00', activityType: 'restaurant', name: selectedRestaurant?.name || `Ẩm thực trưa ${destinationCity}`, cost: selectedRestaurant?.averageCostPerPerson || 150000 },
          { timeSlot: '14:00 - 17:00', activityType: 'hotel', name: `Nhận phòng tại ${selectedHotel?.name || 'Khách sạn trung tâm'} & Nghỉ ngơi`, cost: selectedHotel?.pricePerNight || 1200000 },
          { timeSlot: '18:30 - 21:00', activityType: 'entertainment', name: 'Dạo phố đêm, thưởng ngoạn ẩm thực đường phố', cost: 120000 }
        ];
      } else if (i === daysCount) {
        theme = `Ngày ${i}: Mua sắm đặc sản làm quà & Tạm biệt ${destinationCity}`;
        activities = [
          { timeSlot: '08:00 - 10:30', activityType: 'attraction', name: `Tham quan chợ truyền thống ${destinationCity}`, cost: 50000 },
          { timeSlot: '11:30 - 13:00', activityType: 'restaurant', name: 'Bữa trưa chia tay với các món ngon vùng miền', cost: 150000 },
          { timeSlot: '14:00', activityType: 'departure', name: 'Trả phòng khách sạn, kết thúc chuyến đi tuyệt vời', cost: 0 }
        ];
      } else {
        theme = `Ngày ${i}: Khám phá danh lam thắng cảnh & kỳ quan thiên nhiên`;
        activities = [
          { timeSlot: '08:30 - 11:30', activityType: 'tour', name: `Tour tham quan danh thắng & di tích lịch sử ${destinationCity}`, cost: 450000 },
          { timeSlot: '12:00 - 13:30', activityType: 'restaurant', name: selectedRestaurant?.name || 'Thưởng thức ẩm thực trưa', cost: 180000 },
          { timeSlot: '15:00 - 17:30', activityType: 'attraction', name: 'Vui chơi chụp ảnh check-in các điểm đến hot', cost: 200000 },
          { timeSlot: '19:00 - 21:30', activityType: 'entertainment', name: 'Trải nghiệm du thuyền / không gian giải trí đêm', cost: 350000 }
        ];
      }

      days.push({ dayNumber: i, theme, activities });
    }

    const totalHotelCost = (selectedHotel?.pricePerNight || 1500000) * (daysCount > 1 ? daysCount - 1 : 1);
    const estimatedCost = totalHotelCost + (baseDailyCost * daysCount);

    // =====================================================================
    // 📝 BƯỚC 4: TẠO BẢN NHÁP LỊCH TRÌNH (DRAFT ITINERARY)
    // =====================================================================
    const newItinerary = {
      id: `itin_${Date.now()}`,
      userId,
      title: `Lịch Trình Khám Phá ${destinationCity} ${daysCount}N${daysCount > 1 ? daysCount - 1 : 1}Đ`,
      destinationCity,
      durationDays: daysCount,
      startDate: startDate || new Date().toISOString().split('T')[0],
      endDate: endDate || new Date(Date.now() + daysCount * 86400000).toISOString().split('T')[0],
      userBudget: budget ? Number(budget) : estimatedCost,
      budgetCategory,
      estimatedCost,
      currency: 'VND',
      hotelRecommendation: selectedHotel,
      restaurantRecommendation: selectedRestaurant,
      preferences,
      status: 'DRAFT', // Bản nháp lịch trình
      days,
      createdAt: new Date().toISOString()
    };

    // Lưu vào collection MongoDB / In-memory fallback
    itineraries.unshift(newItinerary);

    // =====================================================================
    // ⚡ BƯỚC 5: LƯU VÀO REDIS CACHE (TTL: 600s = 10 phút)
    // =====================================================================
    await sharedRedis.setCache(cacheKey, newItinerary, 600);
    console.log(`💾 [Redis Caching] Đã lưu bản nháp lịch trình vào Redis Cache! Key: ${cacheKey} (TTL: 600s)`);

    res.setHeader('X-Cache', 'MISS');
    res.status(201).json({
      success: true,
      message: 'Sinh bản nháp lịch trình thành công (Đồng bộ gọi Catalog & Lưu Cache Redis)!',
      cached: false,
      data: newItinerary
    });
  } catch (error) {
    console.error('❌ [Itinerary Service] Lỗi sinh lịch trình:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /itineraries (Lấy danh sách các lịch trình)
app.get('/itineraries', (req, res) => {
  const { userId, status, city } = req.query;
  let results = [...itineraries];
  if (userId) results = results.filter(i => i.userId === userId);
  if (status) results = results.filter(i => i.status === status);
  if (city) results = results.filter(i => i.destinationCity.toLowerCase().includes(city.toLowerCase()));
  res.json({ success: true, count: results.length, data: results });
});

// GET /itineraries/:id (Lấy chi tiết 1 lịch trình)
app.get('/itineraries/:id', (req, res) => {
  const item = itineraries.find(i => i.id === req.params.id);
  if (!item) return res.status(404).json({ success: false, message: 'Không tìm thấy lịch trình' });
  res.json({ success: true, data: item });
});

// POST /itineraries/:id/confirm (Xác nhận bản nháp lịch trình để đặt hàng)
app.post('/itineraries/:id/confirm', (req, res) => {
  const item = itineraries.find(i => i.id === req.params.id);
  if (!item) return res.status(404).json({ success: false, message: 'Không tìm thấy lịch trình' });
  item.status = 'CONFIRMED';
  item.confirmedAt = new Date().toISOString();
  res.json({
    success: true,
    message: 'Đã xác nhận lịch trình thành công! Sẵn sàng chuyển sang Booking Service.',
    data: item
  });
});

// DELETE /itineraries/cache (Xóa cache Redis phục vụ thử nghiệm/admin)
app.delete('/itineraries/cache', async (req, res) => {
  const { city, days, category } = req.query;
  if (city && days && category) {
    const key = `itinerary:cache:${encodeURIComponent(city.toLowerCase())}:${days}:${category}`;
    await sharedRedis.deleteCache(key);
    return res.json({ success: true, message: `Đã xóa cache cho key: ${key}` });
  }
  res.json({ success: true, message: 'Yêu cầu chỉ định city, days, category để xóa cache' });
});

// GET /itineraries/circuit-breaker/status
app.get('/itineraries/circuit-breaker/status', (req, res) => {
  res.json({
    success: true,
    data: catalogBreaker.getStatus()
  });
});

// Health check endpoint cho Docker & Orchestrator
app.get('/health', (req, res) => {
  res.json({
    status: 'UP',
    service: 'Itinerary Service',
    database: 'MongoDB (itinerary_db)',
    caching: 'Redis Caching (TTL: 600s)',
    port: process.env.PORT || 5003,
    timestamp: new Date().toISOString()
  });
});

// Tự động khởi chạy HTTP Server khi chạy độc lập trong Container
const PORT = process.env.PORT || 5003;
const isMain = process.argv[1] && (process.argv[1].endsWith('itinerary-service/index.js') || process.argv[1].endsWith('itinerary-service\\index.js'));
if (isMain) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🗺️ [Itinerary Service] Microservice đang chạy độc lập tại http://0.0.0.0:${PORT}`);
  });
}

export default app;
