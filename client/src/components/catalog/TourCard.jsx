import React from 'react';
import { MapPin, Clock, Star, Users, ArrowUpRight } from 'lucide-react';

export default function TourCard({ tour, onSelectTour }) {
  const formatPrice = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  return (
    <div className="group bg-white rounded-3xl overflow-hidden border border-slate-100 shadow-md hover:shadow-2xl transition-all duration-300 flex flex-col hover:-translate-y-1">
      {/* Thumbnail */}
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
        <img
          src={tour.image}
          alt={tour.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent opacity-80" />

        {/* Category Badge */}
        <span className="absolute top-4 left-4 px-3 py-1 bg-white/90 backdrop-blur-md text-teal-800 text-xs font-bold rounded-full shadow-sm">
          {tour.category}
        </span>

        {/* Featured ribbon */}
        {tour.featured && (
          <span className="absolute top-4 right-4 px-3 py-1 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-extrabold rounded-full shadow-sm tracking-wide">
            ★ Nổi bật
          </span>
        )}

        {/* Location & Duration on overlay */}
        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white text-xs font-medium">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-teal-300" />
            <span className="font-semibold">{tour.location}</span>
          </div>
          <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur-sm px-2.5 py-1 rounded-full">
            <Clock className="w-3.5 h-3.5 text-teal-300" />
            <span>{tour.duration}</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
        <div>
          {/* Rating */}
          <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-slate-500">
            <div className="flex items-center gap-1 text-amber-500">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span className="text-slate-800 font-bold">{tour.rating}</span>
            </div>
            <span>•</span>
            <span>({tour.reviewsCount} đánh giá)</span>
            <span>•</span>
            <div className="flex items-center gap-1 text-slate-600">
              <Users className="w-3.5 h-3.5 text-teal-600" />
              <span>Còn {tour.availableSeats} chỗ</span>
            </div>
          </div>

          {/* Title */}
          <h3 className="text-lg font-bold text-slate-900 group-hover:text-teal-600 transition-colors line-clamp-2 leading-snug mb-3">
            {tour.title}
          </h3>

          {/* Short description */}
          <p className="text-xs sm:text-sm text-slate-500 line-clamp-2 mb-4 leading-relaxed">
            {tour.description}
          </p>
        </div>

        {/* Footer: Price & CTA */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 line-through block">
              {formatPrice(tour.originalPrice)}
            </span>
            <div className="flex items-baseline gap-1">
              <span className="text-lg sm:text-xl font-extrabold text-teal-600">
                {formatPrice(tour.price)}
              </span>
              <span className="text-xs text-slate-500 font-medium">/khách</span>
            </div>
          </div>

          <button
            onClick={() => onSelectTour(tour)}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-teal-50 hover:bg-teal-600 text-teal-700 hover:text-white font-bold text-xs sm:text-sm rounded-xl transition-all duration-200 group/btn"
          >
            <span>Đặt ngay</span>
            <ArrowUpRight className="w-4 h-4 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
}

