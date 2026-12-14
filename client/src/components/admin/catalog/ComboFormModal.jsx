import React, { useState, useEffect, useMemo } from "react";
import { Save, X, AlertTriangle, RefreshCw } from "lucide-react";
import ImageSourceInput from "../ImageSourceInput";
import {
  useUnsavedModalGuard,
  adminFetch,
  formatPrice,
  sanitizeIntegerText,
  toEditableIntString,
  parseNewlineList,
} from "../adminShared";
import { VN_DEPARTURES } from "./tourPresets";
import {
  DEFAULT_ADMIN_AIRPORTS,
  DEFAULT_ADMIN_AIRLINES,
} from "./FlightFormModal";

const COMBO_TYPES = [
  "Máy bay + Khách sạn",
  "Máy bay + Khách sạn + Vui chơi",
];

const CITY_TO_AIRPORT = {
  "tp. ho chi minh": "SGN",
  "tp ho chi minh": "SGN",
  "ho chi minh": "SGN",
  "tp hcm": "SGN",
  "ha noi": "HAN",
  "da nang": "DAD",
  "nha trang": "CXR",
  "phu quoc": "PQC",
  "hai phong": "HPH",
  "can tho": "VCA",
  "quy nhon": "UIH",
  "da lat": "DLI",
};

