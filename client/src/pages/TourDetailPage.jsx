import React, { useEffect, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import {
  MapPin,
  Clock,
  Bus,
  Plane,
  Users,
  Star,
  CalendarCheck,
  Check,
  Sparkles,
  ShieldCheck,
  Award,
} from "lucide-react";
import {
  DetailPageShell,
  useCatalogDetail,
  formatPriceVND,
} from "../components/layout";

function formatShortDate(iso) {
  if (!iso || typeof iso !== "string") return "";
  const parts = iso.split("-");
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return iso;
}

export default function TourDetailPage({ onBookTour, onOpenAiItinerary }) {
  const { id } = useParams();
  const location = useLocation();
  const { item: tour, loading, error } = useCatalogDetail(
    `/api/v1/catalog/tours/${encodeURIComponent(id)}`,
    location.state?.previewData || null,
  );

  const [selectedImage, setSelectedImage] = useState("");
  const [selectedDate, setSelectedDate] = useState("");

  useEffect(() => {
    if (!tour) return;
    const gallery = Array.isArray(tour.images) && tour.images.length > 0
      ? tour.images
      : [tour.image].filter(Boolean);
    setSelectedImage(gallery[0] || "");
    setSelectedDate(
      Array.isArray(tour.departureDates) && tour.departureDates.length > 0
        ? tour.departureDates[0]
        : "",
    );
  }, [tour]);

  const galleryImages = tour
    ? Array.from(
        new Set(
          [
            tour.image,
            ...(Array.isArray(tour.images) ? tour.images : []),
          ].filter(Boolean),
        ),
      )
    : [];

  const hasDiscount =
    tour &&
    Number(tour.originalPrice) > 0 &&
    Number(tour.originalPrice) > Number(tour.price);
  const discountPct = hasDiscount
    ? Math.round((1 - Number(tour.price) / Number(tour.originalPrice)) * 100)
    : 0;

  return (
    <DetailPageShell
      loading={loading}
      error={error}
      backFallback="/tours"
      notFoundTitle="Không tìm thấy tour du lịch"
      breadcrumbs={[
        { label: "Tour du lịch", to: "/tours" },
        { label: tour?.title || `Tour #${id}` },
      ]}
    >
      {tour && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 items-start">
          {/* Cột trái: Ảnh, thuộc tính, lịch khởi hành, mô tả */}
          <div className="lg:col-span-2 space-y-6">
            {/* Gallery ảnh */}
            <div className="bg-white rounded-3xl overflow-hidden border border-slate-200/80 shadow-sm">
              <div className="relative aspect-[16/9] bg-slate-900 overflow-hidden">
                {selectedImage ? (
                  <img
                    src={selectedImage}
                    alt={tour.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                    Chưa có hình ảnh tour
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />

                <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2">
                  {tour.tier && (
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-blue text-white shadow-sm">
                      {tour.tier}
                    </span>
                  )}
                  {tour.category && (
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/95 text-slate-800 shadow-sm">
                      {tour.category}
                    </span>
                  )}
                  {(tour.esg || tour.lei) && (
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-600 text-white shadow-sm">
                      ESG {tour.esg || 85} • LEI {tour.lei || 80}
                    </span>
                  )}
                </div>

                {discountPct > 0 && (
                  <div className="absolute top-4 right-4 px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-extrabold shadow-md">
                    Giảm {discountPct}%
                  </div>
                )}

                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-300 mb-1">
                    <span className="inline-flex items-center gap-1">
                      <Award className="w-3.5 h-3.5" />
                      Mã tour: {tour.code || `TOUR-${tour.id}`}
                    </span>
                    {tour.region && (
                      <span className="text-white/80">• {tour.region}</span>
                    )}
                  </div>
                  <h1 className="text-xl sm:text-3xl font-black leading-snug drop-shadow-md">
                    {tour.title}
                  </h1>
                </div>
              </div>

              {galleryImages.length > 1 && (
                <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center gap-2.5 overflow-x-auto">
                  {galleryImages.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedImage(imgUrl)}
                      className={`w-20 h-14 rounded-xl overflow-hidden border-2 transition cursor-pointer shrink-0 ${
                        selectedImage === imgUrl
                          ? "border-brand-blue shadow-sm"
                          : "border-transparent opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${tour.title} ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Thông số tóm tắt */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                <div className="text-xs text-slate-400 font-medium flex items-center gap-1.5 mb-1">
                  <Clock className="w-3.5 h-3.5 text-brand-blue" />
                  <span>Thời lượng</span>
                </div>
                <div className="font-bold text-slate-900 text-sm">
                  {tour.duration || "3 ngày 2 đêm"}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                <div className="text-xs text-slate-400 font-medium flex items-center gap-1.5 mb-1">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" />
                  <span>Khởi hành</span>
                </div>
                <div className="font-bold text-slate-900 text-sm">
                  {tour.departure || "TP. Hồ Chí Minh"}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                <div className="text-xs text-slate-400 font-medium flex items-center gap-1.5 mb-1">
                  {String(tour.transport || "").toLowerCase().includes("bay") ? (
                    <Plane className="w-3.5 h-3.5 text-sky-600" />
                  ) : (
                    <Bus className="w-3.5 h-3.5 text-emerald-600" />
                  )}
                  <span>Phương tiện</span>
                </div>
                <div className="font-bold text-slate-900 text-sm">
                  {tour.transport || "Xe du lịch"}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                <div className="text-xs text-slate-400 font-medium flex items-center gap-1.5 mb-1">
                  <Users className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Số chỗ nhận</span>
                </div>
                <div className="font-bold text-emerald-700 text-sm">
                  Còn {tour.availableSeats ?? 15} chỗ
                </div>
              </div>
            </div>

            {/* Mô tả & Trải nghiệm nổi bật */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 space-y-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2 text-sm text-slate-700">
                  <MapPin className="w-4 h-4 text-brand-blue" />
                  <span>
                    Điểm đến:{" "}
                    <strong className="text-slate-900">
                      {tour.destination || tour.location || "Việt Nam"}
                    </strong>
                  </span>
                </div>
                <div className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-600 bg-amber-50 px-3 py-1 rounded-full">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span>{tour.rating || 4.9}</span>
                  <span className="text-xs text-slate-500 font-medium">
                    ({tour.reviewsCount || 120}+ đánh giá)
                  </span>
                </div>
              </div>

              <div>
                <h2 className="text-base font-extrabold text-slate-900 mb-2">
                  Giới thiệu hành trình
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {tour.description ||
                    "Hành trình khám phá những danh thắng nổi tiếng Việt Nam với lịch trình tối ưu, dịch vụ chuẩn mực và trải nghiệm văn hóa, ẩm thực bản địa đặc sắc."}
                </p>
              </div>

              {Array.isArray(tour.highlights) && tour.highlights.length > 0 && (
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 mb-3">
                    Điểm nhấn & Dịch vụ bao gồm
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {tour.highlights.map((h, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-2.5 bg-slate-50 rounded-xl p-3 border border-slate-100 text-xs sm:text-sm text-slate-700"
                      >
                        <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{h}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {Array.isArray(tour.departureDates) &&
                tour.departureDates.length > 0 && (
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 mb-3 flex items-center gap-2">
                      <CalendarCheck className="w-4 h-4 text-rose-500" />
                      <span>Chọn ngày khởi hành dự kiến</span>
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      {tour.departureDates.map((d) => {
                        const active = selectedDate === d;
                        return (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setSelectedDate(d)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                              active
                                ? "bg-brand-blue text-white border-brand-blue shadow-xs"
                                : "bg-white text-slate-700 border-slate-200 hover:border-brand-blue"
                            }`}
                          >
                            {formatShortDate(d)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
            </div>
          </div>

          {/* Cột phải: Thẻ đặt tour cố định */}
          <aside className="lg:sticky lg:top-24 bg-white rounded-3xl border border-slate-200 shadow-lg p-6 space-y-5">
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Giá trọn gói / khách
              </span>
              {hasDiscount && (
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-sm text-slate-400 line-through">
                    {formatPriceVND(tour.originalPrice)}
                  </span>
                  <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">
                    -{discountPct}%
                  </span>
                </div>
              )}
              <div className="text-3xl font-black text-brand-blue mt-1">
                {formatPriceVND(tour.price)}
              </div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 space-y-2.5 text-xs text-slate-600 border border-slate-100">
              <div className="flex justify-between gap-2">
                <span>Mã chương trình:</span>
                <span className="font-mono font-bold text-slate-900">
                  {tour.code || `TOUR-${tour.id}`}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Khởi hành từ:</span>
                <span className="font-semibold text-slate-900">
                  {tour.departure || "TP. Hồ Chí Minh"}
                </span>
              </div>
              {selectedDate && (
                <div className="flex justify-between gap-2">
                  <span>Ngày dự kiến:</span>
                  <span className="font-bold text-brand-blue">
                    {formatShortDate(selectedDate)}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span>Chỗ còn nhận:</span>
                <span className="font-bold text-emerald-700">
                  {tour.availableSeats ?? 15} chỗ
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() =>
                  onBookTour &&
                  onBookTour({
                    ...tour,
                    selectedDepartureDate: selectedDate || undefined,
                  })
                }
                className="w-full py-3.5 px-5 rounded-2xl bg-brand-red hover:bg-brand-redDark text-white font-bold text-sm shadow-lg shadow-rose-500/25 transition cursor-pointer"
              >
                Đặt tour ngay
              </button>

              {onOpenAiItinerary && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenAiItinerary(tour.destination || tour.location || "")
                  }
                  className="w-full py-3 px-4 rounded-2xl bg-blue-50 hover:bg-blue-100 text-brand-blue font-bold text-xs border border-blue-200 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Gợi ý thêm lịch trình AI</span>
                </button>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-start gap-2 text-[11px] text-slate-500 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Xác nhận giữ chỗ tức thì, hỗ trợ thanh toán VietQR Napas an toàn 24/7.
              </span>
            </div>
          </aside>
        </div>
      )}
    </DetailPageShell>
  );
}
