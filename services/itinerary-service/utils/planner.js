import { CircuitBreaker } from '../../shared/index.js';

// Khởi tạo Circuit Breaker giám sát cuộc gọi đồng bộ sang Catalog Service
export const catalogBreaker = new CircuitBreaker('CatalogService', {
  failureThreshold: 3,
  cooldownPeriod: 6000,
});

/** Phân loại ngân sách tự động từ số tiền người dùng nhập. */
export function resolveBudgetCategory(budget, days) {
  if (!budget || isNaN(Number(budget))) return 'medium';
  const dailyBudget = Number(budget) / Math.max(1, days);
  if (dailyBudget < 1500000) return 'economy';
  if (dailyBudget <= 3500000) return 'medium';
  return 'luxury';
}

export function resolveDaysCount({ durationDays, startDate, endDate }) {
  if (durationDays) {
    return Math.max(1, Math.min(14, Number(durationDays)));
  }
  if (startDate && endDate) {
    const diffDays = Math.ceil(
      (new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24),
    );
    return Math.max(1, Math.min(14, diffDays > 0 ? diffDays : 1));
  }
  return 3;
}

export function buildCacheKey(destinationCity, daysCount, budgetCategory) {
  return `itinerary:cache:${encodeURIComponent(destinationCity.toLowerCase())}:${daysCount}:${budgetCategory}`;
}

/** Gọi đồng bộ sang Catalog Service (Hotels, Restaurants, Destinations) kèm Circuit Breaker & Fallback. */
export async function fetchCatalogWithBreaker(destinationCity, budgetCategory) {
  const catalogBaseUrl = process.env.CATALOG_SERVICE_URL
    ? process.env.CATALOG_SERVICE_URL.endsWith('/catalog')
      ? process.env.CATALOG_SERVICE_URL.replace(/\/catalog$/, '')
      : process.env.CATALOG_SERVICE_URL
    : 'http://127.0.0.1:5000/api/v1';

  return catalogBreaker.execute(
    async () => {
      let hotel = null;
      let restaurant = null;
      let attractions = [];

      try {
        const catalogRes = await fetch(
          `${catalogBaseUrl}/catalog/hotels?city=${encodeURIComponent(destinationCity)}`,
        );
        if (catalogRes.ok) {
          const hotelData = await catalogRes.json();
          if (hotelData.data?.length > 0) hotel = hotelData.data[0];
        }
      } catch (e) {
        console.warn('⚠️ Lỗi gọi Catalog Hotels:', e.message);
      }

      try {
        const resRes = await fetch(
          `${catalogBaseUrl}/catalog/restaurants?city=${encodeURIComponent(destinationCity)}`,
        );
        if (resRes.ok) {
          const resData = await resRes.json();
          if (resData.data?.length > 0) restaurant = resData.data[0];
        }
      } catch (e) {
        console.warn('⚠️ Lỗi gọi Catalog Restaurants:', e.message);
      }

      try {
        const destRes = await fetch(`${catalogBaseUrl}/catalog/destinations`);
        if (destRes.ok) {
          const destData = await destRes.json();
          if (destData.data) attractions = destData.data;
        }
      } catch (e) {
        console.warn('⚠️ Lỗi gọi Catalog Destinations:', e.message);
      }

      return { hotel, restaurant, attractions, fromFallback: false };
    },
    (err) => {
      console.warn(
        '🛡️ [Fallback Triggered] Sử dụng dữ liệu Catalog dự phòng do:',
        err?.message || 'Circuit Open',
      );
      return {
        hotel: {
          id: 'htl_fallback_01',
          name: `${destinationCity} Grand Heritage Hotel (Dự Phòng)`,
          city: destinationCity,
          stars: budgetCategory === 'luxury' ? 5 : 4,
          pricePerNight: budgetCategory === 'luxury' ? 3200000 : 1500000,
        },
        restaurant: {
          id: 'res_fallback_01',
          name: `Nhà Hàng Đặc Sản ${destinationCity} (Dự Phòng)`,
          averageCostPerPerson: 180000,
        },
        attractions: [],
        fromFallback: true,
      };
    },
  );
}

