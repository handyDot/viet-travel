import React, { useState, useMemo, useRef, useEffect } from "react";
import { ChevronDown, Clock, MapPin, Check } from "lucide-react";
import { HorizontalCarousel, CAROUSEL_CARD_CLASS, LayeredPromoCard, SectionHeading } from "../layout";
import { TourQuickViewModal, DepartureDateStrip } from "../tour";
import {
  DEFAULT_VN_REGIONS,
  mergeTourRegions,
  normalizeSearchText,
} from "../../utils/catalogSearchUtils";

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
  const [showMoreRegions, setShowMoreRegions] = useState(false);
  const [quickViewTour, setQuickViewTour] = useState(null);
  const moreMenuRef = useRef(null);

  useEffect(() => {
    if (!showMoreRegions) return undefined;
    const onOutside = (e) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target)) {
        setShowMoreRegions(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === "Escape") setShowMoreRegions(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, [showMoreRegions]);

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

  const allMergedRegions = useMemo(
    () => mergeTourRegions(sourceTours, DEFAULT_VN_REGIONS),
    [sourceTours],
  );
  const primaryTabs = useMemo(
    () => ["Tất cả", ...allMergedRegions.slice(0, DEFAULT_VN_REGIONS.length)],
    [allMergedRegions],
  );
  const extraRegions = useMemo(
    () => allMergedRegions.slice(DEFAULT_VN_REGIONS.length),
    [allMergedRegions],
  );
  const activeExtraRegion = useMemo(() => {
    const activeKey = normalizeSearchText(activeTab);
    return extraRegions.find((r) => normalizeSearchText(r) === activeKey) || null;
  }, [extraRegions, activeTab]);

  const filteredTours = useMemo(() => {
    if (activeTab === "Tất cả") return sourceTours;
    const tabKey = normalizeSearchText(activeTab);
    return sourceTours.filter(
      (t) => t.region && normalizeSearchText(t.region) === tabKey,
    );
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

      <div
        ref={moreMenuRef}
        className="relative mb-8 flex items-center gap-6 border-b border-slate-200"
      >
        <div
          className="flex min-w-0 items-center gap-6 overflow-x-auto no-scrollbar"
          role="tablist"
        >
          {primaryTabs.map((region) => {
            const active = normalizeSearchText(activeTab) === normalizeSearchText(region);
            return (
              <button
                key={region}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(region);
                  setShowMoreRegions(false);
                }}
                className={`relative flex items-center whitespace-nowrap pb-3 text-sm leading-5 transition-colors cursor-pointer ${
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

        {extraRegions.length > 0 && (
          <div className="relative flex shrink-0">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={showMoreRegions}
              onClick={() => setShowMoreRegions((v) => !v)}
              className={`relative flex items-center gap-1 whitespace-nowrap pb-3 text-sm leading-5 transition-colors cursor-pointer ${
                activeExtraRegion
                  ? "font-semibold text-slate-900"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <span>{activeExtraRegion || "Khác"}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  showMoreRegions ? "rotate-180" : ""
                }`}
              />
              <span
                className={`absolute inset-x-0 -bottom-px h-[2px] bg-terracotta-600 transition-transform origin-left ${
                  activeExtraRegion ? "scale-x-100" : "scale-x-0"
                }`}
              />
            </button>

            {showMoreRegions && (
              <div
                role="menu"
                className="absolute right-0 md:left-0 md:right-auto top-full mt-2 min-w-[190px] max-h-64 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl z-30"
              >
                {extraRegions.map((region) => {
                  const selected =
                    normalizeSearchText(activeTab) === normalizeSearchText(region);
                  return (
                    <button
                      key={region}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setActiveTab(region);
                        setShowMoreRegions(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        selected
                          ? "bg-cream font-semibold text-slate-900"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      }`}
                    >
                      <span className="truncate">{region}</span>
                      {selected && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-terracotta-600" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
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
