import React, { useState, useRef, useEffect } from "react";
import {
  BadgeCheck,
  CalendarDays,
  Check,
  ChevronDown,
  MapPin,
  Search,
  XCircle,
} from "lucide-react";

import {
  fetchTourOptionsWithFallback,
  matchesTourDestination,
  normalizeViText,
} from "./tourSearchUtils";

const ALL_DEPARTURE_OPTION = {
  id: "all",
  name: "Tất cả",
};

const DEFAULT_DEST_THUMB =
  "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=400&q=80";

export default function TourSearchWidget({
  initialValues = {},
  onSearch,
  standaloneHero = false,
}) {
  // Điểm khởi hành (mặc định "Tất cả" - hiển thị dạng placeholder cho tới khi chọn)
  const [departure, setDeparture] = useState(
    initialValues.departure || "Tất cả",
  );
  const [showDepDropdown, setShowDepDropdown] = useState(false);

  // Điểm đến lấy động từ Catalog Service (gõ trực tiếp ngay tại ô Điểm đến hoặc chọn gợi ý)
  const initialDest =
    initialValues.destination === "Tất cả"
      ? ""
      : initialValues.destination || "";
  const [destination, setDestination] = useState(initialDest);
  const [showDestDropdown, setShowDestDropdown] = useState(false);
  const [isDestFiltering, setIsDestFiltering] = useState(false);
  const [dbDestinations, setDbDestinations] = useState([]);
  const [dbTours, setDbTours] = useState([]);
  const [dbDepartures, setDbDepartures] = useState([ALL_DEPARTURE_OPTION]);

  // Ngày đi: để trống = "Tất cả ngày" để không làm mất tour khi chưa chọn ngày cụ thể
  const [departDate, setDepartDate] = useState(initialValues.departDate || "");

  const depRef = useRef(null);
  const destRef = useRef(null);
  const destInputRef = useRef(null);
  const dateInputRef = useRef(null);

  useEffect(() => {
    const nextDest =
      initialValues.destination === "Tất cả"
        ? ""
        : initialValues.destination || "";
    setDeparture(initialValues.departure || "Tất cả");
    setDestination(nextDest);
    setIsDestFiltering(false);
    setDepartDate(initialValues.departDate || "");
  }, [
    initialValues.departure,
    initialValues.destination,
    initialValues.departDate,
  ]);

  useEffect(() => {
    let isMounted = true;
    const loadTourOptions = async () => {
      const json = await fetchTourOptionsWithFallback();
      if (!isMounted || !json?.success) return;
      if (Array.isArray(json.departures)) {
        setDbDepartures([
          ALL_DEPARTURE_OPTION,
          ...json.departures
            .filter((d) => d?.name && d.name !== "Tất cả")
            .map((d) => ({
              id: normalizeViText(d.name),
              name: d.name,
            })),
        ]);
      }
      if (Array.isArray(json.destinations)) {
        setDbDestinations(json.destinations);
      }
      if (Array.isArray(json.tours)) {
        setDbTours(json.tours);
      }
    };

    loadTourOptions();
    return () => {
      isMounted = false;
    };
  }, []);

  // Click outside listener
  useEffect(() => {
    function handleClickOutside(event) {
      if (depRef.current && !depRef.current.contains(event.target)) {
        setShowDepDropdown(false);
      }
      if (destRef.current && !destRef.current.contains(event.target)) {
        setShowDestDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Format date hiển thị DD/MM/YYYY hoặc gợi ý tự chọn ngày
  const formatDisplayDate = (isoStr) => {
    if (!isoStr) return "Chọn ngày đi...";
    const parts = isoStr.split("-");
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return isoStr;
  };

  const handleSearchSubmit = (e) => {
    e?.preventDefault();
    const typedDest = (destination || "").trim();
    onSearch &&
      onSearch({
        tripType: "domestic",
        departure: departure || "Tất cả",
        destination: typedDest || "Tất cả",
        departDate: departDate || "",
      });
  };

  const handleClearDeparture = (e) => {
    e.stopPropagation();
    setDeparture("Tất cả");
  };

  const normalizedDestQuery = isDestFiltering
    ? normalizeViText(destination)
    : "";
  const visibleDestinations = React.useMemo(() => {
    if (!normalizedDestQuery) {
      return dbDestinations.slice(0, 4).map((d) => ({
        key: d.id || d.name,
        name: d.name,
        image: d.image || d.imageUrl || DEFAULT_DEST_THUMB,
      }));
    }

    if (dbTours.length > 0) {
      const matched = dbTours
        .filter((t) => matchesTourDestination(t, destination, true))
        .slice(0, 4)
        .map((t) => ({
          key: `tour_${t.id || t.title}`,
          name: t.title || t.location,
          image: t.image || DEFAULT_DEST_THUMB,
        }));
      if (matched.length > 0) return matched;
    }

    return dbDestinations
      .filter(
        (d) =>
          normalizeViText(d.name).includes(normalizedDestQuery) ||
          normalizeViText(d.province).includes(normalizedDestQuery) ||
          normalizeViText(d.region).includes(normalizedDestQuery),
      )
      .slice(0, 4)
      .map((d) => ({
        key: d.id || d.name,
        name: d.name,
        image: d.image || d.imageUrl || DEFAULT_DEST_THUMB,
      }));
  }, [dbDestinations, dbTours, destination, normalizedDestQuery]);
  const hasSpecificDeparture = Boolean(departure && departure !== "Tất cả");

  const widgetContent = (
    <div className="w-full max-w-6xl mx-auto">
      {/* Search Bar Container bo tròn */}
      <div
        className={`backdrop-blur-md rounded-full p-2.5 sm:p-3 flex flex-col lg:flex-row items-center gap-2 sm:gap-3 text-left ${
          standaloneHero
            ? "bg-white/95 shadow-2xl border border-white/60"
            : "bg-white shadow-sm border border-slate-200/80"
        }`}
      >
        {/* Nhãn / Radio Trong nước (ĐÃ LOẠI BỎ NƯỚC NGOÀI THEO YÊU CẦU) */}
        <div className="flex items-center gap-2 px-3 sm:px-4 py-2 border-b lg:border-b-0 lg:border-r border-slate-200 flex-shrink-0">
          <label className="flex items-center gap-2 text-sm font-bold text-slate-800 cursor-default select-none">
            <span className="w-4 h-4 rounded-full border-2 border-blue-600 flex items-center justify-center">
              <span className="w-2 h-2 rounded-full bg-blue-600"></span>
            </span>
            <span>Trong nước</span>
          </label>
        </div>

        {/* 3 Ô LỰA CHỌN THÔNG TIN TÌM KIẾM DẠNG CAPSULE */}
        <div className="w-full flex-1 grid grid-cols-1 md:grid-cols-3 gap-2 sm:gap-3">
          {/* Ô 1: Điểm khởi hành */}
          <div ref={depRef} className="relative">
            <div
              onClick={() => {
                setShowDepDropdown(!showDepDropdown);
                setShowDestDropdown(false);
              }}
              className={`group rounded-full px-4 py-2.5 cursor-pointer flex items-center gap-3 transition-all border ${
                showDepDropdown
                  ? "bg-white border-slate-300 shadow-sm"
                  : "bg-white border-slate-200/90 hover:border-slate-300"
              }`}
            >
              <div className="w-8 h-8 rounded-full border border-slate-200/80 bg-white flex items-center justify-center text-slate-600 flex-shrink-0 group-hover:text-blue-600 transition-colors">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0 text-left">
                <div className="text-[11px] font-medium text-slate-500 leading-tight">
                  Điểm khởi hành
                </div>
                <div
                  className={`text-sm truncate ${
                    hasSpecificDeparture
                      ? "font-bold text-blue-600"
                      : "font-normal text-slate-400"
                  }`}
                >
                  {hasSpecificDeparture ? departure : "Địa điểm bất kỳ..."}
                </div>
              </div>
              {hasSpecificDeparture ? (
                <button
                  type="button"
                  onClick={handleClearDeparture}
                  className="w-5 h-5 rounded-full text-slate-400 hover:text-slate-600 flex items-center justify-center text-xs flex-shrink-0 transition-colors focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
                  title="Xóa điểm khởi hành"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 transition-colors flex-shrink-0" />
              )}
            </div>

            {/* Dropdown chọn điểm khởi hành (độ rộng bằng ô trên, icon MapPin + dòng kẻ mảnh) */}
            {showDepDropdown && dbDepartures.length > 0 && (
              <div className="absolute top-full left-0 mt-2 w-full bg-white rounded-3xl shadow-[0_20px_50px_-15px_rgba(0,0,0,0.18)] border border-slate-100 px-3 py-1.5 z-[60] text-left animate-in fade-in zoom-in-95 duration-150">
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {dbDepartures.map((item) => {
                    const isSelected = departure === item.name;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setDeparture(item.name);
                          setShowDepDropdown(false);
                        }}
                        className={`w-full text-left px-2 py-3 text-sm flex items-center justify-between gap-2.5 transition-colors focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 ${
                          isSelected
                            ? "text-slate-900 font-semibold"
                            : "text-slate-600 hover:text-slate-900 font-normal"
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <MapPin
                            className={`w-4 h-4 shrink-0 ${
                              isSelected ? "text-slate-800" : "text-slate-400"
                            }`}
                          />
                          <span className="truncate">{item.name}</span>
                        </span>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Ô 2: Điểm đến (nhập trực tiếp ngay tại ô, dropdown ảnh tròn Điểm đến + Điểm tham quan) */}
          <div ref={destRef} className="relative">
            <div
              onClick={() => {
                setIsDestFiltering(false);
                setShowDestDropdown(true);
                setShowDepDropdown(false);
                destInputRef.current?.focus();
              }}
              className={`group rounded-full px-4 py-2.5 cursor-text flex items-center gap-3 transition-all border ${
                showDestDropdown
                  ? "bg-white border-slate-300 shadow-sm"
                  : "bg-white border-slate-200/90 hover:border-slate-300"
              }`}
            >
              <div className="w-8 h-8 rounded-full border border-slate-200/80 bg-white flex items-center justify-center text-slate-600 flex-shrink-0 group-hover:text-blue-600 transition-colors">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0 text-left">
                <div className="text-[11px] font-medium text-slate-500 leading-tight">
                  Điểm đến
                </div>
                <input
                  ref={destInputRef}
                  type="text"
                  value={destination}
                  onFocus={() => {
                    setIsDestFiltering(false);
                    setShowDestDropdown(true);
                    setShowDepDropdown(false);
                  }}
                  onChange={(e) => {
                    setDestination(e.target.value);
                    setIsDestFiltering(true);
                    setShowDestDropdown(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      setShowDestDropdown(false);
                      handleSearchSubmit(e);
                    }
                  }}
                  placeholder="Địa điểm bất kỳ..."
                  aria-label="Điểm đến"
                  className={`w-full border-0 bg-transparent p-0 text-sm leading-tight truncate placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 ${
                    destination
                      ? "font-bold text-blue-600"
                      : "font-normal text-slate-700"
                  }`}
                />
              </div>
              {destination ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDestination("");
                    setIsDestFiltering(false);
                    destInputRef.current?.focus();
                  }}
                  className="w-5 h-5 rounded-full text-slate-400 hover:text-slate-600 flex items-center justify-center text-xs flex-shrink-0 transition-colors focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
                  title="Xóa điểm đến"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 transition-colors flex-shrink-0" />
              )}
            </div>

            {/* Dropdown gợi ý Điểm đến (độ rộng bằng ô trên, ảnh tròn + tên, không lặp chữ Điểm đến) */}
            {showDestDropdown && visibleDestinations.length > 0 && (
              <div className="absolute top-full left-0 mt-2 w-full bg-white rounded-3xl shadow-[0_20px_50px_-15px_rgba(0,0,0,0.18)] border border-slate-100 p-2.5 z-[60] text-left animate-in fade-in zoom-in-95 duration-150">
                <div className="space-y-1">
                  {visibleDestinations.map((dest) => {
                    const isSelected =
                      normalizeViText(destination) ===
                      normalizeViText(dest.name);
                    return (
                      <button
                        key={dest.key}
                        type="button"
                        onClick={() => {
                          setDestination(dest.name);
                          setIsDestFiltering(false);
                          setShowDestDropdown(false);
                        }}
                        className={`w-full text-left px-2.5 py-2 rounded-2xl flex items-center justify-between transition-colors focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 ${
                          isSelected
                            ? "bg-blue-50/80 text-blue-700 font-semibold"
                            : "hover:bg-slate-50 text-slate-800 font-normal"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={dest.image || DEFAULT_DEST_THUMB}
                            alt={dest.name}
                            className="w-10 h-10 rounded-full object-cover shrink-0 bg-slate-100"
                          />
                          <span className="text-sm truncate">{dest.name}</span>
                        </div>
                        {isSelected && (
                          <Check className="w-4 h-4 text-blue-600 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Ô 3: Ngày đi (khách tự chọn qua lịch trình duyệt) */}
          <div className="relative">
            <div className="group bg-white border border-slate-200/90 hover:border-slate-300 rounded-full px-4 py-2.5 flex items-center gap-3 transition-colors relative cursor-pointer">
              <div className="w-8 h-8 rounded-full border border-slate-200/80 bg-white flex items-center justify-center text-slate-600 flex-shrink-0 group-hover:text-blue-600 transition-colors">
                <CalendarDays className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0 text-left">
                <div className="text-[11px] font-medium text-slate-500 leading-tight">
                  Ngày đi
                </div>
                <div
                  className={`text-sm truncate ${
                    departDate
                      ? "font-bold text-blue-600"
                      : "font-normal text-slate-400"
                  }`}
                >
                  {formatDisplayDate(departDate)}
                </div>
              </div>
              <input
                ref={dateInputRef}
                type="date"
                value={departDate}
                onChange={(e) => setDepartDate(e.target.value)}
                onClick={(e) => {
                  setShowDepDropdown(false);
                  setShowDestDropdown(false);
                  try {
                    e.currentTarget.showPicker?.();
                  } catch {
                    // fallback to native browser date click
                  }
                }}
                aria-label="Chọn ngày đi"
                className="absolute inset-0 z-10 opacity-0 cursor-pointer w-full h-full"
              />
              {departDate ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDepartDate("");
                  }}
                  className="relative z-20 w-5 h-5 rounded-full text-slate-400 hover:text-slate-600 flex items-center justify-center text-xs flex-shrink-0 transition-colors"
                  title="Xóa ngày đã chọn"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 transition-colors pointer-events-none" />
              )}
            </div>
          </div>
        </div>

        {/* Ô 4: Nút "Tìm kiếm" Xanh dương bo tròn */}
        <button
          type="button"
          onClick={handleSearchSubmit}
          className="w-full lg:w-auto bg-brand-primary hover:bg-blue-700 active:bg-blue-800 text-white font-bold px-7 py-3 rounded-full flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 transition-all hover:shadow-xl hover:scale-[1.02] flex-shrink-0"
        >
          <Search className="w-4 h-4" />
          <span className="text-sm">Tìm kiếm</span>
        </button>
      </div>
    </div>
  );

  // Nếu hiển thị dạng Hero độc lập (khi truy cập /tours)
  if (standaloneHero) {
    return (
      <section className="relative z-30 min-h-[460px] flex flex-col justify-start px-4 pt-6 sm:pt-8 pb-28 sm:pb-36">
        {/* Nền phong cảnh du lịch Việt Nam sắc nét */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
            alt="Du lịch Việt Nam trọn gói"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-900/60 via-slate-900/30 to-slate-900/70 backdrop-blur-[1px]"></div>
        </div>

        <div className="relative z-10 w-full max-w-6xl mx-auto text-center space-y-3 sm:space-y-4">
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight drop-shadow-md">
            Tour Du Lịch Trong Nước
          </h1>
          <p className="text-slate-200 text-sm sm:text-base max-w-2xl mx-auto drop-shadow">
            Khởi hành từ khắp mọi miền tổ quốc. Cam kết dịch vụ tiêu chuẩn, lịch
            khởi hành liên tục, hướng dẫn viên chuyên nghiệp.
          </p>

          {/* Render thanh tìm kiếm chuẩn Hình 1 */}
          <div className="pt-2">{widgetContent}</div>
        </div>
      </section>
    );
  }

  // Render widget thông thường
  return widgetContent;
}
