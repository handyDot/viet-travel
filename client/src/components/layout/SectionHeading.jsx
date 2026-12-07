import React from "react";
import { ArrowRight } from "lucide-react";

/**
 * Tiêu đề section kiểu biên tập: số thứ tự + eyebrow, tiêu đề serif lớn,
 * mô tả ngắn và liên kết "xem tất cả" gạch chân bên phải.
 */
export default function SectionHeading({
  index,
  eyebrow,
  title,
  description,
  actionLabel,
  onAction,
  tone = "light",
  className = "",
}) {
  const dark = tone === "dark";
  return (
    <div className={`mb-8 flex flex-col gap-5 md:mb-10 md:flex-row md:items-end md:justify-between ${className}`}>
      <div className="max-w-2xl">
        {(index || eyebrow) && (
          <p
            className={`mb-3 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-eyebrow ${
              dark ? "text-terracotta-300" : "text-terracotta-600"
            }`}
          >
            {index && <span className="font-display text-sm normal-case tracking-normal">{index}</span>}
            {index && eyebrow && <span className={`h-px w-8 ${dark ? "bg-cream/30" : "bg-slate-300"}`} />}
            {eyebrow}
          </p>
        )}
        <h2
          className={`font-display text-3xl leading-[1.08] sm:text-4xl lg:text-[2.75rem] ${
            dark ? "text-cream" : "text-slate-900"
          }`}
        >
          {title}
        </h2>
        {description && (
          <p className={`mt-3 text-[15px] leading-relaxed ${dark ? "text-cream/70" : "text-slate-600"}`}>
            {description}
          </p>
        )}
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className={`link-underline shrink-0 self-start md:self-end ${
            dark ? "text-cream hover:text-terracotta-300" : "text-slate-900 hover:text-terracotta-600"
          }`}
        >
          {actionLabel}
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
