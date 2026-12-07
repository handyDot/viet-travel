import React, { useRef, useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Shared width classes ensuring 4 full cards fit per row on desktop with peek on mobile. */
export const CAROUSEL_CARD_CLASS =
  "w-[82vw] sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-4.5rem)/4)] shrink-0 snap-start";

/** Horizontal card carousel with smooth prev/next navigation arrows. */
export default function HorizontalCarousel({
  children,
  itemCount = 0,
  className = "",
}) {
  const trackRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateArrows = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    // Delay slightly so newly filtered items finish laying out before measuring scrollWidth
    const raf = requestAnimationFrame(updateArrows);
    const observer = new ResizeObserver(updateArrows);
    observer.observe(el);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [itemCount, updateArrows]);

  const scrollByViewport = (direction) => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(el.clientWidth * 0.78, 280);
    el.scrollBy({
      left: direction * distance,
      behavior: "smooth",
    });
  };

  return (
    <div className={`relative group/carousel ${className}`}>
      {canScrollLeft && (
        <button
          type="button"
          onClick={() => scrollByViewport(-1)}
          aria-label="Cuộn sang trái"
          className="hidden sm:flex absolute left-0 top-[34%] -translate-y-1/2 -translate-x-3 lg:-translate-x-4 z-10 w-10 h-10 rounded-full bg-cream text-slate-800 hover:bg-bamboo-800 hover:text-cream border border-slate-300 shadow-md items-center justify-center transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      )}

      <div
        ref={trackRef}
        onScroll={updateArrows}
        className="flex gap-6 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory py-1"
      >
        {children}
      </div>

      {canScrollRight && (
        <button
          type="button"
          onClick={() => scrollByViewport(1)}
          aria-label="Cuộn sang phải"
          className="hidden sm:flex absolute right-0 top-[34%] -translate-y-1/2 translate-x-3 lg:translate-x-4 z-10 w-10 h-10 rounded-full bg-cream text-slate-800 hover:bg-bamboo-800 hover:text-cream border border-slate-300 shadow-md items-center justify-center transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
