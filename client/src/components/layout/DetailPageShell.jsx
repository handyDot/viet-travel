import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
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
  const location = useLocation();

  const handleBack = () => {
    if (location.key !== "default") {
      navigate(-1);
    } else {
      navigate(backFallback);
    }
  };

  return (
    <div className="container-page py-6 sm:py-8">
      {/* Breadcrumb & Back */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Điều hướng phân cấp"
          className="flex min-w-0 flex-wrap items-center gap-1.5 text-[13px] text-slate-500"
        >
          <Link to="/" className="inline-flex items-center gap-1 transition-colors hover:text-slate-900">
            <Home className="h-3.5 w-3.5" />
            <span>Trang chủ</span>
          </Link>
          {breadcrumbs.map((bc, idx) => (
            <React.Fragment key={idx}>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-300" />
              {bc.to ? (
                <Link to={bc.to} className="max-w-[180px] truncate transition-colors hover:text-slate-900">
                  {bc.label}
                </Link>
              ) : (
                <span className="max-w-[260px] truncate text-slate-800 sm:max-w-md">{bc.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>

        <button
          type="button"
          onClick={handleBack}
          className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-slate-700 transition-colors hover:text-terracotta-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Quay lại</span>
        </button>
      </div>

      {loading ? (
        <div className="animate-pulse space-y-8">
          <div className="space-y-3">
            <div className="h-3 w-40 rounded bg-slate-200" />
            <div className="h-10 w-3/4 rounded bg-slate-200" />
            <div className="h-10 w-1/2 rounded bg-slate-200" />
          </div>
          <div className="h-[420px] rounded-3xl bg-slate-200" />
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <div className="h-20 rounded-2xl bg-slate-200" />
              <div className="h-40 rounded-2xl bg-slate-200" />
            </div>
            <div className="h-80 rounded-3xl bg-slate-200 lg:col-span-4" />
          </div>
        </div>
      ) : error ? (
        <div className="mx-auto max-w-xl py-16 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-terracotta-600" />
          <h2 className="mt-5 font-display text-3xl text-slate-900">{notFoundTitle}</h2>
          <p className="mt-2 text-sm text-slate-500">{error}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={handleBack} className="btn-ghost">
              Quay lại
            </button>
            <Link to="/" className="btn-primary">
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
