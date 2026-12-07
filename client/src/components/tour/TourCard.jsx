import React from 'react';
import { Clock, MapPin } from 'lucide-react';
import { LayeredPromoCard } from '../layout';
import DepartureDateStrip from './DepartureDateStrip';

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
        <span className="inline-block px-2.5 py-0.5 bg-sky-100/95 text-sky-800 text-[10px] font-semibold rounded-full shadow-xs">
          {tour.category || tour.tier || 'Tiêu chuẩn'}
        </span>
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
      <DepartureDateStrip dates={tour.departureDates} maxVisible={4} />
    </LayeredPromoCard>
  );
}

