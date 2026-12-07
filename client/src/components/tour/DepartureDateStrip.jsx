import React, { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

function formatShortDate(value) {
  if (!value || typeof value !== "string") return "";
  const parts = value.split("-");
  if (parts.length === 3) return `${parts[2]}/${parts[1]}`;
  return value;
}

/**
 * Compact departure date chip row that reveals extra dates via a next-arrow button.
 */
export default function DepartureDateStrip({
  dates = [],
  maxVisible = 3,
  selectedDate = null,
  onSelectDate,
  label,
}) {
  const [startIndex, setStartIndex] = useState(0);

  useEffect(() => {
    setStartIndex(0);
  }, [dates]);

  if (!Array.isArray(dates) || dates.length === 0) return null;

  const hasOverflow = dates.length > maxVisible;
  const visibleDates = dates.slice(startIndex, startIndex + maxVisible);
  const canGoNext = startIndex + maxVisible < dates.length;
  const canGoPrev = startIndex > 0;

  const handleNext = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setStartIndex((prev) => (prev + maxVisible < dates.length ? prev + maxVisible : 0));
  };

  const handlePrev = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setStartIndex((prev) => Math.max(0, prev - maxVisible));
  };

  return (
    <div className="flex items-center gap-1 flex-nowrap overflow-hidden">
      {label && (
        <span className="text-xs text-slate-500 font-medium mr-0.5 shrink-0">{label}</span>
      )}

      {hasOverflow && canGoPrev && (
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Xem ngày trước"
          title="Xem ngày trước"
          className="w-5 h-5 rounded-full border border-slate-200 bg-white text-slate-500 hover:text-slate-800 hover:border-slate-300 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-2.5 h-2.5" />
        </button>
      )}

      {visibleDates.map((dateStr, idx) => {
        const display = formatShortDate(dateStr);
        const isSelected = selectedDate != null && selectedDate === dateStr;
        const baseClasses =
          "text-[10.5px] font-medium px-1.5 py-0.5 rounded border whitespace-nowrap transition-colors";
        const stateClasses = isSelected
          ? "bg-rose-600 text-white border-rose-600"
          : "border-rose-200 bg-rose-50/40 text-rose-600 hover:bg-rose-100/70";

        if (onSelectDate) {
          return (
            <button
              key={`${dateStr}-${idx}`}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onSelectDate(isSelected ? null : dateStr);
              }}
              title={`Lọc tour ngày ${dateStr}`}
              className={`${baseClasses} ${stateClasses} cursor-pointer`}
            >
              {display}
            </button>
          );
        }

        return (
          <span
            key={`${dateStr}-${idx}`}
            className="text-[10.5px] font-medium px-1.5 py-0.5 rounded border border-rose-200 bg-rose-50/40 text-rose-600 whitespace-nowrap"
          >
            {display}
          </span>
        );
      })}

      {hasOverflow && (
        <button
          type="button"
          onClick={handleNext}
          aria-label={canGoNext ? "Xem thêm ngày khởi hành" : "Quay lại ngày đầu"}
          title={canGoNext ? "Xem thêm ngày khởi hành" : "Quay lại ngày đầu"}
          className="w-5 h-5 rounded-full border border-slate-200 bg-white text-slate-500 hover:text-blue-600 hover:border-blue-300 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
        >
          <ArrowRight className="w-2.5 h-2.5" />
        </button>
      )}
    </div>
  );
}
