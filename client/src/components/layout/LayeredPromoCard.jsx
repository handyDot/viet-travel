import React from "react";
import { Link } from "react-router-dom";
import { Eye, Image as ImageIcon } from "lucide-react";

/**
 * Reusable "Card within a Card" shell with a full-bleed cover image,
 * floating overlays above the seam, an inset elevated white inner card,
 * and a bottom-right corner-docked action pill.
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
  titleHoverClass = "hover:text-brand-blue",
  metaLeft,
  metaRight,
  children,
  priceLabel = "Giá từ:",
  priceText,
  originalPriceText,
  priceClass = "text-brand-blue",
  ctaLabel = "Xem chi tiết",
  ctaClass = "bg-brand-blue hover:bg-brand-darkBlue",
}) {
  return (
    <article
      className={`${className} bg-slate-100 rounded-2xl overflow-hidden border border-slate-200/80 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col group`}
    >
      {/* Top full-bleed cover image */}
      <div className="relative h-56 shrink-0 overflow-hidden bg-slate-200">
        <Link
          to={detailTo}
          state={detailState}
          onClick={onDetailClick}
          className="block w-full h-full"
        >
          {image ? (
            <img
              src={image}
              alt={imageAlt || title || "Du lịch VietVoyage"}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
              <ImageIcon className="w-7 h-7" />
            </div>
          )}
        </Link>

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/40 via-transparent to-black/15" />

        {topLeftBadge && (
          <div className="absolute top-3 left-3 z-10">{topLeftBadge}</div>
        )}

        {topRightBadge && (
          <div className="absolute top-2.5 right-2.5 z-10">{topRightBadge}</div>
        )}

        {bottomLeftOverlay && (
          <div className="absolute bottom-10 left-3 z-10">{bottomLeftOverlay}</div>
        )}

        {quickViewAction ? (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              quickViewAction.onClick();
            }}
            className="absolute bottom-10 right-3 z-10 bg-slate-900/80 hover:bg-slate-900 text-white text-[11px] font-semibold px-3 py-1 rounded-full backdrop-blur-xs flex items-center gap-1.5 shadow-sm transition cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-amber-300" />
            <span>{quickViewAction.label || "Xem nhanh"}</span>
          </button>
        ) : (
          <Link
            to={detailTo}
            state={detailState}
            onClick={onDetailClick}
            className="absolute bottom-10 right-3 z-10 bg-slate-900/80 hover:bg-slate-900 text-white text-[11px] font-semibold px-3 py-1 rounded-full backdrop-blur-xs flex items-center gap-1.5 shadow-sm transition"
          >
            <Eye className="w-3.5 h-3.5 text-amber-300" />
            <span>Chi tiết</span>
          </Link>
        )}
      </div>

      {/* Inner nested white card overlapping bottom edge of cover image */}
      <div className="relative z-10 mx-2 mb-2 -mt-8 bg-white rounded-2xl border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.08)] flex-1 flex flex-col justify-between overflow-hidden">
        <div className="p-3.5 pb-2">
          <Link
            to={detailTo}
            state={detailState}
            onClick={onDetailClick}
            className="block mb-2"
          >
            <h3
              className={`font-bold text-slate-900 text-sm line-clamp-2 min-h-[2.5rem] leading-snug transition-colors ${titleHoverClass}`}
            >
              {title}
            </h3>
          </Link>

          {(metaLeft || metaRight) && (
            <div className="flex items-center justify-between text-[11px] text-slate-600 mb-2 gap-2">
              <span className="flex items-center gap-1 truncate min-w-0">
                {metaLeft}
              </span>
              {metaRight && (
                <span className="flex items-center gap-1 shrink-0">
                  {metaRight}
                </span>
              )}
            </div>
          )}

          {children}
        </div>

        {/* Footer price + corner-docked Xem chi tiet button */}
        <div className="pt-2 flex items-end justify-between gap-2">
          <div className="pl-3.5 pb-3 min-w-0">
            {originalPriceText && (
              <span className="line-through text-[11px] text-slate-400 block leading-tight">
                {originalPriceText}
              </span>
            )}
            <span className="text-[11px] text-slate-500 block font-medium leading-tight">
              {priceLabel}
            </span>
            <span
              className={`text-base font-extrabold leading-tight block mt-0.5 ${priceClass}`}
            >
              {priceText}
            </span>
          </div>

          <Link
            to={detailTo}
            state={detailState}
            onClick={onDetailClick}
            className={`text-white text-xs font-bold px-5 py-2.5 rounded-tl-2xl rounded-br-2xl transition shadow-xs whitespace-nowrap shrink-0 ${ctaClass}`}
          >
            {ctaLabel}
          </Link>
        </div>
      </div>
    </article>
  );
}
