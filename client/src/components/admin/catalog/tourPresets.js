export const VN_REGIONS = [
  "Miền Bắc",
  "Miền Trung",
  "Miền Đông Nam Bộ",
  "Miền Tây Nam Bộ",
  "Tây Nguyên",
  "Biển Đảo",
];

export const VN_DEPARTURES = [
  "TP. Hồ Chí Minh",
  "Hà Nội",
  "Đà Nẵng",
  "Cần Thơ",
  "Vinh",
  "Hải Phòng",
  "Nha Trang",
  "Đà Lạt",
];

export const TOUR_TIERS = ["Tiết kiệm", "Tiêu chuẩn", "Cao cấp", "Thượng lưu"];

export const TOUR_TRANSPORTS = [
  "Xe",
  "Máy bay",
  "Xe & Du thuyền",
  "Tàu hỏa & Xe",
];

export const TOUR_CATEGORIES = [
  "Biển đảo",
  "Núi non - Khám phá",
  "Văn hóa - Lịch sử",
  "Sông nước - Miền Tây",
  "Nghỉ dưỡng cao cấp",
];

export function createEmptyTourForm() {
  return {
    code: `NDVN${Math.floor(100 + Math.random() * 900)}`,
    title: "",
    location: "Vịnh Hạ Long",
    destination: "Quảng Ninh, Vịnh Hạ Long",
    region: "Miền Bắc",
    category: "Biển đảo",
    departure: "Hà Nội",
    duration: "3 ngày 2 đêm",
    tier: "Tiêu chuẩn",
    transport: "Xe",
    price: 3490000,
    originalPrice: 4200000,
    availableSeats: 16,
    rating: 4.9,
    reviewsCount: 120,
    image: "",
    images: [],
    departureDates: ["2026-12-10", "2026-12-18", "2026-12-25"],
    description: "",
    highlights: [
      "Khách sạn 4 sao trung tâm tiện nghi",
      "Hướng dẫn viên bản địa nhiệt tình, giàu kinh nghiệm",
      "Thưởng thức ẩm thực đặc sản vùng miền Việt Nam",
      "Bảo hiểm du lịch trọn gói suốt hành trình",
    ],
    featured: true,
    isActive: true,
    isFlashSale: false,
  };
}

export function normalizeTourForEdit(tour) {
  const cloned = JSON.parse(JSON.stringify(tour));
  return {
    ...cloned,
    region: cloned.region || "Miền Bắc",
    category: cloned.category || "Khám phá Việt Nam",
    tier: cloned.tier || "Tiêu chuẩn",
    transport: cloned.transport || "Xe",
    departure: cloned.departure || "TP. Hồ Chí Minh",
    location: cloned.location || "",
    destination: cloned.destination || cloned.location || "",
    price: Number(cloned.price) || 0,
    originalPrice: Number(cloned.originalPrice) || 0,
    availableSeats: Number(cloned.availableSeats ?? 15),
    image: cloned.image || "",
    images: Array.isArray(cloned.images) ? cloned.images : [],
    departureDates: Array.isArray(cloned.departureDates)
      ? cloned.departureDates
      : [],
    highlights: Array.isArray(cloned.highlights) ? cloned.highlights : [],
    featured: cloned.featured !== false,
    isActive: cloned.isActive !== false,
    isFlashSale: Boolean(cloned.isFlashSale),
  };
}
