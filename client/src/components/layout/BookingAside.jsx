import React from "react";
import { ArrowRight, PhoneCall, ShieldCheck } from "lucide-react";

/**
 * Thẻ đặt chỗ dính bên phải trang chi tiết (tour, khách sạn, combo).
 * rows: [{ label, value, Icon?, mono?, accent? }]
 */
export default function BookingAside({
  priceLabel,
  priceText,
  priceSuffix,
  originalPriceText,
  savingsText,
  rows = [],
  ctaLabel,
  onCta,
  secondaryAction,
  note = "Xác nhận giữ chỗ tức thì, thanh toán trực tuyến an toàn.",
}) {
  return (
    <aside className="lg:sticky lg:top-32 lg:col-span-5 xl:col-span-4">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
        <div className="p-6 sm:p-7">
          <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500">{priceLabel}</p>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-display text-4xl text-slate-900">{priceText}</span>
            {priceSuffix && <span className="text-sm text-slate-500">{priceSuffix}</span>}
            {originalPriceText && <span className="text-sm text-slate-400 line-through">{originalPriceText}</span>}
          </div>
          {savingsText && <p className="mt-2 text-sm text-terracotta-700">{savingsText}</p>}

          {rows.length > 0 && (
            <dl className="mt-6 divide-y divide-slate-200 border-y border-slate-200 text-sm">
              {rows.map(({ label, value, Icon, mono, accent }) => (
                <div key={label} className="flex items-center justify-between gap-3 py-3">
                  <dt className="flex shrink-0 items-center gap-2 text-slate-500">
                    {Icon && <Icon className="h-4 w-4" />} {label}
                  </dt>
                  <dd
                    className={`min-w-0 truncate text-right ${mono ? "font-mono" : "font-semibold"} ${
                      accent || "text-slate-900"
                    }`}
                  >
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          <button
            type="button"
            onClick={onCta}
            className="group mt-6 flex w-full items-center justify-between rounded-full bg-bamboo-800 py-2 pl-6 pr-2 text-sm font-semibold text-cream transition-colors hover:bg-bamboo-950"
          >
            {ctaLabel}
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-terracotta-600 text-white transition-transform group-hover:translate-x-0.5">
              <ArrowRight className="h-4 w-4" />
            </span>
          </button>
          {secondaryAction}
        </div>

        <div className="space-y-3 border-t border-slate-200 bg-cream/60 px-6 py-5 text-[13px] text-slate-600 sm:px-7">
          <p className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-bamboo-700" />
            {note}
          </p>
          <a href="tel:1800646888" className="flex items-center gap-2.5 hover:text-slate-900">
            <PhoneCall className="h-4 w-4 shrink-0 text-bamboo-700" />
            Cần tư vấn? Gọi <strong className="font-semibold text-slate-900">1800 646 888</strong>
          </a>
        </div>
      </div>
    </aside>
  );
}

/** Thanh đặt chỗ cố định ở đáy màn hình trên di động. */
export function MobileBookBar({ caption, priceText, ctaLabel, onCta }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-cream/95 px-4 py-3 backdrop-blur lg:hidden">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-[11px] text-slate-500">{caption}</p>
          <p className="font-display text-xl text-slate-900">{priceText}</p>
        </div>
        <button type="button" onClick={onCta} className="btn-primary shrink-0 px-6 py-3">
          {ctaLabel}
        </button>
      </div>
    </div>
  );
}
