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
    tourId: "",
    title: "",
    subtitle: "",
    badge: "KHUYẾN MÃI MÙA VÀNG",
    badgeIcon: "fa-bolt",
    secondaryBadge: "★ Ưu đãi độc quyền BambooTravel",
    dealBadge: "Tiết kiệm tới 25%",
    countdownSeconds: 0,
    accentTone: "amber",
    bgGradient: "from-slate-900 via-amber-950 to-slate-900",
    price: 0,
    priceDisplay: "",
    priceLabel: "Giá trọn gói chỉ từ",
    originalPrice: 0,
    buttonText: "Khám phá ngay",
    hotline: "1800 646 888",
    image: "",
    watermarkIcon: "fa-plane",
    isActive: true,
    sortOrder: nextSortOrder,
    tour: null,
  };
}

export function normalizeBannerForEdit(banner) {
  const cloned = JSON.parse(JSON.stringify(banner));
  cloned.tourId = cloned.tourId ?? cloned.tour?.id ?? "";
  cloned.secondaryBadge = cloned.secondaryBadge || "";
  cloned.dealBadge = cloned.dealBadge || "";
  cloned.priceLabel = cloned.priceLabel || "Giá trọn gói chỉ từ";
  cloned.countdownSeconds = Number(cloned.countdownSeconds) || 0;
  cloned.accentTone = cloned.accentTone || "amber";
  cloned.originalPrice = Number(cloned.originalPrice) || 0;
  return cloned;
}
