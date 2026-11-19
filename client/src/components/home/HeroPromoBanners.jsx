import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";

const SLIDE_DURATION_MS = 6000;

const TONE_STYLES = {
  amber: {
    primaryBadge: "from-amber-500 to-yellow-400 text-slate-950",
    secondaryText: "text-amber-300 border-amber-400/30",
    phoneIcon: "text-amber-400",
    priceAccent: "text-amber-300",
    dealBadge: "bg-red-600/90",
  },
  cyan: {
    primaryBadge: "from-cyan-400 to-sky-500 text-slate-950",
    secondaryText: "text-cyan-200 border-cyan-400/30",
    phoneIcon: "text-cyan-300",
    priceAccent: "text-cyan-300",
    dealBadge: "bg-emerald-600/90",
  },
  pink: {
    primaryBadge: "from-pink-500 to-rose-400 text-white",
    secondaryText: "text-pink-200 border-pink-400/30",
    phoneIcon: "text-pink-300",
    priceAccent: "text-pink-300",
    dealBadge: "bg-blue-600/90",
  },
  emerald: {
    primaryBadge: "from-emerald-400 to-teal-500 text-slate-950",
    secondaryText: "text-emerald-200 border-emerald-400/30",
    phoneIcon: "text-emerald-300",
    priceAccent: "text-emerald-300",
    dealBadge: "bg-emerald-600/90",
  },
  rose: {
    primaryBadge: "from-rose-500 to-red-500 text-white",
    secondaryText: "text-rose-200 border-rose-400/30",
    phoneIcon: "text-rose-300",
    priceAccent: "text-rose-300",
    dealBadge: "bg-red-600/90",
  },
};

