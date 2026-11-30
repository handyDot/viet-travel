import React from 'react';
import { Clock, MapPin, Star } from 'lucide-react';
import { LayeredPromoCard } from '../layout';

export default function TourCard({ tour, onSelectTour }) {
  const formatPrice = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);
  };

  return (
    <LayeredPromoCard
      image={tour.image}
      imageAlt={tour.title}
      detailTo={`/tours/${tour.id}`}
      detailState={{ previewData: tour }}
      onDetailClick={onSelectTour ? () => onSelectTour(tour) : undefined}
      topLeftBadge={
        <span className="inline-block px-3 py-1 bg-sky-100/95 text-sky-800 text-[11px] font-bold rounded-full shadow-xs">
          {tour.category || tour.tier || 'Tiêu chuẩn'}
        </span>
      }
      bottomLeftOverlay={
        tour.rating ? (
          <span className="inline-flex items-center gap-1 bg-emerald-50/95 text-emerald-800 border border-emerald-200 text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow-xs">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            <span>{tour.rating}</span>
          </span>
        ) : null
      }
      title={tour.title}
      metaLeft={
        <>
          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="truncate">{tour.departure || tour.location}</span>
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
      originalPriceText={
        tour.originalPrice && Number(tour.originalPrice) > Number(tour.price)
          ? formatPrice(tour.originalPrice)
          : undefined
      }
    >
      {Array.isArray(tour.departureDates) && tour.departureDates.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {tour.departureDates.slice(0, 4).map((d, i) => (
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
}