/** Xây dựng lịch trình chi tiết từng ngày và tính chi phí ước tính. */
export function buildItineraryPlan({
  destinationCity,
  daysCount,
  budgetCategory,
  selectedHotel,
  selectedRestaurant,
}) {
  const days = [];
  const baseDailyCost =
    budgetCategory === 'luxury'
      ? 1800000
      : budgetCategory === 'economy'
        ? 500000
        : 850000;

  for (let i = 1; i <= daysCount; i++) {
    let theme = `Ngày ${i}: Trải nghiệm nét đẹp & ẩm thực ${destinationCity}`;
    let activities = [];

    if (i === 1) {
      theme = `Ngày 1: Check-in ${destinationCity} & Dạo biển ngắm hoàng hôn`;
      activities = [
        {
          timeSlot: '08:00 - 10:30',
          activityType: 'arrival',
          name: `Di chuyển đến ${destinationCity}`,
          cost: 0,
        },
        {
          timeSlot: '11:30 - 13:00',
          activityType: 'restaurant',
          name: selectedRestaurant?.name || `Ẩm thực trưa ${destinationCity}`,
          cost: selectedRestaurant?.averageCostPerPerson || 150000,
        },
        {
          timeSlot: '14:00 - 17:00',
          activityType: 'hotel',
          name: `Nhận phòng tại ${selectedHotel?.name || 'Khách sạn trung tâm'} & Nghỉ ngơi`,
          cost: selectedHotel?.pricePerNight || 1200000,
        },
        {
          timeSlot: '18:30 - 21:00',
          activityType: 'entertainment',
          name: 'Dạo phố đêm, thưởng ngoạn ẩm thực đường phố',
          cost: 120000,
        },
      ];
    } else if (i === daysCount) {
      theme = `Ngày ${i}: Mua sắm đặc sản làm quà & Tạm biệt ${destinationCity}`;
      activities = [
        {
          timeSlot: '08:00 - 10:30',
          activityType: 'attraction',
          name: `Tham quan chợ truyền thống ${destinationCity}`,
          cost: 50000,
        },
        {
          timeSlot: '11:30 - 13:00',
          activityType: 'restaurant',
          name: 'Bữa trưa chia tay với các món ngon vùng miền',
          cost: 150000,
        },
        {
          timeSlot: '14:00',
          activityType: 'departure',
          name: 'Trả phòng khách sạn, kết thúc chuyến đi tuyệt vời',
          cost: 0,
        },
      ];
    } else {
      theme = `Ngày ${i}: Khám phá danh lam thắng cảnh & kỳ quan thiên nhiên`;
      activities = [
        {
          timeSlot: '08:30 - 11:30',
          activityType: 'tour',
          name: `Tour tham quan danh thắng & di tích lịch sử ${destinationCity}`,
          cost: 450000,
        },
        {
          timeSlot: '12:00 - 13:30',
          activityType: 'restaurant',
          name: selectedRestaurant?.name || 'Thưởng thức ẩm thực trưa',
          cost: 180000,
        },
        {
          timeSlot: '15:00 - 17:30',
          activityType: 'attraction',
          name: 'Vui chơi chụp ảnh check-in các điểm đến hot',
          cost: 200000,
        },
        {
          timeSlot: '19:00 - 21:30',
          activityType: 'entertainment',
          name: 'Trải nghiệm du thuyền / không gian giải trí đêm',
          cost: 350000,
        },
      ];
    }

    days.push({ dayNumber: i, theme, activities });
  }

  const totalHotelCost =
    (selectedHotel?.pricePerNight || 1500000) *
    (daysCount > 1 ? daysCount - 1 : 1);
  const estimatedCost = totalHotelCost + baseDailyCost * daysCount;

  return { days, estimatedCost };
}