function guessAirportCode(cityText) {
  const norm = String(cityText || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[.,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!norm) return "";
  if (CITY_TO_AIRPORT[norm]) return CITY_TO_AIRPORT[norm];
  for (const [k, code] of Object.entries(CITY_TO_AIRPORT)) {
    if (norm.includes(k) || k.includes(norm)) return code;
  }
  return "";
}

export default function ComboFormModal({
  isOpen,
  initialCombo,
  editingId,
  hotelsList = [],
  flightsList = [],
  hasBlockingOverlay,
  askConfirm,
  onClose,
  onSaved,
}) {
  const [form, setForm] = useState(initialCombo);
  const [inclusionsText, setInclusionsText] = useState("");
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [manualHotelMode, setManualHotelMode] = useState(false);

  const normalizedPropHotels = useMemo(
    () =>
      (Array.isArray(hotelsList) ? hotelsList : [])
        .filter((h) => h && h.isActive !== false)
        .map((h) => ({
          id: h.id,
          name: h.name,
          city: h.city || h.destination || "",
          stars: h.stars || 5,
          pricePerNight: Number(h.pricePerNight) || 0,
          availableRooms: Number(h.availableRooms) || 10,
          roomsAvailable: Array.isArray(h.roomsAvailable) ? h.roomsAvailable : [],
        })),
    [hotelsList],
  );

  const [fetchedHotels, setFetchedHotels] = useState([]);
  const [airportOptions, setAirportOptions] = useState(DEFAULT_ADMIN_AIRPORTS);
  const [airlineOptions, setAirlineOptions] = useState(DEFAULT_ADMIN_AIRLINES);
  const [outboundFlightOptions, setOutboundFlightOptions] = useState([]);
  const [returnFlightOptions, setReturnFlightOptions] = useState([]);

  const hotelOptions = fetchedHotels.length > 0 ? fetchedHotels : normalizedPropHotels;

  const normalizedInitial = useMemo(() => {
    if (!initialCombo) return null;
    const initInclusions = Array.isArray(initialCombo.inclusions)
      ? initialCombo.inclusions.join("\n")
      : initialCombo.inclusions || "";
    return {
      form: {
        ...initialCombo,
        vehicle: "Máy bay",
        originAirport:
          initialCombo.originAirport || guessAirportCode(initialCombo.departure),
        destinationAirport:
          initialCombo.destinationAirport ||
          guessAirportCode(initialCombo.destination || initialCombo.location),
        nights: toEditableIntString(initialCombo.nights, "2"),
        comboDiscountPercent: toEditableIntString(
          initialCombo.comboDiscountPercent,
          "25",
        ),
        extraAddonPrice: toEditableIntString(initialCombo.extraAddonPrice, "0"),
      },
      inclusionsText: initInclusions,
    };
  }, [initialCombo]);

  useEffect(() => {
    if (!isOpen || !normalizedInitial) return;
    setForm(normalizedInitial.form);
    setInclusionsText(normalizedInitial.inclusionsText);
    setManualHotelMode(!initialCombo?.hotelId && Boolean(initialCombo?.hotel));
    setFormError("");
  }, [isOpen, normalizedInitial, initialCombo]);

  // Tải danh sách Khách sạn, Sân bay, Hãng bay thật từ DB (kèm fallback sang /hotels & /flights/airports)
  useEffect(() => {
    if (!isOpen) return undefined;
    let isMounted = true;

    const loadFallbackHotelsAndAirports = async () => {
      try {
        const [htlRes, airRes] = await Promise.all([
          adminFetch("/api/v1/catalog/hotels?all=true"),
          fetch("/api/v1/catalog/flights/airports"),
        ]);
        const htlJson = htlRes.ok ? await htlRes.json() : null;
        const airJson = airRes.ok ? await airRes.json() : null;
        if (!isMounted) return;
        if (htlJson?.success && Array.isArray(htlJson.data) && htlJson.data.length > 0) {
          setFetchedHotels(
            htlJson.data
              .filter((h) => h.isActive !== false)
              .map((h) => ({
                id: h.id,
                name: h.name,
                city: h.city || h.destination || "",
                stars: h.stars || 5,
                pricePerNight: Number(h.pricePerNight) || 0,
                availableRooms: Number(h.availableRooms) || 10,
                roomsAvailable: Array.isArray(h.roomsAvailable) ? h.roomsAvailable : [],
              })),
          );
        }
        if (airJson?.success) {
          if (Array.isArray(airJson.airports) && airJson.airports.length > 0) {
            setAirportOptions(airJson.airports);
          }
          if (Array.isArray(airJson.airlines) && airJson.airlines.length > 0) {
            setAirlineOptions(airJson.airlines);
          }
        }
      } catch {
        // Giữ dữ liệu từ props AdminPage + DEFAULT_ADMIN_AIRPORTS
      }
    };

    adminFetch("/api/v1/catalog/combos/options")
      .then(async (res) => {
        const json = res.ok ? await res.json() : null;
        if (!isMounted) return;
        if (json?.success) {
          if (Array.isArray(json.hotels) && json.hotels.length > 0) {
            setFetchedHotels(json.hotels);
          }
          if (Array.isArray(json.airports) && json.airports.length > 0) {
            setAirportOptions(json.airports);
          }
          if (Array.isArray(json.airlines) && json.airlines.length > 0) {
            setAirlineOptions(json.airlines);
          }
        } else {
          await loadFallbackHotelsAndAirports();
        }
      })
      .catch(() => loadFallbackHotelsAndAirports());

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  // Tải danh sách chuyến bay tương ứng tuyến (fallback ngay từ flightsList nếu có)
  useEffect(() => {
    if (
      !isOpen ||
      !form ||
      !form.originAirport ||
      !form.destinationAirport ||
      form.originAirport === form.destinationAirport
    ) {
      setOutboundFlightOptions([]);
      setReturnFlightOptions([]);
      return undefined;
    }

    const orig = String(form.originAirport).toUpperCase();
    const dest = String(form.destinationAirport).toUpperCase();
    if (Array.isArray(flightsList) && flightsList.length > 0) {
      setOutboundFlightOptions(
        flightsList.filter(
          (f) =>
            f.isActive !== false &&
            String(f.departureAirport).toUpperCase() === orig &&
            String(f.arrivalAirport).toUpperCase() === dest,
        ),
      );
      setReturnFlightOptions(
        flightsList.filter(
          (f) =>
            f.isActive !== false &&
            String(f.departureAirport).toUpperCase() === dest &&
            String(f.arrivalAirport).toUpperCase() === orig,
        ),
      );
    }

    let isMounted = true;
    Promise.all([
      adminFetch(
        `/api/v1/catalog/flights?origin=${encodeURIComponent(orig)}&destination=${encodeURIComponent(dest)}`,
      ).then((r) => (r.ok ? r.json() : null)),
      adminFetch(
        `/api/v1/catalog/flights?origin=${encodeURIComponent(dest)}&destination=${encodeURIComponent(orig)}`,
      ).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([outJson, retJson]) => {
        if (!isMounted) return;
        if (Array.isArray(outJson?.data) && outJson.data.length > 0) {
          setOutboundFlightOptions(outJson.data);
        }
        if (Array.isArray(retJson?.data) && retJson.data.length > 0) {
          setReturnFlightOptions(retJson.data);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [isOpen, form?.originAirport, form?.destinationAirport, flightsList]);

  const requestClose = useUnsavedModalGuard({
    isOpen,
    initialValue: normalizedInitial,
    currentValue: { form, inclusionsText },
    hasBlockingOverlay,
    askConfirm,
    onClose,
    confirmMessage: "Các thay đổi chưa lưu trong gói combo này sẽ bị mất.",
  });

  const selectedHotelObj = useMemo(
    () => hotelOptions.find((h) => String(h.id) === String(form?.hotelId || "")) || null,
    [hotelOptions, form?.hotelId],
  );

  const selectedRoomObj = useMemo(() => {
    if (!selectedHotelObj) return null;
    const rooms = Array.isArray(selectedHotelObj.roomsAvailable)
      ? selectedHotelObj.roomsAvailable
      : [];
    return (
      rooms.find((r) => String(r.id) === String(form?.roomId || "")) ||
      rooms[0] ||
      null
    );
  }, [selectedHotelObj, form?.roomId]);

  const hasValidRouteFlights =
    Boolean(form?.originAirport && form?.destinationAirport) &&
    form.originAirport !== form.destinationAirport;

  const filteredOutboundFlights = useMemo(() => {
    const code = String(form?.airlineCode || "").toUpperCase();
    return code
      ? outboundFlightOptions.filter((f) => f.airlineCode === code)
      : outboundFlightOptions;
  }, [outboundFlightOptions, form?.airlineCode]);

  const filteredReturnFlights = useMemo(() => {
    const code = String(form?.airlineCode || "").toUpperCase();
    return code
      ? returnFlightOptions.filter((f) => f.airlineCode === code)
      : returnFlightOptions;
  }, [returnFlightOptions, form?.airlineCode]);

  const estimatedPreview = useMemo(() => {
    if (!form) return null;
    const nights = Math.max(1, Number(form.nights) || 2);
    const guestsPerRoom = Math.max(1, Number(form.guestsPerRoom) || 2);
    const roomPerNight =
      Number(selectedRoomObj?.price ?? selectedHotelObj?.pricePerNight) || 0;
    const hotelShare =
      roomPerNight > 0
        ? Math.round((roomPerNight * nights) / guestsPerRoom / 1000) * 1000
        : 0;

    let transportShare = 0;
    const outMatch =
      filteredOutboundFlights.find(
        (f) => String(f.id) === String(form.outboundFlightId || ""),
      ) || filteredOutboundFlights[0] || outboundFlightOptions[0];
    const retMatch =
      filteredReturnFlights.find(
        (f) => String(f.id) === String(form.returnFlightId || ""),
      ) || filteredReturnFlights[0] || returnFlightOptions[0];
    if (outMatch && retMatch) {
      transportShare = (Number(outMatch.price) || 0) + (Number(retMatch.price) || 0);
    } else if (outMatch) {
      transportShare = (Number(outMatch.price) || 0) * 2;
    }

    const extraShare = Math.max(0, Number(form.extraAddonPrice) || 0);
    const orig = hotelShare + transportShare + extraShare;
    if (orig <= 0) return null;

    const pct = Math.min(70, Math.max(0, Number(form.comboDiscountPercent) || 0));
    const sav = Math.round(((orig * pct) / 100) / 1000) * 1000;
    const finalP = Math.max(490000, orig - sav);
    return {
      hotelShare,
      transportShare,
      extraShare,
      originalPrice: orig,
      discountPercent: pct,
      savings: sav,
      price: finalP,
    };
  }, [
    form,
    selectedHotelObj,
    selectedRoomObj,
    filteredOutboundFlights,
    filteredReturnFlights,
    outboundFlightOptions,
    returnFlightOptions,
  ]);

  if (!isOpen || !form) return null;

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSelectDeparture = (depCity) => {
    const guessedOrigin = guessAirportCode(depCity);
    setForm((prev) => ({
      ...prev,
      departure: depCity,
      originAirport: guessedOrigin || prev.originAirport,
      outboundFlightId: "",
      returnFlightId: "",
    }));
  };

  const handleDestinationChange = (destText) => {
    const guessedDest = guessAirportCode(destText);
    setForm((prev) => ({
      ...prev,
      destination: destText,
      ...(guessedDest
        ? {
            destinationAirport: guessedDest,
            outboundFlightId: "",
            returnFlightId: "",
          }
        : {}),
    }));
  };

  const handleSelectHotel = (nextHotelId) => {
    const matched = hotelOptions.find((h) => String(h.id) === String(nextHotelId));
    if (!matched) {
      updateField("hotelId", "");
      return;
    }
    const firstRoom = matched.roomsAvailable?.[0] || null;
    const guessedDest = guessAirportCode(matched.city || form.destination);
    setForm((prev) => ({
      ...prev,
      hotelId: matched.id,
      hotel: matched.name,
      hotelStars: matched.stars || 5,
      destination: prev.destination?.trim() ? prev.destination : matched.city || "",
      destinationAirport: prev.destinationAirport || guessedDest || "",
      roomId: firstRoom?.id || "",
      roomType: firstRoom?.name || prev.roomType || "Phòng Deluxe",
    }));
  };

  const handleSelectRoom = (nextRoomId) => {
    const rooms = selectedHotelObj?.roomsAvailable || [];
    const matched = rooms.find((r) => String(r.id) === String(nextRoomId));
    setForm((prev) => ({
      ...prev,
      roomId: nextRoomId,
      roomType: matched?.name || prev.roomType,
    }));
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!form.title?.trim() || !form.destination?.trim()) {
      setFormError("Vui lòng nhập tiêu đề gói combo và điểm đến.");
      return;
    }
    if (!manualHotelMode && !form.hotelId && !form.hotel?.trim()) {
      setFormError("Vui lòng chọn khách sạn áp dụng cho gói combo.");
      return;
    }
    setFormError("");
    setIsSaving(true);

    try {
      const isEdit = Boolean(editingId);
      const url = isEdit
        ? `/api/v1/catalog/combos/${editingId}`
        : "/api/v1/catalog/combos";

      const submitOrig = estimatedPreview
        ? estimatedPreview.originalPrice
        : Number(form.originalPrice) || 0;
      const submitPrice = estimatedPreview
        ? estimatedPreview.price
        : Number(form.price) || 0;

      const res = await adminFetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          vehicle: "Máy bay",
          location: form.destination,
          hotelId: manualHotelMode ? null : form.hotelId || null,
          roomId: manualHotelMode ? null : form.roomId || null,
          outboundFlightId: form.outboundFlightId || null,
          returnFlightId: form.returnFlightId || null,
          airlineCode: form.airlineCode || null,
          originAirport: form.originAirport || null,
          destinationAirport: form.destinationAirport || null,
          nights: Math.min(14, Math.max(1, Number(form.nights) || 2)),
          guestsPerRoom: Math.max(1, Number(form.guestsPerRoom) || 2),
          extraAddonPrice: Math.max(0, Number(form.extraAddonPrice) || 0),
          comboDiscountPercent: Math.min(
            70,
            Math.max(0, Number(form.comboDiscountPercent) || 0),
          ),
          inclusions: parseNewlineList(inclusionsText),
          useFixedPrice: false,
          price: submitPrice,
          originalPrice: submitOrig,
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
              Chọn khách sạn và chuyến bay để hệ thống tính giá ưu đãi tự động.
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
          <div className="p-6 overflow-y-auto space-y-5 flex-1">
            {/* 1. Thông tin cơ bản */}
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-3">
                  <label className="block font-bold text-slate-700 mb-1">
                    Tiêu đề gói Combo
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => updateField("title", e.target.value)}
                    placeholder="Ví dụ: Phú Quốc 3N2Đ Vé máy bay + Vinpearl Resort 5*"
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Loại gói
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
                    onChange={(e) => handleSelectDeparture(e.target.value)}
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
                    Điểm đến
                  </label>
                  <input
                    type="text"
                    required
                    value={form.destination}
                    onChange={(e) => handleDestinationChange(e.target.value)}
                    placeholder="Đà Nẵng, Phú Quốc..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                  />
                </div>
              </div>
            </div>

            {/* 2. Khách sạn & Phòng nghỉ */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Khách sạn &amp; Số đêm
                </h4>
                <button
                  type="button"
                  onClick={() => setManualHotelMode((v) => !v)}
                  className="text-xs font-semibold text-bamboo-700 hover:underline cursor-pointer"
                >
                  {manualHotelMode
                    ? "Chọn khách sạn có sẵn"
                    : "Nhập tên khách sạn khác"}
                </button>
              </div>

              {!manualHotelMode ? (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-6">
                    <label className="block font-bold text-slate-700 mb-1">
                      Khách sạn / Resort
                    </label>
                    <select
                      value={form.hotelId || ""}
                      onChange={(e) => handleSelectHotel(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
                    >
                      <option value="">Chọn khách sạn...</option>
                      {hotelOptions.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name} · {h.city} ({formatPrice(h.pricePerNight)}/đêm)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block font-bold text-slate-700 mb-1">
                      Loại phòng
                    </label>
                    <select
                      value={form.roomId || selectedRoomObj?.id || ""}
                      disabled={!selectedHotelObj?.roomsAvailable?.length}
                      onChange={(e) => handleSelectRoom(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer disabled:opacity-60"
                    >
                      {selectedHotelObj?.roomsAvailable?.length ? (
                        selectedHotelObj.roomsAvailable.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name} ({formatPrice(r.price)})
                          </option>
                        ))
                      ) : (
                        <option value="">Mặc định theo khách sạn</option>
                      )}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">
                      Số đêm
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={form.nights ?? ""}
                      onChange={(e) => {
                        const clean = sanitizeIntegerText(e.target.value);
                        const clamped =
                          clean === "" ? "" : String(Math.min(14, Number(clean)));
                        const n = Number(clamped);
                        setForm((prev) => ({
                          ...prev,
                          nights: clamped,
                          duration:
                            n >= 1 ? `${n + 1} ngày ${n} đêm` : prev.duration,
                        }));
                      }}
                      placeholder="2"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-slate-800"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-6">
                    <label className="block font-bold text-slate-700 mb-1">
                      Tên khách sạn / Resort
                    </label>
                    <input
                      type="text"
                      value={form.hotel || ""}
                      onChange={(e) => updateField("hotel", e.target.value)}
                      placeholder="Nhập tên khách sạn..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                    />
                  </div>
                  <div className="sm:col-span-3">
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
                  <div className="sm:col-span-3">
                    <label className="block font-bold text-slate-700 mb-1">
                      Số đêm
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={form.nights ?? ""}
                      onChange={(e) => {
                        const clean = sanitizeIntegerText(e.target.value);
                        const clamped =
                          clean === "" ? "" : String(Math.min(14, Number(clean)));
                        const n = Number(clamped);
                        setForm((prev) => ({
                          ...prev,
                          nights: clamped,
                          duration:
                            n >= 1 ? `${n + 1} ngày ${n} đêm` : prev.duration,
                        }));
                      }}
                      placeholder="2"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 3. Vé máy bay khứ hồi */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Vé máy bay khứ hồi
              </h4>

              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Sân bay đi
                    </label>
                    <select
                      value={form.originAirport || ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          originAirport: e.target.value,
                          outboundFlightId: "",
                          returnFlightId: "",
                        }))
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
                    >
                      <option value="">Chọn sân bay đi...</option>
                      {airportOptions.map((a) => (
                        <option key={a.code} value={a.code}>
                          {a.display || `${a.city} (${a.code})`}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Sân bay đến
                    </label>
                    <select
                      value={form.destinationAirport || ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          destinationAirport: e.target.value,
                          outboundFlightId: "",
                          returnFlightId: "",
                        }))
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
                    >
                      <option value="">Chọn sân bay đến...</option>
                      {airportOptions.map((a) => (
                        <option key={a.code} value={a.code}>
                          {a.display || `${a.city} (${a.code})`}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Hãng hàng không
                    </label>
                    <select
                      value={form.airlineCode || ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          airlineCode: e.target.value,
                          outboundFlightId: "",
                          returnFlightId: "",
                        }))
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
                    >
                      <option value="">Mọi hãng bay</option>
                      {airlineOptions.map((al) => (
                        <option key={al.code} value={al.code}>
                          {al.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {hasValidRouteFlights && outboundFlightOptions.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Chuyến bay đi
                      </label>
                      <select
                        value={form.outboundFlightId || ""}
                        onChange={(e) =>
                          updateField("outboundFlightId", e.target.value)
                        }
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
                      >
                        <option value="">Mặc định theo hãng (giờ đẹp)</option>
                        {filteredOutboundFlights.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.flightNumber} · {f.departureTime} → {f.arrivalTime} ({formatPrice(f.price)})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Chuyến bay về
                      </label>
                      <select
                        value={form.returnFlightId || ""}
                        onChange={(e) =>
                          updateField("returnFlightId", e.target.value)
                        }
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
                      >
                        <option value="">Mặc định theo hãng (giờ đẹp)</option>
                        {filteredReturnFlights.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.flightNumber} · {f.departureTime} → {f.arrivalTime} ({formatPrice(f.price)})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 4. Giá bán & Chiết khấu */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Giá bán &amp; Chiết khấu
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Giảm giá khi đặt Combo (%)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.comboDiscountPercent ?? ""}
                    onChange={(e) => {
                      const clean = sanitizeIntegerText(e.target.value);
                      updateField(
                        "comboDiscountPercent",
                        clean === "" ? "" : String(Math.min(70, Number(clean))),
                      );
                    }}
                    placeholder="0"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-bamboo-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Phụ thu vé vui chơi / ăn uống (nếu có)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.extraAddonPrice ?? ""}
                    onChange={(e) =>
                      updateField(
                        "extraAddonPrice",
                        sanitizeIntegerText(e.target.value),
                      )
                    }
                    placeholder="0"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                  />
                </div>
              </div>

              {estimatedPreview ? (
                <div className="rounded-xl border border-bamboo-200 bg-bamboo-50/60 px-4 py-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-slate-700">
                    Phòng <b>{formatPrice(estimatedPreview.hotelShare)}</b> +{" "}
                    Vé bay <b>{formatPrice(estimatedPreview.transportShare)}</b>
                    {estimatedPreview.extraShare > 0 && (
                      <>
                        {" "}
                        + Phụ thu <b>{formatPrice(estimatedPreview.extraShare)}</b>
                      </>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <span className="line-through text-slate-400 mr-2">
                      {formatPrice(estimatedPreview.originalPrice)}
                    </span>
                    <span className="font-bold text-rose-700 text-sm">
                      {formatPrice(estimatedPreview.price)}/khách
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Chọn khách sạn và sân bay phía trên để tự động cộng giá gốc và trừ giảm giá.
                </p>
              )}
            </div>

            <ImageSourceInput
              label="Ảnh đại diện Combo"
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
                value={inclusionsText}
                onChange={(e) => setInclusionsText(e.target.value)}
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
                  className="w-4 h-4 rounded text-rose-600 focus:ring-bamboo-700"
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
                  className="w-4 h-4 rounded text-rose-600 focus:ring-bamboo-700"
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
