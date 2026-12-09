import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Compass, Hotel, Luggage, Plane } from "lucide-react";

const SLIDE_DURATION_MS = 5000;

const SERVICE_LINKS = [
  { label: "Tour trọn gói", hint: "Khởi hành hằng tuần", path: "/tours", Icon: Compass },
  { label: "Khách sạn & Resort", hint: "Chọn lọc từng đêm", path: "/hotels", Icon: Hotel },
  { label: "Vé máy bay", hint: "Mọi hãng nội địa", path: "/flights", Icon: Plane },
  { label: "Combo vé + phòng", hint: "Tiết kiệm tới 25%", path: "/combos", Icon: Luggage },
];

const formatVND = (n) => Number(n).toLocaleString("vi-VN");

export default function HeroPromoBanners({ onSelectTour }) {
  const navigate = useNavigate();
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [tabHidden, setTabHidden] = useState(() =>
    typeof document !== "undefined" ? document.hidden : false,
  );
  const touchStartXRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const res = await fetch("/api/v1/catalog/banners");
        const data = await res.json();
        if (isMounted) setBanners(data.success && Array.isArray(data.data) ? data.data : []);
      } catch (err) {
        console.warn("[HeroPromoBanners] Không tải được banner từ máy chủ:", err.message);
        if (isMounted) setBanners([]);
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  const slides = useMemo(
    () =>
      banners
        .filter((b) => b.isActive !== false)
        .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999)),
    [banners],
  );
  const total = slides.length;

  const go = useCallback(
    (delta) => {
      if (total <= 1) return;
      setIndex((i) => (i + delta + total) % total);
    },
    [total],
  );

  // Tự chuyển slide mỗi 5 giây; tạm dừng khi hover hoặc tab bị ẩn.
  useEffect(() => {
    const onVisibilityChange = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  useEffect(() => {
    if (total <= 1 || paused || tabHidden) return undefined;
    const id = setTimeout(() => {
      go(1);
    }, SLIDE_DURATION_MS);
    return () => clearTimeout(id);
  }, [index, total, paused, tabHidden, go]);

  useEffect(() => {
    if (index >= total && total > 0) setIndex(0);
  }, [index, total]);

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
      highlights: [banner.badge, "Dịch vụ chuẩn 4-5 sao", "Hướng dẫn viên nhiệt tình"].filter(Boolean),
    };
    const targetTourId = banner.tour?.id || banner.tourId;
    if (targetTourId) {
      navigate(`/tours/${encodeURIComponent(targetTourId)}`, { state: { previewData: tourPayload } });
      return;
    }
    onSelectTour && onSelectTour(tourPayload);
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches?.[0]?.clientX;
    const diff = touchStartXRef.current - (endX ?? touchStartXRef.current);
    touchStartXRef.current = null;
    if (Math.abs(diff) > 45) go(diff > 0 ? 1 : -1);
  };

  const ServiceStrip = (
    <div className="container-page relative z-10 -mt-px lg:hidden">
      <div className="grid grid-cols-2 divide-slate-200 border-b border-slate-200 bg-cream md:grid-cols-4 md:divide-x">
        {SERVICE_LINKS.map(({ label, hint, path, Icon }) => (
          <button
            key={path}
            type="button"
            onClick={() => navigate(path)}
            className="group flex items-center gap-3.5 px-2 py-5 text-left transition-colors hover:bg-white/60 md:px-6"
          >
            <Icon className="h-5 w-5 shrink-0 text-bamboo-700" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-slate-900">{label}</span>
              <span className="block truncate text-xs text-slate-500">{hint}</span>
            </span>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-terracotta-600" />
          </button>
        ))}
      </div>
    </div>
  );

  if (loading && total === 0) {
    return (
      <section data-purpose="hero-promotions">
        <div className="container-page pt-4">
          <div className="h-[560px] animate-pulse rounded-3xl bg-slate-200 lg:h-[620px]" />
        </div>
        {ServiceStrip}
      </section>
    );
  }

  if (total === 0) return <section data-purpose="hero-promotions">{ServiceStrip}</section>;

  const current = slides[Math.min(index, total - 1)];
  const hasPrice = Number(current.price) > 0;
  const hasDiscount = hasPrice && Number(current.originalPrice) > Number(current.price);

  return (
    <section data-purpose="hero-promotions">
      <div className="container-page pt-4">
        <div
          id="hero-slider-container"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onTouchStart={(e) => (touchStartXRef.current = e.touches?.[0]?.clientX ?? null)}
          onTouchEnd={handleTouchEnd}
          className="group/slider relative h-[560px] select-none overflow-hidden rounded-3xl bg-bamboo-950 lg:h-[620px]"
          aria-roledescription="carousel"
          aria-label="Hành trình nổi bật"
        >
          {/* Ảnh nền crossfade */}
          {slides.map((banner, i) => (
            <div
              key={banner.id || i}
              className={`absolute inset-0 transition-opacity duration-[1200ms] ease-out ${
                i === index ? "opacity-100" : "opacity-0"
              }`}
              aria-hidden={i !== index}
            >
              {banner.image ? (
                <img
                  src={banner.image}
                  alt=""
                  className={`h-full w-full object-cover ${i === index ? "kenburns-active" : ""}`}
                  loading={i === 0 ? "eager" : "lazy"}
                />
              ) : (
                <div className="h-full w-full bg-gradient-to-br from-bamboo-800 to-bamboo-950" />
              )}
            </div>
          ))}

          <div className="absolute inset-0 bg-gradient-to-t from-bamboo-950/95 via-bamboo-950/35 to-bamboo-950/10" />
          <div className="absolute inset-0 bg-gradient-to-r from-bamboo-950/60 via-transparent to-transparent" />

          {/* Nội dung */}
          <div className="relative z-10 flex h-full flex-col justify-end p-6 pb-16 sm:px-16 sm:pt-10 sm:pb-20 lg:px-20 lg:pt-14 lg:pb-20">
            <div key={current.id || index} className="rise-in max-w-3xl">
              <p className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold uppercase tracking-eyebrow text-cream/80">
                {current.badge && <span className="text-terracotta-300">{current.badge}</span>}
                {current.badge && current.secondaryBadge && <span className="h-px w-6 bg-cream/40" />}
                {current.secondaryBadge && <span>{current.secondaryBadge.replace(/^★\s*/, "")}</span>}
              </p>

              <h1 className="font-display text-[2.1rem] leading-[1.04] text-cream sm:text-5xl lg:text-[4.1rem]">
                {current.title}
              </h1>

              {current.subtitle && (
                <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-cream/80 line-clamp-3 sm:text-base">
                  {current.subtitle}
                </p>
              )}

              <div className="mt-8 flex flex-wrap items-end gap-x-8 gap-y-5">
                <div>
                  <span className="block text-[11px] uppercase tracking-eyebrow text-cream/60">
                    {current.priceLabel || "Trọn gói từ"}
                  </span>
                  <span className="mt-1 flex items-baseline gap-3">
                    <span className="font-display text-3xl text-cream sm:text-4xl">
                      {hasPrice ? `${formatVND(current.price)} ₫` : current.priceDisplay || "Liên hệ"}
                    </span>
                    {current.discountNote ? (
                      <span className="text-sm text-bamboo-200">{current.discountNote}</span>
                    ) : hasDiscount ? (
                      <span className="text-sm text-cream/50 line-through">{formatVND(current.originalPrice)} ₫</span>
                    ) : null}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleBannerClick(current)}
                  className="group inline-flex items-center gap-3 rounded-full bg-cream py-2 pl-6 pr-2 text-sm font-semibold text-bamboo-950 transition-colors hover:bg-white"
                >
                  {current.buttonText || "Khám phá hành trình"}
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-terracotta-600 text-white transition-transform group-hover:translate-x-0.5">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Mũi tên hai bên mép + chấm/viên thuốc căn giữa đáy */}
          {total > 1 && (
            <>
              <button
                id="slider-prev"
                type="button"
                onClick={() => go(-1)}
                aria-label="Slide trước"
                className="hidden sm:flex absolute left-4 top-1/2 z-20 h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-cream/25 bg-bamboo-950/35 text-cream backdrop-blur-sm transition-all duration-200 sm:opacity-65 group-hover/slider:opacity-100 focus-visible:opacity-100 hover:border-cream hover:bg-cream hover:text-bamboo-950 cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <button
                id="slider-next"
                type="button"
                onClick={() => go(1)}
                aria-label="Slide tiếp theo"
                className="hidden sm:flex absolute right-4 top-1/2 z-20 h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-cream/25 bg-bamboo-950/35 text-cream backdrop-blur-sm transition-all duration-200 sm:opacity-65 group-hover/slider:opacity-100 focus-visible:opacity-100 hover:border-cream hover:bg-cream hover:text-bamboo-950 cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              <div
                className="absolute inset-x-0 bottom-4 z-20 flex items-center justify-center sm:bottom-5"
                role="tablist"
                aria-label="Chọn slide banner"
              >
                <div className="flex items-center gap-1 rounded-full bg-bamboo-950/30 px-2.5 py-1 backdrop-blur-sm">
                  {slides.map((b, i) => {
                    const isActive = i === index;
                    return (
                      <button
                        key={b.id || i}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setIndex(i)}
                        aria-label={`Chuyển tới slide ${i + 1}`}
                        className="flex items-center justify-center py-1.5 px-1 cursor-pointer focus-visible:outline-none"
                      >
                        <span
                          className={`block h-2 rounded-full transition-all duration-300 ${
                            isActive
                              ? "w-8 bg-cream"
                              : "w-2 bg-cream/45 hover:bg-cream/80"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      {ServiceStrip}
    </section>
  );
}
