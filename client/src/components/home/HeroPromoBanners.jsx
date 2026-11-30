import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  PhoneCall,
  Tags,
} from "lucide-react";
import { DynamicIcon } from "../layout";

const SLIDE_DURATION_MS = 5000;
const SLIDE_TRANSITION_MS = 700;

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
  if (
    grad.includes("pink") ||
    grad.includes("rose") ||
    grad.includes("purple")
  ) {
    return TONE_STYLES.pink;
  }
  if (grad.includes("emerald") || grad.includes("teal")) {
    return TONE_STYLES.emerald;
  }
  return TONE_STYLES.amber;
}

export default function HeroPromoBanners({ onSelectTour }) {
  const navigate = useNavigate();
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [trackPos, setTrackPos] = useState(1);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [tickSeconds, setTickSeconds] = useState(0);

  const rafRef = useRef(null);
  const startTimeRef = useRef(0);
  const pausedElapsedRef = useRef(0);
  const touchStartXRef = useRef(null);
  const isAnimatingRef = useRef(false);

  useEffect(() => {
    let isMounted = true;
    const fetchBanners = async () => {
      try {
        const res = await fetch("/api/v1/catalog/banners");
        const data = await res.json();
        if (isMounted && data.success && Array.isArray(data.data)) {
          setBanners(data.data);
        } else if (isMounted) {
          setBanners([]);
        }
      } catch (err) {
        console.warn(
          "[HeroPromoBanners] Không tải được banner từ máy chủ:",
          err.message,
        );
        if (isMounted) {
          setBanners([]);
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

  // Build infinite-loop slide list: [lastClone, ...activeBanners, firstClone]
  const trackSlides = useMemo(() => {
    if (totalSlides <= 1) return activeBanners;
    return [
      { ...activeBanners[totalSlides - 1], __cloneKey: "clone-prev" },
      ...activeBanners,
      { ...activeBanners[0], __cloneKey: "clone-next" },
    ];
  }, [activeBanners, totalSlides]);

  // Reset track position safely when banner list length changes
  useEffect(() => {
    setIsTransitioning(false);
    setTrackPos(totalSlides > 1 ? 1 : 0);
    isAnimatingRef.current = false;
    if (totalSlides > 1) {
      const raf = requestAnimationFrame(() => setIsTransitioning(true));
      return () => cancelAnimationFrame(raf);
    }
    return undefined;
  }, [totalSlides]);

  const safeIndex =
    totalSlides <= 1
      ? 0
      : (((trackPos - 1) % totalSlides) + totalSlides) % totalSlides;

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

  const snapToPos = useCallback((targetPos) => {
    setIsTransitioning(false);
    setTrackPos(targetPos);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setIsTransitioning(true);
        isAnimatingRef.current = false;
      });
    });
  }, []);

  const handleTrackTransitionEnd = useCallback(
    (e) => {
      if (
        e &&
        (e.target !== e.currentTarget || e.propertyName !== "transform")
      ) {
        return;
      }
      if (totalSlides <= 1) {
        isAnimatingRef.current = false;
        return;
      }
      if (trackPos >= totalSlides + 1) {
        snapToPos(1);
      } else if (trackPos <= 0) {
        snapToPos(totalSlides);
      } else {
        isAnimatingRef.current = false;
      }
    },
    [totalSlides, trackPos, snapToPos],
  );

  // Fallback timer in case transitionend is skipped (e.g. background tab or reduced motion)
  useEffect(() => {
    if (totalSlides <= 1 || !isTransitioning) return undefined;
    const id = setTimeout(() => {
      if (trackPos >= totalSlides + 1) {
        snapToPos(1);
      } else if (trackPos <= 0) {
        snapToPos(totalSlides);
      } else {
        isAnimatingRef.current = false;
      }
    }, SLIDE_TRANSITION_MS + 80);
    return () => clearTimeout(id);
  }, [totalSlides, trackPos, isTransitioning, snapToPos]);

  const nextSlide = useCallback(() => {
    if (totalSlides <= 1 || isAnimatingRef.current) return;
    isAnimatingRef.current = true;
    pausedElapsedRef.current = 0;
    startTimeRef.current = 0;
    setIsTransitioning(true);
    setTrackPos((prev) => (prev >= totalSlides + 1 ? 1 : prev + 1));
  }, [totalSlides]);

  const prevSlide = useCallback(() => {
    if (totalSlides <= 1 || isAnimatingRef.current) return;
    isAnimatingRef.current = true;
    pausedElapsedRef.current = 0;
    startTimeRef.current = 0;
    setIsTransitioning(true);
    setTrackPos((prev) => (prev <= 0 ? totalSlides : prev - 1));
  }, [totalSlides]);

  // Auto-advance every 5s (pauses only when tab is hidden; hovering keeps running)
  useEffect(() => {
    if (totalSlides <= 1) return undefined;

    let cancelled = false;
    startTimeRef.current = 0;
    pausedElapsedRef.current = 0;

    const handleVisibilityChange = () => {
      startTimeRef.current = 0;
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const step = (timestamp) => {
      if (cancelled) return;
      if (document.hidden) {
        startTimeRef.current = 0;
        rafRef.current = requestAnimationFrame(step);
        return;
      }

      if (!startTimeRef.current) {
        startTimeRef.current = timestamp - pausedElapsedRef.current;
      }

      const elapsed = timestamp - startTimeRef.current;
      pausedElapsedRef.current = elapsed;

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
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [trackPos, totalSlides, nextSlide]);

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
    const targetTourId = banner.tour?.id || banner.tourId;
    if (targetTourId) {
      navigate(`/tours/${encodeURIComponent(targetTourId)}`, {
        state: { previewData: tourPayload },
      });
      return;
    }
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
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative overflow-hidden rounded-3xl shadow-xl min-h-[440px] md:min-h-[480px] lg:h-[480px] group select-none bg-slate-950"
      >
        {/* Slides Track (kéo sang trái mượt mà) */}
        <div
          onTransitionEnd={handleTrackTransitionEnd}
          style={{ transform: `translate3d(-${trackPos * 100}%, 0, 0)` }}
          className={`flex w-full h-full min-h-[440px] md:min-h-[480px] lg:h-[480px] will-change-transform ${
            isTransitioning
              ? "transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              : "transition-none"
          }`}
        >
          {trackSlides.map((banner, idx) => {
            const logicalIdx =
              totalSlides <= 1
                ? 0
                : idx === 0
                  ? totalSlides - 1
                  : idx === totalSlides + 1
                    ? 0
                    : idx - 1;
            const isSlideActive =
              idx === trackPos ||
              (totalSlides > 1 &&
                logicalIdx === safeIndex &&
                !banner.__cloneKey);
            const tone = inferTone(banner);
            const hasNumericPrice = Number(banner.price) > 0;
            const hasDiscount =
              hasNumericPrice &&
              Number(banner.originalPrice) > Number(banner.price);
            const discountPercent = hasDiscount
              ? Math.round(
                  (1 - Number(banner.price) / Number(banner.originalPrice)) *
                    100,
                )
              : 0;

            const remainingCountdown =
              Number(banner.countdownSeconds) > 0
                ? Math.max(0, Number(banner.countdownSeconds) - tickSeconds)
                : 0;

            const secondaryText =
              banner.secondaryBadge ||
              (banner.tour?.tier
                ? `★ Hạng ${banner.tour.tier} • ${banner.tour.duration || ""}`.trim()
                : "");

            const rightBadgeText =
              banner.dealBadge ||
              (discountPercent > 0 ? `Tiết kiệm tới ${discountPercent}%` : "");

            return (
              <div
                key={
                  banner.__cloneKey
                    ? `${banner.id}-${banner.__cloneKey}`
                    : banner.id || idx
                }
                data-index={logicalIdx}
                onClick={() => handleBannerClick(banner)}
                className="hero-slide relative w-full shrink-0 h-full min-h-[440px] md:min-h-[480px] lg:h-[480px] cursor-pointer overflow-hidden"
              >
                {/* Background Image with Ken-burns effect & gradient fallback */}
                <div
                  className={`slide-bg absolute inset-0 w-full h-full overflow-hidden bg-gradient-to-r ${
                    banner.bgGradient ||
                    "from-slate-900 via-slate-800 to-slate-900"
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
                          <DynamicIcon
                            name={banner.badgeIcon}
                            className="w-3.5 h-3.5"
                          />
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
                        <PhoneCall
                          className={`w-3.5 h-3.5 ${tone.phoneIcon} animate-pulse`}
                        />
                        <span>{banner.hotline} (24/7)</span>
                      </div>
                    )}

                    {remainingCountdown > 0 ? (
                      <div className="inline-flex items-center gap-1.5 bg-red-600/90 backdrop-blur-md text-white font-bold text-xs px-3 py-1.5 rounded-full shadow-md">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Kết thúc sau</span>
                        <span className="font-mono text-yellow-300">
                          {formatCountdown(remainingCountdown)}
                        </span>
                      </div>
                    ) : rightBadgeText ? (
                      <div
                        className={`inline-flex items-center gap-1.5 ${tone.dealBadge} backdrop-blur-md text-white font-bold text-xs px-3 py-1.5 rounded-full shadow-md`}
                      >
                        <Tags className="w-3.5 h-3.5" />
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
                            <span
                              className={`text-sm font-semibold ${tone.priceAccent}`}
                            >
                              ₫
                            </span>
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
                            {Number(banner.originalPrice).toLocaleString(
                              "vi-VN",
                            )}{" "}
                            ₫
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
                      <ArrowRight className="w-3.5 h-3.5" />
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
              <ChevronLeft className="w-5 h-5" />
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
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>
    </section>
  );
}
