import React, { useState, useEffect } from 'react';

const FALLBACK_BANNERS = [
  {
    id: "banner-1",
    title: "Hà Nội - Ahmedabad",
    subtitle: "Hành trình huyền bí & di sản thế giới",
    badge: "Khám phá cung đường vàng",
    badgeIcon: "fa-plane-departure",
    bgGradient: "from-amber-700 via-amber-600 to-yellow-600",
    price: 22990000,
    priceDisplay: "22.99 triệu",
    originalPrice: 26990000,
    buttonText: "Khám phá tour",
    hotline: "1800 646 888",
    image: "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=800&q=80",
    watermarkIcon: "fa-plane",
    isActive: true,
    sortOrder: 1,
    tourId: 101,
    tour: {
      id: 101,
      code: "NDSGN846",
      title: "Hà Nội - Ahmedabad: Hành trình huyền bí & Di sản thế giới",
      location: "Ấn Độ",
      category: "Châu Á",
      price: 22990000,
      originalPrice: 26990000,
      duration: "5 ngày 4 đêm",
      departure: "Hà Nội",
      transport: "Máy bay khứ hồi thẳng & Xe du lịch 5 sao",
      rating: 4.9,
      reviewsCount: 86,
      availableSeats: 6,
      tier: "Cao cấp",
      esg: 85,
      lei: 88,
      image: "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=800&q=80",
      images: [
        "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=800&q=80"
      ],
      description: "Khám phá cung đường vàng Ấn Độ với đền đài nguy nga, thành phố di sản thế giới Ahmedabad và trải nghiệm văn hoá độc đáo.",
      highlights: [
        "Vé máy bay khứ hồi thẳng",
        "Khách sạn 4-5 sao trung tâm",
        "Tham quan di sản UNESCO",
        "Bảo hiểm du lịch quốc tế 1 tỷ đồng"
      ],
      departureDates: ["2026-12-15", "2026-12-28", "2027-01-10"]
    }
  },
  {
    id: "banner-2",
    title: "Mùa Đông Cổ Tích Nước Nga",
    subtitle: "Matxcơva - Saint Petersburg lộng lẫy",
    badge: "Miễn Visa Đến 30 Ngày",
    badgeIcon: "fa-passport",
    bgGradient: "from-sky-800 via-blue-700 to-cyan-700",
    price: 68990000,
    priceDisplay: "68.99 triệu",
    originalPrice: 75000000,
    buttonText: "Khám phá tour",
    hotline: "1800 646 888",
    image: "https://images.unsplash.com/photo-1513622470522-26c3c8a854bc?auto=format&fit=crop&w=800&q=80",
    watermarkIcon: "fa-snowflake",
    isActive: true,
    sortOrder: 2,
    tourId: 102,
    tour: {
      id: 102,
      code: "EURRU920",
      title: "Mùa Đông Cổ Tích Nước Nga: Matxcơva - Saint Petersburg",
      location: "Nga",
      category: "Châu Âu",
      price: 68990000,
      originalPrice: 75000000,
      duration: "8 ngày 7 đêm",
      departure: "Hà Nội / TP.HCM",
      transport: "Hàng không quốc tế & Tàu cao tốc Sapsan",
      rating: 5.0,
      reviewsCount: 112,
      availableSeats: 4,
      tier: "Thượng lưu",
      esg: 89,
      lei: 91,
      image: "https://images.unsplash.com/photo-1513622470522-26c3c8a854bc?auto=format&fit=crop&w=800&q=80",
      images: [
        "https://images.unsplash.com/photo-1513622470522-26c3c8a854bc?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1547448415-e9f5b28e570d?auto=format&fit=crop&w=800&q=80"
      ],
      description: "Hành trình cổ tích tuyết trắng qua Quảng Trường Đỏ, Điện Kremlin và Cung điện Mùa Đông Hermitage lộng lẫy.",
      highlights: [
        "Miễn visa du lịch",
        "Thưởng thức vũ kịch Ba-lê Hoàng Gia",
        "Khách sạn trung tâm 5 sao",
        "Trải nghiệm tàu cao tốc Sapsan"
      ],
      departureDates: ["2026-12-20", "2027-01-05", "2027-01-20"]
    }
  }
];

