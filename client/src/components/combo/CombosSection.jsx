import React, { useState, useEffect } from "react";
import { Bus, Hotel, MapPin, Plane, Star } from "lucide-react";
import { HorizontalCarousel, CAROUSEL_CARD_CLASS, LayeredPromoCard, SectionHeading } from "../layout";

const FILTERS = ["Tất cả", "Máy bay + Khách sạn", "Xe + Khách sạn"];

const formatPrice = (amount) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount || 0);

export default function CombosSection({ onViewMoreCombos }) {
  const [filter, setFilter] = useState("Tất cả");
  const [combos, setCombos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    fetch("/api/v1/catalog/combos")
      .then((res) => res.json())
      .then((json) => {
        if (isMounted && json.success && Array.isArray(json.data)) setCombos(json.data);
      })
      .catch(() => isMounted && setCombos([]))
      .finally(() => isMounted && setLoading(false));
    return () => {
      isMounted = false;
    };
  }, []);

  const filteredCombos = combos.filter((c) => filter === "Tất cả" || (c.comboType && c.comboType.includes(filter)));

  if (!loading && combos.length === 0) return null;

  return (
    <section id="combos" className="container-page py-20 lg:py-24" data-purpose="attractive-combos">
      <SectionHeading
        index="03"
        eyebrow="Combo vé + phòng"
        title={
          <>
            Gói gọn chuyến đi, <em className="italic text-bamboo-700">nhẹ</em> cả chi phí
          </>
        }
        description="Vé máy bay hoặc xe khứ hồi cùng khách sạn đã chọn sẵn, giá thương lượng trực tiếp với đối tác."
        actionLabel="Xem tất cả combo"
        onAction={() => onViewMoreCombos && onViewMoreCombos()}
      />

      <div className="mb-8 flex flex-wrap gap-2">
        {FILTERS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilter(t)}
            aria-pressed={filter === t}
            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
              filter === t
                ? "border-slate-900 bg-slate-900 text-cream"
                : "border-slate-300 text-slate-700 hover:border-slate-600"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-4">
              <div className="aspect-[4/3] animate-pulse rounded-2xl bg-slate-200" />
              <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-slate-200" />
            </div>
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
                <span className="inline-flex items-center gap-1 rounded-full bg-cream/95 px-2.5 py-1 text-[11px] font-semibold text-slate-800 shadow-sm">
                  <Star className="h-3 w-3 fill-brand-gold text-brand-gold" />
                  {combo.hotelStars || combo.stars || 5} sao
                </span>
              }
              title={combo.title}
              metaLeft={
                <>
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{combo.departure || "TP. Hồ Chí Minh"}</span>
                </>
              }
              metaRight={
                <>
                  {combo.vehicle === "Máy bay" ? (
                    <Plane className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <Bus className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>{combo.vehicle}</span>
                </>
              }
              priceLabel="Combo từ"
              priceText={formatPrice(combo.price)}
            >
              <div className="flex items-center gap-1.5 truncate text-[13px] text-slate-600">
                <Hotel className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate">{combo.hotel}</span>
              </div>
            </LayeredPromoCard>
          ))}
        </HorizontalCarousel>
      )}
    </section>
  );
}
