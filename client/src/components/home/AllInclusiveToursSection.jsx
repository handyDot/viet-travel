import React, { useState, useMemo } from "react";
import { Clock, MapPin } from "lucide-react";
import { HorizontalCarousel, CAROUSEL_CARD_CLASS, LayeredPromoCard, SectionHeading } from "../layout";
import { TourQuickViewModal, DepartureDateStrip } from "../tour";

const REGIONS = [
  "Tất cả",
  "Miền Bắc",
  "Miền Trung",
  "Miền Đông Nam Bộ",
  "Miền Tây Nam Bộ",
  "Tây Nguyên",
  "Biển Đảo",
];

const formatPrice = (amount) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount || 0);

export function TierTag({ label }) {
  return (
    <span className="inline-block rounded-full bg-cream/95 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-800 shadow-sm">
      {label}
    </span>
  );
}

export default function AllInclusiveToursSection({ onSelectTour, serverTours = [], onViewMoreTours }) {
  const [activeTab, setActiveTab] = useState("Tất cả");
  const [quickViewTour, setQuickViewTour] = useState(null);

  const sourceTours = useMemo(
    () =>
      (serverTours || [])
        .filter((t) => t.isActive !== false && !t.isFlashSale)
        .map((t) => ({
          ...t,
          tag: t.tier || t.tag || "Tiêu chuẩn",
          dates: Array.isArray(t.departureDates) ? t.departureDates : t.dates || [],
        })),
    [serverTours],
  );

  const filteredTours = useMemo(() => {
    if (activeTab === "Tất cả") return sourceTours;
    return sourceTours.filter((t) => t.region && t.region.toLowerCase() === activeTab.toLowerCase());
  }, [sourceTours, activeTab]);

  if (sourceTours.length === 0) return null;

  return (
    <section id="tours" className="container-page py-20 lg:py-24" data-purpose="packaged-tours">
      <SectionHeading
        index="01"
        eyebrow="Tour trọn gói"
        title={
          <>
            Việt Nam, từ <em className="italic text-bamboo-700">núi rừng</em> tới biển xanh
          </>
        }
        description="Những hành trình được thiết kế kỹ lưỡng, khởi hành đều đặn, có hướng dẫn viên đồng hành suốt chặng."
        actionLabel="Xem tất cả tour"
        onAction={() => onViewMoreTours && onViewMoreTours()}
      />

      <div className="mb-8 flex items-center gap-6 overflow-x-auto no-scrollbar border-b border-slate-200" role="tablist">
        {REGIONS.map((region) => {
          const active = activeTab === region;
          return (
            <button
              key={region}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(region)}
              className={`relative whitespace-nowrap pb-3 text-sm transition-colors ${
                active ? "font-semibold text-slate-900" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              {region}
              <span
                className={`absolute inset-x-0 -bottom-px h-[2px] bg-terracotta-600 transition-transform origin-left ${
                  active ? "scale-x-100" : "scale-x-0"
                }`}
              />
            </button>
          );
        })}
      </div>

      {filteredTours.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-14 text-center">
          <p className="font-display text-xl text-slate-800">Chưa có hành trình cho vùng này</p>
          <p className="mt-1 text-sm text-slate-500">Hãy thử một vùng khác, hoặc xem toàn bộ danh sách tour.</p>
        </div>
      ) : (
        <HorizontalCarousel itemCount={filteredTours.length}>
          {filteredTours.map((tour) => (
            <LayeredPromoCard
              key={tour.id}
              className={CAROUSEL_CARD_CLASS}
              image={tour.image}
              imageAlt={tour.title}
              detailTo={`/tours/${tour.id}`}
              detailState={{ previewData: tour }}
              topLeftBadge={<TierTag label={tour.tag} />}
              quickViewAction={{ label: "Xem nhanh", onClick: () => setQuickViewTour(tour) }}
              title={tour.title}
              metaLeft={
                <>
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{tour.departure || tour.location}</span>
                </>
              }
              metaRight={
                <>
                  <Clock className="h-3.5 w-3.5 shrink-0" />
                  <span>{tour.duration}</span>
                </>
              }
              priceLabel="Trọn gói từ"
              priceText={formatPrice(tour.price)}
            >
              {tour.dates?.length > 0 && <DepartureDateStrip dates={tour.dates} maxVisible={4} />}
            </LayeredPromoCard>
          ))}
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
    </section>
  );
}
