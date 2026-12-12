import { normalizeVietnameseText } from '../utils.js';

export const AIRPORTS = [
  { code: 'SGN', city: 'TP HCM', name: 'Sân bay Tân Sơn Nhất', display: 'TP HCM (SGN)' },
  { code: 'HAN', city: 'Hà Nội', name: 'Sân bay Nội Bài', display: 'Hà Nội (HAN)' },
  { code: 'DAD', city: 'Đà Nẵng', name: 'Sân bay Đà Nẵng', display: 'Đà Nẵng (DAD)' },
  { code: 'CXR', city: 'Nha Trang', name: 'Sân bay Cam Ranh', display: 'Nha Trang (CXR)' },
  { code: 'PQC', city: 'Phú Quốc', name: 'Sân bay Phú Quốc', display: 'Phú Quốc (PQC)' },
  { code: 'HPH', city: 'Hải Phòng', name: 'Sân bay Cát Bi', display: 'Hải Phòng (HPH)' },
  { code: 'VCA', city: 'Cần Thơ', name: 'Sân bay Cần Thơ', display: 'Cần Thơ (VCA)' },
  { code: 'UIH', city: 'Quy Nhơn', name: 'Sân bay Phù Cát', display: 'Quy Nhơn (UIH)' },
  { code: 'DLI', city: 'Đà Lạt', name: 'Sân bay Liên Khương', display: 'Đà Lạt (DLI)' },
];

export const AIRLINES = {
  VJ: {
    code: 'VJ',
    name: 'VIETJET AIR',
    logoText: 'VIETJET',
    color: '#ed1b24',
    priceFactor: 1.0,
    baggage: '7kg xách tay',
    aircrafts: ['Airbus A321-200', 'Airbus A321neo', 'Airbus A320'],
  },
  VU: {
    code: 'VU',
    name: 'VIETRAVEL AIRLINES',
    logoText: 'VIETRAVEL',
    color: '#00438b',
    priceFactor: 1.08,
    baggage: '7kg xách tay',
    aircrafts: ['Airbus A321ceo', 'Airbus A320'],
  },
  SPA: {
    code: 'SPA',
    name: 'Sun PhuQuoc Airways',
    logoText: 'SUN PHUQUOC',
    color: '#f58220',
    priceFactor: 1.14,
    baggage: '7kg + 10kg ký gửi',
    aircrafts: ['Airbus A320neo', 'Airbus A321neo'],
  },
  VN: {
    code: 'VN',
    name: 'VIETNAM AIRLINES',
    logoText: 'VIETNAM AIRLINES',
    color: '#005baa',
    priceFactor: 1.28, // Cao hơn Vietjet Air 28% (trong khoảng 20–35%)
    baggage: '12kg + 23kg ký gửi',
    aircrafts: ['Boeing 787-9 Dreamliner', 'Airbus A350-900', 'Airbus A321'],
  },
};

const CITY_AIRPORT_ALIASES = {
  'tp ho chi minh': 'SGN',
  'ho chi minh': 'SGN',
  'tp hcm': 'SGN',
  'sai gon': 'SGN',
  'ha noi': 'HAN',
  'da nang': 'DAD',
  'nha trang': 'CXR',
  'cam ranh': 'CXR',
  'phu quoc': 'PQC',
  'hai phong': 'HPH',
  'can tho': 'VCA',
  'quy nhon': 'UIH',
  'phu cat': 'UIH',
  'da lat': 'DLI',
  'lien khuong': 'DLI',
};

/** Chuẩn hóa mã sân bay từ chuỗi nhập (vd: "TP HCM (SGN)", "TP. Hồ Chí Minh" hoặc "Hà Nội" -> "SGN" / "HAN"). */
export function resolveAirportCode(raw) {
  if (!raw) return '';
  const str = String(raw).trim();
  const parenMatch = str.match(/\(([A-Za-z]{3})\)/);
  if (parenMatch) return parenMatch[1].toUpperCase();

  const upper = str.toUpperCase();
  if (/^[A-Z]{3}$/.test(upper)) return upper;

  const norm = normalizeVietnameseText(str).replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim();
  if (CITY_AIRPORT_ALIASES[norm]) return CITY_AIRPORT_ALIASES[norm];
  for (const [alias, code] of Object.entries(CITY_AIRPORT_ALIASES)) {
    if (norm.includes(alias) || alias.includes(norm)) {
      return code;
    }
  }

  const found = AIRPORTS.find(
    (a) =>
      normalizeVietnameseText(a.city).includes(norm) ||
      norm.includes(normalizeVietnameseText(a.city)) ||
      normalizeVietnameseText(a.name).includes(norm),
  );
  return found ? found.code : upper;
}

export function getAirportMeta(code) {
  const upper = resolveAirportCode(code);
  return (
    AIRPORTS.find((a) => a.code === upper) || {
      code: upper,
      city: upper,
      name: `Sân bay ${upper}`,
      display: upper,
    }
  );
}

/** Xác định khung giờ bay chuẩn cho UI filter (`early_morning` | `morning` | `afternoon` | `night`). */
export function classifyTimeSlot(departureTime = '08:00') {
  const [hh] = String(departureTime).split(':').map(Number);
  const h = Number.isFinite(hh) ? hh : 8;
  if (h < 6) return 'early_morning';
  if (h < 12) return 'morning';
  if (h < 18) return 'afternoon';
  return 'night';
}

