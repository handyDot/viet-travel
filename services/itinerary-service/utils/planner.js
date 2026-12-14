import { CircuitBreaker } from '../../shared/index.js';

// Khởi tạo Circuit Breaker giám sát cuộc gọi đồng bộ sang Catalog Service
export const catalogBreaker = new CircuitBreaker('CatalogService', {
  failureThreshold: 3,
  cooldownPeriod: 6000,
});

export function normalizeViText(str = '') {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getCatalogBaseUrl() {
  if (process.env.CATALOG_SERVICE_URL) {
    return process.env.CATALOG_SERVICE_URL.endsWith('/catalog')
      ? process.env.CATALOG_SERVICE_URL.replace(/\/catalog$/, '')
      : process.env.CATALOG_SERVICE_URL.replace(/\/+$/, '');
  }
  const isStandalone =
    process.env.STANDALONE === 'true' || String(process.env.PORT) === '5003';
  const gatewayPort = isStandalone ? process.env.GATEWAY_PORT : process.env.PORT;
  return `http://127.0.0.1:${gatewayPort}/api/v1`;
}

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

/** Gọi đồng bộ sang Catalog Service (Hotels, Destinations) kèm Circuit Breaker & Fallback. */
export async function fetchCatalogWithBreaker(destinationCity, budgetCategory) {
  const catalogBaseUrl = getCatalogBaseUrl();

  return catalogBreaker.execute(
    async () => {
      let hotel = null;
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
        console.warn('Lỗi gọi Catalog Hotels:', e.message);
      }

      try {
        const destRes = await fetch(`${catalogBaseUrl}/catalog/destinations`);
        if (destRes.ok) {
          const destData = await destRes.json();
          if (Array.isArray(destData.data)) {
            const targetKey = normalizeViText(destinationCity);
            const matched = destData.data.filter((d) => {
              const hay = normalizeViText(`${d.name || ''} ${d.province || ''}`);
              return targetKey && hay.includes(targetKey);
            });
            attractions = matched.length > 0 ? matched : destData.data.slice(0, 3);
          }
        }
      } catch (e) {
        console.warn('Lỗi gọi Catalog Destinations:', e.message);
      }

      return { hotel, attractions, fromFallback: false };
    },
    (err) => {
      console.warn(
        '[Fallback Triggered] Sử dụng dữ liệu Catalog dự phòng do:',
        err?.message || 'Circuit Open',
      );
      return {
        hotel: {
          id: 'htl_fallback_01',
          name: `${destinationCity} Boutique Hotel (Dự phòng)`,
          city: destinationCity,
          stars: budgetCategory === 'luxury' ? 5 : 4,
          pricePerNight: budgetCategory === 'luxury' ? 3200000 : 1500000,
        },
        attractions: [],
        fromFallback: true,
      };
    },
  );
}

/** Xây dựng lịch trình chi tiết từng ngày theo điểm đến thực tế (dùng khi fallback). */
export function buildItineraryPlan({
  destinationCity,
  daysCount,
  budgetCategory,
  selectedHotel,
  attractions = [],
}) {
  const days = [];
  const baseDailyCost =
    budgetCategory === 'luxury'
      ? 1800000
      : budgetCategory === 'economy'
        ? 500000
        : 850000;

  const spots = Array.isArray(attractions?.[0]?.popularAttractions)
    ? attractions[0].popularAttractions
    : [];
  let spotIdx = 0;
  const nextSpot = (fallbackName) => {
    if (spots.length === 0) return fallbackName;
    const picked = spots[spotIdx % spots.length];
    spotIdx += 1;
    return picked;
  };

  for (let i = 1; i <= daysCount; i++) {
    let theme = `Ngày ${i}: Khám phá điểm nổi bật & ẩm thực ${destinationCity}`;
    let activities = [];

    if (i === 1) {
      const firstSpot = nextSpot(`trung tâm ${destinationCity}`);
      theme = `Ngày 1: Đến ${destinationCity} & Tham quan ${firstSpot}`;
      activities = [
        {
          timeSlot: '08:30 - 10:30',
          activityType: 'arrival',
          name: `Di chuyển đến ${destinationCity}, gửi hành lý`,
          cost: 0,
        },
        {
          timeSlot: '11:30 - 13:00',
          activityType: 'restaurant',
          name: `Thưởng thức đặc sản địa phương ${destinationCity}`,
          cost: 180000,
        },
        {
          timeSlot: '14:00 - 17:30',
          activityType: 'attraction',
          name: `Nhận phòng ${selectedHotel?.name || 'khách sạn'} & tham quan ${firstSpot}`,
          cost: selectedHotel?.pricePerNight || 1200000,
        },
        {
          timeSlot: '19:00 - 21:00',
          activityType: 'entertainment',
          name: `Dạo phố đêm và thưởng thức ẩm thực đường phố ${destinationCity}`,
          cost: 150000,
        },
      ];
    } else if (i === daysCount) {
      const lastSpot = nextSpot(`chợ đặc sản ${destinationCity}`);
      theme = `Ngày ${i}: Dạo ${lastSpot} & Tạm biệt ${destinationCity}`;
      activities = [
        {
          timeSlot: '08:00 - 10:30',
          activityType: 'attraction',
          name: `Ghé thăm ${lastSpot} và mua quà lưu niệm`,
          cost: 100000,
        },
        {
          timeSlot: '11:30 - 13:00',
          activityType: 'restaurant',
          name: `Bữa trưa chia tay với món ngon ${destinationCity}`,
          cost: 180000,
        },
        {
          timeSlot: '14:00',
          activityType: 'departure',
          name: 'Trả phòng khách sạn, di chuyển ra sân bay/bến xe về lại điểm xuất phát',
          cost: 0,
        },
      ];
    } else {
      const morningSpot = nextSpot(`khu danh thắng nổi bật tại ${destinationCity}`);
      const afternoonSpot = nextSpot(`khu trải nghiệm văn hóa địa phương ${destinationCity}`);
      theme = `Ngày ${i}: Tham quan ${morningSpot} & ${afternoonSpot}`;
      activities = [
        {
          timeSlot: '08:30 - 11:30',
          activityType: 'attraction',
          name: `Khám phá ${morningSpot}`,
          cost: 350000,
        },
        {
          timeSlot: '12:00 - 13:30',
          activityType: 'restaurant',
          name: `Ăn trưa tại nhà hàng địa phương gần ${morningSpot}`,
          cost: 200000,
        },
        {
          timeSlot: '14:30 - 17:30',
          activityType: 'attraction',
          name: `Tham quan, chụp ảnh & trải nghiệm tại ${afternoonSpot}`,
          cost: 250000,
        },
        {
          timeSlot: '19:00 - 21:30',
          activityType: 'entertainment',
          name: `Thưởng thức cà phê/ẩm thực tối tại ${destinationCity}`,
          cost: 220000,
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
