import React, { useState, useRef, useEffect } from "react";
import {
  Baby,
  BedDouble,
  CalendarDays,
  ChevronDown,
  MapPin,
  Search,
  Users,
  X,
} from "lucide-react";
import { DynamicIcon } from "../layout";

// Danh sách các điểm đến & thành phố du lịch phổ biến tại Việt Nam
const POPULAR_DESTINATIONS = [
  { name: "Vũng Tàu", province: "Bà Rịa - Vũng Tàu", tag: "Biển & Nghỉ dưỡng", icon: "fa-umbrella-beach" },
  { name: "Đà Lạt", province: "Lâm Đồng", tag: "Cao nguyên & Mộng mơ", icon: "fa-mountain-sun" },
  { name: "Nha Trang", province: "Khánh Hòa", tag: "Vịnh biển đẹp nhất", icon: "fa-water" },
  { name: "Phú Quốc", province: "Kiên Giang", tag: "Đảo ngọc thiên đường", icon: "fa-island-tropical" },
  { name: "Đà Nẵng", province: "Thành phố đáng sống", tag: "Cầu Rồng & Mỹ Khê", icon: "fa-city" },
  { name: "Hội An", province: "Quảng Nam", tag: "Phố cổ di sản", icon: "fa-archway" },
  { name: "Quy Nhơn", province: "Bình Định", tag: "Biển xanh Kỳ Co", icon: "fa-compass" },
  { name: "Phan Thiết - Mũi Né", province: "Bình Thuận", tag: "Đồi cát bay", icon: "fa-sun" },
  { name: "Hạ Long", province: "Quảng Ninh", tag: "Kỳ quan thiên nhiên", icon: "fa-ship" },
  { name: "Sa Pa", province: "Lào Cai", tag: "Săn mây Fansipan", icon: "fa-cloud-sun" },
  { name: "TP. Hồ Chí Minh", province: "Miền Nam", tag: "Sôi động & Mua sắm", icon: "fa-building" },
  { name: "Hà Nội", province: "Miền Bắc", tag: "Thủ đô nghìn năm", icon: "fa-landmark" }
];

