import React, { useState, useRef, useEffect } from "react";

// Danh sách các điểm khởi hành phổ biến tại Việt Nam
const POPULAR_DEPARTURES = [
  { id: "all", name: "Tất cả", desc: "Khởi hành từ mọi miền đất nước" },
  { id: "sgn", name: "TP. Hồ Chí Minh", desc: "Sân bay Tân Sơn Nhất / Trung tâm TP" },
  { id: "han", name: "Hà Nội", desc: "Sân bay Nội Bài / Phố Cổ" },
  { id: "dad", name: "Đà Nẵng", desc: "Sân bay Đà Nẵng / Trung tâm TP" },
  { id: "vca", name: "Cần Thơ", desc: "Thủ phủ Miền Tây sông nước" },
  { id: "vii", name: "Vinh", desc: "Sân bay Vinh / Nghệ An" },
  { id: "hph", name: "Hải Phòng", desc: "Thành phố Hoa Phượng Đỏ" },
  { id: "cxr", name: "Nha Trang", desc: "Thành phố biển Khánh Hòa" }
];

function normalizeViText(str = "") {
  return String(str)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

export default function TourSearchWidget({
  initialValues = {},
  onSearch,
  standaloneHero = false,
}) {
  // Điểm khởi hành (mặc định "Tất cả")
  const [departure, setDeparture] = useState(
    initialValues.departure || "Tất cả"
  );
  const [showDepDropdown, setShowDepDropdown] = useState(false);

  // Điểm đến lấy động từ Catalog Service (hỗ trợ gõ trực tiếp hoặc chọn gợi ý)
  const initialDest =
    initialValues.destination === "Tất cả" ? "" : initialValues.destination || "";
  const [destination, setDestination] = useState(initialDest);
  const [showDestDropdown, setShowDestDropdown] = useState(false);
  const [destSearchInput, setDestSearchInput] = useState(initialDest);
  const [dbDestinations, setDbDestinations] = useState([]);

  // Ngày đi: để trống = "Tất cả ngày" để không làm mất tour khi chưa chọn ngày cụ thể
  const [departDate, setDepartDate] = useState(initialValues.departDate || "");

  const depRef = useRef(null);
  const destRef = useRef(null);
  const dateInputRef = useRef(null);

  useEffect(() => {
    const nextDest =
      initialValues.destination === "Tất cả" ? "" : initialValues.destination || "";
    setDeparture(initialValues.departure || "Tất cả");
    setDestination(nextDest);
    setDestSearchInput(nextDest);
    setDepartDate(initialValues.departDate || "");
  }, [
    initialValues.departure,
    initialValues.destination,
    initialValues.departDate,
  ]);

  useEffect(() => {
    let isMounted = true;
    fetch("/api/v1/catalog/destinations")
      .then((res) => res.json())
      .then((json) => {
        if (isMounted && json.success && Array.isArray(json.data)) {
          setDbDestinations(json.data);
        }
      })
      .catch(() => {
        if (isMounted) setDbDestinations([]);
      });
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
    const typedDest = (destination || destSearchInput || "").trim();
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

  const normalizedDestQuery = normalizeViText(destSearchInput);
  const filteredDestinations = dbDestinations.filter((d) => {
    if (!normalizedDestQuery) return true;
    return (
      normalizeViText(d.name).includes(normalizedDestQuery) ||
      normalizeViText(d.province).includes(normalizedDestQuery) ||
      normalizeViText(d.region).includes(normalizedDestQuery)
    );
  });

  const widgetContent = (
    <div className="w-full max-w-6xl mx-auto">
      {/* Search Bar Container bo tròn */}
      <div
        className={`backdrop-blur-md rounded-full p-2.5 sm:p-3 flex flex-col lg:flex-row items-center gap-2 sm:gap-3 ${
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
              className="group bg-slate-50 hover:bg-slate-100/90 rounded-full px-4 py-2.5 cursor-pointer flex items-center gap-3 transition-colors border border-transparent hover:border-slate-200"
            >
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-slate-500 shadow-sm flex-shrink-0 group-hover:text-blue-600 transition-colors">
                <i className="fa-solid fa-location-dot text-sm"></i>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[11px] font-medium text-slate-500 leading-tight">
                  Điểm khởi hành
                </div>
                <div className="text-sm font-bold text-blue-600 truncate">
                  {departure}
                </div>
              </div>
              <button
                type="button"
                onClick={handleClearDeparture}
                className="w-5 h-5 rounded-full text-slate-400 hover:text-slate-600 flex items-center justify-center text-xs flex-shrink-0 transition-colors"
                title="Đặt lại Tất cả"
              >
                <i className="fa-regular fa-circle-xmark text-sm"></i>
              </button>
            </div>

            {/* Dropdown chọn điểm khởi hành */}
            {showDepDropdown && (
              <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-slate-100 py-2 z-[60] text-left animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Chọn nơi xuất phát
                </div>
                <div className="max-h-64 overflow-y-auto divide-y divide-slate-50">
                  {POPULAR_DEPARTURES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setDeparture(item.name);
                        setShowDepDropdown(false);
                      }}
                      className={`w-full text-left px-3 py-2.5 hover:bg-blue-50/70 flex items-center justify-between transition-colors ${
                        departure === item.name
                          ? "bg-blue-50/90 text-blue-700 font-bold"
                          : "text-slate-700 font-medium"
                      }`}
                    >
                      <div>
                        <div className="text-sm">{item.name}</div>
                        <div className="text-[11px] text-slate-400 font-normal">
                          {item.desc}
                        </div>
                      </div>
                      {departure === item.name && (
                        <i className="fa-solid fa-check text-blue-600 text-xs"></i>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Ô 2: Điểm đến */}
          <div ref={destRef} className="relative">
            <div
              onClick={() => {
                setShowDestDropdown(!showDestDropdown);
                setShowDepDropdown(false);
              }}
              className="group bg-slate-50 hover:bg-slate-100/90 rounded-full px-4 py-2.5 cursor-pointer flex items-center gap-3 transition-colors border border-transparent hover:border-slate-200"
            >
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-slate-500 shadow-sm flex-shrink-0 group-hover:text-blue-600 transition-colors">
                <i className="fa-solid fa-location-dot text-sm"></i>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[11px] font-medium text-slate-500 leading-tight">
                  Điểm đến
                </div>
                <div className="text-sm font-semibold truncate">
                  {destination ? (
                    <span className="text-blue-600 font-bold">{destination}</span>
                  ) : (
                    <span className="text-slate-400 font-normal">
                      Địa điểm bất kỳ...
                    </span>
                  )}
                </div>
              </div>
              {destination && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDestination("");
                    setDestSearchInput("");
                  }}
                  className="w-5 h-5 rounded-full text-slate-400 hover:text-slate-600 flex items-center justify-center text-xs flex-shrink-0 transition-colors"
                >
                  <i className="fa-regular fa-circle-xmark text-sm"></i>
                </button>
              )}
            </div>

            {/* Dropdown gợi ý điểm đến Việt Nam */}
            {showDestDropdown && (
              <div className="absolute top-full left-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-slate-100 p-3 z-[60] text-left animate-in fade-in zoom-in-95 duration-150">
                <div className="relative mb-2">
                  <i className="fa-solid fa-magnifying-glass absolute left-3 top-2.5 text-slate-400 text-xs"></i>
                  <input
                    type="text"
                    value={destSearchInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDestSearchInput(val);
                      setDestination(val);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        setShowDestDropdown(false);
                        handleSearchSubmit(e);
                      }
                    }}
                    placeholder="Gõ tên điểm đến, tỉnh thành..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 font-medium"
                    autoFocus
                  />
                </div>
                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1 px-1">
                  Điểm đến từ cơ sở dữ liệu
                </div>
                <div className="max-h-60 overflow-y-auto space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setDestination("");
                      setDestSearchInput("");
                      setShowDestDropdown(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between ${
                      !destination
                        ? "bg-blue-50 text-blue-700 font-bold"
                        : "hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <span>Tất cả các điểm đến</span>
                    {!destination && <i className="fa-solid fa-check text-blue-600"></i>}
                  </button>
                  {filteredDestinations.map((dest) => (
                    <button
                      key={dest.id || dest.name}
                      type="button"
                      onClick={() => {
                        setDestination(dest.name);
                        setDestSearchInput(dest.name);
                        setShowDestDropdown(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between transition-colors ${
                        destination === dest.name
                          ? "bg-blue-50 text-blue-700 font-bold"
                          : "hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <i className="fa-solid fa-map-pin text-slate-400 text-xs w-4"></i>
                        <div>
                          <div className="text-xs font-semibold">{dest.name}</div>
                          <div className="text-[10px] text-slate-400">
                            {dest.province} {dest.region ? `• ${dest.region}` : ""}
                          </div>
                        </div>
                      </div>
                      {destination === dest.name && (
                        <i className="fa-solid fa-check text-blue-600 text-xs"></i>
                      )}
                    </button>
                  ))}
                  {filteredDestinations.length === 0 && (
                    <div className="px-3 py-2 text-xs text-slate-500">
                      Nhấn <strong>Tìm kiếm</strong> để lọc theo từ khóa &ldquo;{destSearchInput}&rdquo;.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Ô 3: Ngày đi (khách tự chọn qua lịch trình duyệt) */}
          <div className="relative">
            <div className="group bg-slate-50 hover:bg-slate-100/90 rounded-full px-4 py-2.5 flex items-center gap-3 transition-colors border border-transparent hover:border-slate-200 relative cursor-pointer">
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-slate-500 shadow-sm flex-shrink-0 group-hover:text-blue-600 transition-colors">
                <i className="fa-regular fa-calendar-days text-sm"></i>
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
                  <i className="fa-regular fa-circle-xmark text-sm"></i>
                </button>
              ) : (
                <i className="fa-solid fa-chevron-down text-[11px] text-slate-400 group-hover:text-blue-600 transition-colors pointer-events-none"></i>
              )}
            </div>
          </div>
        </div>

        {/* Ô 4: Nút "Tìm kiếm" Xanh dương bo tròn */}
        <button
          type="button"
          onClick={handleSearchSubmit}
          className="w-full lg:w-auto bg-[#0055d4] hover:bg-blue-700 active:bg-blue-800 text-white font-bold px-7 py-3 rounded-full flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 transition-all hover:shadow-xl hover:scale-[1.02] flex-shrink-0"
        >
          <i className="fa-solid fa-magnifying-glass text-sm"></i>
          <span className="text-sm">Tìm kiếm</span>
        </button>
      </div>
    </div>
  );

  // Nếu hiển thị dạng Hero độc lập (khi truy cập /tours)
  if (standaloneHero) {
    return (
      <section className="relative z-30 min-h-[460px] flex items-center justify-center px-4 py-16">
        {/* Nền phong cảnh du lịch Việt Nam sắc nét */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1920&q=80"
            alt="Du lịch Việt Nam trọn gói"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-900/60 via-slate-900/30 to-slate-900/70 backdrop-blur-[1px]"></div>
        </div>

        <div className="relative z-10 w-full max-w-6xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/30 text-white text-xs font-semibold tracking-wide uppercase shadow-sm">
            <i className="fa-solid fa-certificate text-amber-300"></i>
            Hành trình trọn gói khám phá đất nước hình chữ S
          </div>
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight drop-shadow-md">
            Tour Du Lịch Trong Nước
          </h1>
          <p className="text-slate-200 text-sm sm:text-base max-w-2xl mx-auto drop-shadow">
            Khởi hành từ khắp mọi miền tổ quốc. Cam kết dịch vụ tiêu chuẩn, lịch khởi hành liên tục, hướng dẫn viên chuyên nghiệp.
          </p>

          {/* Render thanh tìm kiếm chuẩn Hình 1 */}
          <div className="pt-2">
            {widgetContent}
          </div>
        </div>
      </section>
    );
  }

  // Render widget thông thường
  return widgetContent;
}