const FALLBACK_BANNERS = [
  {
    id: "banner-1",
    title: "Du Thuyền Vịnh Hạ Long – Huyền Bí Miền Di Sản Kỳ Quan",
    subtitle:
      "Hành trình nghỉ dưỡng 5 sao thưởng ngoạn hoàng hôn trên vịnh ngọc, ẩm thực hải sản thượng hạng và trải nghiệm chèo thuyền kayak.",
    badge: "KHUYẾN MÃI MÙA VÀNG",
    badgeIcon: "fa-bolt",
    secondaryBadge: "★ Top 1 Vịnh Biển Đẹp Nhất Thế Giới",
    dealBadge: "",
    countdownSeconds: 8098,
    accentTone: "amber",
    bgGradient: "from-slate-900 via-amber-950 to-slate-900",
    price: 3290000,
    priceDisplay: "3.290.000 ₫",
    priceLabel: "Giá trọn gói chỉ từ",
    originalPrice: 4800000,
    buttonText: "Khám phá ngay",
    hotline: "1800 646 888",
    image:
      "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1600&q=85",
    watermarkIcon: "fa-ship",
    isActive: true,
    sortOrder: 1,
    tourId: 104,
    tour: {
      id: 104,
      code: "NDHAN305",
      title: "Khám Phá Vịnh Hạ Long – Du Thuyền 5 Sao – Đảo Cát Bà 3N2Đ",
      location: "Hạ Long",
      category: "Biển đảo",
      price: 3290000,
      originalPrice: 4800000,
      duration: "3 ngày 2 đêm",
      departure: "Hà Nội",
      transport: "Xe & Du thuyền 5 sao",
      rating: 4.95,
      reviewsCount: 280,
      availableSeats: 15,
      tier: "Cao cấp",
      esg: 90,
      lei: 84,
      image:
        "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&q=80",
      description:
        "Hành trình nghỉ dưỡng trên du thuyền 5 sao đẳng cấp giữa kỳ quan thiên nhiên thế giới Vịnh Hạ Long, tham quan hang Sửng Sốt, chèo kayak vịnh Lan Hạ.",
      highlights: [
        "Nghỉ đêm trên du thuyền 5 sao giữa lòng kỳ quan",
        "Chèo kayak len lỏi qua hang Luồn tuyệt mỹ",
        "Tiệc Sunset Party ngắm hoàng hôn buông xuống vịnh",
        "Ẩm thực hải sản thượng hạng trên du thuyền",
      ],
      departureDates: ["2026-12-10", "2026-12-18", "2026-12-25"],
    },
  },
  {
    id: "banner-2",
    title: "Phú Quốc Sunset Sanato & Grand World Không Ngủ",
    subtitle:
      "Tận hưởng làn nước ngọc bích bãi Sao, ngắm hoàng hôn rực rỡ từ hồ bơi vô cực resort 5 sao và vé cáp treo Hòn Thơm miễn phí.",
    badge: "THIÊN ĐƯỜNG NGHỈ DƯỠNG",
    badgeIcon: "fa-sun",
    secondaryBadge: "🔥 Giảm 1.000.000đ khi thanh toán VNPAY-QR",
    dealBadge: "Tiết kiệm tới 35%",
    discountNote: "(Tiết kiệm 35%)",
    accentTone: "cyan",
    bgGradient: "from-slate-900 via-sky-950 to-slate-900",
    price: 2690000,
    priceDisplay: "2.690.000 ₫",
    priceLabel: "Giá combo chỉ từ",
    originalPrice: 4150000,
    buttonText: "Săn Deal Hot",
    hotline: "1800 646 888",
    image:
      "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1600&q=85",
    watermarkIcon: "fa-umbrella-beach",
    isActive: true,
    sortOrder: 2,
    tourId: 105,
    tour: {
      id: 105,
      code: "NDPQC401",
      title: "Phú Quốc – Cáp Treo Hòn Thơm – Sunset Sanato & Grand World 4N3Đ",
      location: "Phú Quốc",
      category: "Biển đảo",
      price: 2690000,
      originalPrice: 4150000,
      duration: "4 ngày 3 đêm",
      departure: "TP. Hồ Chí Minh",
      transport: "Máy bay khứ hồi & Xe đưa đón",
      rating: 4.9,
      reviewsCount: 390,
      availableSeats: 18,
      tier: "Cao cấp",
      esg: 86,
      lei: 82,
      image:
        "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80",
      description:
        "Khám phá đảo ngọc Phú Quốc với cáp treo vượt biển Hòn Thơm, lặn ngắm san hô và nghỉ dưỡng resort 5 sao bên bờ biển.",
      highlights: [
        "Cáp treo Hòn Thơm & công viên nước Aquatopia",
        "Nghỉ dưỡng resort 5 sao có hồ bơi vô cực",
        "Check-in Sunset Sanato & Grand World không ngủ",
      ],
      departureDates: ["2026-12-12", "2026-12-20", "2027-01-04"],
    },
  },
  {
    id: "banner-3",
    title: "Tokyo – Phú Sĩ – Kyoto – Mùa Hoa Anh Đào Rực Rỡ",
    subtitle:
      "Trải nghiệm văn hóa xứ sở mặt trời mọc, ngắm sắc hoa anh đào ngập tràn dưới chân núi Phú Sĩ tuyết trắng với dịch vụ hàng không 5 sao.",
    badge: "TOUR QUỐC TẾ CAO CẤP",
    badgeIcon: "fa-torii-gate",
    secondaryBadge: "✈️ Bay cùng Vietnam Airlines / ANA",
    dealBadge: "Bảo hiểm du lịch 1 tỷ VNĐ",
    discountNote: "(Bao trọn visa & bảo hiểm)",
    accentTone: "pink",
    bgGradient: "from-slate-900 via-rose-950 to-slate-900",
    price: 28900000,
    priceDisplay: "28.900.000 ₫",
    priceLabel: "Giá tour chỉ từ",
    originalPrice: 32900000,
    buttonText: "Đặt Tour Ngay",
    hotline: "1800 646 888",
    image:
      "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1600&q=85",
    watermarkIcon: "fa-plane",
    isActive: true,
    sortOrder: 3,
    tourId: 106,
    tour: {
      id: 106,
      code: "JPNTYO608",
      title: "Tokyo – Phú Sĩ – Kyoto: Mùa Hoa Anh Đào Rực Rỡ 6N5Đ",
      location: "Nhật Bản",
      category: "Châu Á",
      price: 28900000,
      originalPrice: 32900000,
      duration: "6 ngày 5 đêm",
      departure: "Hà Nội / TP.HCM",
      transport: "Vietnam Airlines / ANA 5 sao & Shinkansen",
      rating: 4.98,
      reviewsCount: 215,
      availableSeats: 9,
      tier: "Thượng lưu",
      esg: 91,
      lei: 90,
      image:
        "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=80",
      description:
        "Hành trình khám phá Tokyo hiện đại, núi Phú Sĩ hùng vĩ và cố đô Kyoto cổ kính giữa mùa hoa anh đào Nhật Bản.",
      highlights: [
        "Bay thẳng Vietnam Airlines / ANA 5 sao",
        "Bao trọn lệ phí visa & bảo hiểm 1 tỷ VNĐ",
        "Trải nghiệm tàu siêu tốc Shinkansen & tắm Onsen",
        "Thưởng thức bò Kobe & cua tuyết Hokkaido",
      ],
      departureDates: ["2026-12-22", "2027-01-15", "2027-03-20"],
    },
  },
];

