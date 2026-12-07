import React from "react";
import { Check } from "lucide-react";

const STEPS = ["Thông tin khách", "Thanh toán", "Hoàn tất"];

/**
 * Thanh tiến trình 3 bước cho luồng đặt chỗ → thanh toán.
 * current: 1 | 2 | 3 (bước đang ở). Bước nhỏ hơn current hiển thị dấu tích.
 */
export default function CheckoutSteps({ current = 1, className = "" }) {
  return (
    <ol className={`flex items-center gap-2 text-sm sm:gap-3 ${className}`} aria-label="Tiến trình đặt chỗ">
      {STEPS.map((label, i) => {
        const step = i + 1;
        const done = step < current;
        const active = step === current;
        return (
          <li key={label} className="flex items-center gap-2 sm:gap-3" aria-current={active ? "step" : undefined}>
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                active
                  ? "bg-bamboo-800 text-cream"
                  : done
                    ? "bg-bamboo-100 text-bamboo-800"
                    : "border border-slate-300 text-slate-400"
              }`}
            >
              {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : step}
            </span>
            <span className={`${active ? "font-medium text-slate-900" : "text-slate-500"} ${active ? "" : "hidden sm:inline"}`}>
              {label}
            </span>
            {step < STEPS.length && <span className="h-px w-6 bg-slate-300 sm:w-10" aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
}
