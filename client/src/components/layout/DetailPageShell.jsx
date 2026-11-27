import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronRight, AlertCircle, Home } from "lucide-react";

export function formatPriceVND(val) {
  return new Intl.NumberFormat("vi-VN").format(Number(val) || 0) + "₫";
}

/**
 * Fetches a single catalog resource by endpoint, with smooth scroll-to-top
 * and optional previewData fallback when navigating from promo cards.
 */
export function useCatalogDetail(endpoint, previewData = null) {
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    let isMounted = true;
    setLoading(true);
    setError("");

    fetch(endpoint)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok || !json.success || !json.data) {
          throw new Error(json.message || "Không tìm thấy thông tin chi tiết");
        }
        if (isMounted) {
          setItem(json.data);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        if (previewData) {
          setItem(previewData);
          setError("");
        } else {
          setItem(null);
          setError(err.message || "Không thể tải dữ liệu chi tiết");
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [endpoint]);

  return { item, loading, error };
}

export default function DetailPageShell({
  loading,
  error,
  breadcrumbs = [],
  backFallback = "/",
  notFoundTitle = "Không tìm thấy nội dung yêu cầu",
  children,
}) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(backFallback);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      {/* Breadcrumb & Back */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <nav
          aria-label="Điều hướng phân cấp"
          className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-slate-500 min-w-0"
        >
          <Link
            to="/"
            className="inline-flex items-center gap-1 hover:text-brand-blue font-medium transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Trang chủ</span>
          </Link>
          {breadcrumbs.map((bc, idx) => (
            <React.Fragment key={idx}>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              {bc.to ? (
                <Link
                  to={bc.to}
                  className="hover:text-brand-blue font-medium transition-colors truncate max-w-[180px]"
                >
                  {bc.label}
                </Link>
              ) : (
                <span className="font-semibold text-slate-800 truncate max-w-[260px] sm:max-w-md">
                  {bc.label}
                </span>
              )}
            </React.Fragment>
          ))}
        </nav>

        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer shrink-0 shadow-xs"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại</span>
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-pulse">
          <div className="lg:col-span-2 space-y-5">
            <div className="h-80 sm:h-96 rounded-3xl bg-slate-200" />
            <div className="h-36 rounded-2xl bg-slate-200" />
            <div className="h-56 rounded-2xl bg-slate-200" />
          </div>
          <div className="h-80 rounded-3xl bg-slate-200" />
        </div>
      ) : error ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 sm:p-14 text-center max-w-xl mx-auto shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 mb-2">
            {notFoundTitle}
          </h2>
          <p className="text-sm text-slate-500 mb-6">{error}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleBack}
              className="px-5 py-2.5 rounded-full border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Quay lại
            </button>
            <Link
              to="/"
              className="px-5 py-2.5 rounded-full bg-brand-blue hover:bg-brand-darkBlue text-white text-sm font-bold shadow-sm transition"
            >
              Về trang chủ
            </Link>
          </div>
        </div>
      ) : (
        children
      )}
    </div>
  );
}
