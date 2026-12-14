import React, { useState, useEffect, useRef } from "react";
import {
  Save,
  Eye,
  X,
  Compass,
  Image as ImageIcon,
  AlertTriangle,
  RefreshCw,
  Plus,
} from "lucide-react";
import ImageSourceInput from "../ImageSourceInput";
import {
  adminFetch,
  sanitizeIntegerText,
  toEditableIntString,
  parseCommaList,
  parseNewlineList,
} from "../adminShared";
import {
  VN_REGIONS,
  VN_DEPARTURES,
  TOUR_TIERS,
  TOUR_TRANSPORTS,
  TOUR_CATEGORIES,
} from "./tourPresets";

export default function TourFormModal({
  isOpen,
  initialTour,
  editingTourId,
  hasBlockingOverlay,
  askConfirm,
  onClose,
  onSaved,
  onPreviewTour,
}) {
  const [formTab, setFormTab] = useState("info");
  const [tourForm, setTourForm] = useState(initialTour);
  const [departureDatesText, setDepartureDatesText] = useState("");
  const [highlightsText, setHighlightsText] = useState("");
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [galleryUrlInput, setGalleryUrlInput] = useState("");

  const snapshotRef = useRef("");
  const closeGuardRef = useRef(() => {});

  useEffect(() => {
    if (!isOpen || !initialTour) return undefined;
    const normalizedForm = {
      ...initialTour,
      price: toEditableIntString(initialTour.price),
      originalPrice: toEditableIntString(initialTour.originalPrice),
      availableSeats: toEditableIntString(initialTour.availableSeats),
    };
    const initDatesText = Array.isArray(initialTour.departureDates)
      ? initialTour.departureDates.join(", ")
      : initialTour.departureDates || "";
    const initHighlightsText = Array.isArray(initialTour.highlights)
      ? initialTour.highlights.join("\n")
      : initialTour.highlights || "";

    setTourForm(normalizedForm);
    setDepartureDatesText(initDatesText);
    setHighlightsText(initHighlightsText);
    setFormTab("info");
    setFormError("");
    setGalleryUrlInput("");
    snapshotRef.current = JSON.stringify({
      form: normalizedForm,
      departureDatesText: initDatesText,
      highlightsText: initHighlightsText,
    });
    return undefined;
  }, [isOpen, initialTour]);

  const requestClose = () => {
    if (hasBlockingOverlay) return;
    const currentSnapshot = JSON.stringify({
      form: tourForm,
      departureDatesText,
      highlightsText,
    });
    if (currentSnapshot === snapshotRef.current) {
      onClose();
      return;
    }
    askConfirm({
      title: "Đóng mà không lưu?",
      message: "Các thay đổi chưa lưu trong tour này sẽ bị mất.",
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

  if (!isOpen || !tourForm) return null;

  const updateField = (field, value) => {
    setTourForm((prev) => ({ ...prev, [field]: value }));
  };

  const updateIntegerField = (field, rawValue) => {
    updateField(field, sanitizeIntegerText(rawValue));
  };

  const buildTourPayload = () => {
    const gallery = Array.isArray(tourForm.images)
      ? tourForm.images.filter(Boolean)
      : [];
    if (tourForm.image && !gallery.includes(tourForm.image)) {
      gallery.unshift(tourForm.image);
    }

    return {
      ...tourForm,
      region: tourForm.region?.trim() || "Miền Bắc",
      price: Number(tourForm.price) || 0,
      originalPrice: Number(tourForm.originalPrice) || 0,
      availableSeats: Math.max(0, Number(tourForm.availableSeats) || 0),
      isFlashSale: Boolean(tourForm.isFlashSale),
      departureDates: parseCommaList(departureDatesText, { dedupe: true }),
      highlights: parseNewlineList(highlightsText),
      images: gallery,
    };
  };

  const handleAddGalleryUrl = () => {
    const trimmed = galleryUrlInput.trim();
    if (!trimmed) return;
    const currentImages = Array.isArray(tourForm.images) ? tourForm.images : [];
    if (!currentImages.includes(trimmed)) {
      updateField("images", [...currentImages, trimmed]);
    }
    setGalleryUrlInput("");
  };

  const handleGalleryFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result;
      if (typeof dataUrl !== "string") return;
      const img = new Image();
      img.onload = () => {
        const scale = img.width > 1200 ? 1200 / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        const finalUrl = ctx
          ? (ctx.drawImage(img, 0, 0, canvas.width, canvas.height),
            canvas.toDataURL("image/jpeg", 0.82))
          : dataUrl;
        const currentImages = Array.isArray(tourForm.images) ? tourForm.images : [];
        updateField("images", [...currentImages, finalUrl]);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!tourForm.title || !tourForm.title.trim()) {
      setFormTab("info");
      setFormError("Vui lòng nhập tên tour du lịch trước khi lưu.");
      return;
    }
    if (!tourForm.location || !tourForm.location.trim()) {
      setFormTab("info");
      setFormError("Vui lòng nhập điểm đến chính tại Việt Nam.");
      return;
    }
    if (!tourForm.image || !tourForm.image.trim()) {
      setFormTab("media");
      setFormError("Vui lòng chọn ảnh đại diện (từ tệp hoặc đường dẫn ảnh).");
      return;
    }

    setFormError("");
    setIsSaving(true);

    try {
      const isEdit = Boolean(editingTourId);
      const url = isEdit
        ? `/api/v1/catalog/tours/${editingTourId}`
        : "/api/v1/catalog/tours";
      const method = isEdit ? "PUT" : "POST";

      const payload = buildTourPayload();

      const res = await adminFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success) {
        onSaved(data.data, isEdit, payload.title);
      } else {
        throw new Error(data.message || "Lưu tour thất bại");
      }
    } catch (err) {
      setFormError(`Không lưu được tour: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-form-title"
        className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-slate-200 my-auto animate-in zoom-in-95 max-h-[92vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4">
          <div>
            <h3 id="tour-form-title" className="text-lg font-bold text-slate-900">
              {editingTourId
                ? "Chỉnh sửa tour du lịch Việt Nam"
                : "Thêm tour du lịch Việt Nam mới"}
            </h3>
            <p className="text-sm text-slate-500 mt-0.5">
              Cập nhật thông tin hành trình, giá bán và hình ảnh hiển thị trên
              trang chủ & trang tìm kiếm tour.
            </p>
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Đóng"
            className="w-9 h-9 shrink-0 rounded-full text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Các phần thông tin tour"
          className="flex border-b border-slate-100 bg-slate-50 px-4 sm:px-6 pt-2 overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={formTab === "info"}
            onClick={() => setFormTab("info")}
            className={`pb-3 px-4 font-semibold text-sm border-b-2 transition cursor-pointer flex items-center gap-2 ${
              formTab === "info"
                ? "border-rose-600 text-rose-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>Thông tin tour & Giá bán</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={formTab === "media"}
            onClick={() => setFormTab("media")}
            className={`pb-3 px-4 font-semibold text-sm border-b-2 transition cursor-pointer flex items-center gap-2 ${
              formTab === "media"
                ? "border-rose-600 text-rose-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            <span>Hình ảnh & Lịch trình</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col text-sm">
          <div className="p-6 overflow-y-auto space-y-5 flex-1">
            {formTab === "info" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="sm:col-span-3">
                    <label className="block font-bold text-slate-700 mb-1">
                      Tên tour du lịch
                    </label>
                    <input
                      type="text"
                      value={tourForm.title}
                      onChange={(e) => updateField("title", e.target.value)}
                      required
                      placeholder="Ví dụ: Vịnh Hạ Long – Du Thuyền 5 Sao – Hang Sửng Sốt 3N2Đ"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-bamboo-700 focus:ring-2 focus:ring-bamboo-700/20 bg-slate-50 font-semibold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Mã tour
                    </label>
                    <input
                      type="text"
                      value={tourForm.code}
                      onChange={(e) => updateField("code", e.target.value)}
                      placeholder="NDHAN305"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-bamboo-700 focus:ring-2 focus:ring-bamboo-700/20 bg-slate-50 font-mono text-slate-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Vùng miền Việt Nam
                    </label>
                    <input
                      type="text"
                      list="tour-vn-regions-list"
                      value={tourForm.region}
                      onChange={(e) => updateField("region", e.target.value)}
                      placeholder="Chọn gợi ý hoặc tự nhập vùng..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                    />
                    <datalist id="tour-vn-regions-list">
                      {VN_REGIONS.map((r) => (
                        <option key={r} value={r} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Địa danh chính
                    </label>
                    <input
                      type="text"
                      value={tourForm.location}
                      onChange={(e) => updateField("location", e.target.value)}
                      required
                      placeholder="Ví dụ: Hạ Long, Đà Nẵng, Phú Quốc"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Tỉnh / Điểm tham quan
                    </label>
                    <input
                      type="text"
                      value={tourForm.destination}
                      onChange={(e) => updateField("destination", e.target.value)}
                      placeholder="Quảng Ninh, Vịnh Hạ Long, Cát Bà"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Điểm khởi hành
                    </label>
                    <select
                      value={tourForm.departure}
                      onChange={(e) => updateField("departure", e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
                    >
                      {VN_DEPARTURES.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Thời lượng
                    </label>
                    <input
                      type="text"
                      value={tourForm.duration}
                      onChange={(e) => updateField("duration", e.target.value)}
                      placeholder="3 ngày 2 đêm"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Phương tiện
                    </label>
                    <select
                      value={tourForm.transport}
                      onChange={(e) => updateField("transport", e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
                    >
                      {TOUR_TRANSPORTS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Dòng tour
                    </label>
                    <select
                      value={tourForm.tier}
                      onChange={(e) => updateField("tier", e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
                    >
                      {TOUR_TIERS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Giá bán (VNĐ)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={tourForm.price ?? ""}
                      onChange={(e) => updateIntegerField("price", e.target.value)}
                      placeholder="0"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-rose-700"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Giá gốc (VNĐ)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={tourForm.originalPrice ?? ""}
                      onChange={(e) =>
                        updateIntegerField("originalPrice", e.target.value)
                      }
                      placeholder="0"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Số chỗ còn nhận
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={tourForm.availableSeats ?? ""}
                      onChange={(e) =>
                        updateIntegerField("availableSeats", e.target.value)
                      }
                      placeholder="0"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Loại hình
                    </label>
                    <select
                      value={tourForm.category}
                      onChange={(e) => updateField("category", e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
                    >
                      {TOUR_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-2">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tourForm.isActive !== false}
                      onChange={(e) => updateField("isActive", e.target.checked)}
                      className="w-4 h-4 rounded text-rose-600 focus:ring-bamboo-700"
                    />
                    <span className="font-bold text-slate-800 text-xs">
                      Đang mở bán & hiển thị trên trang chủ
                    </span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tourForm.featured === true}
                      onChange={(e) => updateField("featured", e.target.checked)}
                      className="w-4 h-4 rounded text-rose-600 focus:ring-bamboo-700"
                    />
                    <span className="font-bold text-slate-800 text-xs">
                      Đánh dấu tour nổi bật
                    </span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tourForm.isFlashSale === true}
                      onChange={(e) => updateField("isFlashSale", e.target.checked)}
                      className="w-4 h-4 rounded text-terracotta-600 focus:ring-terracotta-600"
                    />
                    <span className="font-bold text-terracotta-700 text-xs">
                      Ưu đãi giờ chót (Flash Sale)
                    </span>
                  </label>
                </div>
              </div>
            )}

            {formTab === "media" && (
              <div className="space-y-5">
                <ImageSourceInput
                  label="Ảnh đại diện tour"
                  value={tourForm.image || ""}
                  onChange={(url) => updateField("image", url)}
                  placeholder="https://images.unsplash.com/..."
                />

                {/* Thư viện ảnh phụ */}
                <div className="space-y-2">
                  <label className="block font-bold text-slate-700">
                    Thư viện ảnh bổ sung (tùy chọn)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="url"
                      value={galleryUrlInput}
                      onChange={(e) => setGalleryUrlInput(e.target.value)}
                      placeholder="Dán đường dẫn ảnh phụ..."
                      className="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono text-slate-800"
                    />
                    <button
                      type="button"
                      onClick={handleAddGalleryUrl}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm đường dẫn</span>
                    </button>
                    <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer">
                      <span>Tải ảnh phụ</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleGalleryFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {Array.isArray(tourForm.images) && tourForm.images.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 pt-1">
                      {tourForm.images.map((imgUrl, idx) => (
                        <div
                          key={`${idx}-${imgUrl.slice(0, 24)}`}
                          className="relative h-16 rounded-xl overflow-hidden border border-slate-200 bg-slate-100"
                        >
                          <img
                            src={imgUrl}
                            alt={`Ảnh phụ ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateField(
                                "images",
                                tourForm.images.filter((_, i) => i !== idx),
                              )
                            }
                            aria-label="Xóa ảnh phụ"
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/65 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Các ngày khởi hành (định dạng YYYY-MM-DD, cách nhau bằng dấu phẩy)
                  </label>
                  <input
                    type="text"
                    value={departureDatesText}
                    onChange={(e) => setDepartureDatesText(e.target.value)}
                    placeholder="2026-12-10, 2026-12-18, 2026-12-25"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs text-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Mô tả hành trình
                  </label>
                  <textarea
                    rows={3}
                    value={tourForm.description || ""}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="Nhập mô tả điểm đến, hoạt động nổi bật và dịch vụ đi kèm..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-bamboo-700 focus:ring-2 focus:ring-bamboo-700/20 bg-slate-50 text-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Điểm nhấn trải nghiệm (mỗi dòng một ý)
                  </label>
                  <textarea
                    rows={3}
                    value={highlightsText}
                    onChange={(e) => setHighlightsText(e.target.value)}
                    placeholder={"Khách sạn 4-5 sao trung tâm\nTham quan danh thắng nổi tiếng\nẨm thực đặc sản bản địa"}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-bamboo-700 focus:ring-2 focus:ring-bamboo-700/20 bg-slate-50 font-mono text-xs text-slate-800"
                  />
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => onPreviewTour(buildTourPayload())}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Xem trước giao diện chi tiết tour</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sticky Footer */}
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
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold transition cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-bamboo-800 hover:bg-bamboo-900 text-cream text-sm font-medium transition cursor-pointer disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Đang lưu…</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Lưu tour</span>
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
