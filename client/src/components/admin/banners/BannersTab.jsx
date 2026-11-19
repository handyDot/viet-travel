import React, { useState } from "react";
import { Plus, RotateCcw, Eye, Edit3, Trash2, PhoneCall } from "lucide-react";
import TourQuickViewModal from "../../tour/TourQuickViewModal";
import BannerFormModal from "./BannerFormModal";
import {
  createEmptyBannerForm,
  normalizeBannerForEdit,
} from "./bannerPresets";

export default function BannersTab({
  banners,
  setBanners,
  askConfirm,
  hasConfirmOpen,
  showBannerToast,
}) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBannerId, setEditingBannerId] = useState(null);
  const [initialFormBanner, setInitialFormBanner] = useState(null);
  const [previewTour, setPreviewTour] = useState(null);

  const handleOpenCreateBanner = () => {
    setEditingBannerId(null);
    setInitialFormBanner(createEmptyBannerForm(banners.length + 1));
    setIsFormOpen(true);
  };

  const handleOpenEditBanner = (banner) => {
    setEditingBannerId(banner.id);
    setInitialFormBanner(normalizeBannerForEdit(banner));
    setIsFormOpen(true);
  };

  const handleToggleBannerActive = async (banner) => {
    try {
      const res = await fetch(`/api/v1/catalog/banners/${banner.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !banner.isActive }),
      });
      const data = await res.json();
      if (data.success) {
        setBanners((prev) =>
          prev.map((b) =>
            b.id === banner.id ? { ...b, isActive: !banner.isActive } : b,
          ),
        );
        showBannerToast(
          `✅ Đã ${!banner.isActive ? "bật hiển thị" : "tắt hiển thị"} banner "${banner.title}"`,
        );
      }
    } catch (err) {
      showBannerToast(`❌ Lỗi cập nhật: ${err.message}`);
    }
  };

  const handleDeleteBanner = (banner) => {
    askConfirm({
      title: "Xóa banner này?",
      message: `Banner "${banner.title}" sẽ bị gỡ khỏi trang chủ và không thể khôi phục.`,
      confirmLabel: "Xóa banner",
      danger: true,
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/v1/catalog/banners/${banner.id}`, {
            method: "DELETE",
          });
          const data = await res.json();
          if (data.success) {
            setBanners((prev) => prev.filter((b) => b.id !== banner.id));
            showBannerToast("Đã xóa banner");
          } else {
            throw new Error(data.message || "Không xóa được");
          }
        } catch (err) {
          showBannerToast(`❌ Không xóa được banner: ${err.message}`);
        }
      },
    });
  };

  const handleResetBanners = () => {
    askConfirm({
      title: "Khôi phục bộ banner mẫu?",
      message:
        "Toàn bộ banner hiện tại sẽ được thay bằng bộ mẫu ban đầu. Các thay đổi đã lưu sẽ mất.",
      confirmLabel: "Khôi phục",
      danger: true,
      onConfirm: async () => {
        try {
          const res = await fetch("/api/v1/catalog/banners/reset", {
            method: "POST",
          });
          const data = await res.json();
          if (data.success) {
            setBanners(data.data || []);
            showBannerToast("Đã khôi phục bộ banner mẫu");
          } else {
            throw new Error(data.message || "Không khôi phục được");
          }
        } catch (err) {
          showBannerToast(`❌ Không khôi phục được: ${err.message}`);
        }
      },
    });
  };

  const handleBannerSaved = (savedData, isEdit, savedTitle) => {
    if (isEdit) {
      setBanners((prev) =>
        prev.map((b) => (b.id === editingBannerId ? savedData : b)),
      );
    } else {
      setBanners((prev) => [...prev, savedData]);
    }
    setIsFormOpen(false);
    showBannerToast(`🎉 Đã lưu banner "${savedTitle}" thành công!`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {banners.length} banner, trong đó{" "}
          {banners.filter((b) => b.isActive !== false).length} đang hiển thị
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetBanners}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-sm font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          >
            <RotateCcw className="w-4 h-4 text-slate-500" />
            <span>Khôi phục bộ mẫu</span>
          </button>
          <button
            type="button"
            onClick={handleOpenCreateBanner}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shadow-sm transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm banner</span>
          </button>
        </div>
      </div>

      {/* Grid of Banners */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {banners.map((banner) => (
          <div
            key={banner.id}
            className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between"
          >
            {/* Visual Preview */}
            <div
              className={`relative p-6 text-white bg-gradient-to-r ${
                banner.bgGradient ||
                "from-slate-900 via-amber-950 to-slate-900"
              } min-h-[210px] flex flex-col justify-between overflow-hidden`}
            >
              {banner.image && (
                <img
                  src={banner.image}
                  alt={banner.title}
                  className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/60 to-transparent pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30 pointer-events-none" />

              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className="inline-flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-black px-3 py-1 rounded-full text-[11px] uppercase tracking-wider shadow">
                      <i
                        className={`fa-solid ${banner.badgeIcon || "fa-bolt"} text-[10px]`}
                      />
                      <span className="truncate">{banner.badge}</span>
                    </span>
                    {banner.secondaryBadge && (
                      <span className="inline-flex items-center bg-black/40 backdrop-blur-md text-amber-300 border border-amber-400/30 px-2.5 py-0.5 rounded-full text-[11px] font-bold truncate max-w-[220px]">
                        {banner.secondaryBadge}
                      </span>
                    )}
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold shrink-0 ${
                      banner.isActive !== false
                        ? "bg-emerald-400 text-slate-950"
                        : "bg-slate-800 text-white"
                    }`}
                  >
                    {banner.isActive !== false
                      ? "● Đang hiển thị"
                      : "○ Đang ẩn"}
                  </span>
                </div>

                <h4 className="text-lg font-black leading-tight drop-shadow-sm line-clamp-2">
                  {banner.title}
                </h4>
                <p className="text-xs text-slate-200 mt-1 line-clamp-1">
                  {banner.subtitle}
                </p>
              </div>

              <div className="relative z-10 flex items-end justify-between mt-4">
                <div className="bg-black/40 backdrop-blur-md border border-white/20 px-3 py-1.5 rounded-xl">
                  <div className="text-[10px] text-amber-300 uppercase font-semibold">
                    {banner.priceLabel || "Giá trọn gói chỉ từ"}
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-extrabold text-white">
                      {banner.price
                        ? `${Number(banner.price).toLocaleString("vi-VN")} ₫`
                        : banner.priceDisplay || "Liên hệ"}
                    </span>
                    {Number(banner.originalPrice) > Number(banner.price) && (
                      <span className="text-[11px] text-slate-300 line-through">
                        {Number(banner.originalPrice).toLocaleString("vi-VN")} ₫
                      </span>
                    )}
                  </div>
                </div>
                <span className="bg-brand-red text-white text-xs font-bold px-4 py-2 rounded-full shadow-md">
                  {banner.buttonText || "Khám phá ngay"} →
                </span>
              </div>
            </div>

            {/* Banner Metadata & Action Bar */}
            <div className="p-5 bg-white space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-slate-700">
                    {banner.id}
                  </span>
                  <span>•</span>
                  <span>
                    Thứ tự:{" "}
                    <strong className="text-slate-800">
                      {banner.sortOrder ?? 1}
                    </strong>
                  </span>
                </div>

                {banner.hotline && (
                  <span className="font-semibold text-slate-700 flex items-center gap-1">
                    <PhoneCall className="w-3.5 h-3.5 text-rose-600" />
                    {banner.hotline}
                  </span>
                )}
              </div>

              {/* Tour Link Info */}
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-xs text-slate-600">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs text-slate-400 uppercase font-bold block mb-0.5">
                      Trang Giới Thiệu Tour Liên Kết:
                    </span>
                    <p className="font-bold text-slate-900 line-clamp-1">
                      {banner.tour?.title || banner.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Mã:{" "}
                      <strong className="font-mono text-blue-600">
                        {banner.tour?.code || "NDSGN846"}
                      </strong>{" "}
                      • Thời lượng: {banner.tour?.duration || "4N3Đ"} • Khởi
                      hành: {banner.tour?.departure || "Hà Nội"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setPreviewTour(banner.tour || banner)}
                    className="p-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 transition cursor-pointer flex-shrink-0"
                    title="Xem trang giới thiệu tour như khách hàng thấy"
                    aria-label="Xem trước trang giới thiệu tour"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={banner.isActive !== false}
                    aria-label={`Hiển thị banner ${banner.title}`}
                    onClick={() => handleToggleBannerActive(banner)}
                    className={`relative w-10 h-6 rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 ${
                      banner.isActive !== false
                        ? "bg-emerald-500"
                        : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        banner.isActive !== false ? "translate-x-4" : ""
                      }`}
                    />
                  </button>
                  <span className="text-sm text-slate-600">
                    {banner.isActive !== false ? "Đang hiển thị" : "Đang ẩn"}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleOpenEditBanner(banner)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>Chỉnh sửa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteBanner(banner)}
                    aria-label={`Xóa banner ${banner.title}`}
                    title="Xóa banner"
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal Form Thêm / Sửa Banner */}
      <BannerFormModal
        isOpen={isFormOpen}
        initialBanner={initialFormBanner}
        editingBannerId={editingBannerId}
        hasBlockingOverlay={Boolean(hasConfirmOpen || previewTour)}
        askConfirm={askConfirm}
        onClose={() => setIsFormOpen(false)}
        onSaved={handleBannerSaved}
        onPreviewTour={setPreviewTour}
      />

      {/* Test Tour Quick View Modal right inside Admin */}
      {previewTour && (
        <TourQuickViewModal
          tour={previewTour}
          isOpen={Boolean(previewTour)}
          onClose={() => setPreviewTour(null)}
          onBookNow={() => {
            alert(
              `Khách hàng click "Đặt tour ngay" sẽ mở form đặt chỗ cho tour "${previewTour.title}".`,
            );
            setPreviewTour(null);
          }}
        />
      )}
    </div>
  );
}
