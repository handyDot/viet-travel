import React from "react";

/**
 * Logo BambooTravel: ba đốt tre cách điệu trong khung tròn + wordmark serif.
 * tone="dark" dùng trên nền sáng, tone="light" dùng trên nền tối/ảnh.
 */
export function BambooGlyph({ className = "w-9 h-9", tone = "dark" }) {
  const ring = tone === "light" ? "#f6f2ea" : "#2e5339";
  const stalk = tone === "light" ? "#f6f2ea" : "#2e5339";
  const leaf = tone === "light" ? "#e19d81" : "#b04a25";
  return (
    <svg className={className} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="18.5" stroke={ring} strokeWidth="1.5" />
      <path d="M19 9v22" stroke={stalk} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M17 15.5h4M17 23h4" stroke={tone === "light" ? "#1f3627" : "#f6f2ea"} strokeWidth="1.2" strokeLinecap="round" />
      <path d="M21 14c3.5-.6 6.5-2.6 8-5.5-3.6.1-6.6 1.9-8 5.5z" fill={leaf} />
      <path d="M21 21.5c2.8.3 5.4 1.8 6.9 4.2-3.1.3-5.7-1.2-6.9-4.2z" fill={leaf} opacity=".75" />
    </svg>
  );
}

export default function BrandMark({ tone = "dark", compact = false, className = "" }) {
  const text = tone === "light" ? "text-cream" : "text-bamboo-900";
  const sub = tone === "light" ? "text-cream/60" : "text-slate-500";
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BambooGlyph className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" tone={tone} />
      {!compact && (
        <span className="leading-none">
          <span className={`block font-display text-[1.2rem] sm:text-[1.35rem] font-medium tracking-tight ${text}`}>
            Bamboo<span className="italic">Travel</span>
          </span>
          <span className={`mt-1 hidden text-[9.5px] sm:block font-semibold uppercase tracking-eyebrow ${sub}`}>
            Hành trình Việt · Giá trị Việt
          </span>
        </span>
      )}
    </span>
  );
}
