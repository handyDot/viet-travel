import React, { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  MapPin,
  CalendarCheck,
  Star,
  Sparkles,
  Compass,
  Building2,
  ArrowRight,
  Clock,
} from "lucide-react";
import {
  DetailPageShell,
  useCatalogDetail,
  formatPriceVND,
} from "../components/layout";

export default function DestinationDetailPage({
  onOpenAiItinerary,
  onBookTour,
  onBookHotel,
}) {
  const { id } = useParams();
  const location = useLocation();

  const { item: destination, loading, error } = useCatalogDetail(
    `/api/v1/catalog/destinations/${encodeURIComponent(id)}`,
    location.state?.previewData || null,
  );

  const [relatedHotels, setRelatedHotels] = useState([]);
  const [relatedTours, setRelatedTours] = useState([]);
  const [loadingRelated, setLoadingRelated] = useState(false);

  useEffect(() => {
    if (!destination) return;
    const keyword = destination.name || destination.province || "";
    if (!keyword) return;

    let isMounted = true;
    setLoadingRelated(true);

    Promise.all([
      fetch(`/api/v1/catalog/hotels?destination=${encodeURIComponent(keyword)}`).then(
        (r) => r.json(),
      ),
      fetch(`/api/v1/catalog/tours?destination=${encodeURIComponent(keyword)}`).then(
        (r) => r.json(),
      ),
    ])
      .then(([hotelsRes, toursRes]) => {
        if (!isMounted) return;
        setRelatedHotels(
          hotelsRes?.success && Array.isArray(hotelsRes.data)
            ? hotelsRes.data
            : [],
        );
        setRelatedTours(
          toursRes?.success && Array.isArray(toursRes.data) ? toursRes.data : [],
        );
      })
      .catch(() => {
        if (!isMounted) return;
        setRelatedHotels([]);
        setRelatedTours([]);
      })
      .finally(() => {
        if (isMounted) setLoadingRelated(false);
      });

    return () => {
      isMounted = false;
    };
  }, [destination]);

  return (
    <DetailPageShell
      loading={loading}
      error={error}
      backFallback="/"
      notFoundTitle="Không tìm thấy điểm đến"
      breadcrumbs={[
        { label: "Điểm đến Việt Nam", to: "/" },
        { label: destination?.name || `Điểm đến #${id}` },
      ]}
    >
      {destination && (
        <div className="space-y-8">
          {/* Hero thông tin điểm đến */}
          <div className="bg-white rounded-3xl overflow-hidden border border-slate-200/80 shadow-sm grid grid-cols-1 lg:grid-cols-5">
            <div className="lg:col-span-3 relative min-h-[280px] sm:min-h-[360px] bg-slate-900">
              {destination.imageUrl ? (
                <img
                  src={destination.imageUrl}
                  alt={destination.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400">
                  <Compass className="w-12 h-12 opacity-40" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
              <div className="absolute top-4 left-4 flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-white/95 text-slate-900 text-xs font-extrabold">
                  {destination.region || "Việt Nam"}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-black inline-flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-slate-950" />
                  <span>{destination.rating || 4.9}</span>
                </span>
              </div>
              <div className="absolute bottom-5 left-5 right-5 text-white">
                <div className="text-xs font-semibold text-white/90 flex items-center gap-1 mb-1">
                  <MapPin className="w-3.5 h-3.5 text-rose-400" />
                  <span>{destination.province}</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black leading-tight">
                  {destination.name}
                </h1>
              </div>
            </div>

            <div className="lg:col-span-2 p-6 sm:p-7 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <p className="text-sm text-slate-600 leading-relaxed">
                  {destination.description ||
                    `Khám phá vẻ đẹp văn hóa, ẩm thực và danh thắng nổi bật tại ${destination.name}.`}
                </p>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-50 rounded-2xl p-3 border border-slate-100">
                    <span className="text-slate-400 block mb-1">
                      Mùa đẹp nhất
                    </span>
                    <span className="font-bold text-slate-800 inline-flex items-center gap-1">
                      <CalendarCheck className="w-3.5 h-3.5 text-brand-blue" />
                      {destination.bestSeason || "Quanh năm"}
                    </span>
                  </div>
                  <div className="bg-slate-50 rounded-2xl p-3 border border-slate-100">
                    <span className="text-slate-400 block mb-1">
                      Chi phí dự kiến
                    </span>
                    <span className="font-black text-rose-600">
                      {formatPriceVND(destination.estimatedCost || 3000000)}
                    </span>
                  </div>
                </div>

                {Array.isArray(destination.popularAttractions) &&
                  destination.popularAttractions.length > 0 && (
                    <div>
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">
                        Điểm tham quan tiêu biểu
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {destination.popularAttractions.map((att, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
                          >
                            {att}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
              </div>

              {onOpenAiItinerary && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenAiItinerary(destination.province || destination.name)
                  }
                  className="w-full py-3.5 px-5 rounded-2xl bg-brand-blue hover:bg-brand-darkBlue text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>Sinh lịch trình AI cho {destination.name}</span>
                </button>
              )}
            </div>
          </div>

          {/* Khách sạn & Resort tại điểm đến */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-brand-blue" />
                <span>Khách sạn & Resort tại {destination.name}</span>
              </h2>
              <Link
                to="/hotels"
                className="text-xs font-bold text-brand-blue hover:underline inline-flex items-center gap-1"
              >
                <span>Xem tất cả khách sạn</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {loadingRelated ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 animate-pulse">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-64 rounded-2xl bg-slate-200" />
                ))}
              </div>
            ) : relatedHotels.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                Hiện chưa có cơ sở lưu trú riêng được gắn cho {destination.name}.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {relatedHotels.map((hotel) => (
                  <div
                    key={hotel.id}
                    className="bg-white rounded-2xl overflow-hidden border border-slate-200/80 shadow-xs hover:shadow-lg transition flex flex-col justify-between"
                  >
                    <Link
                      to={`/hotels/${hotel.id}`}
                      state={{ previewData: hotel }}
                      className="block group"
                    >
                      <div className="relative h-44 bg-slate-100 overflow-hidden">
                        <img
                          src={hotel.image || hotel.images?.[0]}
                          alt={hotel.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-xs font-bold">
                          ★ {hotel.stars || 4}
                        </span>
                      </div>
                      <div className="p-4">
                        <h3 className="font-bold text-slate-900 text-base line-clamp-1 group-hover:text-brand-blue transition-colors">
                          {hotel.name}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1 line-clamp-1">
                          {hotel.address || hotel.city}
                        </p>
                      </div>
                    </Link>

                    <div className="px-4 pb-4 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] text-slate-400 block">
                          Giá từ / đêm
                        </span>
                        <span className="font-extrabold text-brand-blue text-sm">
                          {formatPriceVND(hotel.pricePerNight)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onBookHotel &&
                          onBookHotel({
                            id: hotel.id,
                            title: `Kỳ nghỉ dưỡng tại ${hotel.name}`,
                            location: hotel.city,
                            duration: "2 ngày 1 đêm",
                            price: hotel.pricePerNight,
                            rating: hotel.stars,
                            availableSeats: hotel.availableRooms || 10,
                            image: hotel.image || hotel.images?.[0],
                            transport: "Tự túc phương tiện",
                          })
                        }
                        className="px-3.5 py-2 rounded-xl bg-brand-blue hover:bg-brand-darkBlue text-white text-xs font-bold cursor-pointer"
                      >
                        Đặt phòng
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Tour du lịch tại điểm đến */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                <Compass className="w-5 h-5 text-rose-500" />
                <span>Tour du lịch đến {destination.name}</span>
              </h2>
              <Link
                to="/tours"
                className="text-xs font-bold text-brand-blue hover:underline inline-flex items-center gap-1"
              >
                <span>Xem tất cả tour</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {loadingRelated ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 animate-pulse">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-64 rounded-2xl bg-slate-200" />
                ))}
              </div>
            ) : relatedTours.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                Hiện chưa có tour khởi hành riêng tới {destination.name}. Bạn có thể dùng AI để tạo lịch trình tự túc ở trên.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {relatedTours.map((tour) => (
                  <div
                    key={tour.id}
                    className="bg-white rounded-2xl overflow-hidden border border-slate-200/80 shadow-xs hover:shadow-lg transition flex flex-col justify-between"
                  >
                    <Link
                      to={`/tours/${tour.id}`}
                      state={{ previewData: tour }}
                      className="block group"
                    >
                      <div className="relative h-44 bg-slate-100 overflow-hidden">
                        <img
                          src={tour.image}
                          alt={tour.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        {tour.tier && (
                          <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-brand-blue text-white text-[11px] font-bold">
                            {tour.tier}
                          </span>
                        )}
                      </div>
                      <div className="p-4">
                        <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{tour.duration}</span>
                          <span>•</span>
                          <span>Từ {tour.departure}</span>
                        </div>
                        <h3 className="font-bold text-slate-900 text-sm line-clamp-2 group-hover:text-brand-blue transition-colors">
                          {tour.title}
                        </h3>
                      </div>
                    </Link>

                    <div className="px-4 pb-4 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] text-slate-400 block">
                          Giá từ
                        </span>
                        <span className="font-extrabold text-brand-blue text-sm">
                          {formatPriceVND(tour.price)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onBookTour && onBookTour(tour)}
                        className="px-3.5 py-2 rounded-xl bg-brand-blue hover:bg-brand-darkBlue text-white text-xs font-bold cursor-pointer"
                      >
                        Đặt tour
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </DetailPageShell>
  );
}
