import React, { useState, useRef, useEffect } from "react";

// Danh sách các điểm khởi hành
const POPULAR_DEPARTURES = [
  { id: "all", name: "Tất cả", desc: "Mọi điểm xuất phát" },
  { id: "sgn", name: "TP. Hồ Chí Minh", desc: "Sân bay Tân Sơn Nhất / Bến xe Miền Đông" },
  { id: "han", name: "Hà Nội", desc: "Sân bay Nội Bài / Trung tâm Thủ đô" },
  { id: "dad", name: "Đà Nẵng", desc: "Sân bay Quốc tế Đà Nẵng" },
  { id: "vca", name: "Cần Thơ", desc: "Sân bay Trà Nóc / Tây Đô" },
  { id: "hph", name: "Hải Phòng", desc: "Sân bay Cát Bi" }
];

// Danh sách điểm đến combo nghỉ dưỡng nổi tiếng Việt Nam
const POPULAR_DESTINATIONS = [
  { name: "Đà Nẵng", desc: "Biển Mỹ Khê & Furama, Marriott 5 sao", icon: "fa-city" },
  { name: "Phú Quốc", desc: "Bãi Dài, Vinpearl Resort & Safari", icon: "fa-umbrella-beach" },
  { name: "Vũng Tàu", desc: "The Imperial Hotel 5 sao & Bãi Sau", icon: "fa-sun" },
  { name: "Nha Trang", desc: "Vịnh Nha Trang & Amiana Resort", icon: "fa-water" },
  { name: "Quy Nhơn", desc: "FLC Luxury Resort & Biển Kỳ Co", icon: "fa-compass" },
  { name: "Đà Lạt", desc: "Hồ Tuyền Lâm & Edensee Resort", icon: "fa-mountain-sun" },
  { name: "Sa Pa", desc: "Silk Path Grand & Đỉnh Fansipan", icon: "fa-cloud-sun" },
  { name: "Hạ Long", desc: "Du thuyền 5 sao vịnh Di Sản", icon: "fa-ship" }
];

