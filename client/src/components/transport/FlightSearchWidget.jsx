import React, { useState, useRef, useEffect } from "react";
import {
  ArrowLeftRight,
  Baby,
  CalendarDays,
  ChevronDown,
  MapPin,
  Search,
  User,
  Users,
  X,
  XCircle,
} from "lucide-react";

const DEFAULT_AIRPORTS = [
  {
    code: "SGN",
    city: "TP HCM",
    name: "Sân bay Tân Sơn Nhất",
    display: "TP HCM (SGN)",
  },
  {
    code: "HAN",
    city: "Hà Nội",
    name: "Sân bay Nội Bài",
    display: "Hà Nội (HAN)",
  },
  {
    code: "DAD",
    city: "Đà Nẵng",
    name: "Sân bay Đà Nẵng",
    display: "Đà Nẵng (DAD)",
  },
  {
    code: "CXR",
    city: "Nha Trang",
    name: "Sân bay Cam Ranh",
    display: "Nha Trang (CXR)",
  },
  {
    code: "PQC",
    city: "Phú Quốc",
    name: "Sân bay Phú Quốc",
    display: "Phú Quốc (PQC)",
  },
  {
    code: "HPH",
    city: "Hải Phòng",
    name: "Sân bay Cát Bi",
    display: "Hải Phòng (HPH)",
  },
  {
    code: "VCA",
    city: "Cần Thơ",
    name: "Sân bay Cần Thơ",
    display: "Cần Thơ (VCA)",
  },
  {
    code: "UIH",
    city: "Quy Nhơn",
    name: "Sân bay Phù Cát",
    display: "Quy Nhơn (UIH)",
  },
  {
    code: "DLI",
    city: "Đà Lạt",
    name: "Sân bay Liên Khương",
    display: "Đà Lạt (DLI)",
  },
];

function getOffsetIsoDate(daysAhead = 0) {
  const d = new Date(Date.now() + daysAhead * 86400000);
  return d.toISOString().split("T")[0];
}

