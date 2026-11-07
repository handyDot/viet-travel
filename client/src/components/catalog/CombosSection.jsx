import React, { useState } from 'react';

export default function CombosSection({ onSelectTour, onViewMoreCombos }) {
  const [filter, setFilter] = useState('Tất cả');

  const combos = [
    {
      id: 401,
      title: 'Vũng Tàu: Combo 2N1Đ Xe đưa đón + 1 đêm khách sạn Malibu 4*',
      hotel: 'Malibu Vũng Tàu',
      vehicle: 'Xe',
      stars: 5,
      type: 'Xe + Khách sạn',
      price: 1300000,
      image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800',
      duration: '2 ngày 1 đêm',
      location: 'Vũng Tàu'
    },
    {
      id: 402,
      title: 'Vũng Tàu: Combo 2N1Đ Xe đưa đón + 1 đêm khách sạn The Imperial 5*',
      hotel: 'The Imperial Hotel Vung Tau',
      vehicle: 'Xe',
      stars: 5,
      type: 'Xe + Khách sạn',
      price: 2000000,
      image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800',
      duration: '2 ngày 1 đêm',
      location: 'Vũng Tàu'
    },
    {
      id: 403,
      title: 'Hải Phòng: Combo 3N2Đ Nghỉ Dưỡng Giữa "Kiệt Tác Xanh" Flamingo Cát Bà',
      hotel: 'Flamingo Cát Bà',
      vehicle: 'Xe',
      stars: 5,
      type: 'Xe + Khách sạn',
      price: 3650000,
      image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800',
      duration: '3 ngày 2 đêm',
      location: 'Cát Bà'
    },
    {
      id: 404,
      title: 'Singapore: Combo 3N2Đ Vé Máy Bay + Lưu trú khách sạn 3-4 sao trung tâm',
      hotel: 'Khách sạn tương đương 3-4*',
      vehicle: 'Máy bay',
      stars: 4,
      type: 'Máy bay + Khách sạn',
      price: 9790000,
      image: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=800',
      duration: '3 ngày 2 đêm',
      location: 'Singapore'
    }
  ];

  const formatPrice = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const filteredCombos = combos.filter(c => {
    if (filter === 'Tất cả') return true;
    return c.type === filter;
  });

  return (
    <section id="combos" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-purpose="attractive-combos">
      <div className="bg-sky-50/50 border border-sky-100 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Combo hấp dẫn
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Với sự hợp tác giảm giá ưu đãi cùng hệ thống đối tác lớn, chúng tôi tự tin mang đến cho quý khách combo vé máy bay và khách sạn với giá tốt nhất!
            </p>
          </div>
          <button
            type="button"
            onClick={() => onViewMoreCombos && onViewMoreCombos()}
            className="inline-flex items-center gap-2 text-brand-blue hover:text-brand-darkBlue font-bold text-sm bg-white px-4 py-2 rounded-full border border-slate-200 shadow-xs hover:border-brand-blue transition cursor-pointer"
          >
            <span>Xem thêm</span>
            <i className="fa-solid fa-arrow-right text-xs"></i>
          </button>
        </div>

        {/* Combo Filter Buttons */}
        <div className="flex items-center gap-2 mb-6">
          {['Tất cả', 'Máy bay + Khách sạn', 'Xe + Khách sạn'].map((t) => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`px-4 py-1.5 rounded-full text-xs transition ${
                filter === t
                  ? 'font-bold bg-slate-900 text-white'
                  : 'font-semibold bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Combo Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredCombos.map((combo) => (
            <article
              key={combo.id}
              className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm card-hover-shadow flex flex-col justify-between"
            >
              <div>
                <div className="relative h-44">
                  <img
                    alt={combo.title}
                    className="w-full h-full object-cover"
                    src={combo.image}
                    loading="lazy"
                  />
                  <span className="absolute top-2.5 left-2.5 bg-rose-500 text-white text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1 shadow-xs">
                    <i className="fa-solid fa-fire text-amber-300"></i> Hot Deal
                  </span>
                </div>

                <div className="p-4">
                  <h3
                    onClick={() => onSelectTour && onSelectTour(combo)}
                    className="font-bold text-slate-900 text-sm line-clamp-2 hover:text-brand-blue cursor-pointer mb-2"
                  >
                    {combo.title}
                  </h3>

                  {/* Stars */}
                  <div className="flex items-center gap-1 text-amber-400 text-xs mb-2">
                    {[...Array(combo.stars)].map((_, i) => (
                      <i key={i} className="fa-solid fa-star"></i>
                    ))}
                  </div>

                  <div className="text-[11px] text-slate-500 space-y-1">
                    <div>
                      <i className="fa-solid fa-location-dot text-slate-400 mr-1"></i> TP. Hồ Chí Minh • <i className={`fa-solid ${combo.vehicle === 'Máy bay' ? 'fa-plane' : 'fa-bus'} text-slate-400 mr-1`}></i> {combo.vehicle}
                    </div>
                    <div>
                      <i className="fa-solid fa-hotel text-slate-400 mr-1"></i> {combo.hotel}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 pt-3 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div>
                  <span className="text-[10px] text-slate-400 block font-medium">Giá từ:</span>
                  <span className="text-base font-extrabold text-brand-blue">
                    {formatPrice(combo.price)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTour && onSelectTour(combo)}
                  className="bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-bold px-3 py-1.5 rounded-lg transition"
                >
                  Xem chi tiết
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

