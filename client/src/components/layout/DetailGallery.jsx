import React from "react";
import { Image as ImageIcon, Images } from "lucide-react";

/**
 * Bộ ảnh trang chi tiết: ảnh chính lớn + tối đa 2 ảnh phụ bên phải (desktop),
 * dải ảnh nhỏ bên dưới (mobile). Dùng chung cho tour, khách sạn, combo.
 */
export default function DetailGallery({ images = [], selected, onSelect, alt = "", badges = null }) {
  const current = selected || images[0] || "";
  const sideImages = images.filter((img) => img !== current).slice(0, 2);
  const hasSide = sideImages.length > 0;

  return (
    <>
      <div className={`grid gap-3 lg:h-[520px] ${hasSide ? "lg:grid-cols-3 lg:grid-rows-2" : ""}`}>
        <div
          className={`relative aspect-[16/10] overflow-hidden rounded-3xl bg-slate-200 lg:aspect-auto ${
            hasSide ? "lg:col-span-2 lg:row-span-2" : ""
          }`}
        >
          {current ? (
            <img src={current} alt={alt} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-slate-400">
              <ImageIcon className="h-10 w-10" />
            </div>
          )}
          {badges && <div className="absolute left-4 top-4 flex flex-wrap gap-2">{badges}</div>}
          {images.length > 1 && (
            <span className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-brand-ink/80 px-3 py-1.5 text-xs text-cream backdrop-blur">
              <Images className="h-3.5 w-3.5" />
              {Math.max(images.indexOf(current), 0) + 1} / {images.length}
            </span>
          )}
        </div>

        {sideImages.map((img, idx) => (
          <button
            key={img}
            type="button"
            onClick={() => onSelect && onSelect(img)}
            className={`group relative hidden overflow-hidden rounded-3xl bg-slate-200 lg:block ${
              sideImages.length === 1 ? "lg:row-span-2" : ""
            }`}
            aria-label={`Xem ảnh ${idx + 2}`}
          >
            <img src={img} alt="" className="img-zoom h-full w-full object-cover" />
            <span className="absolute inset-0 bg-brand-ink/0 transition-colors group-hover:bg-brand-ink/15" />
          </button>
        ))}
      </div>

      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar lg:hidden">
          {images.map((img, idx) => (
            <button
              key={img}
              type="button"
              onClick={() => onSelect && onSelect(img)}
              className={`h-14 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                current === img ? "border-bamboo-700" : "border-transparent opacity-70"
              }`}
              aria-label={`Xem ảnh ${idx + 1}`}
            >
              <img src={img} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </>
  );
}

/** Ô thông số nhỏ dùng trong hàng "facts" của trang chi tiết. */
export function DetailFact({ Icon, label, value, accent }) {
  return (
    <div className="min-w-0 py-1">
      <dt className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-slate-500">
        {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
        {label}
      </dt>
      <dd className={`mt-1.5 truncate font-display text-lg ${accent || "text-slate-900"}`}>{value}</dd>
    </div>
  );
}

export const FACT_ROW_CLASS =
  "grid grid-cols-2 gap-x-6 gap-y-5 border-y border-slate-200 py-6 sm:grid-cols-4 sm:divide-x sm:divide-slate-200 [&>div]:sm:pl-6 [&>div:first-child]:sm:pl-0";
