import React, { useState, useEffect } from 'react';

export default function CombosSection({ onSelectTour, onViewMoreCombos }) {
  const [filter, setFilter] = useState('Tất cả');
  const [combos, setCombos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    fetch('/api/v1/catalog/combos')
      .then((res) => res.json())
      .then((json) => {
        if (isMounted && json.success && Array.isArray(json.data)) {
          setCombos(json.data);
        }
      })
      .catch(() => {
        if (isMounted) setCombos([]);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const formatPrice = (amount) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);

  const filteredCombos = combos
    .filter((c) => {
      if (filter === 'Tất cả') return true;
      return c.comboType && c.comboType.includes(filter);
    })
    .slice(0, 4);

  if (!loading && combos.length === 0) return null;

  return (
    <section id="combos" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-purpose="attractive-combos">
      <div className="bg-sky-50/50 border border-sky-100 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Combo hấp dẫn
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Với sự hợp tác giảm giá ưu đãi cùng hệ thống đối tác lớn tại Việt Nam, chúng tôi tự tin mang đến cho quý khách combo vé máy bay và khách sạn với giá tốt nhất!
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
              type="button"
              onClick={() => setFilter(t)}
              className={`px-4 py-1.5 rounded-full text-xs transition cursor-pointer ${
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
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-72 rounded-2xl bg-slate-200/70 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredCombos.map((combo) => (
              <article
                key={combo.id}
                className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm card-hover-shadow flex flex-col justify-between"
              >
                <div>
                  <div
                    onClick={() => onSelectTour && onSelectTour(combo)}
                    className="relative h-44 cursor-pointer"
                  >
                    <img
                      alt={combo.title}
                      className="w-full h-full object-cover"
                      src={combo.image}
                      loading="lazy"
                    />
                    <span className="absolute top-2.5 left-2.5 bg-rose-500 text-white text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1 shadow-xs">
                      <i className="fa-solid fa-fire text-amber-300"></i> Ưu đãi nổi bật
                    </span>
                  </div>

                  <div className="p-4">
                    <h3
                      onClick={() => onSelectTour && onSelectTour(combo)}
                      className="font-bold text-slate-900 text-sm line-clamp-2 hover:text-brand-blue cursor-pointer mb-2"
                    >
                      {combo.title}
                    </h3>

                    <div className="flex items-center gap-1 text-amber-400 text-xs mb-2">
                      {[...Array(combo.hotelStars || combo.stars || 5)].map((_, i) => (
                        <i key={i} className="fa-solid fa-star"></i>
                      ))}
                    </div>

                    <div className="text-[11px] text-slate-500 space-y-1">
                      <div>
                        <i className="fa-solid fa-location-dot text-slate-400 mr-1"></i> {combo.departure || 'TP. Hồ Chí Minh'} •{' '}
                        <i className={`fa-solid ${combo.vehicle === 'Máy bay' ? 'fa-plane' : 'fa-bus'} text-slate-400 mr-1`}></i> {combo.vehicle}
                      </div>
                      <div>
                        <i className="fa-solid fa-hotel text-slate-400 mr-1"></i> {combo.hotel}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">Giá từ:</span>
                    <span className="text-base font-extrabold text-brand-blue">
                      {formatPrice(combo.price)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectTour && onSelectTour(combo)}
                    className="bg-brand-blue hover:bg-brand-darkBlue text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition cursor-pointer"
                  >
                    Đặt ngay
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
