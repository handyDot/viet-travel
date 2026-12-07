import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Eye, Image as ImageIcon } from "lucide-react";

/**
 * Thẻ hành trình kiểu biên tập: ảnh dọc 4:3 bo góc, nội dung thoáng trên nền
 * giấy bên dưới, giá serif và mũi tên hành động. Giữ nguyên API props cũ để
 * mọi section (tour, flash sale, combo, kết quả tìm kiếm) dùng chung.
 */
export default function LayeredPromoCard({
  className = "",
  image,
  imageAlt,
  detailTo,
  detailState,
  onDetailClick,
  topLeftBadge,
  topRightBadge,
  bottomLeftOverlay,
  quickViewAction,
  title,
  titleHoverClass = "group-hover:text-bamboo-800",
  metaLeft,
  metaRight,
  children,
  priceLabel = "Giá từ",
  priceText,
  originalPriceText,
  priceClass = "text-slate-900",
  ctaLabel = "Xem chi tiết",
}) {
  const cleanLabel = String(priceLabel || "").replace(/:\s*$/, "");

  return (
    <article className={`${className} group relative flex flex-col`}>
      {/* Ảnh */}
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-200">
        {image ? (
          <img
            src={image}
            alt={imageAlt || title || "Du lịch BambooTravel"}
            className="img-zoom h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-400">
            <ImageIcon className="h-7 w-7" />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/10" />

        <Link
          to={detailTo}
          state={detailState}
          onClick={onDetailClick}
          className="absolute inset-0"
          aria-label={title || imageAlt || "Xem chi tiết"}
        />

        {topLeftBadge && <div className="absolute left-3 top-3 z-10">{topLeftBadge}</div>}
        {topRightBadge && <div className="absolute right-3 top-3 z-10">{topRightBadge}</div>}
        {bottomLeftOverlay && <div className="absolute bottom-3 left-3 z-10">{bottomLeftOverlay}</div>}

        {quickViewAction && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              quickViewAction.onClick();
            }}
            className="pointer-events-none absolute bottom-3 right-3 z-10 flex translate-y-1 items-center gap-1.5 rounded-full bg-cream/95 px-3 py-1.5 text-[11px] font-semibold text-slate-900 opacity-0 shadow-sm transition-all duration-200 hover:bg-white group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100"
          >
            <Eye className="h-3.5 w-3.5" />
            {quickViewAction.label || "Xem nhanh"}
          </button>
        )}
      </div>

      {/* Nội dung */}
      <div className="flex flex-1 flex-col pt-4">
        {(metaLeft || metaRight) && (
          <div className="mb-2 flex items-center gap-3 text-[12px] text-slate-500">
            <span className="flex min-w-0 items-center gap-1 truncate">{metaLeft}</span>
            {metaRight && (
              <>
                <span className="h-1 w-1 shrink-0 rounded-full bg-slate-300" />
                <span className="flex shrink-0 items-center gap-1">{metaRight}</span>
              </>
            )}
          </div>
        )}

        <Link to={detailTo} state={detailState} onClick={onDetailClick} className="block">
          <h3
            className={`font-display text-[1.12rem] leading-snug text-slate-900 transition-colors line-clamp-2 min-h-[2.9rem] ${titleHoverClass}`}
          >
            {title}
          </h3>
        </Link>

        {children && <div className="mt-3">{children}</div>}

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-slate-200 pt-3.5 mt-4">
          <div className="min-w-0">
            <span className="block text-[11px] uppercase tracking-[0.12em] text-slate-500">{cleanLabel}</span>
            <span className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
              <span className={`font-display text-xl leading-tight ${priceClass}`}>{priceText}</span>
              {originalPriceText && (
                <span className="text-xs text-slate-400 line-through">{originalPriceText}</span>
              )}
            </span>
          </div>

          <Link
            to={detailTo}
            state={detailState}
            onClick={onDetailClick}
            aria-label={ctaLabel}
            title={ctaLabel}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-300 text-slate-800 transition-colors group-hover:border-bamboo-800 group-hover:bg-bamboo-800 group-hover:text-cream"
          >
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
