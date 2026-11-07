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

// Danh sách các điểm đến hấp dẫn thuần Việt Nam
const VIETNAM_DESTINATIONS = [
  { name: "Miền Tây", province: "Cần Thơ, Cà Mau, Bạc Liêu", tag: "Sông nước Chín Rồng", icon: "fa-water" },
  { name: "Đà Nẵng", province: "Miền Trung", tag: "Bà Nà Hills & Hội An", icon: "fa-city" },
  { name: "Hạ Long", province: "Quảng Ninh", tag: "Kỳ quan Vịnh Di Sản", icon: "fa-ship" },
  { name: "Phú Quốc", province: "Kiên Giang", tag: "Đảo Ngọc & Cáp treo Hòn Thơm", icon: "fa-umbrella-beach" },
  { name: "Đà Lạt", province: "Lâm Đồng", tag: "Thành phố Ngàn Hoa & Sương mù", icon: "fa-mountain-sun" },
  { name: "Nha Trang", province: "Khánh Hòa", tag: "Vịnh biển đảo VinWonders", icon: "fa-compass" },
  { name: "Sa Pa", province: "Lào Cai", tag: "Chinh phục Đỉnh Fansipan", icon: "fa-cloud-sun" },
  { name: "Hà Giang", province: "Đông Bắc", tag: "Cao nguyên đá Đồng Văn", icon: "fa-mountain" },
  { name: "Vũng Tàu", province: "Bà Rịa - Vũng Tàu", tag: "Bãi Trước & Bãi Sau", icon: "fa-sun" },
  { name: "Quy Nhơn", province: "Bình Định", tag: "Eo Gió & Kỳ Co hoang sơ", icon: "fa-archway" }
];

export default function TourSearchWidget({
  initialValues = {},
  onSearch,
  standaloneHero = false,
}) {
  // Loại tour: Cố định Trong nước theo yêu cầu (loại bỏ hoàn toàn Nước ngoài)
  const [tripType] = useState("domestic");

  // Điểm khởi hành (mặc định "Tất cả")
  const [departure, setDeparture] = useState(
    initialValues.departure || "Tất cả"
  );
  const [showDepDropdown, setShowDepDropdown] = useState(false);

  // Điểm đến (mặc định trống hoặc "Địa điểm bất kỳ...")
  const [destination, setDestination] = useState(
    initialValues.destination === "Tất cả" ? "" : (initialValues.destination || "")
  );
  const [showDestDropdown, setShowDestDropdown] = useState(false);
  const [destSearchInput, setDestSearchInput] = useState(destination);

  // Ngày đi (mặc định theo thiết kế ảnh 1: 08/11/2026 hoặc ngày hiện tại)
  const [departDate, setDepartDate] = useState(
    initialValues.departDate || "2026-11-08"
  );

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

  // Format date hiển thị DD/MM/YYYY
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
        tripType: "domestic",
        departure: departure || "Tất cả",
        destination: destination.trim() || "Tất cả",
        departDate: departDate,
      });
  };

  const handleClearDeparture = (e) => {
    e.stopPropagation();
    setDeparture("Tất cả");
  };

  const filteredDestinations = VIETNAM_DESTINATIONS.filter((d) =>
    destSearchInput
      ? d.name.toLowerCase().includes(destSearchInput.toLowerCase()) ||
        d.province.toLowerCase().includes(destSearchInput.toLowerCase())
      : true
  );

  const widgetContent = (
    <div className="w-full max-w-6xl mx-auto">
      {/* Search Bar Container bo tròn như ảnh 1 */}
      <div className="bg-white/95 backdrop-blur-md rounded-full p-2.5 sm:p-3 shadow-2xl border border-white/60 flex flex-col lg:flex-row items-center gap-2 sm:gap-3">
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
              <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-slate-100 py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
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
              <div className="absolute top-full left-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-slate-100 p-3 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="relative mb-2">
                  <i className="fa-solid fa-magnifying-glass absolute left-3 top-2.5 text-slate-400 text-xs"></i>
                  <input
                    type="text"
                    value={destSearchInput}
                    onChange={(e) => setDestSearchInput(e.target.value)}
                    placeholder="Tìm địa danh, tỉnh thành Việt Nam..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 font-medium"
                    autoFocus
                  />
                </div>
                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1 px-1">
                  Điểm đến thịnh hành tại Việt Nam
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
                            {dest.province} • {dest.tag}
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

          {/* Ô 3: Ngày đi */}
          <div className="relative">
            <div className="group bg-slate-50 hover:bg-slate-100/90 rounded-full px-4 py-2.5 flex items-center gap-3 transition-colors border border-transparent hover:border-slate-200">
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-slate-500 shadow-sm flex-shrink-0 group-hover:text-blue-600 transition-colors">
                <i className="fa-regular fa-calendar-days text-sm"></i>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[11px] font-medium text-slate-500 leading-tight">
                  Ngày đi
                </div>
                <div className="text-sm font-bold text-blue-600 truncate">
                  {formatDisplayDate(departDate)}
                </div>
              </div>
              {/* Native Date Input giấu overlay trên icon */}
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
      <section className="relative min-h-[440px] flex items-center justify-center px-4 py-16 overflow-hidden">
        {/* Nền phong cảnh du lịch Việt Nam sắc nét */}
        <div className="absolute inset-0 z-0">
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

