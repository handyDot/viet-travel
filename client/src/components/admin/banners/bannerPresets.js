export const PRESET_TONES = [
  { label: "Vàng Hổ Phách", val: "amber", dot: "bg-amber-400" },
  { label: "Xanh Ngọc Cyan", val: "cyan", dot: "bg-cyan-400" },
  { label: "Hồng Anh Đào", val: "pink", dot: "bg-pink-500" },
  { label: "Xanh Lục Bảo", val: "emerald", dot: "bg-emerald-500" },
  { label: "Đỏ Rực Rỡ", val: "rose", dot: "bg-rose-500" },
];

export const PRESET_GRADIENTS = [
  {
    label: "Hổ Phách Vàng",
    val: "from-amber-700 via-amber-600 to-yellow-600",
    dot: "bg-amber-500",
  },
  {
    label: "Đại Dương Xanh",
    val: "from-sky-800 via-blue-700 to-cyan-700",
    dot: "bg-blue-600",
  },
  {
    label: "Rừng Ngọc Xanh",
    val: "from-emerald-800 via-teal-700 to-cyan-700",
    dot: "bg-emerald-600",
  },
  {
    label: "Hoàng Hôn Tím Hồng",
    val: "from-rose-700 via-pink-600 to-purple-700",
    dot: "bg-rose-500",
  },
  {
    label: "Hoàng Gia Đậm",
    val: "from-indigo-900 via-purple-800 to-blue-900",
    dot: "bg-indigo-700",
  },
  {
    label: "Huyền Bí Đen Vàng",
    val: "from-slate-900 via-zinc-800 to-amber-900",
    dot: "bg-slate-800",
  },
];

export const PRESET_ICONS = [
  { label: "Tia chớp", icon: "fa-bolt" },
  { label: "Mặt trời", icon: "fa-sun" },
  { label: "Cổng Torii", icon: "fa-torii-gate" },
  { label: "Máy bay", icon: "fa-plane-departure" },
  { label: "Hộ chiếu", icon: "fa-passport" },
  { label: "Hot Deal", icon: "fa-fire" },
  { label: "Ngôi sao", icon: "fa-star" },
  { label: "Giảm giá", icon: "fa-tag" },
  { label: "Danh thắng", icon: "fa-mountain-sun" },
];

export function createEmptyBannerForm(nextSortOrder = 1) {
  return {
    id: `banner-${Date.now()}`,
    title: "",
    subtitle: "",
    badge: "KHUYẾN MÃI MÙA VÀNG",
    badgeIcon: "fa-bolt",
    secondaryBadge: "★ Ưu đãi độc quyền VietVoyage",
    dealBadge: "Tiết kiệm tới 25%",
    countdownSeconds: 0,
    accentTone: "amber",
    bgGradient: "from-slate-900 via-amber-950 to-slate-900",
    price: 9990000,
    priceDisplay: "9.990.000 ₫",
    priceLabel: "Giá trọn gói chỉ từ",
    originalPrice: 12990000,
    buttonText: "Khám phá ngay",
    hotline: "1800 646 888",
    image: "",
    watermarkIcon: "fa-plane",
    isActive: true,
    sortOrder: nextSortOrder,
    tour: {
      id: Date.now(),
      code: `TOUR-${Math.floor(100 + Math.random() * 900)}`,
      title: "",
      location: "Việt Nam",
      category: "Trọn gói cao cấp",
      price: 9990000,
      originalPrice: 12990000,
      duration: "4 ngày 3 đêm",
      departure: "Hà Nội / TP.HCM",
      transport: "Máy bay khứ hồi & Xe du lịch 5 sao",
      rating: 4.9,
      reviewsCount: 100,
      availableSeats: 12,
      tier: "Cao cấp",
      esg: 85,
      lei: 88,
      image: "",
      description: "",
      highlights: [
        "Vé máy bay khứ hồi chất lượng",
        "Khách sạn 4-5 sao trung tâm tiện nghi",
        "Thưởng thức đặc sản bản địa phong phú",
        "Bảo hiểm du lịch trọn gói an tâm",
      ],
      departureDates: ["2026-12-15", "2026-12-25", "2027-01-05"],
    },
  };
}

export function normalizeBannerForEdit(banner) {
  const cloned = JSON.parse(JSON.stringify(banner));
  cloned.secondaryBadge = cloned.secondaryBadge || "";
  cloned.dealBadge = cloned.dealBadge || "";
  cloned.priceLabel = cloned.priceLabel || "Giá trọn gói chỉ từ";
  cloned.countdownSeconds = Number(cloned.countdownSeconds) || 0;
  cloned.accentTone = cloned.accentTone || "amber";
  cloned.originalPrice = Number(cloned.originalPrice) || 0;
  if (!cloned.tour) {
    cloned.tour = {
      id: cloned.tourId || cloned.id,
      code: `PROMO-${cloned.id}`,
      title: cloned.title,
      location: cloned.subtitle || "Điểm đến cao cấp",
      category: "Trọn gói khuyến mãi",
      price: cloned.price || 0,
      originalPrice: cloned.originalPrice || 0,
      duration: "Trọn gói hấp dẫn",
      departure: "Hà Nội / TP.HCM",
      transport: "Máy bay & Xe du lịch",
      rating: 4.9,
      reviewsCount: 88,
      availableSeats: 8,
      image: cloned.image,
      description: cloned.subtitle,
      highlights: [cloned.badge, "Khách sạn 4-5 sao", "Bảo hiểm trọn gói"],
      departureDates: ["2026-12-20", "2027-01-10"],
    };
  }
  return cloned;
}