/** Format số phút thành chuỗi "Xh YYm". */
export function formatDuration(totalMinutes) {
  const mins = Math.max(30, Math.round(Number(totalMinutes) || 90));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

/**
 * Hệ số khung giờ:
 * - Giờ đẹp (08:00–11:30, 14:00–17:30): tăng ~14% so với giờ thấp điểm (1.14 vs 0.98–1.00)
 * - Giờ thấp điểm (00:00–05:59, 21:30–23:59): 0.98
 * - Giờ thông thường còn lại: 1.04
 */
export function getTimeSlotPriceFactor(departureTime = '08:00') {
  const [hh, mm] = String(departureTime).split(':').map(Number);
  const minutes = (Number.isFinite(hh) ? hh : 8) * 60 + (Number.isFinite(mm) ? mm : 0);

  const isPrimeMorning = minutes >= 8 * 60 && minutes <= 11 * 60 + 30;
  const isPrimeAfternoon = minutes >= 14 * 60 && minutes <= 17 * 60 + 30;
  if (isPrimeMorning || isPrimeAfternoon) {
    return { factor: 1.14, label: 'Khung giờ đẹp (cao điểm)' };
  }

  const isEarlyOrLate = minutes < 6 * 60 || minutes >= 21 * 60 + 30;
  if (isEarlyOrLate) {
    return { factor: 0.98, label: 'Sáng sớm / đêm muộn' };
  }

  return { factor: 1.04, label: 'Khung giờ tiêu chuẩn' };
}

/**
 * Hệ số cận ngày bay:
 * - Sát ngày (0–2 ngày): +35% (1.35)
 * - Dưới 7 ngày (3–6 ngày): +22% (1.22)
 * - 7–14 ngày: +10% (1.10)
 * - 15–30 ngày: +3% (1.03)
 * - Trên 30 ngày: 1.00
 */
export function getAdvanceBookingFactor(departDate, referenceDate = new Date()) {
  const m = String(departDate || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) {
    return { factor: 1.0, daysAhead: null, label: 'Mặc định' };
  }

  const departUtc = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const todayUtc = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate(),
  );
  const daysAhead = Math.round((departUtc - todayUtc) / 86400000);

  if (daysAhead >= 0 && daysAhead <= 2) {
    return { factor: 1.35, daysAhead, label: 'Đặt gấp (0–2 ngày)' };
  }
  if (daysAhead >= 3 && daysAhead < 7) {
    return { factor: 1.22, daysAhead, label: 'Cận ngày (< 7 ngày)' };
  }
  if (daysAhead >= 7 && daysAhead <= 14) {
    return { factor: 1.1, daysAhead, label: 'Trong vòng 2 tuần' };
  }
  if (daysAhead >= 15 && daysAhead <= 30) {
    return { factor: 1.03, daysAhead, label: 'Đặt trước 15–30 ngày' };
  }
  return { factor: 1.0, daysAhead, label: 'Đặt sớm (> 30 ngày)' };
}

export function getCabinPriceFactor(cabinClass = 'Phổ thông') {
  const norm = normalizeVietnameseText(cabinClass);
  if (norm.includes('thuong gia') || norm.includes('business')) {
    return 1.85;
  }
  if (norm.includes('linh hoat') || norm.includes('flex')) {
    return 1.15;
  }
  return 1.0;
}

/**
 * Công thức tính giá vé máy bay:
 * Giá vé = Giá gốc theo chặng × Hệ số hãng × Hệ số khung giờ × Hệ số cận ngày × Hệ số hạng vé
 * Làm tròn bội số 1.000đ cho gọn đẹp.
 */
export function calculateDynamicFlightPrice(flight, options = {}) {
  const airlineMeta =
    AIRLINES[flight.airlineCode] ||
    Object.values(AIRLINES).find((a) => a.name === flight.airline) ||
    AIRLINES.VJ;

  const baseRoutePrice = Number(flight.basePrice ?? flight.price) || 1200000;
  const airlineFactor = Number(flight.airlineFactor || airlineMeta.priceFactor || 1.0);
  const { factor: timeSlotFactor, label: timeSlotLabel } = getTimeSlotPriceFactor(
    flight.departureTime,
  );
  const {
    factor: advanceFactor,
    daysAhead,
    label: advanceLabel,
  } = getAdvanceBookingFactor(options.departDate, options.referenceDate);
  const cabinFactor = getCabinPriceFactor(flight.cabinClass);

  const rawPrice =
    baseRoutePrice * airlineFactor * timeSlotFactor * advanceFactor * cabinFactor;
  const finalPrice = Math.max(490000, Math.round(rawPrice / 1000) * 1000);

  const adults = Math.max(0, Number(options.adults ?? 1));
  const children = Math.max(0, Number(options.children ?? 0));
  const infants = Math.max(0, Number(options.infants ?? 0));

  const childUnitPrice = Math.round((finalPrice * 0.75) / 1000) * 1000;
  const infantUnitPrice = Math.round((finalPrice * 0.1) / 1000) * 1000;
  const groupTotal =
    adults * finalPrice + children * childUnitPrice + infants * infantUnitPrice;

  return {
    price: finalPrice,
    childUnitPrice,
    infantUnitPrice,
    estimatedGroupTotal: groupTotal,
    pricingBreakdown: {
      baseRoutePrice,
      airlineFactor,
      timeSlotFactor,
      timeSlotLabel,
      advanceFactor,
      advanceLabel,
      daysAhead,
      cabinFactor,
    },
  };
}
