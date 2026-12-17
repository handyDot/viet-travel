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
  const gatewayPort = process.env.GATEWAY_PORT ?? process.env.PORT;
  return `http://127.0.0.1:${gatewayPort}/api/v1`;
}

export const BUDGET_TIERS = {
  economy: {
    key: 'economy',
    label: 'Tiết kiệm',
    rangeLabel: '< 1,5 tr/ngày',
    dailyTarget: 1_200_000,
    dailyCap: 1_500_000,
    hotelShare: 0.36,
    transportShare: 0.22,
    foodShare: 0.24,
    activityShare: 0.18,
    baseDailyCost: 500_000,
    hotelFallbackPerNight: 750_000,
    preferredStars: [2, 3],
  },
  medium: {
    key: 'medium',
    label: 'Trung bình',
    rangeLabel: '1,5 – 3,5 tr/ngày',
    dailyTarget: 2_400_000,
    dailyCap: 3_500_000,
    hotelShare: 0.40,
    transportShare: 0.20,
    foodShare: 0.22,
    activityShare: 0.18,
    baseDailyCost: 950_000,
    hotelFallbackPerNight: 1_500_000,
    preferredStars: [3, 4],
  },
  luxury: {
    key: 'luxury',
    label: 'Cao cấp',
    rangeLabel: '> 3,5 tr/ngày',
    dailyTarget: 4_800_000,
    dailyCap: null,
    hotelShare: 0.45,
    transportShare: 0.18,
    foodShare: 0.20,
    activityShare: 0.17,
    baseDailyCost: 2_000_000,
    hotelFallbackPerNight: 3_400_000,
    preferredStars: [4, 5],
  },
};

export function getBudgetTierConfig(tierKey = 'medium') {
  return BUDGET_TIERS[tierKey] || BUDGET_TIERS.medium;
}

/** Phân loại ngân sách tự động từ số tiền người dùng nhập hoặc hạng chỉ định. */
export function resolveBudgetCategory(budget, days, explicitTier = '') {
  if (explicitTier && BUDGET_TIERS[explicitTier]) {
    return explicitTier;
  }
  if (!budget || isNaN(Number(budget)) || Number(budget) <= 0) return 'medium';
  const dailyBudget = Number(budget) / Math.max(1, days);
  if (dailyBudget < 1500000) return 'economy';
  if (dailyBudget <= 3500000) return 'medium';
  return 'luxury';
}

/**
 * Tính toán phân bổ ngân sách cân đối từ lúc xuất phát -> lưu trú -> ăn uống -> tham quan -> trả phòng.
 */
export function computeBudgetAllocation({
  daysCount = 3,
  travelersCount = 1,
  budgetVnd = 0,
  budgetTier = '',
  matchedHotel = null,
  matchedFlightRoute = null,
} = {}) {
  const safeDays = Math.max(1, Math.min(14, Number(daysCount || 3)));
  const nights = safeDays > 1 ? safeDays - 1 : 0;
  const groupSize = Math.max(1, Number(travelersCount || 1));

  // Xác định hạng mục tiêu (ưu tiên lựa chọn của khách, sau đó suy từ ngân sách/người/ngày)
  const perPersonBudget = budgetVnd > 0 ? Math.round(budgetVnd / groupSize) : 0;
  const tierKey = resolveBudgetCategory(perPersonBudget, safeDays, budgetTier);
  const tier = getBudgetTierConfig(tierKey);

  const targetTotalVnd =
    budgetVnd > 0
      ? Number(budgetVnd)
      : tier.dailyTarget * safeDays * groupSize;

  // Ước tính chi phí di chuyển (khứ hồi theo chặng bay nếu hợp ngân sách, ngược lại phân bổ xe/tàu)
  const flightRoundTrip =
    matchedFlightRoute?.minPrice > 0
      ? Number(matchedFlightRoute.minPrice) * 2 * groupSize
      : 0;
  const maxTransportBudget = Math.round(targetTotalVnd * 0.45);
  const transportVnd =
    flightRoundTrip > 0 && flightRoundTrip <= maxTransportBudget
      ? flightRoundTrip
      : Math.round(targetTotalVnd * tier.transportShare);

  // Chi phí lưu trú theo số đêm thực tế (tính đến khi trả phòng), giả định 2 khách/phòng
  const roomsNeeded = nights > 0 ? Math.ceil(groupSize / 2) : 0;
  const maxHotelBudgetTotal =
    nights > 0 ? Math.round(targetTotalVnd * tier.hotelShare) : 0;
  const maxHotelPerNight =
    nights > 0 && roomsNeeded > 0
      ? Math.round(maxHotelBudgetTotal / (nights * roomsNeeded))
      : 0;

  let accommodationVnd = 0;
  if (nights > 0) {
    const pickedNightRate = Number(matchedHotel?.pricePerNight || 0);
    if (pickedNightRate > 0 && pickedNightRate <= maxHotelPerNight * 1.25) {
      accommodationVnd = pickedNightRate * nights * roomsNeeded;
    } else {
      accommodationVnd = maxHotelBudgetTotal;
    }
  }

  // Phần ngân sách còn lại tự động cân đối cho ăn uống & vé tham quan/vui chơi suốt hành trình
  const remainingForFoodAndPlay = Math.max(
    safeDays * 250_000 * groupSize,
    targetTotalVnd - transportVnd - accommodationVnd,
  );
  const foodRatio =
    tier.foodShare / Math.max(0.1, tier.foodShare + tier.activityShare);
  const foodVnd = Math.round((remainingForFoodAndPlay * foodRatio) / 10_000) * 10_000;
  const activityVnd = Math.max(0, remainingForFoodAndPlay - foodVnd);
  const estimatedTotalVnd = transportVnd + accommodationVnd + foodVnd + activityVnd;

  return {
    tierKey,
    tierLabel: tier.label,
    rangeLabel: tier.rangeLabel,
    daysCount: safeDays,
    nights,
    groupSize,
    maxHotelPerNight,
    estimatedTotalVnd,
    breakdown: {
      transportVnd,
      accommodationVnd,
      foodVnd,
      activityVnd,
    },
  };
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
          const list = Array.isArray(hotelData.data) ? hotelData.data : [];
          if (list.length > 0) {
            const tier = getBudgetTierConfig(budgetCategory);
            const sorted = [...list].sort((a, b) => {
              const aMatch = tier.preferredStars.includes(Number(a.stars)) ? 1 : 0;
              const bMatch = tier.preferredStars.includes(Number(b.stars)) ? 1 : 0;
              if (bMatch !== aMatch) return bMatch - aMatch;
              return Number(a.pricePerNight || 0) - Number(b.pricePerNight || 0);
            });
            hotel =
              budgetCategory === 'luxury'
                ? sorted[sorted.length - 1]
                : sorted[0];
          }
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
  const tier = getBudgetTierConfig(budgetCategory);
  const baseDailyCost = tier.baseDailyCost;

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

  const nightsCount = daysCount > 1 ? daysCount - 1 : 0;
  const totalHotelCost =
    nightsCount > 0
      ? (selectedHotel?.pricePerNight || tier.hotelFallbackPerNight) * nightsCount
      : 0;
  const estimatedCost = totalHotelCost + baseDailyCost * daysCount;

  return { days, estimatedCost };
}