export default function HotelSearchWidget({
  initialValues = {},
  onSearch,
  standaloneHero = false,
}) {
  // Destination
  const [destination, setDestination] = useState(
    initialValues.destination || "Vũng Tàu"
  );
  const [showDestSuggestions, setShowDestSuggestions] = useState(false);
  const [destinationsList, setDestinationsList] = useState(POPULAR_DESTINATIONS);

  // Lấy danh sách điểm đến thực tế từ Catalog Service
  useEffect(() => {
    fetch('/api/v1/catalog/destinations')
      .then(res => res.json())
      .then(json => {
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          const apiDestinations = json.data.map(d => ({
            name: d.name.includes(' - ') ? d.name.split(' - ')[0] : d.name,
            province: d.province || d.region || 'Việt Nam',
            tag: (d.tags && d.tags[0]) || 'Điểm đến hot',
            icon: (d.name.toLowerCase().includes('biển') || d.name.toLowerCase().includes('vũng tàu') || d.name.toLowerCase().includes('phú quốc') || d.name.toLowerCase().includes('nha trang'))
              ? 'fa-umbrella-beach'
              : 'fa-mountain-sun'
          }));

          const combined = [...apiDestinations];
          POPULAR_DESTINATIONS.forEach(p => {
            if (!combined.some(c => c.name.toLowerCase() === p.name.toLowerCase())) {
              combined.push(p);
            }
          });
          setDestinationsList(combined);
        }
      })
      .catch(() => {});
  }, []);

  // Dates (format YYYY-MM-DD for standard date input)
  const [checkIn, setCheckIn] = useState(
    initialValues.checkIn || "2026-11-14"
  );
  const [checkOut, setCheckOut] = useState(
    initialValues.checkOut || "2026-11-15"
  );

  // Rooms & Guests Popover State
  const [rooms, setRooms] = useState(initialValues.rooms || 1);
  const [guests, setGuests] = useState(
    initialValues.guests || {
      adults: 2,
      children: 0,
    }
  );
  const [showGuestPicker, setShowGuestPicker] = useState(false);

  // Refs for outside click handling
  const destPickerRef = useRef(null);
  const guestPickerRef = useRef(null);

  // Auto close dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (
        destPickerRef.current &&
        !destPickerRef.current.contains(event.target)
      ) {
        setShowDestSuggestions(false);
      }
      if (
        guestPickerRef.current &&
        !guestPickerRef.current.contains(event.target)
      ) {
        setShowGuestPicker(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Tính số đêm lưu trú (Nights count)
  const calculateNights = () => {
    try {
      const d1 = new Date(checkIn);
      const d2 = new Date(checkOut);
      const diffTime = d2.getTime() - d1.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays > 0 ? diffDays : 1;
    } catch {
      return 1;
    }
  };

  const nightsCount = calculateNights();

  // Handlers
  const updateGuests = (type, delta) => {
    setGuests((prev) => {
      const newVal = Math.max(0, prev[type] + delta);
      if (type === "adults" && newVal < 1) return prev; // ít nhất 1 người lớn
      return { ...prev, [type]: newVal };
    });
  };

  const updateRooms = (delta) => {
    setRooms((prev) => Math.max(1, Math.min(10, prev + delta)));
  };

  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    if (onSearch) {
      onSearch({
        destination,
        checkIn,
        checkOut,
        nights: nightsCount,
        rooms,
        guests,
      });
    }
  };

  const widgetContent = (
    <div
      className={`w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${
        standaloneHero ? "pt-2 sm:pt-4 pb-4" : "py-2"
      } relative z-10`}
      data-purpose="hotel-search-widget"
    >
      {/* Main White Search Card */}
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200/80 p-4 sm:p-5 relative z-20">
        {/* Top Options Row: Phòng & Số khách Popover */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-100 text-sm">
          {/* Popover Selector: Phòng & Số khách */}
          <div className="relative z-30" ref={guestPickerRef}>
            <button
              type="button"
              onClick={() => setShowGuestPicker(!showGuestPicker)}
              className="flex items-center gap-2 font-medium text-slate-700 hover:text-brand-primary py-1 px-2.5 rounded-lg hover:bg-slate-50 transition"
            >
              <span className="text-slate-700 font-semibold">Phòng & Số khách:</span>
              <span className="flex items-center gap-1.5 font-bold text-slate-900">
                <BedDouble className="w-4 h-4 text-brand-primary" />
                <span className="text-brand-primary">{rooms}</span>
                <Users className="w-4 h-4 text-brand-primary ml-1" />
                <span className="text-brand-primary">{guests.adults}</span>
                <Baby className="w-4 h-4 text-slate-500 ml-1" />
                <span className="text-slate-600">{guests.children}</span>
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-1" />
            </button>

            {/* Guest & Room Picker Popover */}
            {showGuestPicker && (
              <div className="absolute left-0 top-full mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 p-5 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="space-y-4">
                  {/* Số phòng */}
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-800 text-sm">Số phòng</p>
                      <p className="text-xs text-slate-400">Tối đa 10 phòng</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => updateRooms(-1)}
                        disabled={rooms <= 1}
                        className="w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                      >
                        -
                      </button>
                      <span className="font-bold text-sm w-4 text-center">
                        {rooms}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateRooms(1)}
                        disabled={rooms >= 10}
                        className="w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-100"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Người lớn */}
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                    <div>
                      <p className="font-bold text-slate-800 text-sm">Người lớn</p>
                      <p className="text-xs text-slate-400">Từ 12 tuổi trở lên</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => updateGuests("adults", -1)}
                        disabled={guests.adults <= 1}
                        className="w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                      >
                        -
                      </button>
                      <span className="font-bold text-sm w-4 text-center">
                        {guests.adults}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateGuests("adults", 1)}
                        className="w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-100"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Trẻ em */}
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                    <div>
                      <p className="font-bold text-slate-800 text-sm">Trẻ em</p>
                      <p className="text-xs text-slate-400">0 - 11 tuổi</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => updateGuests("children", -1)}
                        disabled={guests.children <= 0}
                        className="w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                      >
                        -
                      </button>
                      <span className="font-bold text-sm w-4 text-center">
                        {guests.children}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateGuests("children", 1)}
                        className="w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-100"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowGuestPicker(false)}
                    className="w-full mt-2 py-2.5 bg-brand-primary text-white rounded-xl text-xs font-bold hover:bg-brand-primaryDark transition shadow-sm"
                  >
                    Xác nhận
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Search Fields Row: Destination + Dates + Search Button */}
        <div className="pt-3 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
          {/* Box 1: Destination Group (Col 1 to 5) */}
          <div
            ref={destPickerRef}
            className="lg:col-span-5 border border-slate-200 rounded-full bg-slate-50/70 hover:bg-white hover:border-brand-primary transition flex items-center px-4 py-2 relative z-30"
          >
            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-xs text-slate-400 mr-2.5 flex-shrink-0">
              <MapPin className="w-4 h-4 text-brand-primary" />
            </div>
            <div className="flex-1">
              <span className="block text-[11px] text-slate-500 font-medium">
                Địa điểm
              </span>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                onFocus={() => setShowDestSuggestions(true)}
                className="w-full bg-transparent p-0 text-sm font-bold text-brand-primary border-none focus:ring-0 truncate placeholder-slate-400"
                placeholder="Nhập thành phố, khách sạn, điểm đến..."
              />
            </div>
            {destination && (
              <button
                type="button"
                onClick={() => setDestination("")}
                className="w-5 h-5 rounded-full border border-slate-300 text-slate-400 hover:text-slate-600 flex items-center justify-center"
                aria-label="Xóa điểm đến"
              >
                <X className="w-3 h-3" />
              </button>
            )}

            {/* Suggestions Dropdown */}
            {showDestSuggestions && (
              <div className="absolute left-0 top-full mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 py-2.5 z-[100] max-h-72 overflow-y-auto">
                <div className="px-4 py-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between border-b border-slate-100">
                  <span>Điểm đến nổi bật</span>
                  <span className="text-[10px] text-slate-400 font-normal">Gợi ý cho bạn</span>
                </div>
                {destinationsList
                  .filter(dest => !destination || dest.name.toLowerCase().includes(destination.toLowerCase()) || dest.province.toLowerCase().includes(destination.toLowerCase()))
                  .map((dest) => (
                  <button
                    key={dest.name}
                    type="button"
                    onClick={() => {
                      setDestination(dest.name);
                      setShowDestSuggestions(false);
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-blue-50/80 flex items-center justify-between text-xs transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-lg bg-blue-50 text-brand-primary flex items-center justify-center flex-shrink-0">
                        <DynamicIcon name={dest.icon} className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <span className="font-bold text-slate-800 block text-sm">
                          {dest.name}
                        </span>
                        <span className="text-[11px] text-slate-400 block">
                          {dest.province}
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-medium">
                      {dest.tag}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Box 2: Date Picker Group (Col 6 to 10) */}
          <div className="lg:col-span-5 border border-slate-200 rounded-full bg-slate-50/70 hover:bg-white hover:border-brand-primary transition flex items-center px-4 py-2 relative z-20">
            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-xs text-slate-400 mr-2.5 flex-shrink-0">
              <CalendarDays className="w-4 h-4 text-brand-primary" />
            </div>

            {/* Nhận phòng */}
            <div className="flex-1">
              <span className="block text-[11px] text-slate-500 font-medium">
                Nhận phòng
              </span>
              <input
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="w-full bg-transparent p-0 text-sm font-bold text-brand-primary border-none focus:ring-0 cursor-pointer"
              />
            </div>

            {/* Vertical Separator */}
            <div className="h-7 w-[1px] bg-slate-300 mx-3"></div>

            {/* Trả phòng */}
            <div className="flex-1">
              <span className="block text-[11px] text-slate-500 font-medium">
                Trả phòng
              </span>
              <input
                type="date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="w-full bg-transparent p-0 text-sm font-bold text-brand-primary border-none focus:ring-0 cursor-pointer"
              />
            </div>

            {/* Pill hiển thị số đêm */}
            <div className="ml-2 bg-slate-200/80 text-slate-700 text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap shadow-xs">
              {nightsCount} đêm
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
      </div>
    </div>
  );

  if (standaloneHero) {
    return (
      <div
        className="relative bg-cover bg-center overflow-visible pt-2 sm:pt-4 pb-32 sm:pb-44 flex flex-col justify-start z-20 min-h-[460px]"
        style={{
          backgroundImage: `linear-gradient(to bottom, rgba(15, 23, 42, 0.4), rgba(15, 23, 42, 0.7)), url('https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1920&q=80')`,
        }}
      >
        {widgetContent}
      </div>
    );
  }

  return widgetContent;
}

