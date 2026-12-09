import {
  AIRPORTS,
  AIRLINES,
  classifyTimeSlot,
  formatDuration,
  calculateDynamicFlightPrice,
} from '../utils/flightPricing.js';

/**
 * Bảng chặng bay chuẩn nội địa Việt Nam (không phân biệt chiều, key sắp xếp alphabet).
 * Mỗi tuyến quy định giá gốc chặng (basePrice), thời gian bay chuẩn (baseDurationMinutes),
 * và tuyến thẳng (isDirect).
 */
const ROUTE_BASELINES = {
  'HAN-SGN': { basePrice: 1550000, baseDurationMinutes: 130, isDirect: true }, // 2h 10m
  'DAD-HAN': { basePrice: 1120000, baseDurationMinutes: 80, isDirect: true },  // 1h 20m
  'DAD-SGN': { basePrice: 1080000, baseDurationMinutes: 85, isDirect: true },  // 1h 25m
  'HAN-PQC': { basePrice: 1680000, baseDurationMinutes: 135, isDirect: true }, // 2h 15m
  'PQC-SGN': { basePrice: 920000, baseDurationMinutes: 65, isDirect: true },   // 1h 05m
  'CXR-HAN': { basePrice: 1380000, baseDurationMinutes: 115, isDirect: true }, // 1h 55m
  'CXR-SGN': { basePrice: 890000, baseDurationMinutes: 70, isDirect: true },   // 1h 10m
  'DLI-HAN': { basePrice: 1350000, baseDurationMinutes: 110, isDirect: true }, // 1h 50m
  'DLI-SGN': { basePrice: 820000, baseDurationMinutes: 55, isDirect: true },   // 0h 55m
  'HAN-UIH': { basePrice: 1290000, baseDurationMinutes: 100, isDirect: true }, // 1h 40m
  'SGN-UIH': { basePrice: 940000, baseDurationMinutes: 75, isDirect: true },   // 1h 15m
  'HAN-VCA': { basePrice: 1580000, baseDurationMinutes: 135, isDirect: true }, // 2h 15m
  'SGN-VCA': { basePrice: 780000, baseDurationMinutes: 50, isDirect: true },   // 0h 50m
  'DAD-PQC': { basePrice: 1320000, baseDurationMinutes: 105, isDirect: true }, // 1h 45m
  'DAD-HPH': { basePrice: 1150000, baseDurationMinutes: 80, isDirect: true },  // 1h 20m
  'HPH-SGN': { basePrice: 1490000, baseDurationMinutes: 125, isDirect: true }, // 2h 05m
  'HPH-PQC': { basePrice: 1620000, baseDurationMinutes: 130, isDirect: true }, // 2h 10m
  'CXR-DAD': { basePrice: 950000, baseDurationMinutes: 65, isDirect: true },   // 1h 05m
  'DAD-DLI': { basePrice: 1050000, baseDurationMinutes: 75, isDirect: true },  // 1h 15m
  'CXR-HPH': { basePrice: 1340000, baseDurationMinutes: 110, isDirect: true }, // 1h 50m
  'DLI-HPH': { basePrice: 1360000, baseDurationMinutes: 110, isDirect: true }, // 1h 50m
  'DAD-VCA': { basePrice: 1220000, baseDurationMinutes: 90, isDirect: true },  // 1h 30m
  'PQC-VCA': { basePrice: 860000, baseDurationMinutes: 55, isDirect: true },   // 0h 55m
};

function getRouteBaseline(fromCode, toCode) {
  const key = [fromCode, toCode].sort().join('-');
  if (ROUTE_BASELINES[key]) return ROUTE_BASELINES[key];
  // Các chặng phụ ít bay thẳng: nối chuyến qua SGN hoặc HAN
  return { basePrice: 1590000, baseDurationMinutes: 185, isDirect: false };
}

/** Tạo độ lệch thời gian ổn định trong khoảng ±5..10 phút theo chỉ số chuyến. */
function deterministicDelta(seed) {
  const deltas = [-8, -5, 0, 5, 8, 10, -6, 6];
  return deltas[Math.abs(seed) % deltas.length];
}

