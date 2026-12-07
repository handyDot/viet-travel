import React from "react";
import { Link } from "react-router-dom";
import { Eye, Image as ImageIcon } from "lucide-react";

/**
 * Reusable layered card with full-bleed cover image spanning behind the card,
 * single top-left badge, hover-only quick view action, airy inner card,
 * and corner-docked action pill.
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
      className={`${className} relative bg-slate-200 rounded-2xl overflow-hidden border border-slate-200/80 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col group`}
    >
      {/* Full-bleed background image spanning the entire card */}
      {image ? (
        <img
          src={image}
          alt={imageAlt || title || "Du lịch BambooTravel"}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
      ) : (
        <div className="absolute inset-0 w-full h-full flex items-center justify-center text-slate-400 text-xs bg-slate-100">
          <ImageIcon className="w-7 h-7" />
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/45 via-slate-900/10 to-black/10" />

      {/* Top scenic showcase window */}
      <div className="relative z-10 h-48 sm:h-52 shrink-0">
        <Link
          to={detailTo}
          state={detailState}
          onClick={onDetailClick}
          className="block w-full h-full"
          aria-label={title || imageAlt || "Xem chi tiết"}
        />

        {topLeftBadge && (
          <div className="absolute top-2.5 left-2.5 z-10">{topLeftBadge}</div>
        )}

        {topRightBadge && (
          <div className="absolute top-2.5 right-2.5 z-10">{topRightBadge}</div>
        )}

        {bottomLeftOverlay && (
          <div className="absolute bottom-2.5 left-2.5 z-10">{bottomLeftOverlay}</div>
        )}

        {quickViewAction && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              quickViewAction.onClick();
            }}
            className="absolute bottom-2.5 right-2.5 z-10 bg-slate-900/75 hover:bg-slate-900 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full backdrop-blur-xs flex items-center gap-1.5 shadow-sm cursor-pointer opacity-0 translate-y-1 pointer-events-none group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto focus-visible:opacity-100 focus-visible:pointer-events-auto transition-all duration-200"
          >
            <Eye className="w-3.5 h-3.5 text-amber-300" />
            <span>{quickViewAction.label || "Xem nhanh"}</span>
          </button>
        )}
      </div>

      {/* Inner nested white card in front of background image */}
      <div className="relative z-10 mx-2 mb-2 bg-white/95 backdrop-blur-xs rounded-2xl border border-white/80 shadow-[0_6px_20px_rgba(15,23,42,0.12)] flex-1 flex flex-col justify-between overflow-hidden">
        <div className="p-3 pb-1.5 space-y-1.5">
          <Link
            to={detailTo}
            state={detailState}
            onClick={onDetailClick}
            className="block"
          >
            <h3
              className={`font-bold text-slate-900 text-[13.5px] sm:text-sm line-clamp-2 min-h-[2.4rem] leading-snug transition-colors ${titleHoverClass}`}
            >
              {title}
            </h3>
          </Link>

          {(metaLeft || metaRight) && (
            <div className="flex items-center justify-between text-[11px] text-slate-600 gap-2">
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

        {/* Footer price + corner-docked CTA button */}
        <div className="pt-1.5 flex items-end justify-between gap-2">
          <div className="pl-3 pb-2.5 min-w-0">
            {originalPriceText && (
              <span className="line-through text-[10.5px] text-slate-400 block leading-tight">
                {originalPriceText}
              </span>
            )}
            <span className="text-[10.5px] text-slate-500 block font-medium leading-tight">
              {priceLabel}
            </span>
            <span
              className={`text-[15px] font-extrabold leading-tight block mt-0.5 ${priceClass}`}
            >
              {priceText}
            </span>
          </div>

          <Link
            to={detailTo}
            state={detailState}
            onClick={onDetailClick}
            className={`text-white text-xs font-bold px-4 py-2 rounded-tl-2xl rounded-br-2xl transition shadow-xs whitespace-nowrap shrink-0 ${ctaClass}`}
          >
            {ctaLabel}
          </Link>
        </div>
      </div>
    </article>
  );
}
