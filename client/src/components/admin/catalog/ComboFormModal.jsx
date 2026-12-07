import React, { useState, useEffect } from "react";
import { Save, X, AlertTriangle, RefreshCw } from "lucide-react";
import ImageSourceInput from "../ImageSourceInput";
import { useUnsavedModalGuard, adminFetch } from "../adminShared";
import { VN_DEPARTURES } from "./tourPresets";

const COMBO_TYPES = [
  "Máy bay + Khách sạn",
  "Xe + Khách sạn",
  "Máy bay + Khách sạn + Vui chơi",
  "Xe + Khách sạn + Vui chơi",
];

export default function ComboFormModal({
  isOpen,
  initialCombo,
  editingId,
  hasBlockingOverlay,
  askConfirm,
  onClose,
  onSaved,
}) {
  const [form, setForm] = useState(initialCombo);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen || !initialCombo) return;
    setForm(initialCombo);
    setFormError("");
  }, [isOpen, initialCombo]);

  const requestClose = useUnsavedModalGuard({
    isOpen,
    initialValue: initialCombo,
    currentValue: form,
    hasBlockingOverlay,
    askConfirm,
    onClose,
    confirmMessage: "Các thay đổi chưa lưu trong gói combo này sẽ bị mất.",
  });

  if (!isOpen || !form) return null;

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!form.title?.trim() || !form.destination?.trim()) {
      setFormError("Vui lòng nhập tiêu đề gói combo và điểm đến.");
      return;
    }
    setFormError("");
    setIsSaving(true);

    try {
      const isEdit = Boolean(editingId);
      const url = isEdit
        ? `/api/v1/catalog/combos/${editingId}`
        : "/api/v1/catalog/combos";

      const res = await adminFetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          location: form.destination,
          price: Number(form.price) || 0,
          originalPrice: Number(form.originalPrice) || 0,
          hotelStars: Number(form.hotelStars) || 5,
        }),
      });
      const data = await res.json();
      if (data.success) {
        onSaved(data.data, isEdit, form.title);
      } else {
        throw new Error(data.message || "Lưu combo thất bại");
      }
    } catch (err) {
      setFormError(`Không lưu được gói combo: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="combo-form-title"
        className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200 my-auto max-h-[92vh] flex flex-col"
      >
        <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4">
          <div>
            <h3 id="combo-form-title" className="text-lg font-bold text-slate-900">
              {editingId ? "Chỉnh sửa gói Combo" : "Thêm gói Combo du lịch mới"}
            </h3>
            <p className="text-sm text-slate-500 mt-0.5">
              Hiển thị trong mục Combo hấp dẫn trên trang chủ và trang tìm kiếm Combo.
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
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="sm:col-span-3">
                <label className="block font-bold text-slate-700 mb-1">
                  Tiêu đề gói Combo *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => updateField("title", e.target.value)}
                  placeholder="Ví dụ: Phú Quốc: Combo 3N2Đ Vé máy bay + Vinpearl Resort 5*"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-slate-800"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Mã Combo
                </label>
                <input
                  type="text"
                  value={form.code || ""}
                  onChange={(e) => updateField("code", e.target.value)}
                  placeholder="CB-PQC-502"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Loại Combo
                </label>
                <select
                  value={form.comboType}
                  onChange={(e) => updateField("comboType", e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
                >
                  {COMBO_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Điểm khởi hành
                </label>
                <select
                  value={form.departure}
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
                  Điểm đến *
                </label>
                <input
                  type="text"
                  required
                  value={form.destination}
                  onChange={(e) => updateField("destination", e.target.value)}
                  placeholder="Đà Nẵng, Phú Quốc..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  Tên khách sạn / Resort
                </label>
                <input
                  type="text"
                  value={form.hotel || ""}
                  onChange={(e) => updateField("hotel", e.target.value)}
                  placeholder="Furama Resort Đà Nẵng"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Hạng sao
                </label>
                <select
                  value={form.hotelStars || 5}
                  onChange={(e) =>
                    updateField("hotelStars", Number(e.target.value))
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
                >
                  {[5, 4, 3].map((s) => (
                    <option key={s} value={s}>
                      {s} sao
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Phương tiện
                </label>
                <select
                  value={form.vehicle || "Máy bay"}
                  onChange={(e) => updateField("vehicle", e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
                >
                  <option value="Máy bay">Máy bay</option>
                  <option value="Xe">Xe Limousine / Du lịch</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Giá Combo (VNĐ) *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.price}
                  onChange={(e) => updateField("price", Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-rose-700"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Giá gốc (VNĐ)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.originalPrice || 0}
                  onChange={(e) =>
                    updateField("originalPrice", Number(e.target.value))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Thời lượng
                </label>
                <input
                  type="text"
                  value={form.duration || ""}
                  onChange={(e) => updateField("duration", e.target.value)}
                  placeholder="3 ngày 2 đêm"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                />
              </div>
            </div>

            <ImageSourceInput
              label="Ảnh đại diện Combo *"
              value={form.image || ""}
              onChange={(url) => updateField("image", url)}
              placeholder="https://images.unsplash.com/..."
            />

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Quyền lợi bao gồm (mỗi dòng một mục)
              </label>
              <textarea
                rows={3}
                value={
                  Array.isArray(form.inclusions)
                    ? form.inclusions.join("\n")
                    : form.inclusions || ""
                }
                onChange={(e) =>
                  updateField(
                    "inclusions",
                    e.target.value
                      .split("\n")
                      .filter((l) => l.trim().length > 0),
                  )
                }
                placeholder={"Vé máy bay khứ hồi\n02 đêm nghỉ dưỡng resort 5 sao\nBuffet sáng miễn phí"}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs text-slate-800"
              />
            </div>

            <div className="flex flex-wrap gap-6 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive !== false}
                  onChange={(e) => updateField("isActive", e.target.checked)}
                  className="w-4 h-4 rounded text-rose-600 focus:ring-rose-600"
                />
                <span className="font-bold text-slate-800 text-xs">
                  Đang mở bán trên trang chủ
                </span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured !== false}
                  onChange={(e) => updateField("featured", e.target.checked)}
                  className="w-4 h-4 rounded text-rose-600 focus:ring-rose-600"
                />
                <span className="font-bold text-slate-800 text-xs">
                  Combo nổi bật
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
                    <span>Lưu Combo</span>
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
