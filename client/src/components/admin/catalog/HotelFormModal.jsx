import React, { useState, useEffect, useMemo } from "react";
import { Save, X, AlertTriangle, RefreshCw } from "lucide-react";
import ImageSourceInput from "../ImageSourceInput";
import {
  useUnsavedModalGuard,
  adminFetch,
  sanitizeIntegerText,
  toEditableIntString,
  parseCommaList,
} from "../adminShared";

const HOTEL_TYPES = [
  { value: "hotel", label: "Khách sạn" },
  { value: "resort", label: "Khu nghỉ dưỡng (Resort)" },
  { value: "villa", label: "Biệt thự nghỉ dưỡng" },
  { value: "apartment", label: "Căn hộ dịch vụ" },
];

export default function HotelFormModal({
  isOpen,
  initialHotel,
  editingId,
  hasBlockingOverlay,
  askConfirm,
  onClose,
  onSaved,
}) {
  const [form, setForm] = useState(initialHotel);
  const [amenitiesText, setAmenitiesText] = useState("");
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const normalizedInitial = useMemo(() => {
    if (!initialHotel) return null;
    const initAmenities = Array.isArray(initialHotel.amenities)
      ? initialHotel.amenities.join(", ")
      : initialHotel.amenities || "";
    return {
      form: {
        ...initialHotel,
        pricePerNight: toEditableIntString(initialHotel.pricePerNight),
        availableRooms: toEditableIntString(initialHotel.availableRooms, "10"),
      },
      amenitiesText: initAmenities,
    };
  }, [initialHotel]);

  useEffect(() => {
    if (!isOpen || !normalizedInitial) return;
    setForm(normalizedInitial.form);
    setAmenitiesText(normalizedInitial.amenitiesText);
    setFormError("");
  }, [isOpen, normalizedInitial]);

  const requestClose = useUnsavedModalGuard({
    isOpen,
    initialValue: normalizedInitial,
    currentValue: { form, amenitiesText },
    hasBlockingOverlay,
    askConfirm,
    onClose,
    confirmMessage: "Các thay đổi chưa lưu trong khách sạn này sẽ bị mất.",
  });

  if (!isOpen || !form) return null;

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleImageChange = (nextUrl) => {
    setForm((prev) => {
      const prevPrimary = prev.image || prev.images?.[0] || "";
      const restGallery = (Array.isArray(prev.images) ? prev.images : []).filter(
        (img) => img && img !== prevPrimary && img !== nextUrl,
      );
      return {
        ...prev,
        image: nextUrl,
        images: nextUrl ? [nextUrl, ...restGallery] : restGallery,
      };
    });
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!form.name?.trim() || !form.city?.trim()) {
      setFormError("Vui lòng nhập tên cơ sở lưu trú và thành phố.");
      return;
    }
    setFormError("");
    setIsSaving(true);

    try {
      const isEdit = Boolean(editingId);
      const url = isEdit
        ? `/api/v1/catalog/hotels/${editingId}`
        : "/api/v1/catalog/hotels";

      const mainImage = (form.image || "").trim();
      const gallery = (Array.isArray(form.images) ? form.images : []).filter(Boolean);
      if (mainImage && !gallery.includes(mainImage)) {
        gallery.unshift(mainImage);
      }

      const res = await adminFetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          destination: form.city,
          image: mainImage,
          images: gallery,
          amenities: parseCommaList(amenitiesText),
          stars: Number(form.stars) || 4,
          pricePerNight: Number(form.pricePerNight) || 0,
          availableRooms: Math.max(0, Number(form.availableRooms) || 0),
        }),
      });
      const data = await res.json();
      if (data.success) {
        onSaved(data.data, isEdit, form.name);
      } else {
        throw new Error(data.message || "Lưu cơ sở lưu trú thất bại");
      }
    } catch (err) {
      setFormError(`Không lưu được khách sạn: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="hotel-form-title"
        className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200 my-auto max-h-[92vh] flex flex-col"
      >
        <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4">
          <div>
            <h3 id="hotel-form-title" className="text-lg font-bold text-slate-900">
              {editingId
                ? "Chỉnh sửa khách sạn / resort"
                : "Thêm khách sạn / resort mới"}
            </h3>
            <p className="text-sm text-slate-500 mt-0.5">
              Hiển thị trong mục Cơ sở lưu trú trên trang chủ và trang tìm kiếm khách sạn.
            </p>
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Đóng"
            className="w-9 h-9 rounded-full text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col text-sm">
          <div className="p-6 overflow-y-auto space-y-4 flex-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Tên khách sạn / resort
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  placeholder="Ví dụ: Furama Resort Đà Nẵng"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-slate-800"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Thành phố / Điểm đến
                </label>
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) => updateField("city", e.target.value)}
                  placeholder="Ví dụ: Đà Nẵng, Phú Quốc, Sa Pa"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Địa chỉ cụ thể
              </label>
              <input
                type="text"
                value={form.address || ""}
                onChange={(e) => updateField("address", e.target.value)}
                placeholder="105 Võ Nguyên Giáp, Ngũ Hành Sơn, Đà Nẵng"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-3">
                <label className="block font-bold text-slate-700 mb-1">
                  Loại hình
                </label>
                <select
                  value={form.type || "hotel"}
                  onChange={(e) => updateField("type", e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
                >
                  {HOTEL_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  Hạng sao
                </label>
                <select
                  value={form.stars || 4}
                  onChange={(e) => updateField("stars", Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
                >
                  {[5, 4, 3, 2, 1].map((s) => (
                    <option key={s} value={s}>
                      {s} sao
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-4">
                <label className="block font-bold text-slate-700 mb-1 whitespace-nowrap">
                  Giá mỗi đêm (VNĐ)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={form.pricePerNight ?? ""}
                  onChange={(e) =>
                    updateField("pricePerNight", sanitizeIntegerText(e.target.value))
                  }
                  placeholder="0"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-rose-700"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block font-bold text-slate-700 mb-1">
                  Số phòng trống
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.availableRooms ?? ""}
                  onChange={(e) =>
                    updateField("availableRooms", sanitizeIntegerText(e.target.value))
                  }
                  placeholder="0"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                />
              </div>
            </div>

            <ImageSourceInput
              label="Ảnh đại diện khách sạn / resort"
              value={form.image ?? ""}
              onChange={handleImageChange}
              placeholder="https://images.unsplash.com/..."
            />

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Tiện ích nổi bật (cách nhau dấu phẩy)
              </label>
              <input
                type="text"
                value={amenitiesText}
                onChange={(e) => setAmenitiesText(e.target.value)}
                placeholder="Bữa sáng miễn phí, Hồ bơi vô cực, Bãi biển riêng, Wifi miễn phí"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Mô tả cơ sở lưu trú
              </label>
              <textarea
                rows={3}
                value={form.description || ""}
                onChange={(e) => updateField("description", e.target.value)}
                placeholder="Mô tả vị trí, không gian phòng nghỉ, dịch vụ..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
              />
            </div>

            <div className="flex flex-wrap gap-6 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive !== false}
                  onChange={(e) => updateField("isActive", e.target.checked)}
                  className="w-4 h-4 rounded text-rose-600 focus:ring-bamboo-700"
                />
                <span className="font-bold text-slate-800 text-xs">
                  Đang mở đặt phòng trên trang chủ
                </span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.featured)}
                  onChange={(e) => updateField("featured", e.target.checked)}
                  className="w-4 h-4 rounded text-rose-600 focus:ring-bamboo-700"
                />
                <span className="font-bold text-slate-800 text-xs">
                  Đánh dấu nổi bật
                </span>
              </label>
            </div>
          </div>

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
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-bamboo-800 hover:bg-bamboo-900 text-cream text-sm font-medium cursor-pointer disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Đang lưu…</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Lưu khách sạn</span>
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
