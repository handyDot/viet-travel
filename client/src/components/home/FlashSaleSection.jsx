import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Tags, Zap } from 'lucide-react';
import {
  HorizontalCarousel,
  CAROUSEL_CARD_CLASS,
  LayeredPromoCard,
} from '../layout';
import { TourQuickViewModal, DepartureDateStrip } from '../tour';

function formatShortDate(iso) {
  if (!iso || typeof iso !== 'string') return '';
  const parts = iso.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return iso;
}

export default function FlashSaleSection({
  onSelectTour,
  serverTours = [],
  onViewMoreTours,
}) {
  const [quickViewTour, setQuickViewTour] = useState(null);

  const flashDeals = useMemo(() => {
    const active = (serverTours || []).filter((t) => t.isActive !== false);
    const discounted = active
      .filter((t) => Number(t.originalPrice) > Number(t.price))
      .sort((a, b) => {
        const pctA = 1 - Number(a.price) / Number(a.originalPrice);
        const pctB = 1 - Number(b.price) / Number(b.originalPrice);
        return pctB - pctA;
      });
    const source = discounted.length > 0 ? discounted : active;
    return source.slice(0, 12).map((t) => ({
      ...t,
      dateInfo: `${formatShortDate(t.departureDates?.[0]) || 'Khởi hành hàng tuần'} • ${t.duration || 'Trọn gói'}`,
      seatsLeft: t.availableSeats ?? 10,
      discountPct:
        Number(t.originalPrice) > Number(t.price)
          ? Math.round((1 - Number(t.price) / Number(t.originalPrice)) * 100)
          : 0,
    }));
  }, [serverTours]);

  const formatPrice = (amount) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);

  if (flashDeals.length === 0) return null;

  return (
    <section id="flash-sale" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-purpose="flash-sale-deals">
      <div className="rounded-3xl bg-gradient-to-r from-red-600 via-brand-red to-rose-700 p-6 sm:p-8 text-white shadow-xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/20 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-yellow-300 backdrop-blur-sm border border-white/20">
              <Zap className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight flex items-center gap-2">
                Ưu đãi giờ chót
              </h2>
              <p className="text-xs sm:text-sm text-red-100">
                Khám phá vẻ đẹp Việt Nam, nghỉ dưỡng cao cấp, trải nghiệm trọn vẹn với mức giá ưu đãi tốt nhất trong ngày.
              </p>
            </div>
          </div>
          <Link
            to="/tours"
            onClick={() => onViewMoreTours && onViewMoreTours()}
            className="self-start sm:self-center inline-flex items-center gap-2 text-xs font-bold bg-white text-brand-red px-5 py-2.5 rounded-full hover:bg-red-50 transition shadow-md whitespace-nowrap"
          >
            <span>Xem thêm ưu đãi</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Horizontal Carousel */}
        <HorizontalCarousel itemCount={flashDeals.length}>
          {flashDeals.map((deal) => (
            <LayeredPromoCard
              key={deal.id}
              className={`${CAROUSEL_CARD_CLASS} text-slate-800`}
              image={deal.image}
              imageAlt={deal.title}
              detailTo={`/tours/${deal.id}`}
              detailState={{ previewData: deal }}
              topLeftBadge={
                deal.discountPct > 0 ? (
                  <span className="inline-flex items-center gap-1 bg-rose-100/95 text-rose-700 text-[10px] font-semibold px-2.5 py-0.5 rounded-full shadow-xs">
                    <Tags className="w-3 h-3 text-brand-red" />
                    <span>Giảm {deal.discountPct}%</span>
                  </span>
                ) : null
              }
              quickViewAction={{
                label: 'Xem nhanh',
                onClick: () => setQuickViewTour(deal),
              }}
              title={deal.title}
              titleHoverClass="hover:text-brand-red"
              metaLeft={
                <>
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{deal.departure}</span>
                </>
              }
              metaRight={
                <span className="text-brand-red font-bold">
                  Còn {deal.seatsLeft} chỗ
                </span>
              }
              priceLabel="Giá ưu đãi:"
              priceText={formatPrice(deal.price)}
              originalPriceText={
                Number(deal.originalPrice) > Number(deal.price)
                  ? formatPrice(deal.originalPrice)
                  : undefined
              }
              priceClass="text-brand-red"
              ctaClass="bg-brand-red hover:bg-red-700"
            >
              {Array.isArray(deal.departureDates) && deal.departureDates.length > 0 ? (
                <DepartureDateStrip dates={deal.departureDates} maxVisible={4} />
              ) : (
                <div className="flex items-center gap-1.5 text-[11px] text-rose-600 font-medium overflow-x-auto no-scrollbar">
                  <span className="px-2 py-0.5 rounded-md border border-rose-200 bg-rose-50/40 whitespace-nowrap">
                    {deal.dateInfo}
                  </span>
                </div>
              )}
            </LayeredPromoCard>
          ))}
        </HorizontalCarousel>

        <TourQuickViewModal
          tour={quickViewTour}
          isOpen={Boolean(quickViewTour)}
          onClose={() => setQuickViewTour(null)}
          onBookNow={(t) => {
            setQuickViewTour(null);
            onSelectTour && onSelectTour(t);
          }}
        />
      </div>
    </section>
  );
}
