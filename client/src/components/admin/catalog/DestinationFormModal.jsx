import React, { useState, useEffect } from "react";
import { Save, X, AlertTriangle, RefreshCw } from "lucide-react";
import ImageSourceInput from "../ImageSourceInput";
import { useUnsavedModalGuard, adminFetch } from "../adminShared";
import { VN_REGIONS } from "./tourPresets";

export default function DestinationFormModal({
  isOpen,
  initialDestination,
  editingId,
  hasBlockingOverlay,
  askConfirm,
  onClose,
  onSaved,
}) {
  const [form, setForm] = useState(initialDestination);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen || !initialDestination) return;
    setForm(initialDestination);
    setFormError("");
  }, [isOpen, initialDestination]);

  const requestClose = useUnsavedModalGuard({
    isOpen,
    initialValue: initialDestination,
    currentValue: form,
    hasBlockingOverlay,
    askConfirm,
    onClose,
    confirmMessage: "Các thay đổi chưa lưu trong điểm đến này sẽ bị mất.",
  });

  if (!isOpen || !form) return null;

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!form.name?.trim() || !form.province?.trim()) {
      setFormError("Vui lòng nhập đầy đủ tên điểm đến và tỉnh/thành phố.");
      return;
    }
    setFormError("");
    setIsSaving(true);

    try {
      const isEdit = Boolean(editingId);
      const url = isEdit
        ? `/api/v1/catalog/destinations/${editingId}`
        : "/api/v1/catalog/destinations";
      const res = await adminFetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          estimatedCost: Number(form.estimatedCost) || 0,
          rating: Number(form.rating) || 4.9,
        }),
      });
      const data = await res.json();
      if (data.success) {
        onSaved(data.data, isEdit, form.name);
      } else {
        throw new Error(data.message || "Lưu điểm đến thất bại");
      }
    } catch (err) {
      setFormError(`Không lưu được điểm đến: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dest-form-title"
        className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200 my-auto max-h-[92vh] flex flex-col"
      >
        <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4">
          <div>
            <h3 id="dest-form-title" className="text-lg font-bold text-slate-900">
              {editingId ? "Chỉnh sửa điểm đến" : "Thêm điểm đến du lịch mới"}
            </h3>
            <p className="text-sm text-slate-500 mt-0.5">
              Hiển thị trong mục Khám phá điểm đến trên trang chủ.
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
                  Tên điểm đến *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  placeholder="Ví dụ: Vịnh Hạ Long - Kỳ Quan Thiên Nhiên"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-slate-800"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Tỉnh / Thành phố *
                </label>
                <input
                  type="text"
                  required
                  value={form.province}
                  onChange={(e) => updateField("province", e.target.value)}
                  placeholder="Ví dụ: Quảng Ninh"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Vùng miền
                </label>
                <select
                  value={form.region}
                  onChange={(e) => updateField("region", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
                >
                  {VN_REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Chi phí ước tính (VNĐ)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.estimatedCost}
                  onChange={(e) => updateField("estimatedCost", Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-rose-700"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Mùa đẹp nhất
                </label>
                <input
                  type="text"
                  value={form.bestSeason || ""}
                  onChange={(e) => updateField("bestSeason", e.target.value)}
                  placeholder="Tháng 3 - Tháng 9"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                />
              </div>
            </div>

            <ImageSourceInput
              label="Ảnh đại diện điểm đến *"
              value={form.imageUrl || ""}
              onChange={(url) => updateField("imageUrl", url)}
              placeholder="https://images.unsplash.com/..."
            />

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Mô tả điểm đến
              </label>
              <textarea
                rows={3}
                value={form.description || ""}
                onChange={(e) => updateField("description", e.target.value)}
                placeholder="Giới thiệu nét đặc sắc văn hóa, cảnh quan..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Điểm tham quan tiêu biểu (cách nhau dấu phẩy)
                </label>
                <input
                  type="text"
                  value={
                    Array.isArray(form.popularAttractions)
                      ? form.popularAttractions.join(", ")
                      : form.popularAttractions || ""
                  }
                  onChange={(e) =>
                    updateField(
                      "popularAttractions",
                      e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                    )
                  }
                  placeholder="Hang Sửng Sốt, Đảo Ti Tốp, Vịnh Lan Hạ"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Thẻ nổi bật (cách nhau dấu phẩy)
                </label>
                <input
                  type="text"
                  value={
                    Array.isArray(form.tags) ? form.tags.join(", ") : form.tags || ""
                  }
                  onChange={(e) =>
                    updateField(
                      "tags",
                      e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                    )
                  }
                  placeholder="Di sản UNESCO, Biển đảo"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={form.isActive !== false}
                onChange={(e) => updateField("isActive", e.target.checked)}
                className="w-4 h-4 rounded text-rose-600 focus:ring-rose-600"
              />
              <span className="font-bold text-slate-800 text-xs">
                Hiển thị điểm đến này trên trang chủ
              </span>
            </label>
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
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shadow-sm cursor-pointer disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Đang lưu…</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Lưu điểm đến</span>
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
