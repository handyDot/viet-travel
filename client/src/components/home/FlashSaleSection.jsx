import React, { useMemo } from 'react';

function formatShortDate(iso) {
  if (!iso || typeof iso !== 'string') return '';
  const parts = iso.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return iso;
}

export default function FlashSaleSection({ onSelectTour, serverTours = [] }) {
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
    return source.slice(0, 4).map((t) => ({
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
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-yellow-300 text-2xl backdrop-blur-sm border border-white/20">
              <i className="fa-solid fa-bolt-lightning"></i>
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
          <a
            href="#tours"
            className="self-start sm:self-center inline-flex items-center gap-2 text-xs font-bold bg-white text-brand-red px-5 py-2.5 rounded-full hover:bg-red-50 transition shadow-md whitespace-nowrap"
          >
            <span>Xem thêm ưu đãi</span>
            <i className="fa-solid fa-arrow-right text-[10px]"></i>
          </a>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {flashDeals.map((deal) => (
            <div
              key={deal.id}
              className="bg-white rounded-2xl overflow-hidden text-slate-800 shadow-md flex flex-col justify-between"
            >
              <div
                onClick={() => onSelectTour && onSelectTour(deal)}
                className="relative h-44 cursor-pointer"
              >
                <img
                  alt={deal.title}
                  className="w-full h-full object-cover"
                  src={deal.image}
                  loading="lazy"
                />
                {deal.discountPct > 0 && (
                  <div className="absolute top-2.5 right-2.5 bg-red-600/90 text-white text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 backdrop-blur-xs">
                    <i className="fa-solid fa-tags text-amber-300"></i>
                    <span>Giảm {deal.discountPct}%</span>
                  </div>
                )}
                <span className="absolute bottom-2 right-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded">
                  Xem nhanh
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-[10px] text-slate-400 font-mono mb-1">{deal.code}</div>
                  <h4
                    onClick={() => onSelectTour && onSelectTour(deal)}
                    className="font-bold text-sm text-slate-900 line-clamp-2 mb-2 hover:text-brand-red cursor-pointer"
                  >
                    {deal.title}
                  </h4>
                  <div className="text-[11px] text-slate-500 space-y-1 mb-3">
                    <div className="flex items-center gap-1.5">
                      <i className="fa-regular fa-calendar text-slate-400"></i> {deal.dateInfo}
                    </div>
                    <div className="flex items-center justify-between">
                      <span><i className="fa-solid fa-location-dot text-slate-400"></i> {deal.departure}</span>
                      <span className="text-brand-red font-bold">Còn {deal.seatsLeft} chỗ</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    {Number(deal.originalPrice) > Number(deal.price) && (
                      <span className="line-through text-[11px] text-slate-400 block">
                        {formatPrice(deal.originalPrice)}
                      </span>
                    )}
                    <span className="text-base font-extrabold text-brand-red">
                      {formatPrice(deal.price)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectTour && onSelectTour(deal)}
                    className="bg-red-50 hover:bg-brand-red hover:text-white text-brand-red text-xs font-bold px-3 py-1.5 rounded-lg transition border border-red-200 cursor-pointer"
                  >
                    Đặt ngay
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
