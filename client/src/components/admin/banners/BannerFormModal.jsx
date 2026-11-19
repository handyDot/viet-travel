import React, { useState, useEffect, useRef } from "react";
import {
  Save,
  Eye,
  X,
  Layers,
  MapPin,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import {
  PRESET_IMAGES,
  PRESET_TONES,
  PRESET_GRADIENTS,
  PRESET_ICONS,
} from "./bannerPresets";

export default function BannerFormModal({
  isOpen,
  initialBanner,
  editingBannerId,
  hasBlockingOverlay,
  askConfirm,
  onClose,
  onSaved,
  onPreviewTour,
}) {
  const [formTab, setFormTab] = useState("banner");
  const [bannerForm, setBannerForm] = useState(initialBanner);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const snapshotRef = useRef("");
  const closeGuardRef = useRef(() => {});

  useEffect(() => {
    if (!isOpen || !initialBanner) return undefined;
    setBannerForm(initialBanner);
    setFormTab("banner");
    setFormError("");
    snapshotRef.current = JSON.stringify(initialBanner);
    return undefined;
  }, [isOpen, initialBanner]);

  const requestClose = () => {
    if (hasBlockingOverlay) return;
    if (JSON.stringify(bannerForm) === snapshotRef.current) {
      onClose();
      return;
    }
    askConfirm({
      title: "Đóng mà không lưu?",
      message: "Các thay đổi chưa lưu trong banner này sẽ bị mất.",
      confirmLabel: "Đóng và bỏ thay đổi",
      danger: true,
      onConfirm: onClose,
    });
  };
  closeGuardRef.current = requestClose;

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") closeGuardRef.current();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen || !bannerForm) return null;

  const updateField = (field, value) => {
    setBannerForm((prev) => ({ ...prev, [field]: value }));
  };

  const updateTourField = (field, value) => {
    setBannerForm((prev) => ({
      ...prev,
      tour: { ...(prev.tour || {}), [field]: value },
    }));
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!bannerForm.title || !bannerForm.title.trim()) {
      setFormTab("banner");
      setFormError("Nhập tiêu đề chính cho banner trước khi lưu.");
      return;
    }
    setFormError("");
    setIsSaving(true);

    try {
      const isEdit = Boolean(editingBannerId);
      const url = isEdit
        ? `/api/v1/catalog/banners/${editingBannerId}`
        : "/api/v1/catalog/banners";
      const method = isEdit ? "PUT" : "POST";

      const payload = {
        ...bannerForm,
        tour: {
          ...(bannerForm.tour || {}),
          id: bannerForm.tour?.id || bannerForm.id,
          title: bannerForm.tour?.title || bannerForm.title,
          image: bannerForm.tour?.image || bannerForm.image,
          price: Number(bannerForm.price) || 0,
          originalPrice: Number(bannerForm.originalPrice) || 0,
        },
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success) {
        onSaved(data.data, isEdit, payload.title);
      } else {
        throw new Error(data.message || "Lưu thất bại");
      }
    } catch (err) {
      setFormError(`Không lưu được banner: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="banner-form-title"
        className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-slate-200 my-auto animate-in zoom-in-95 max-h-[92vh] flex flex-col"
      >
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4">
          <div>
            <h3 id="banner-form-title" className="text-lg font-bold text-slate-900">
              {editingBannerId ? "Chỉnh sửa banner" : "Thêm banner mới"}
            </h3>
            <p className="text-sm text-slate-500 mt-0.5">
              Banner hiển thị ở đầu trang chủ. Khi khách bấm vào, trang giới
              thiệu tour sẽ mở ra.
            </p>
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Đóng"
            className="w-9 h-9 shrink-0 rounded-full text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Tabs */}
        <div
          role="tablist"
          aria-label="Các phần của banner"
          className="flex border-b border-slate-100 bg-slate-50 px-4 sm:px-6 pt-2 overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={formTab === "banner"}
            onClick={() => setFormTab("banner")}
            className={`pb-3 px-4 font-semibold text-sm border-b-2 transition cursor-pointer flex items-center gap-2 focus-visible:outline-none focus-visible:text-rose-700 ${
              formTab === "banner"
                ? "border-rose-600 text-rose-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Banner ngoài trang chủ</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={formTab === "tour"}
            onClick={() => setFormTab("tour")}
            className={`pb-3 px-4 font-semibold text-sm border-b-2 transition cursor-pointer flex items-center gap-2 focus-visible:outline-none focus-visible:text-rose-700 ${
              formTab === "tour"
                ? "border-rose-600 text-rose-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Trang giới thiệu tour</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col text-sm">
          <div className="p-6 overflow-y-auto space-y-5 flex-1">
            {formTab === "banner" && (
              <div className="space-y-4">
                {/* Tiêu đề & Phụ đề */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Tiêu đề chính Banner *
                    </label>
                    <input
                      type="text"
                      value={bannerForm.title}
                      onChange={(e) => updateField("title", e.target.value)}
                      required
                      placeholder="Ví dụ: Du Thuyền Vịnh Hạ Long..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 font-semibold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Nội dung giới thiệu / Phụ đề
                    </label>
                    <input
                      type="text"
                      value={bannerForm.subtitle}
                      onChange={(e) => updateField("subtitle", e.target.value)}
                      placeholder="Ví dụ: Hành trình nghỉ dưỡng 5 sao..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                    />
                  </div>
                </div>

                {/* Nhãn nổi bật (Badge) & Icon */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Nhãn nổi bật (Badge)
                    </label>
                    <input
                      type="text"
                      value={bannerForm.badge}
                      onChange={(e) => updateField("badge", e.target.value)}
                      placeholder="Ví dụ: KHUYẾN MÃI MÙA VÀNG"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Icon biểu tượng nhãn
                    </label>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {PRESET_ICONS.map((p) => (
                        <button
                          key={p.icon}
                          type="button"
                          onClick={() => updateField("badgeIcon", p.icon)}
                          className={`px-2.5 py-1 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                            bannerForm.badgeIcon === p.icon
                              ? "bg-amber-100 border-amber-300 text-amber-900 font-bold"
                              : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          <i className={`fa-solid ${p.icon} text-xs`} />
                          <span>{p.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Nhãn nổi phụ & Nhãn ưu đãi góc phải */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Nhãn nổi phụ (Floating Badge)
                    </label>
                    <input
                      type="text"
                      value={bannerForm.secondaryBadge || ""}
                      onChange={(e) => updateField("secondaryBadge", e.target.value)}
                      placeholder="Ví dụ: ★ Top 1 Vịnh Biển Đẹp Nhất Thế Giới"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Nhãn ưu đãi góc phải
                    </label>
                    <input
                      type="text"
                      value={bannerForm.dealBadge || ""}
                      onChange={(e) => updateField("dealBadge", e.target.value)}
                      placeholder="Ví dụ: Tiết kiệm tới 35% (bỏ trống nếu dùng đếm ngược)"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                    />
                  </div>
                </div>

                {/* Mức giá & Nút bấm */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Giá số (VND tính đơn hàng)
                    </label>
                    <input
                      type="number"
                      value={bannerForm.price}
                      onChange={(e) => updateField("price", Number(e.target.value))}
                      placeholder="3290000"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 font-bold text-amber-700"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Giá gốc gạch ngang (VND)
                    </label>
                    <input
                      type="number"
                      value={bannerForm.originalPrice || 0}
                      onChange={(e) =>
                        updateField("originalPrice", Number(e.target.value))
                      }
                      placeholder="4800000"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Chữ trên nút bấm
                    </label>
                    <input
                      type="text"
                      value={bannerForm.buttonText}
                      onChange={(e) => updateField("buttonText", e.target.value)}
                      placeholder="Ví dụ: Khám phá ngay, Săn Deal Hot"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                    />
                  </div>
                </div>

                {/* Nhãn giá, Giá thay thế & Đếm ngược */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Nhãn tiêu đề giá
                    </label>
                    <input
                      type="text"
                      value={bannerForm.priceLabel || ""}
                      onChange={(e) => updateField("priceLabel", e.target.value)}
                      placeholder="Giá trọn gói chỉ từ"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Giá hiển thị thay thế
                    </label>
                    <input
                      type="text"
                      value={bannerForm.priceDisplay}
                      onChange={(e) => updateField("priceDisplay", e.target.value)}
                      placeholder="3.290.000 ₫"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Đếm ngược ưu đãi (giây)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={bannerForm.countdownSeconds || 0}
                      onChange={(e) =>
                        updateField(
                          "countdownSeconds",
                          Math.max(0, Number(e.target.value)),
                        )
                      }
                      placeholder="0 (tắt) hoặc 7200"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                    />
                  </div>
                </div>

                {/* Tông màu nhấn Carousel */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">
                    Tông màu nhấn Carousel (Badge & Giá)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {PRESET_TONES.map((t) => (
                      <button
                        key={t.val}
                        type="button"
                        onClick={() => updateField("accentTone", t.val)}
                        className={`px-3 py-2 rounded-xl border text-xs flex items-center gap-2 transition cursor-pointer ${
                          (bannerForm.accentTone || "amber") === t.val
                            ? "border-rose-600 bg-rose-50/60 font-bold text-slate-900 ring-1 ring-rose-600"
                            : "border-slate-200 hover:bg-slate-50 text-slate-700 font-medium"
                        }`}
                      >
                        <span className={`w-3.5 h-3.5 rounded-full ${t.dot}`} />
                        <span>{t.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tông màu Gradient nền */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">
                    Tông màu Gradient nền (khi chưa tải ảnh)
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {PRESET_GRADIENTS.map((g) => (
                      <button
                        key={g.val}
                        type="button"
                        onClick={() => updateField("bgGradient", g.val)}
                        className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition cursor-pointer ${
                          bannerForm.bgGradient === g.val
                            ? "border-rose-600 bg-blue-50/50 shadow-xs ring-1 ring-rose-600"
                            : "border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <span className={`w-4 h-4 rounded-full ${g.dot} shrink-0`} />
                        <span className="font-semibold text-slate-800 truncate">
                          {g.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Đường dẫn ảnh Banner & Presets */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Đường dẫn ảnh Banner (Image URL)
                  </label>
                  <input
                    type="url"
                    value={bannerForm.image}
                    onChange={(e) => updateField("image", e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800 font-mono text-xs"
                  />
                  <div className="mt-2">
                    <span className="text-xs text-slate-400 font-bold uppercase block mb-1">
                      Chọn nhanh ảnh phong cảnh mẫu chất lượng cao:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {PRESET_IMAGES.map((img) => (
                        <button
                          key={img.url}
                          type="button"
                          onClick={() => updateField("image", img.url)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition cursor-pointer"
                        >
                          {img.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Hotline & Thứ tự hiển thị */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Hotline tư vấn
                    </label>
                    <input
                      type="text"
                      value={bannerForm.hotline}
                      onChange={(e) => updateField("hotline", e.target.value)}
                      placeholder="1800 646 888"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Thứ tự sắp xếp (Sort Order)
                    </label>
                    <input
                      type="number"
                      value={bannerForm.sortOrder}
                      onChange={(e) =>
                        updateField("sortOrder", Number(e.target.value))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                    />
                  </div>
                </div>

                {/* Checkbox Bật / Tắt */}
                <div className="pt-2">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bannerForm.isActive !== false}
                      onChange={(e) => updateField("isActive", e.target.checked)}
                      className="w-4 h-4 rounded text-rose-600 focus:ring-rose-600"
                    />
                    <span className="font-bold text-slate-800 text-xs">
                      Kích hoạt hiển thị ngay trên Trang Chủ
                    </span>
                  </label>
                </div>
              </div>
            )}

            {formTab === "tour" && (
              <div className="space-y-4">
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-2xl text-slate-700 text-xs flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>
                    Khi người dùng nhấp vào banner này trên trang chủ, hệ thống sẽ
                    mở <strong>Trang giới thiệu chi tiết tour</strong> này để
                    người dùng tìm hiểu thông tin và bấm Đặt lịch.
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">
                      Tên Tour giới thiệu chi tiết *
                    </label>
                    <input
                      type="text"
                      value={bannerForm.tour?.title || ""}
                      onChange={(e) => updateTourField("title", e.target.value)}
                      placeholder="Ví dụ: Khám Phá Vịnh Hạ Long – Du Thuyền 5 Sao"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 font-semibold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Mã tour (Tour Code)
                    </label>
                    <input
                      type="text"
                      value={bannerForm.tour?.code || ""}
                      onChange={(e) => updateTourField("code", e.target.value)}
                      placeholder="NDSGN846"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 font-mono text-slate-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Điểm đến
                    </label>
                    <input
                      type="text"
                      value={bannerForm.tour?.location || ""}
                      onChange={(e) => updateTourField("location", e.target.value)}
                      placeholder="Hạ Long / Phú Quốc"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Thời gian
                    </label>
                    <input
                      type="text"
                      value={bannerForm.tour?.duration || ""}
                      onChange={(e) => updateTourField("duration", e.target.value)}
                      placeholder="3 ngày 2 đêm"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Khởi hành
                    </label>
                    <input
                      type="text"
                      value={bannerForm.tour?.departure || ""}
                      onChange={(e) => updateTourField("departure", e.target.value)}
                      placeholder="Hà Nội"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Phương tiện
                    </label>
                    <input
                      type="text"
                      value={bannerForm.tour?.transport || ""}
                      onChange={(e) => updateTourField("transport", e.target.value)}
                      placeholder="Máy bay & Xe 5 sao"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Mô tả hành trình giới thiệu
                  </label>
                  <textarea
                    rows={3}
                    value={bannerForm.tour?.description || ""}
                    onChange={(e) =>
                      updateTourField("description", e.target.value)
                    }
                    placeholder="Nhập mô tả hành trình, điểm tham quan nổi bật và trải nghiệm văn hoá..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Các trải nghiệm nổi bật (Highlights - Mỗi dòng một ý)
                  </label>
                  <textarea
                    rows={3}
                    value={
                      Array.isArray(bannerForm.tour?.highlights)
                        ? bannerForm.tour.highlights.join("\n")
                        : bannerForm.tour?.highlights || ""
                    }
                    onChange={(e) => {
                      const lines = e.target.value
                        .split("\n")
                        .filter((l) => l.trim().length > 0);
                      updateTourField("highlights", lines);
                    }}
                    placeholder={"Vé máy bay khứ hồi thẳng\nKhách sạn 4-5 sao trung tâm\nTham quan di sản UNESCO"}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800 font-mono text-xs"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      onPreviewTour({
                        ...(bannerForm.tour || {}),
                        title: bannerForm.tour?.title || bannerForm.title,
                        image: bannerForm.image,
                        price: bannerForm.price,
                      })
                    }
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Xem thử giao diện Pop-up Giới Thiệu Tour</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sticky Action Footer */}
          <div className="px-6 py-4 border-t border-slate-100 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
            <div className="min-h-5 text-sm">
              {formError && (
                <p role="alert" className="text-rose-600 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </p>
              )}
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={requestClose}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shadow-sm transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
              >
                {isSaving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Đang lưu…</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Lưu banner</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