export default function ComboSearchWidget({
  initialValues = {},
  onSearch,
  standaloneHero = false,
}) {
  // Loại hình combo: 'all' | 'flight_hotel' | 'car_hotel'
  const [comboType, setComboType] = useState(initialValues.comboType || "all");

  // Điểm khởi hành (Mặc định: "Tất cả")
  const [departure, setDeparture] = useState(initialValues.departure || "Tất cả");
  const [showDepDropdown, setShowDepDropdown] = useState(false);

  // Điểm đến (Mặc định: "" hoặc theo initialValues)
  const [destination, setDestination] = useState(
    initialValues.destination === "Tất cả" ? "" : (initialValues.destination || "")
  );
  const [showDestDropdown, setShowDestDropdown] = useState(false);
  const [destSearchInput, setDestSearchInput] = useState(destination);

  // Ngày đi (Mặc định: 08/11/2026)
  const [departDate, setDepartDate] = useState(
    initialValues.departDate || "2026-11-08"
  );

  // Thời gian lưu trú
  const [duration, setDuration] = useState(initialValues.duration || "3 ngày 2 đêm");

  const depRef = useRef(null);
  const destRef = useRef(null);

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

  const formatDisplayDate = (isoStr) => {
    if (!isoStr) return "08/11/2026";
    const parts = isoStr.split("-");
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return isoStr;
  };

  const handleSearchSubmit = (e) => {
    e?.preventDefault();
    onSearch &&
      onSearch({
        comboType,
        departure: departure || "Tất cả",
        destination: destination.trim() || "Tất cả",
        departDate,
        duration,
      });
  };

  const filteredDestinations = POPULAR_DESTINATIONS.filter((d) =>
    destSearchInput
      ? d.name.toLowerCase().includes(destSearchInput.toLowerCase()) ||
        d.desc.toLowerCase().includes(destSearchInput.toLowerCase())
      : true
  );

  const widgetContent = (
    <div className="w-full max-w-6xl mx-auto space-y-3">
      {/* 1. Bộ chọn loại gói combo nhanh phía trên thanh tìm kiếm */}
      <div className="flex items-center justify-center sm:justify-start gap-2 px-2">
        <button
          type="button"
          onClick={() => setComboType("all")}
          className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 ${
            comboType === "all"
              ? "bg-blue-600 text-white ring-2 ring-blue-300"
              : "bg-white/90 hover:bg-white text-slate-700 border border-slate-200/80"
          }`}
        >
          <i className="fa-solid fa-layer-group text-[11px]"></i>
          <span>Tất cả Combo</span>
        </button>
        <button
          type="button"
          onClick={() => setComboType("flight_hotel")}
          className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 ${
            comboType === "flight_hotel"
              ? "bg-blue-600 text-white ring-2 ring-blue-300"
              : "bg-white/90 hover:bg-white text-slate-700 border border-slate-200/80"
          }`}
        >
          <i className="fa-solid fa-plane-departure text-[11px]"></i>
          <span>Vé máy bay + Khách sạn</span>
        </button>
        <button
          type="button"
          onClick={() => setComboType("car_hotel")}
          className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 ${
            comboType === "car_hotel"
              ? "bg-blue-600 text-white ring-2 ring-blue-300"
              : "bg-white/90 hover:bg-white text-slate-700 border border-slate-200/80"
          }`}
        >
          <i className="fa-solid fa-van-shuttle text-[11px]"></i>
          <span>Xe Limousine + Khách sạn</span>
        </button>
      </div>

      {/* 2. Thanh tìm kiếm Capsule bo tròn phong cách đồng bộ */}
      <div className="bg-white/95 backdrop-blur-md rounded-full p-2.5 sm:p-3 shadow-2xl border border-white/60 flex flex-col lg:flex-row items-center gap-2 sm:gap-3">
        {/* Nhãn Tiết Kiệm Nổi Bật */}
        <div className="flex items-center gap-2 px-3 sm:px-4 py-1.5 border-b lg:border-b-0 lg:border-r border-slate-200 flex-shrink-0">
          <span className="w-8 h-8 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center text-sm shadow-xs font-black">
            %
          </span>
          <div className="text-left">
            <div className="text-[10px] uppercase font-bold text-rose-600 leading-tight">
              Combo Giảm Sốc
            </div>
            <div className="text-xs font-black text-slate-800">
              Tiết kiệm tới 35%
            </div>
          </div>
        </div>

        {/* 3 Ô LỰA CHỌN CAPSULE */}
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
              {departure !== "Tất cả" && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeparture("Tất cả");
                  }}
                  className="w-5 h-5 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-500 flex items-center justify-center text-xs flex-shrink-0 transition-colors"
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              )}
            </div>

            {/* Dropdown điểm khởi hành */}
            {showDepDropdown && (
              <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-slate-100 py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Nơi bạn khởi hành
                </div>
                <div className="max-h-60 overflow-y-auto divide-y divide-slate-50">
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

          {/* Ô 2: Điểm đến nghỉ dưỡng */}
          <div ref={destRef} className="relative">
            <div
              onClick={() => {
                setShowDestDropdown(!showDestDropdown);
                setShowDepDropdown(false);
              }}
              className="group bg-slate-50 hover:bg-slate-100/90 rounded-full px-4 py-2.5 cursor-pointer flex items-center gap-3 transition-colors border border-transparent hover:border-slate-200"
            >
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-slate-500 shadow-sm flex-shrink-0 group-hover:text-blue-600 transition-colors">
                <i className="fa-solid fa-hotel text-sm"></i>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[11px] font-medium text-slate-500 leading-tight">
                  Điểm đến nghỉ dưỡng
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
                  className="w-5 h-5 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-500 flex items-center justify-center text-xs flex-shrink-0 transition-colors"
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              )}
            </div>

            {/* Dropdown điểm đến */}
            {showDestDropdown && (
              <div className="absolute top-full left-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-slate-100 p-3 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="relative mb-2">
                  <i className="fa-solid fa-magnifying-glass absolute left-3 top-2.5 text-slate-400 text-xs"></i>
                  <input
                    type="text"
                    value={destSearchInput}
                    onChange={(e) => setDestSearchInput(e.target.value)}
                    placeholder="Tìm điểm đến (Đà Nẵng, Phú Quốc...)"
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 font-medium"
                    autoFocus
                  />
                </div>
                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1 px-1">
                  Điểm đến Combo Hot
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
                    <span>Tất cả điểm đến</span>
                    {!destination && <i className="fa-solid fa-check text-blue-600"></i>}
                  </button>
                  {filteredDestinations.map((dest, idx) => (
                    <button
                      key={idx}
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
                        <i className={`fa-solid ${dest.icon} text-slate-400 text-xs w-4`}></i>
                        <div>
                          <div className="text-xs font-semibold">{dest.name}</div>
                          <div className="text-[10px] text-slate-400">
                            {dest.desc}
                          </div>
                        </div>
                      </div>
                      {destination === dest.name && (
                        <i className="fa-solid fa-check text-blue-600 text-xs"></i>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Ô 3: Ngày đi & Thời gian */}
          <div className="relative">
            <div className="group bg-slate-50 hover:bg-slate-100/90 rounded-full px-4 py-2.5 flex items-center gap-3 transition-colors border border-transparent hover:border-slate-200">
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-slate-500 shadow-sm flex-shrink-0 group-hover:text-blue-600 transition-colors">
                <i className="fa-regular fa-calendar-days text-sm"></i>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[11px] font-medium text-slate-500 leading-tight">
                  Ngày khởi hành
                </div>
                <div className="text-sm font-bold text-blue-600 truncate">
                  {formatDisplayDate(departDate)}
                </div>
              </div>
              {/* Badge thời gian lưu trú */}
              <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full flex-shrink-0">
                {duration}
              </span>
              <input
                type="date"
                value={departDate}
                onChange={(e) => setDepartDate(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                title="Chọn ngày khởi hành"
              />
            </div>
          </div>
        </div>

        {/* Nút Tìm Kiếm Combo Bo Tròn Xanh Dương */}
        <button
          type="button"
          onClick={handleSearchSubmit}
          className="w-full lg:w-auto bg-[#0055d4] hover:bg-blue-700 active:bg-blue-800 text-white font-bold px-7 py-3 rounded-full flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 transition-all hover:scale-[1.02] flex-shrink-0"
        >
          <i className="fa-solid fa-magnifying-glass text-sm"></i>
          <span className="text-sm">Tìm kiếm</span>
        </button>
      </div>
    </div>
  );

  // Hiển thị Hero độc lập khi vào thẳng /combos
  if (standaloneHero) {
    return (
      <section className="relative z-30 min-h-[460px] flex items-center justify-center px-4 py-16">
        {/* Nền resort & du thuyền sang trọng */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1920&q=80"
            alt="Combo Tiết Kiệm Nghỉ Dưỡng"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-900/65 via-slate-900/35 to-slate-900/75 backdrop-blur-[1px]"></div>
        </div>

        <div className="relative z-10 w-full max-w-6xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 bg-rose-500/90 backdrop-blur-md px-4 py-1.5 rounded-full border border-rose-300/40 text-white text-xs font-bold tracking-wide uppercase shadow-lg">
            <i className="fa-solid fa-fire text-yellow-300"></i>
            Combo Vé Máy Bay & Khách Sạn 4-5 Sao Ưu Đãi Tới 35%
          </div>
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight drop-shadow-md">
            Combo Tiết Kiệm Du Lịch
          </h1>
          <p className="text-slate-200 text-sm sm:text-base max-w-2xl mx-auto drop-shadow">
            Đặt trọn gói Vé máy bay / Xe đưa đón cùng Khách sạn, Resort cao cấp. Giá tốt hơn đặt lẻ đến 35%, tặng kèm bữa sáng buffet & xe đưa đón sân bay.
          </p>

          <div className="pt-2">
            {widgetContent}
          </div>
        </div>
      </section>
    );
  }

  return widgetContent;
}

