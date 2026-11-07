import React from 'react';

export default function FlashSaleSection({ onSelectTour }) {
  const flashDeals = [
    {
      id: 301,
      code: 'NNHAN131-004-141126FD-H-NS',
      title: 'Thái Lan: Chiangmai - Chiangrai: Tam giác Vàng - suối khoáng nóng',
      dateInfo: '14/11/2026 • 5N4Đ',
      departure: 'Hà Nội',
      seatsLeft: 3,
      price: 10990000,
      originalPrice: 15990000,
      countdown: '18:16:03',
      image: 'https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=800',
      duration: '5 ngày 4 đêm',
      location: 'Thái Lan'
    },
    {
      id: 302,
      code: 'NNSGN1601-132-081126VJ-H',
      title: 'Siêu sale 🔥 Thái Lan: Bangkok - Pattaya (Làng Nong Nooch, Chợ Nổi)',
      dateInfo: '08/11/2026 • 5N4Đ',
      departure: 'TP. Hồ Chí Minh',
      seatsLeft: 2,
      price: 6990000,
      originalPrice: 7990000,
      countdown: '1 Ngày 03:57:03',
      image: 'https://images.unsplash.com/photo-1528181304800-259b08848526?w=800',
      duration: '5 ngày 4 đêm',
      location: 'Thái Lan'
    },
    {
      id: 303,
      code: 'NNSAN326-043-1711263U-V',
      title: 'Trung Quốc đường bay: Thành Đô - Cửu Trại Câu - Lạc Sơn Đại Phật',
      dateInfo: '17/11/2026 • 6N5Đ',
      departure: 'Hà Nội',
      seatsLeft: 9,
      price: 16990000,
      originalPrice: 17990000,
      countdown: '1 Ngày 10:57:03',
      image: 'https://images.unsplash.com/photo-1548013146-72479768bada?w=800',
      duration: '6 ngày 5 đêm',
      location: 'Trung Quốc'
    },
    {
      id: 304,
      code: 'NNHAN253-052-201126VN-V-MB',
      title: 'Singapore - Malaysia - Công viên Sư Tử Biển - Cao nguyên Genting',
      dateInfo: '20/11/2026 • 5N4Đ',
      departure: 'Hà Nội',
      seatsLeft: 5,
      price: 14990000,
      originalPrice: 15990000,
      countdown: '1 Ngày 12:43:03',
      image: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=800',
      duration: '5 ngày 4 đêm',
      location: 'Singapore'
    }
  ];

  const formatPrice = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  return (
    <section id="flash-sale" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-purpose="flash-sale-deals">
      <div className="rounded-3xl bg-gradient-to-r from-red-600 via-brand-red to-rose-700 p-6 sm:p-8 text-white shadow-xl">
        {/* Flash Sale Header */}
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
                Khám phá thế giới, nghỉ dưỡng cao cấp, trải nghiệm trọn vẹn với mức giá tối ưu nhất trong ngày.
              </p>
            </div>
          </div>
          <a
            href="#flash-sale"
            className="self-start sm:self-center inline-flex items-center gap-2 text-xs font-bold bg-white text-brand-red px-5 py-2.5 rounded-full hover:bg-red-50 transition shadow-md whitespace-nowrap"
          >
            <span>Xem thêm deal</span>
            <i className="fa-solid fa-arrow-right text-[10px]"></i>
          </a>
        </div>

        {/* Flash Sale Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {flashDeals.map((deal) => (
            <div
              key={deal.id}
              className="bg-white rounded-2xl overflow-hidden text-slate-800 shadow-md flex flex-col justify-between"
            >
              <div className="relative h-44">
                <img
                  alt={deal.title}
                  className="w-full h-full object-cover"
                  src={deal.image}
                  loading="lazy"
                />
                {/* Countdown Pill */}
                <div className="absolute top-2.5 right-2.5 bg-black/75 text-white text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 backdrop-blur-xs">
                  <i className="fa-regular fa-clock text-amber-400"></i>
                  <span>{deal.countdown}</span>
                </div>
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
                    <span className="line-through text-[11px] text-slate-400 block">
                      {formatPrice(deal.originalPrice)}
                    </span>
                    <span className="text-base font-extrabold text-brand-red">
                      {formatPrice(deal.price)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectTour && onSelectTour(deal)}
                    className="bg-red-50 hover:bg-brand-red hover:text-white text-brand-red text-xs font-bold px-3 py-1.5 rounded-lg transition border border-red-200"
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

