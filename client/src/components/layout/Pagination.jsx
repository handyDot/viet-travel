import React, { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

function getPageNumbers(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  if (left > 2) pages.push("left-ellipsis");
  for (let p = left; p <= right; p += 1) {
    pages.push(p);
  }
  if (right < total - 1) pages.push("right-ellipsis");
  pages.push(total);
  return pages;
}

/**
 * Shared pagination state hook for lists and tables.
 */
export function usePagination(items = [], pageSize = 10, resetDeps = []) {
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);

  useEffect(() => {
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, resetDeps);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const startIndex = (currentPage - 1) * pageSize;

  const pagedItems = useMemo(
    () => items.slice(startIndex, startIndex + pageSize),
    [items, startIndex, pageSize],
  );

  return {
    page: currentPage,
    setPage,
    totalPages,
    startIndex,
    pagedItems,
  };
}

/**
 * Simple editorial pagination bar (`< 1 2 ... N >`).
 */
export function Pagination({
  page,
  totalPages,
  onPageChange,
  scrollTargetRef = null,
  variant = "light",
  className = "",
}) {
  if (totalPages <= 1) return null;

  const isDark = variant === "dark";
  const pageNumbers = getPageNumbers(page, totalPages);

  const navBtnCls = isDark
    ? "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-35"
    : "border-slate-300 bg-white text-slate-600 hover:border-bamboo-700 hover:text-bamboo-800 disabled:opacity-35";
  const idlePageCls = isDark
    ? "text-slate-300 hover:bg-slate-800"
    : "text-slate-600 hover:bg-slate-100";

  const handleSelectPage = (nextPage) => {
    if (nextPage < 1 || nextPage > totalPages || nextPage === page) return;
    onPageChange(nextPage);
    if (scrollTargetRef === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (scrollTargetRef?.current) {
      scrollTargetRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <nav
      aria-label="Phân trang"
      className={`flex items-center justify-center gap-1.5 ${className || "pt-2"}`}
    >
      <button
        type="button"
        onClick={() => handleSelectPage(page - 1)}
        disabled={page <= 1}
        aria-label="Trang trước"
        className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed ${navBtnCls}`}
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      {pageNumbers.map((item) =>
        typeof item === "string" ? (
          <span
            key={item}
            className={`px-1 text-xs select-none ${isDark ? "text-slate-500" : "text-slate-400"}`}
          >
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => handleSelectPage(item)}
            aria-current={item === page ? "page" : undefined}
            className={`min-w-9 h-9 px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              item === page ? "bg-bamboo-800 text-cream" : idlePageCls
            }`}
          >
            {item}
          </button>
        ),
      )}

      <button
        type="button"
        onClick={() => handleSelectPage(page + 1)}
        disabled={page >= totalPages}
        aria-label="Trang sau"
        className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed ${navBtnCls}`}
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </nav>
  );
}

export default Pagination;
