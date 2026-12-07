import React, { useState, useEffect } from 'react';
import { ArrowRight, Bus, Flame, Hotel, MapPin, Plane, Star } from 'lucide-react';
import {
  HorizontalCarousel,
  CAROUSEL_CARD_CLASS,
  LayeredPromoCard,
} from '../layout';

export default function CombosSection({ onViewMoreCombos }) {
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

  const filteredCombos = combos.filter((c) => {
    if (filter === 'Tất cả') return true;
    return c.comboType && c.comboType.includes(filter);
  });

  if (!loading && combos.length === 0) return null;

  return (
    <section id="combos" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-purpose="attractive-combos">
      <div className="bg-sky-50/90 border border-sky-200/90 rounded-3xl p-6 sm:p-8 shadow-sm">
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
            <ArrowRight className="w-3.5 h-3.5" />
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
          <HorizontalCarousel itemCount={filteredCombos.length}>
            {filteredCombos.map((combo) => (
              <LayeredPromoCard
                key={combo.id}
                className={CAROUSEL_CARD_CLASS}
                image={combo.image}
                imageAlt={combo.title}
                detailTo={`/combos/${combo.id}`}
                detailState={{ previewData: combo }}
                topLeftBadge={
                  <span className="inline-flex items-center gap-1 bg-rose-100 text-rose-700 text-[11px] font-bold px-3 py-1 rounded-full shadow-xs">
                    <Flame className="w-3 h-3 text-brand-red" />
                    <span>Ưu đãi nổi bật</span>
                  </span>
                }
                bottomLeftOverlay={
                  <span className="inline-flex items-center gap-1 bg-amber-50/95 text-amber-800 border border-amber-200 text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow-xs">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    <span>{combo.hotelStars || combo.stars || 5} sao</span>
                  </span>
                }
                title={combo.title}
                metaLeft={
                  <>
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{combo.departure || 'TP. Hồ Chí Minh'}</span>
                  </>
                }
                metaRight={
                  <>
                    {combo.vehicle === 'Máy bay' ? (
                      <Plane className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    ) : (
                      <Bus className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                    <span>{combo.vehicle}</span>
                  </>
                }
                priceLabel="Giá từ:"
                priceText={formatPrice(combo.price)}
              >
                <div className="flex items-center gap-1.5 text-[11px] text-slate-600 truncate">
                  <Hotel className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{combo.hotel}</span>
                </div>
              </LayeredPromoCard>
            ))}
          </HorizontalCarousel>
        )}
      </div>
    </section>
  );
}
