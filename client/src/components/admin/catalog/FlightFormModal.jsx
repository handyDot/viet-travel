import React, { useState, useEffect } from "react";
import { Save, X, AlertTriangle, RefreshCw, Plane } from "lucide-react";
import { useUnsavedModalGuard, adminFetch } from "../adminShared";

export const DEFAULT_ADMIN_AIRPORTS = [
  { code: "SGN", city: "TP HCM", name: "Sân bay Tân Sơn Nhất" },
  { code: "HAN", city: "Hà Nội", name: "Sân bay Nội Bài" },
  { code: "DAD", city: "Đà Nẵng", name: "Sân bay Đà Nẵng" },
  { code: "CXR", city: "Nha Trang", name: "Sân bay Cam Ranh" },
  { code: "PQC", city: "Phú Quốc", name: "Sân bay Phú Quốc" },
  { code: "HPH", city: "Hải Phòng", name: "Sân bay Cát Bi" },
  { code: "VCA", city: "Cần Thơ", name: "Sân bay Cần Thơ" },
  { code: "UIH", city: "Quy Nhơn", name: "Sân bay Phù Cát" },
  { code: "DLI", city: "Đà Lạt", name: "Sân bay Liên Khương" },
];

export const DEFAULT_ADMIN_AIRLINES = [
  {
    code: "VJ",
    name: "VIETJET AIR",
    baggage: "7kg",
    aircrafts: ["Airbus A321-200", "Airbus A321neo"],
    color: "#ed1b24",
  },
  {
    code: "VU",
    name: "VIETRAVEL AIRLINES",
    baggage: "7kg",
    aircrafts: ["Airbus A321ceo", "Airbus A320"],
    color: "#00438b",
  },
  {
    code: "SPA",
    name: "Sun PhuQuoc Airways",
    baggage: "7kg",
    aircrafts: ["Airbus A320neo", "Airbus A321neo"],
    color: "#f58220",
  },
  {
    code: "VN",
    name: "VIETNAM AIRLINES",
    baggage: "12kg + 23kg",
    aircrafts: ["Airbus A321", "Boeing 787-9 Dreamliner", "Airbus A350-900"],
    color: "#005baa",
  },
];

const CABIN_OPTIONS = [
  "Phổ thông",
  "Phổ thông linh hoạt",
  "Thương gia (Business)",
];

export function createEmptyFlightForm() {
  return {
    airlineCode: "VJ",
    flightNumber: "",
    departureAirport: "SGN",
    arrivalAirport: "HAN",
    departureTime: "08:30",
    durationMinutes: 130,
    isDirect: true,
    cabinClass: "Phổ thông",
    basePrice: 1550000,
    availableSeats: 24,
    aircraft: "Airbus A321neo",
    baggage: "7kg",
    isActive: true,
  };
}

export function normalizeFlightForEdit(flight) {
  return {
    airlineCode: flight.airlineCode || "VJ",
    flightNumber: flight.flightNumber || "",
    departureAirport: flight.departureAirport || "SGN",
    arrivalAirport: flight.arrivalAirport || "HAN",
    departureTime: flight.departureTime || "08:30",
    durationMinutes: Number(flight.durationMinutes) || 90,
    isDirect: flight.isDirect !== false,
    cabinClass: flight.cabinClass || "Phổ thông",
    basePrice: Number(flight.basePrice ?? flight.price) || 1200000,
    availableSeats: Number(flight.availableSeats ?? 20),
    aircraft: flight.aircraft || "Airbus A321",
    baggage: flight.baggage || "7kg",
    isActive: flight.isActive !== false,
  };
}

function computeSchedulePreview(departureTime, durationMinutes) {
  const mins = Math.max(30, Number(durationMinutes) || 90);
  const [hh, mm] = String(departureTime || "08:00").split(":").map(Number);
  const totalArr =
    (Number.isFinite(hh) ? hh : 8) * 60 + (Number.isFinite(mm) ? mm : 0) + mins;
  const isNextDay = totalArr >= 1440;
  const wrapped = ((totalArr % 1440) + 1440) % 1440;
  const arrivalTime = `${String(Math.floor(wrapped / 60)).padStart(2, "0")}:${String(wrapped % 60).padStart(2, "0")}`;
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return {
    arrivalTime,
    isNextDay,
    durationText: `${hours}h ${String(rem).padStart(2, "0")}m`,
  };
}