function formatCountdown(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, "0")).join(":");
}

function inferTone(banner) {
  if (banner.accentTone && TONE_STYLES[banner.accentTone]) {
    return TONE_STYLES[banner.accentTone];
  }
  const grad = (banner.bgGradient || "").toLowerCase();
  if (grad.includes("sky") || grad.includes("blue") || grad.includes("cyan")) {
    return TONE_STYLES.cyan;
  }
  if (grad.includes("pink") || grad.includes("rose") || grad.includes("purple")) {
    return TONE_STYLES.pink;
  }
  if (grad.includes("emerald") || grad.includes("teal")) {
    return TONE_STYLES.emerald;
  }
  return TONE_STYLES.amber;
}

export default function HeroPromoBanners({ onSelectTour }) {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [tickSeconds, setTickSeconds] = useState(0);

  const progressBarRef = useRef(null);
  const rafRef = useRef(null);
  const startTimeRef = useRef(0);
  const pausedElapsedRef = useRef(0);
  const isPausedRef = useRef(false);
  const touchStartXRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    const fetchBanners = async () => {
      try {
        const res = await fetch("/api/v1/catalog/banners");
        const data = await res.json();
        if (isMounted && data.success && Array.isArray(data.data)) {
          setBanners(data.data);
        } else if (isMounted) {
          setBanners(FALLBACK_BANNERS);
        }
      } catch (err) {
        console.warn("⚠️ [HeroPromoBanners] Dùng fallback banner mặc định:", err.message);
        if (isMounted) {
          setBanners(FALLBACK_BANNERS);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchBanners();
    return () => {
      isMounted = false;
    };
  }, []);

  const activeBanners = useMemo(
    () =>
      banners
        .filter((b) => b.isActive !== false)
        .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999)),
    [banners],
  );

  const totalSlides = activeBanners.length;
  const safeIndex = totalSlides > 0 ? currentIndex % totalSlides : 0;

  // Countdown timer tick (1s) for banners with countdownSeconds
  const hasCountdown = useMemo(
    () => activeBanners.some((b) => Number(b.countdownSeconds) > 0),
    [activeBanners],
  );

  useEffect(() => {
    if (!hasCountdown) return undefined;
    const id = setInterval(() => {
      setTickSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [hasCountdown]);

  const showSlide = useCallback(
    (index) => {
      if (totalSlides <= 0) return;
      const wrapped = ((index % totalSlides) + totalSlides) % totalSlides;
      setCurrentIndex(wrapped);
      pausedElapsedRef.current = 0;
      startTimeRef.current = 0;
      if (progressBarRef.current) {
        progressBarRef.current.style.width = "0%";
      }
    },
    [totalSlides],
  );

  const nextSlide = useCallback(() => {
    showSlide(safeIndex + 1);
  }, [safeIndex, showSlide]);

  const prevSlide = useCallback(() => {
    showSlide(safeIndex - 1);
  }, [safeIndex, showSlide]);

  // Auto-play progress bar animation via requestAnimationFrame
  useEffect(() => {
    if (totalSlides <= 1) {
      if (progressBarRef.current) progressBarRef.current.style.width = "100%";
      return undefined;
    }

    let cancelled = false;
    startTimeRef.current = 0;
    pausedElapsedRef.current = 0;
    if (progressBarRef.current) progressBarRef.current.style.width = "0%";

    const step = (timestamp) => {
      if (cancelled) return;
      if (isPausedRef.current || document.hidden) {
        rafRef.current = requestAnimationFrame(step);
        return;
      }

      if (!startTimeRef.current) {
        startTimeRef.current = timestamp - pausedElapsedRef.current;
      }

      const elapsed = timestamp - startTimeRef.current;
      pausedElapsedRef.current = elapsed;
      const pct = Math.min((elapsed / SLIDE_DURATION_MS) * 100, 100);

      if (progressBarRef.current) {
        progressBarRef.current.style.width = `${pct}%`;
      }

      if (elapsed >= SLIDE_DURATION_MS) {
        nextSlide();
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafRef.current);
    };
  }, [safeIndex, totalSlides, nextSlide]);

  const handleMouseEnter = () => {
    isPausedRef.current = true;
  };

  const handleMouseLeave = () => {
    isPausedRef.current = false;
    startTimeRef.current = 0;
  };

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null || totalSlides <= 1) return;
    const endX = e.changedTouches?.[0]?.clientX;
    if (typeof endX !== "number") return;
    const diff = touchStartXRef.current - endX;
    touchStartXRef.current = null;
    if (Math.abs(diff) > 45) {
      if (diff > 0) nextSlide();
      else prevSlide();
    }
  };

  const handleBannerClick = (banner) => {
    const tourPayload = banner.tour || {
      id: banner.tourId || banner.id,
      code: banner.tourCode || "PROMO-TOUR",
      title: banner.title,
      location: banner.subtitle || "Điểm đến hấp dẫn",
      price: banner.price || 0,
      originalPrice: banner.originalPrice || 0,
      duration: "Trọn gói hấp dẫn",
      departure: "Toàn quốc",
      transport: "Xe & Vé máy bay cao cấp",
      rating: 4.9,
      reviewsCount: 100,
      availableSeats: 10,
      image: banner.image,
      description: banner.subtitle,
      highlights: [
        banner.badge,
        "Dịch vụ chuẩn 4-5 sao",
        "Hướng dẫn viên nhiệt tình",
      ].filter(Boolean),
    };
    if (onSelectTour) {
      onSelectTour(tourPayload);
    }
  };

  if (loading && activeBanners.length === 0) {
    return (
      <section
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-3"
        data-purpose="hero-promotions"
      >
        <div className="rounded-3xl bg-slate-200/80 animate-pulse min-h-[440px] md:min-h-[480px] lg:h-[480px]" />
      </section>
    );
  }

  if (activeBanners.length === 0) return null;

  return (
    <section
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-3"
      data-purpose="hero-promotions"
    >
      <div
        id="hero-slider-container"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative overflow-hidden rounded-3xl shadow-xl min-h-[440px] md:min-h-[480px] lg:h-[480px] group select-none bg-slate-950"
      >
        {/* Slides Wrapper */}
        <div className="relative w-full h-full min-h-[440px] md:min-h-[480px] lg:h-[480px]">
          {activeBanners.map((banner, idx) => {
            const isSlideActive = idx === safeIndex;
            const tone = inferTone(banner);
            const hasNumericPrice = Number(banner.price) > 0;
            const hasDiscount =
              hasNumericPrice && Number(banner.originalPrice) > Number(banner.price);
            const discountPercent = hasDiscount
              ? Math.round((1 - Number(banner.price) / Number(banner.originalPrice)) * 100)
              : 0;

            const remainingCountdown =
              Number(banner.countdownSeconds) > 0
                ? Math.max(0, Number(banner.countdownSeconds) - tickSeconds)
                : 0;

            const secondaryText =
              banner.secondaryBadge ||
              (banner.tour?.tier ? `★ Hạng ${banner.tour.tier} • ${banner.tour.duration || ""}`.trim() : "");

            const rightBadgeText =
              banner.dealBadge ||
              (discountPercent > 0 ? `Tiết kiệm tới ${discountPercent}%` : "");

            return (
              <div
                key={banner.id || idx}
                data-index={idx}
                onClick={() => handleBannerClick(banner)}
                className={`hero-slide absolute inset-0 transition-opacity duration-700 ease-in-out cursor-pointer ${
                  isSlideActive
                    ? "opacity-100 pointer-events-auto z-10"
                    : "opacity-0 pointer-events-none z-0"
                }`}
              >
                {/* Background Image with Ken-burns effect & gradient fallback */}
                <div
                  className={`slide-bg absolute inset-0 w-full h-full overflow-hidden bg-gradient-to-r ${
                    banner.bgGradient || "from-slate-900 via-slate-800 to-slate-900"
                  }`}
                >
                  {banner.image && (
                    <img
                      alt={banner.title}
                      src={banner.image}
                      className={`w-full h-full object-cover ${
                        isSlideActive ? "kenburns-active" : ""
                      }`}
                    />
                  )}
                </div>

                {/* Gradient Overlays */}
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/60 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30" />

                {/* Top Info Elements */}
                <div className="absolute top-5 left-6 sm:left-10 right-6 sm:right-10 flex flex-wrap items-start justify-between gap-3 z-20 pointer-events-none">
                  {/* Top-Left Badges */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    {banner.badge && (
                      <span
                        className={`inline-flex items-center gap-1.5 bg-gradient-to-r ${tone.primaryBadge} font-black text-xs px-3.5 py-1.5 rounded-full shadow-lg tracking-wider uppercase`}
                      >
                        {banner.badgeIcon && (
                          <i className={`fa-solid ${banner.badgeIcon} text-[11px]`} />
                        )}
                        <span>{banner.badge}</span>
                      </span>
                    )}

                    {secondaryText && (
                      <span
                        className={`inline-flex items-center gap-1.5 bg-black/40 backdrop-blur-md border ${tone.secondaryText} text-xs font-bold px-3 py-1.5 rounded-full animate-float`}
                      >
                        {secondaryText}
                      </span>
                    )}
                  </div>

                  {/* Top-Right Elements */}
                  <div className="flex items-center gap-3 ml-auto">
                    {banner.hotline && (
                      <div className="hidden sm:inline-flex items-center gap-2 bg-black/40 backdrop-blur-md border border-white/20 text-white text-xs px-3.5 py-1.5 rounded-full">
                        <i className={`fa-solid fa-phone-volume ${tone.phoneIcon} animate-pulse`} />
                        <span>{banner.hotline} (24/7)</span>
                      </div>
                    )}

                    {remainingCountdown > 0 ? (
                      <div className="inline-flex items-center gap-1.5 bg-red-600/90 backdrop-blur-md text-white font-bold text-xs px-3 py-1.5 rounded-full shadow-md">
                        <i className="fa-regular fa-clock" />
                        <span>Kết thúc sau</span>
                        <span className="font-mono text-yellow-300">
                          {formatCountdown(remainingCountdown)}
                        </span>
                      </div>
                    ) : rightBadgeText ? (
                      <div
                        className={`inline-flex items-center gap-1.5 ${tone.dealBadge} backdrop-blur-md text-white font-bold text-xs px-3 py-1.5 rounded-full shadow-md`}
                      >
                        <i className="fa-solid fa-tags" />
                        <span>{rightBadgeText}</span>
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* Slide Main Content */}
                <div className="relative z-20 h-full flex flex-col justify-end p-6 sm:p-10 lg:p-12 pb-16 max-w-3xl">
                  <h2 className="text-2xl sm:text-4xl lg:text-[42px] font-black text-white leading-tight drop-shadow-md mb-2.5">
                    {banner.title}
                  </h2>

                  {banner.subtitle && (
                    <p className="text-slate-200 text-xs sm:text-sm lg:text-base font-normal leading-relaxed mb-5 max-w-2xl line-clamp-2 sm:line-clamp-none drop-shadow">
                      {banner.subtitle}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-4 sm:gap-6 pt-1">
                    <div className="bg-black/40 backdrop-blur-md border border-white/20 px-4 py-2 rounded-2xl">
                      <span
                        className={`text-[11px] ${tone.priceAccent} uppercase tracking-wider block font-semibold`}
                      >
                        {banner.priceLabel || "Giá trọn gói chỉ từ"}
                      </span>
                      <div className="flex items-baseline gap-2">
                        {hasNumericPrice ? (
                          <span className="text-2xl sm:text-3xl font-extrabold text-white">
                            {Number(banner.price).toLocaleString("vi-VN")}{" "}
                            <span className={`text-sm font-semibold ${tone.priceAccent}`}>₫</span>
                          </span>
                        ) : (
                          <span className="text-2xl sm:text-3xl font-extrabold text-white">
                            {banner.priceDisplay || "Liên hệ"}
                          </span>
                        )}

                        {banner.discountNote ? (
                          <span className="text-xs text-emerald-400 font-semibold">
                            {banner.discountNote}
                          </span>
                        ) : hasDiscount ? (
                          <span className="text-xs text-slate-300 line-through">
                            {Number(banner.originalPrice).toLocaleString("vi-VN")} ₫
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleBannerClick(banner);
                      }}
                      className="glow-btn inline-flex items-center gap-2.5 bg-brand-red hover:bg-brand-redDark text-white font-bold text-sm px-6 py-3.5 rounded-full shadow-xl hover:scale-105 transition-all duration-300 cursor-pointer"
                    >
                      <span>{banner.buttonText || "Khám phá ngay"}</span>
                      <i className="fa-solid fa-arrow-right text-xs" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Navigation Arrows & Indicators (chỉ hiện khi có từ 2 banner trở lên) */}
        {totalSlides > 1 && (
          <>
            <button
              id="slider-prev"
              type="button"
              aria-label="Slide trước"
              onClick={(e) => {
                e.stopPropagation();
                prevSlide();
              }}
              className="absolute left-4 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-black/35 hover:bg-black/70 backdrop-blur-md text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 border border-white/20 hover:scale-110 cursor-pointer"
            >
              <i className="fa-solid fa-chevron-left text-sm" />
            </button>

            <button
              id="slider-next"
              type="button"
              aria-label="Slide tiếp theo"
              onClick={(e) => {
                e.stopPropagation();
                nextSlide();
              }}
              className="absolute right-4 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-black/35 hover:bg-black/70 backdrop-blur-md text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 border border-white/20 hover:scale-110 cursor-pointer"
            >
              <i className="fa-solid fa-chevron-right text-sm" />
            </button>

            {/* Indicators & Slide Counter */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-5 right-6 sm:right-10 z-30 flex items-center gap-2.5 bg-black/40 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/15"
            >
              {activeBanners.map((b, idx) => (
                <button
                  key={b.id || idx}
                  type="button"
                  aria-label={`Đi tới slide ${idx + 1}`}
                  onClick={() => showSlide(idx)}
                  className={`slider-dot h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === safeIndex
                      ? "w-6 bg-brand-red"
                      : "w-2 bg-white/50 hover:bg-white"
                  }`}
                />
              ))}
              <span
                id="slide-counter"
                className="text-[11px] font-mono text-white/90 ml-1 font-bold"
              >
                {String(safeIndex + 1).padStart(2, "0")} /{" "}
                {String(totalSlides).padStart(2, "0")}
              </span>
            </div>

            {/* Slim Auto-play Progress Bar along bottom */}
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20 z-30 overflow-hidden">
              <div
                ref={progressBarRef}
                id="slide-progress"
                className="h-full bg-brand-red w-0"
              />
            </div>
          </>
        )}
      </div>
    </section>
  );
}