function addMinutesToClock(timeStr, durationMinutes) {
  const [hh, mm] = timeStr.split(':').map(Number);
  const total = hh * 60 + mm + durationMinutes;
  const isNextDay = total >= 24 * 60;
  const wrapped = ((total % (24 * 60)) + 24 * 60) % (24 * 60);
  const arrH = String(Math.floor(wrapped / 60)).padStart(2, '0');
  const arrM = String(wrapped % 60).padStart(2, '0');
  return { arrivalTime: `${arrH}:${arrM}`, isNextDay };
}

// Khung giờ cố định trải đều sáng sớm, sáng đẹp, chiều đẹp và tối/đêm cho mỗi chặng
const SCHEDULE_TEMPLATES = [
  { depTime: '05:40', airlineCode: 'VU', cabinClass: 'Phổ thông' },
  { depTime: '08:30', airlineCode: 'SPA', cabinClass: 'Phổ thông' },
  { depTime: '09:45', airlineCode: 'VN', cabinClass: 'Phổ thông linh hoạt' },
  { depTime: '14:20', airlineCode: 'VJ', cabinClass: 'Phổ thông' },
  { depTime: '19:15', airlineCode: 'VN', cabinClass: 'Thương gia (Business)' },
  { depTime: '22:45', airlineCode: 'VJ', cabinClass: 'Phổ thông' },
];

function buildFlightScheduleRecords() {
  const records = [];
  let seq = 1;

  for (let i = 0; i < AIRPORTS.length; i++) {
    for (let j = 0; j < AIRPORTS.length; j++) {
      if (i === j) continue;
      const from = AIRPORTS[i];
      const to = AIRPORTS[j];
      const route = getRouteBaseline(from.code, to.code);

      // Chặng bay thẳng có đủ 6 chuyến/ngày (đủ các khung giờ & 4 hãng);
      // Chặng nối chuyến giữ 3 chuyến tiêu biểu sáng/chiều/tối để DB gọn.
      const templates = route.isDirect
        ? SCHEDULE_TEMPLATES
        : [SCHEDULE_TEMPLATES[1], SCHEDULE_TEMPLATES[3], SCHEDULE_TEMPLATES[4]];

      templates.forEach((tpl, idx) => {
        const airline = AIRLINES[tpl.airlineCode];
        const durationMinutes = Math.max(
          45,
          route.baseDurationMinutes + deterministicDelta(seq + idx),
        );
        const { arrivalTime, isNextDay } = addMinutesToClock(
          tpl.depTime,
          durationMinutes,
        );
        const flightNumber = `${airline.code}${100 + ((seq * 13 + idx * 7) % 890)}`;
        const isBusiness = tpl.cabinClass.toLowerCase().includes('thương gia');
        const baggage = isBusiness
          ? '18kg + 32kg + Phòng chờ Bông Sen'
          : airline.baggage;

        const baseRecord = {
          id: `flt_${from.code.toLowerCase()}_${to.code.toLowerCase()}_${airline.code.toLowerCase()}_${idx + 1}`,
          routeKey: `${from.code}-${to.code}`,
          airline: airline.name,
          airlineCode: airline.code,
          airlineFactor: airline.priceFactor,
          flightNumber,
          cabinClass: tpl.cabinClass,
          departureTime: tpl.depTime,
          departureAirport: from.code,
          departureCity: from.city,
          arrivalTime,
          arrivalAirport: to.code,
          arrivalCity: to.city,
          isNextDay,
          durationMinutes,
          duration: formatDuration(durationMinutes),
          isDirect: route.isDirect,
          basePrice: route.basePrice,
          baggage,
          aircraft: airline.aircrafts[(seq + idx) % airline.aircrafts.length],
          timeSlot: classifyTimeSlot(tpl.depTime),
          availableSeats: 12 + ((seq * 5 + idx * 3) % 36),
          color: airline.color,
          logoText: airline.logoText,
          isActive: true,
        };

        const priced = calculateDynamicFlightPrice(baseRecord);
        records.push({
          ...baseRecord,
          price: priced.price,
        });
        seq++;
      });
    }
  }

  return records;
}

export default buildFlightScheduleRecords();
