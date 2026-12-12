import React, { useMemo, useState } from "react";
import { MapPin } from "lucide-react";
import { HorizontalCarousel, CAROUSEL_CARD_CLASS, LayeredPromoCard, SectionHeading } from "../layout";
import { TourQuickViewModal, DepartureDateStrip } from "../tour";

const formatPrice = (amount) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount || 0);

export default function FlashSaleSection({
  onSelectTour,
  serverTours = [],
  onViewMoreTours,
  onViewMoreDeals,
}) {
  const [quickViewTour, setQuickViewTour] = useState(null);

  const flashDeals = useMemo(() => {
    const activeFlashSales = (serverTours || [])
      .filter((t) => t.isActive !== false && Boolean(t.isFlashSale))
      .sort((a, b) => {
        const discA =
          Number(a.originalPrice) > Number(a.price)
            ? 1 - Number(a.price) / Number(a.originalPrice)
            : 0;
        const discB =
          Number(b.originalPrice) > Number(b.price)
            ? 1 - Number(b.price) / Number(b.originalPrice)
            : 0;
        return discB - discA;
      });
    return activeFlashSales.slice(0, 12).map((t) => ({
      ...t,
      seatsLeft: t.availableSeats ?? 10,
      discountPct:
        Number(t.originalPrice) > Number(t.price)
          ? Math.round((1 - Number(t.price) / Number(t.originalPrice)) * 100)
          : 0,
    }));
  }, [serverTours]);

  if (flashDeals.length === 0) return null;

  return (
    <section
      id="flash-sale"
      className="grain relative overflow-hidden bg-bamboo-900 py-20 text-cream lg:py-24"
      data-purpose="flash-sale-deals"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-terracotta-600/20 blur-3xl"
      />
      <div className="container-page relative">
        <SectionHeading
          tone="dark"
          index="02"
          eyebrow="Ưu đãi giờ chót"
          title={
            <>
              Khởi hành sớm, <em className="italic text-terracotta-300">giá tốt</em> hơn
            </>
          }
          description="Số chỗ có hạn cho các chuyến sắp khởi hành. Giá đã gồm vận chuyển, lưu trú và hướng dẫn viên."
          actionLabel="Xem thêm ưu đãi"
          onAction={() =>
            onViewMoreDeals
              ? onViewMoreDeals()
              : onViewMoreTours && onViewMoreTours()
          }
        />

        <div className="[&_article_h3]:text-cream [&_article_.border-t]:border-cream/15 [&_article_.text-slate-500]:text-cream/60 [&_article_.text-slate-400]:text-cream/40 [&_article_.text-slate-700]:text-cream/85 [&_article_.border-slate-300]:border-cream/30 [&_article_.text-slate-800]:text-cream [&_article_a.rounded-full:hover]:bg-cream">
          <HorizontalCarousel itemCount={flashDeals.length}>
            {flashDeals.map((deal) => (
              <LayeredPromoCard
                key={deal.id}
                className={CAROUSEL_CARD_CLASS}
                image={deal.image}
                imageAlt={deal.title}
                detailTo={`/tours/${deal.id}`}
                detailState={{ previewData: deal }}
                topLeftBadge={
                  deal.discountPct > 0 ? (
                    <span className="inline-block rounded-full bg-terracotta-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
                      −{deal.discountPct}%
                    </span>
                  ) : null
                }
                topRightBadge={
                  <span className="inline-block rounded-full bg-cream/95 px-2.5 py-1 text-[11px] font-semibold text-terracotta-700 shadow-sm">
                    Còn {deal.seatsLeft} chỗ
                  </span>
                }
                quickViewAction={{ label: "Xem nhanh", onClick: () => setQuickViewTour(deal) }}
                title={deal.title}
                titleHoverClass="group-hover:text-terracotta-200"
                metaLeft={
                  <>
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{deal.departure}</span>
                  </>
                }
                metaRight={<span>{deal.duration}</span>}
                priceLabel="Giá ưu đãi"
                priceText={formatPrice(deal.price)}
                priceClass="text-terracotta-200"
                originalPriceText={
                  Number(deal.originalPrice) > Number(deal.price) ? formatPrice(deal.originalPrice) : undefined
                }
              >
                {Array.isArray(deal.departureDates) && deal.departureDates.length > 0 && (
                  <DepartureDateStrip dates={deal.departureDates} maxVisible={4} />
                )}
              </LayeredPromoCard>
            ))}
          </HorizontalCarousel>
        </div>
      </div>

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