function normalizeText(str = "") {
  return String(str)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

function filterAirports(list, query) {
  const q = normalizeText(query);
  if (!q) return list;
  const exactMatch = list.some(
    (ap) =>
      normalizeText(ap.display) === q ||
      normalizeText(ap.code) === q,
  );
  if (exactMatch) return list;
  const matched = list.filter(
    (ap) =>
      normalizeText(ap.city).includes(q) ||
      normalizeText(ap.code).includes(q) ||
      normalizeText(ap.name).includes(q),
  );
  return matched.length > 0 ? matched : list;
}

export default function FlightSearchWidget({
  onSearch,
  initialValues = {},
  standaloneHero = false,
}) {
  const todayIso = getOffsetIsoDate(0);
  const [tripType, setTripType] = useState(
    initialValues.tripType || "roundtrip",
  ); // 'roundtrip' | 'oneway'

  // Locations (không tự điền sẵn - hiển thị placeholder tới khi người dùng chọn)
  const [origin, setOrigin] = useState(initialValues.origin || "");
  const [destination, setDestination] = useState(
    initialValues.destination || "",
  );

  // Dates (không tự điền sẵn)
  const [departDate, setDepartDate] = useState(
    initialValues.departDate && initialValues.departDate >= todayIso
      ? initialValues.departDate
      : "",
  );
  const [returnDate, setReturnDate] = useState(
    initialValues.returnDate && initialValues.returnDate >= todayIso
      ? initialValues.returnDate
      : "",
  );

  // Passengers
  const [passengers, setPassengers] = useState(
    initialValues.passengers || {
      adults: 2,
      children: 0,
      infants: 0,
    },
  );
  const [showPassengerPicker, setShowPassengerPicker] = useState(false);
  const passengerPickerRef = useRef(null);

  const initAdults = initialValues.passengers?.adults;
  const initChildren = initialValues.passengers?.children;
  const initInfants = initialValues.passengers?.infants;

  // Đồng bộ khi initialValues thay đổi từ URL
  useEffect(() => {
    setTripType(initialValues.tripType || "roundtrip");
    setOrigin(initialValues.origin || "");
    setDestination(initialValues.destination || "");
    setDepartDate(
      initialValues.departDate && initialValues.departDate >= todayIso
        ? initialValues.departDate
        : "",
    );
    setReturnDate(
      initialValues.returnDate && initialValues.returnDate >= todayIso
        ? initialValues.returnDate
        : "",
    );
    setPassengers({
      adults: initAdults ?? 2,
      children: initChildren ?? 0,
      infants: initInfants ?? 0,
    });
  }, [
    initialValues.tripType,
    initialValues.origin,
    initialValues.destination,
    initialValues.departDate,
    initialValues.returnDate,
    initAdults,
    initChildren,
    initInfants,
    todayIso,
  ]);

  // Airport suggestions list (tải từ Catalog Service Backend)
  const [airports, setAirports] = useState(DEFAULT_AIRPORTS);
  const [showOriginSuggestions, setShowOriginSuggestions] = useState(false);
  const [showDestSuggestions, setShowDestSuggestions] = useState(false);
  const [searchError, setSearchError] = useState("");
  const originPickerRef = useRef(null);
  const destPickerRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/catalog/flights/airports")
      .then((res) => res.json())
      .then((json) => {
        if (active && json?.success && Array.isArray(json.airports) && json.airports.length > 0) {
          setAirports(
            json.airports.map((ap) => ({
              ...ap,
              display: ap.display || `${ap.city} (${ap.code})`,
            })),
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (
        passengerPickerRef.current &&
        !passengerPickerRef.current.contains(event.target)
      ) {
        setShowPassengerPicker(false);
      }
      if (
        originPickerRef.current &&
        !originPickerRef.current.contains(event.target)
      ) {
        setShowOriginSuggestions(false);
      }
      if (
        destPickerRef.current &&
        !destPickerRef.current.contains(event.target)
      ) {
        setShowDestSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Swap Origin and Destination
  const handleSwapLocations = () => {
    const temp = origin;
    setOrigin(destination);
    setDestination(temp);
    setSearchError("");
  };

  const formatShortDate = (isoStr, fallbackText = "Chọn ngày...") => {
    if (!isoStr) return fallbackText;
    const parts = isoStr.split("-");
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return isoStr;
  };

  // Submit search
  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    if (
      origin.trim() &&
      destination.trim() &&
      normalizeText(origin) === normalizeText(destination)
    ) {
      setSearchError("Điểm đi và điểm đến không được trùng nhau.");
      return;
    }
    setSearchError("");
    if (onSearch) {
      onSearch({
        tripType,
        origin: origin.trim(),
        destination: destination.trim(),
        departDate,
        returnDate: tripType === "roundtrip" ? returnDate : "",
        passengers,
      });
    }
  };

  const originSuggestions = filterAirports(airports, origin);
  const destSuggestions = filterAirports(airports, destination);

  const updatePassenger = (type, delta) => {
    setPassengers((prev) => {
      const newVal = Math.max(0, prev[type] + delta);
      // Ensure at least 1 adult
      if (type === "adults" && newVal < 1) return prev;
      return { ...prev, [type]: newVal };
    });
  };

  const widgetContent = (
    <div
      className={`w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${standaloneHero ? "pt-2 sm:pt-4 pb-4" : "py-2"} relative z-10`}
      data-purpose="flight-search-widget"
    >
      {/* Main White Search Card */}
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200/80 p-4 sm:p-5 relative z-20">
        {/* Top Options Row: Radio options & Passenger Selector */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-100 text-sm">
          {/* Radio Buttons: Khứ hồi / Một chiều */}
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
              <input
                type="radio"
                name="tripType"
                checked={tripType === "roundtrip"}
                onChange={() => setTripType("roundtrip")}
                className="w-4 h-4 text-brand-primary focus:ring-brand-primary border-slate-300"
              />
              <span>Khứ hồi</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
              <input
                type="radio"
                name="tripType"
                checked={tripType === "oneway"}
                onChange={() => setTripType("oneway")}
                className="w-4 h-4 text-brand-primary focus:ring-brand-primary border-slate-300"
              />
              <span>Một chiều</span>
            </label>
          </div>

          {/* Passenger Selector Dropdown */}
          <div className="relative z-30" ref={passengerPickerRef}>
            <button
              type="button"
              onClick={() => setShowPassengerPicker(!showPassengerPicker)}
              className="flex items-center gap-2 font-medium text-slate-700 hover:text-brand-primary py-1 px-2.5 rounded-lg hover:bg-slate-50 transition"
            >
              <span className="text-slate-500">Hành khách:</span>
              <span className="flex items-center gap-1 font-semibold text-slate-900">
                <User className="w-3.5 h-3.5 text-brand-primary" />
                {passengers.adults}
                <Users className="w-3.5 h-3.5 text-slate-400 ml-1" />
                {passengers.children}
                <Baby className="w-3.5 h-3.5 text-slate-400 ml-1" />
                {passengers.infants}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-1" />
            </button>

            {/* Passenger Popover */}
            {showPassengerPicker && (
              <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-xl shadow-2xl border border-slate-200 p-4 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="space-y-4">
                  {/* Người lớn */}
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-800 text-sm">
                        Người lớn
                      </p>
                      <p className="text-xs text-slate-400">
                        Từ 12 tuổi trở lên
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => updatePassenger("adults", -1)}
                        disabled={passengers.adults <= 1}
                        className="w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                      >
                        -
                      </button>
                      <span className="font-bold text-sm w-4 text-center">
                        {passengers.adults}
                      </span>
                      <button
                        type="button"
                        onClick={() => updatePassenger("adults", 1)}
                        className="w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-100"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Trẻ em */}
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-800 text-sm">Trẻ em</p>
                      <p className="text-xs text-slate-400">Từ 2 - 11 tuổi</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => updatePassenger("children", -1)}
                        disabled={passengers.children <= 0}
                        className="w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                      >
                        -
                      </button>
                      <span className="font-bold text-sm w-4 text-center">
                        {passengers.children}
                      </span>
                      <button
                        type="button"
                        onClick={() => updatePassenger("children", 1)}
                        className="w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-100"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Em bé */}
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-800 text-sm">Em bé</p>
                      <p className="text-xs text-slate-400">Dưới 2 tuổi</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => updatePassenger("infants", -1)}
                        disabled={passengers.infants <= 0}
                        className="w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                      >
                        -
                      </button>
                      <span className="font-bold text-sm w-4 text-center">
                        {passengers.infants}
                      </span>
                      <button
                        type="button"
                        onClick={() => updatePassenger("infants", 1)}
                        className="w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-100"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowPassengerPicker(false)}
                    className="w-full py-2 bg-brand-primary text-white rounded-lg text-xs font-bold hover:bg-blue-700 transition"
                  >
                    Xác nhận
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Search Fields Row: Origin/Dest + Dates + Search Button */}
        <div className="pt-3 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
          {/* Box 1: Origin & Destination Group (Col 1 to 6) */}
          <div className="lg:col-span-6 border border-slate-200 rounded-full bg-slate-50/70 hover:bg-white hover:border-brand-primary transition flex items-center px-4 py-2 relative z-30">
            {/* Origin */}
            <div ref={originPickerRef} className="flex-1 flex items-center gap-2.5 relative">
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-xs text-slate-400">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <span className="block text-[11px] text-slate-500 font-medium">
                  Bay từ
                </span>
                <input
                  type="text"
                  value={origin}
                  onChange={(e) => {
                    setOrigin(e.target.value);
                    setShowOriginSuggestions(true);
                    setSearchError("");
                  }}
                  onFocus={() => setShowOriginSuggestions(true)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      setShowOriginSuggestions(false);
                      handleSearchSubmit(e);
                    } else if (e.key === "Escape") {
                      setShowOriginSuggestions(false);
                    }
                  }}
                  className="w-full bg-transparent p-0 text-sm font-bold text-brand-primary border-none outline-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 truncate placeholder:font-normal placeholder:text-slate-400"
                  placeholder="Chọn điểm đi..."
                />
              </div>
              {origin && (
                <button
                  type="button"
                  onClick={() => setOrigin("")}
                  className="w-4 h-4 rounded-full border border-slate-300 text-slate-400 hover:text-slate-600 flex items-center justify-center focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
                  aria-label="Xóa điểm đi"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              )}

              {/* Suggestions dropdown */}
              {showOriginSuggestions && (
                <div className="absolute left-0 top-full mt-2 w-72 sm:w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 py-2 z-[100] max-h-72 overflow-y-auto">
                  <div className="px-3.5 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between border-b border-slate-100">
                    <span>Sân bay phổ biến</span>
                    <span className="text-[10px] text-slate-400 font-normal">Chọn điểm đi</span>
                  </div>
                  {originSuggestions.map((ap) => (
                    <button
                      key={ap.code}
                      type="button"
                      onClick={() => {
                        setOrigin(ap.display);
                        setShowOriginSuggestions(false);
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-blue-50 flex items-center justify-between text-xs transition cursor-pointer"
                    >
                      <div>
                        <span className="font-bold text-slate-800 block">
                          {ap.city} ({ap.code})
                        </span>
                        <span className="text-[11px] text-slate-400 block">
                          {ap.name}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-brand-primary bg-blue-50 px-2 py-0.5 rounded font-bold">
                        {ap.code}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Green Circular Swap Button (⇄) */}
            <button
              type="button"
              onClick={handleSwapLocations}
              className="w-8 h-8 rounded-full bg-[#10b981] hover:bg-emerald-600 text-white flex items-center justify-center shadow-md mx-2 transition-transform hover:scale-110 flex-shrink-0"
              title="Đổi chiều bay"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
            </button>

            {/* Destination */}
            <div ref={destPickerRef} className="flex-1 flex items-center gap-2.5 relative pl-2 border-l border-slate-200">
              <div className="flex-1">
                <span className="block text-[11px] text-slate-500 font-medium">
                  Bay đến
                </span>
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => {
                    setDestination(e.target.value);
                    setShowDestSuggestions(true);
                    setSearchError("");
                  }}
                  onFocus={() => setShowDestSuggestions(true)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      setShowDestSuggestions(false);
                      handleSearchSubmit(e);
                    } else if (e.key === "Escape") {
                      setShowDestSuggestions(false);
                    }
                  }}
                  className="w-full bg-transparent p-0 text-sm font-bold text-brand-primary border-none outline-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 truncate placeholder:font-normal placeholder:text-slate-400"
                  placeholder="Chọn điểm đến..."
                />
              </div>
              {destination && (
                <button
                  type="button"
                  onClick={() => setDestination("")}
                  className="w-4 h-4 rounded-full border border-slate-300 text-slate-400 hover:text-slate-600 flex items-center justify-center focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
                  aria-label="Xóa điểm đến"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              )}

              {/* Suggestions dropdown */}
              {showDestSuggestions && (
                <div className="absolute right-0 top-full mt-2 w-72 sm:w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 py-2 z-[100] max-h-72 overflow-y-auto">
                  <div className="px-3.5 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between border-b border-slate-100">
                    <span>Sân bay phổ biến</span>
                    <span className="text-[10px] text-slate-400 font-normal">Chọn điểm đến</span>
                  </div>
                  {destSuggestions.map((ap) => (
                    <button
                      key={ap.code}
                      type="button"
                      onClick={() => {
                        setDestination(ap.display);
                        setShowDestSuggestions(false);
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-blue-50 flex items-center justify-between text-xs transition cursor-pointer"
                    >
                      <div>
                        <span className="font-bold text-slate-800 block">
                          {ap.city} ({ap.code})
                        </span>
                        <span className="text-[11px] text-slate-400 block">
                          {ap.name}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-brand-primary bg-blue-50 px-2 py-0.5 rounded font-bold">
                        {ap.code}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Box 2: Date Picker Group (Col 7 to 10) */}
          <div className="lg:col-span-4 border border-slate-200 rounded-full bg-slate-50/70 hover:bg-white hover:border-brand-primary transition flex items-center px-4 py-2">
            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-xs text-slate-400 mr-2.5 flex-shrink-0">
              <CalendarDays className="w-4 h-4" />
            </div>

            {/* Ngày đi */}
            <div className="relative flex-1 flex items-center gap-1.5 min-w-0">
              <div className="flex-1 min-w-0">
                <span className="block text-[11px] text-slate-500 font-medium">
                  Ngày đi
                </span>
                <span
                  className={`block text-sm truncate ${
                    departDate
                      ? "font-bold text-brand-primary"
                      : "font-normal text-slate-400"
                  }`}
                >
                  {formatShortDate(departDate, "Chọn ngày đi...")}
                </span>
              </div>
              <input
                type="date"
                min={todayIso}
                value={departDate}
                onChange={(e) => {
                  const nextDepart = e.target.value;
                  setDepartDate(nextDepart);
                  if (nextDepart && returnDate && nextDepart > returnDate) {
                    setReturnDate(nextDepart);
                  }
                }}
                onClick={(e) => {
                  setShowOriginSuggestions(false);
                  setShowDestSuggestions(false);
                  setShowPassengerPicker(false);
                  try {
                    e.currentTarget.showPicker?.();
                  } catch {}
                }}
                aria-label="Chọn ngày đi"
                className="absolute inset-0 z-10 opacity-0 cursor-pointer w-full h-full"
              />
              {departDate && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDepartDate("");
                  }}
                  className="relative z-20 text-slate-400 hover:text-slate-600 focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 shrink-0"
                  title="Xóa ngày đi"
                >
                  <XCircle className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Vertical Separator */}
            <div className="h-7 w-[1px] bg-slate-300 mx-3"></div>

            {/* Ngày về */}
            <div
              className={`relative flex-1 flex items-center gap-1.5 min-w-0 ${tripType === "oneway" ? "opacity-40 pointer-events-none" : ""}`}
            >
              <div className="flex-1 min-w-0">
                <span className="block text-[11px] text-slate-500 font-medium">
                  Ngày về
                </span>
                <span
                  className={`block text-sm truncate ${
                    returnDate
                      ? "font-bold text-brand-primary"
                      : "font-normal text-slate-400"
                  }`}
                >
                  {formatShortDate(returnDate, "Chọn ngày về...")}
                </span>
              </div>
              <input
                type="date"
                min={departDate || todayIso}
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                onClick={(e) => {
                  if (tripType === "oneway") return;
                  setShowOriginSuggestions(false);
                  setShowDestSuggestions(false);
                  setShowPassengerPicker(false);
                  try {
                    e.currentTarget.showPicker?.();
                  } catch {}
                }}
                disabled={tripType === "oneway"}
                aria-label="Chọn ngày về"
                className="absolute inset-0 z-10 opacity-0 cursor-pointer w-full h-full"
              />
              {returnDate && tripType !== "oneway" && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setReturnDate("");
                  }}
                  className="relative z-20 text-slate-400 hover:text-slate-600 focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 shrink-0"
                  title="Xóa ngày về"
                >
                  <XCircle className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Box 3: Search Button (Col 11 to 12) */}
          <div className="lg:col-span-2">
            <button
              type="button"
              onClick={handleSearchSubmit}
              className="w-full h-[52px] bg-brand-primary hover:bg-brand-primaryDark active:scale-[0.99] text-white font-bold rounded-full shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 transition duration-200 text-sm tracking-wide"
            >
              <Search className="w-4 h-4" />
              <span>Tìm kiếm</span>
            </button>
          </div>
        </div>
        {searchError && (
          <p className="mt-2.5 px-2 text-xs font-medium text-terracotta-700" role="alert">
            {searchError}
          </p>
        )}
      </div>
    </div>
  );

  if (standaloneHero) {
    return (
      <div
        className="relative bg-cover bg-center overflow-visible pt-2 sm:pt-4 pb-32 sm:pb-44 flex flex-col justify-start z-20 min-h-[460px]"
        style={{
          backgroundImage: `linear-gradient(to bottom, rgba(15, 23, 42, 0.35), rgba(15, 23, 42, 0.65)), url('https://images.unsplash.com/photo-1476820865390-c52aeebb9891?auto=format&fit=crop&w=1920&q=80')`,
        }}
      >
        {widgetContent}
      </div>
    );
  }

  return widgetContent;
}