export default function HeroPromoBanners({ onSelectTour }) {
  const [banners, setBanners] = useState(FALLBACK_BANNERS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchBanners = async () => {
      try {
        const res = await fetch('/api/v1/catalog/banners');
        const data = await res.json();
        if (isMounted && data.success && Array.isArray(data.data) && data.data.length > 0) {
          setBanners(data.data);
        }
      } catch (err) {
        console.warn('⚠️ [HeroPromoBanners] Dùng fallback banner mặc định:', err.message);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchBanners();
    return () => {
      isMounted = false;
    };
  }, []);

  const activeBanners = banners.filter((b) => b.isActive !== false);
  if (activeBanners.length === 0) return null;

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
      highlights: [banner.badge, "Dịch vụ chuẩn 4-5 sao", "Hướng dẫn viên nhiệt tình"]
    };
    if (onSelectTour) {
      onSelectTour(tourPayload);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4" data-purpose="hero-promotions">
      <div
        className={`grid gap-4 lg:gap-6 ${
          activeBanners.length === 1
            ? "grid-cols-1"
            : activeBanners.length === 2
            ? "grid-cols-1 md:grid-cols-2"
            : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
        }`}
      >
        {activeBanners.map((banner) => (
          <div
            key={banner.id}
            onClick={() => handleBannerClick(banner)}
            className={`relative overflow-hidden rounded-3xl bg-gradient-to-r ${
              banner.bgGradient || "from-amber-700 via-amber-600 to-yellow-600"
            } text-white shadow-md group cursor-pointer min-h-[210px] sm:min-h-[230px] flex flex-col justify-between p-6 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1`}
          >
            {/* Ảnh mờ nền tinh tế */}
            {banner.image && (
              <img
                src={banner.image}
                alt={banner.title}
                className="absolute inset-0 w-full h-full object-cover mix-blend-overlay opacity-30 group-hover:scale-105 group-hover:opacity-40 transition-all duration-700 pointer-events-none"
              />
            )}

            {/* Watermark Icon chìm góc phải */}
            <div className="absolute -right-8 -bottom-10 opacity-20 pointer-events-none transform group-hover:scale-110 group-hover:rotate-6 transition-transform duration-500">
              <i className={`fa-solid ${banner.watermarkIcon || "fa-plane"} text-[170px]`}></i>
            </div>

            {/* Khối Header Banner */}
            <div className="relative z-10">
              {banner.badge && (
                <div className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur-md border border-white/30 text-white font-bold px-3 py-1 rounded-full text-xs uppercase tracking-wider mb-2.5 shadow-xs">
                  <i className={`fa-solid ${banner.badgeIcon || "fa-tag"} text-xs text-amber-300`}></i>
                  <span>{banner.badge}</span>
                </div>
              )}
              <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight drop-shadow-sm leading-tight group-hover:text-amber-200 transition-colors">
                {banner.title}
              </h2>
              {banner.subtitle && (
                <p className="text-xs sm:text-sm text-white/90 font-medium mt-1 line-clamp-2">
                  {banner.subtitle}
                </p>
              )}
            </div>

            {/* Khối Footer Banner */}
            <div className="relative z-10 flex items-end justify-between mt-4">
              <div>
                <div className="text-[11px] text-white/80 uppercase font-semibold">
                  Giá trọn gói chỉ từ
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-amber-300">
                  {banner.priceDisplay || (banner.price ? `${banner.price.toLocaleString("vi-VN")}₫` : "Liên hệ")}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="bg-white hover:bg-slate-100 text-slate-900 text-xs font-bold px-4 py-2.5 rounded-full shadow-md flex items-center gap-1.5 group-hover:px-5 group-hover:bg-amber-400 transition-all">
                  <span>{banner.buttonText || "Khám phá tour"}</span>
                  <i className="fa-solid fa-arrow-right text-[10px]"></i>
                </span>
              </div>
            </div>

            {/* Hotline góc trên phải */}
            {banner.hotline && (
              <div className="absolute top-3.5 right-4 text-[11px] text-white/90 font-medium flex items-center gap-1 bg-black/20 backdrop-blur-xs px-2.5 py-1 rounded-full border border-white/10 z-10">
                <i className="fa-solid fa-phone-volume text-xs text-amber-300"></i>
                <span>{banner.hotline}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
