import React, { useState, useMemo } from "react";
import { ArrowRight, Clock, MapPin } from "lucide-react";
import {
  HorizontalCarousel,
  CAROUSEL_CARD_CLASS,
  LayeredPromoCard,
} from "../layout";
import { TourQuickViewModal } from "../tour";

function formatShortDate(iso) {
  if (!iso || typeof iso !== "string") return "";
  const parts = iso.split("-");
  if (parts.length === 3) return `${parts[2]}/${parts[1]}`;
  return iso;
}

const TIER_PILL_STYLES = {
  "Tiết kiệm": "bg-purple-100 text-purple-800",
  "Giá tốt": "bg-rose-100 text-rose-700",
  "Cao cấp": "bg-amber-100 text-amber-800",
  "Tiêu chuẩn": "bg-sky-100 text-sky-800",
};

export default function AllInclusiveToursSection({
  onSelectTour,
  serverTours = [],
  onViewMoreTours,
}) {
  const [activeTab, setActiveTab] = useState("Tất cả");
  const [activeKeyword, setActiveKeyword] = useState("");
  const [quickViewTour, setQuickViewTour] = useState(null);

  const categories = [
    "Tất cả",
    "Miền Bắc",
    "Miền Trung",
    "Miền Đông Nam Bộ",
    "Miền Tây Nam Bộ",
    "Tây Nguyên",
    "Biển Đảo",
  ];

  const sourceTours = useMemo(() => {
    const activeServer = (serverTours || []).filter(
      (t) => t.isActive !== false,
    );
    return activeServer.map((t) => ({
      ...t,
      tag: t.tier || t.tag || "Tiêu chuẩn",
      esg:
        typeof t.esg === "number"
          ? `ESG: ${t.esg} | LEI: ${t.lei || 80}`
          : t.esg,
      dates: Array.isArray(t.departureDates)
        ? t.departureDates.slice(0, 4).map(formatShortDate)
        : t.dates || [],
    }));
  }, [serverTours]);

  const formatPrice = (amount) =>
    new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount || 0);

  const filteredTours = useMemo(() => {
    return sourceTours.filter((t) => {
      const matchRegion =
        activeTab === "Tất cả" ||
        (t.region && t.region.toLowerCase() === activeTab.toLowerCase());
      const matchKw =
        !activeKeyword ||
        [t.title, t.location, t.destination, t.region]
          .filter(Boolean)
          .some((v) => v.toLowerCase().includes(activeKeyword.toLowerCase()));
      return matchRegion && matchKw;
    });
  }, [sourceTours, activeTab, activeKeyword]);

  if (sourceTours.length === 0) return null;

  return (
    <section
      id="tours"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
      data-purpose="packaged-tours"
    >
      {/* Tiêu đề */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Tour du lịch Việt Nam trọn gói
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Trải nghiệm du lịch chuyên nghiệp, đa dạng hành trình khám phá vẻ
            đẹp Việt Nam từ Bắc vào Nam
          </p>
        </div>
        <button
          type="button"
          onClick={() => onViewMoreTours && onViewMoreTours()}
          className="inline-flex items-center gap-2 text-brand-blue hover:text-brand-darkBlue font-bold text-sm bg-blue-50 px-4 py-2 rounded-full border border-blue-200 hover:border-blue-300 transition cursor-pointer"
        >
          <span>Xem tất cả</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Bộ lọc vùng miền Việt Nam */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-6 border-b border-slate-200">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setActiveTab(cat);
              setActiveKeyword("");
            }}
            className={`px-4 py-1.5 rounded-full text-xs transition whitespace-nowrap cursor-pointer ${
              activeTab === cat && !activeKeyword
                ? "font-bold bg-slate-900 text-white shadow-xs"
                : "font-semibold bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Carousel hiển thị Tour theo phương ngang */}
      {filteredTours.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
          Chưa có tour nào thuộc mục lọc này trong cơ sở dữ liệu.
        </div>
      ) : (
        <HorizontalCarousel itemCount={filteredTours.length}>
          {filteredTours.map((tour) => {
            const tierLabel = tour.tag || "Tiêu chuẩn";
            const tierStyle =
              TIER_PILL_STYLES[tierLabel] || "bg-sky-100 text-sky-800";

            return (
              <LayeredPromoCard
                key={tour.id}
                className={CAROUSEL_CARD_CLASS}
                image={tour.image}
                imageAlt={tour.title}
                detailTo={`/tours/${tour.id}`}
                detailState={{ previewData: tour }}
                topLeftBadge={
                  <span
                    className={`inline-block text-[11px] font-bold px-3 py-1 rounded-full shadow-xs ${tierStyle}`}
                  >
                    {tierLabel}
                  </span>
                }
                bottomLeftOverlay={
                  tour.esg ? (
                    <span className="inline-block bg-emerald-50/95 text-emerald-800 border border-emerald-200 text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow-xs">
                      {tour.esg}
                    </span>
                  ) : null
                }
                quickViewAction={{
                  label: "Xem nhanh",
                  onClick: () => setQuickViewTour(tour),
                }}
                title={tour.title}
                metaLeft={
                  <>
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">
                      {tour.departure || tour.location}
                    </span>
                  </>
                }
                metaRight={
                  <>
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{tour.duration}</span>
                  </>
                }
                priceLabel="Giá từ:"
                priceText={formatPrice(tour.price)}
              >
                {tour.dates?.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    {tour.dates.map((d, i) => (
                      <span
                        key={i}
                        className="text-[11px] font-semibold px-2 py-0.5 rounded border border-rose-300 bg-rose-50/40 text-rose-600 whitespace-nowrap"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                )}
              </LayeredPromoCard>
            );
          })}
        </HorizontalCarousel>
      )}

      <TourQuickViewModal
        tour={quickViewTour}
        isOpen={Boolean(quickViewTour)}
        onClose={() => setQuickViewTour(null)}
        onBookNow={(t) => {
          setQuickViewTour(null);
          onSelectTour && onSelectTour(t);
        }}
      />

      {/* Từ khóa tìm kiếm nổi bật tại Việt Nam */}
      <div className="mt-8 pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2 text-xs">
        <span className="font-bold text-slate-500 uppercase tracking-wider text-[11px]">
          Điểm đến nổi bật:
        </span>
        {[
          "HÀ GIANG",
          "HẠ LONG",
          "SA PA",
          "ĐÀ NẴNG",
          "HỘI AN",
          "ĐÀ LẠT",
          "NHA TRANG",
          "PHÚ QUỐC",
          "MIỀN TÂY",
        ].map((kw) => {
          const isSelected = activeKeyword === kw;
          return (
            <button
              key={kw}
              type="button"
              onClick={() => setActiveKeyword(isSelected ? "" : kw)}
              className={`px-3 py-1 rounded-full transition font-medium cursor-pointer ${
                isSelected
                  ? "bg-brand-blue text-white"
                  : "bg-blue-100/70 text-brand-blue hover:bg-blue-200"
              }`}
            >
              {kw}
            </button>
          );
        })}
      </div>
    </section>
  );
}