export default function FlightFormModal({
  isOpen,
  initialFlight,
  editingId,
  airports = DEFAULT_ADMIN_AIRPORTS,
  airlines = DEFAULT_ADMIN_AIRLINES,
  hasBlockingOverlay,
  askConfirm,
  onClose,
  onSaved,
}) {
  const [form, setForm] = useState(initialFlight);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen || !initialFlight) return;
    setForm(initialFlight);
    setFormError("");
  }, [isOpen, initialFlight]);

  const requestClose = useUnsavedModalGuard({
    isOpen,
    initialValue: initialFlight,
    currentValue: form,
    hasBlockingOverlay,
    askConfirm,
    onClose,
    confirmMessage: "Các thay đổi chưa lưu trong chuyến bay này sẽ bị mất.",
  });

  if (!isOpen || !form) return null;

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleAirlineChange = (nextCode) => {
    const meta = airlines.find((a) => a.code === nextCode);
    setForm((prev) => ({
      ...prev,
      airlineCode: nextCode,
      ...(!editingId && meta
        ? {
            baggage: meta.baggage || prev.baggage,
            aircraft: (meta.aircrafts && meta.aircrafts[0]) || prev.aircraft,
          }
        : {}),
    }));
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!form.flightNumber?.trim()) {
      setFormError("Vui lòng nhập số hiệu chuyến bay (ví dụ: VJ1140).");
      return;
    }
    if (!form.departureAirport || !form.arrivalAirport) {
      setFormError("Vui lòng chọn đầy đủ sân bay đi và sân bay đến.");
      return;
    }
    if (form.departureAirport === form.arrivalAirport) {
      setFormError("Sân bay đi và sân bay đến không được trùng nhau.");
      return;
    }
    if (Number(form.basePrice) <= 0) {
      setFormError("Giá gốc chặng bay phải lớn hơn 0.");
      return;
    }

    setFormError("");
    setIsSaving(true);

    try {
      const isEdit = Boolean(editingId);
      const url = isEdit
        ? `/api/v1/catalog/flights/${encodeURIComponent(editingId)}`
        : "/api/v1/catalog/flights";
      const airlineMeta = airlines.find((a) => a.code === form.airlineCode);

      const res = await adminFetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          airlineCode: form.airlineCode,
          airline: airlineMeta?.name,
          flightNumber: form.flightNumber.trim().toUpperCase(),
          departureAirport: form.departureAirport,
          arrivalAirport: form.arrivalAirport,
          departureTime: form.departureTime,
          durationMinutes: Math.max(30, Number(form.durationMinutes) || 90),
          isDirect: Boolean(form.isDirect),
          cabinClass: form.cabinClass,
          basePrice: Math.max(0, Number(form.basePrice) || 0),
          availableSeats: Math.max(0, Number(form.availableSeats) || 0),
          aircraft: form.aircraft.trim() || "Airbus A321",
          baggage: form.baggage.trim() || "7kg",
          isActive: Boolean(form.isActive),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Lưu chuyến bay thất bại");
      }
      onSaved(
        data.data,
        isEdit,
        `${data.data.flightNumber} (${data.data.departureAirport} → ${data.data.arrivalAirport})`,
      );
    } catch (err) {
      setFormError(`Không lưu được chuyến bay: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const preview = computeSchedulePreview(form.departureTime, form.durationMinutes);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="flight-form-title"
        className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200 my-auto max-h-[92vh] flex flex-col"
      >
        <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4">
          <div>
            <h3 id="flight-form-title" className="text-lg font-bold text-slate-900">
              {editingId ? "Chỉnh sửa lịch chuyến bay" : "Thêm lịch chuyến bay mới"}
            </h3>
            <p className="text-sm text-slate-500 mt-0.5">
              Giá vé thực tế bán ra tự động nhân hệ số hãng, khung giờ đẹp và đặt cận ngày từ giá gốc chặng.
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
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  Hãng hàng không *
                </label>
                <select
                  value={form.airlineCode}
                  onChange={(e) => handleAirlineChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-slate-800 cursor-pointer"
                >
                  {airlines.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.name} ({a.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Số hiệu chuyến *
                </label>
                <input
                  type="text"
                  required
                  value={form.flightNumber}
                  onChange={(e) => updateField("flightNumber", e.target.value)}
                  placeholder="VJ1140"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono uppercase text-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Sân bay đi *
                </label>
                <select
                  value={form.departureAirport}
                  onChange={(e) => updateField("departureAirport", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
                >
                  {airports.map((ap) => (
                    <option key={ap.code} value={ap.code}>
                      {ap.city} ({ap.code}) — {ap.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Sân bay đến *
                </label>
                <select
                  value={form.arrivalAirport}
                  onChange={(e) => updateField("arrivalAirport", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
                >
                  {airports.map((ap) => (
                    <option key={ap.code} value={ap.code}>
                      {ap.city} ({ap.code}) — {ap.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Giờ cất cánh *
                </label>
                <input
                  type="time"
                  required
                  value={form.departureTime}
                  onChange={(e) => updateField("departureTime", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-slate-800"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Thời lượng (phút) *
                </label>
                <input
                  type="number"
                  min={30}
                  max={600}
                  required
                  value={form.durationMinutes}
                  onChange={(e) => updateField("durationMinutes", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                />
              </div>
              <div>
                <span className="block font-bold text-slate-700 mb-1">
                  Dự kiến hạ cánh
                </span>
                <div className="px-3.5 py-2.5 rounded-xl border border-bamboo-100 bg-bamboo-50/70 text-bamboo-900 font-medium flex items-center gap-1.5">
                  <Plane className="w-3.5 h-3.5 text-terracotta-600 shrink-0" />
                  <span className="font-mono">
                    {preview.arrivalTime}
                    {preview.isNextDay ? " (+1)" : ""}
                  </span>
                  <span className="text-xs text-slate-500 ml-auto">
                    {preview.durationText}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Giá gốc chặng (VNĐ) *
                </label>
                <input
                  type="number"
                  min={100000}
                  step={10000}
                  required
                  value={form.basePrice}
                  onChange={(e) => updateField("basePrice", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-rose-600"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Hạng vé
                </label>
                <select
                  value={form.cabinClass}
                  onChange={(e) => updateField("cabinClass", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
                >
                  {CABIN_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Số ghế mở bán
                </label>
                <input
                  type="number"
                  min={0}
                  max={500}
                  required
                  value={form.availableSeats}
                  onChange={(e) => updateField("availableSeats", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Dòng máy bay
                </label>
                <input
                  type="text"
                  value={form.aircraft}
                  onChange={(e) => updateField("aircraft", e.target.value)}
                  placeholder="Airbus A321neo"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Hành lý tiêu chuẩn
                </label>
                <input
                  type="text"
                  value={form.baggage}
                  onChange={(e) => updateField("baggage", e.target.value)}
                  placeholder="7kg hoặc 12kg + 23kg"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-1">
              <label className="inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.isDirect)}
                  onChange={(e) => updateField("isDirect", e.target.checked)}
                  className="w-4 h-4 rounded text-bamboo-700 accent-bamboo-700"
                />
                <span>Chuyến bay thẳng (bỏ chọn nếu là nối chuyến)</span>
              </label>

              <label className="inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.isActive)}
                  onChange={(e) => updateField("isActive", e.target.checked)}
                  className="w-4 h-4 rounded text-bamboo-700 accent-bamboo-700"
                />
                <span>Mở bán hiển thị trên trang tìm kiếm</span>
              </label>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="mx-6 mb-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={requestClose}
              className="px-4 py-2.5 rounded-full text-slate-700 hover:bg-slate-200/70 font-medium transition cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-bamboo-800 hover:bg-bamboo-900 text-cream font-medium transition cursor-pointer disabled:opacity-60"
            >
              {isSaving ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>{isSaving ? "Đang lưu..." : editingId ? "Lưu thay đổi" : "Tạo chuyến bay"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
