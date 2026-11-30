import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUp,
  Award,
  Bus,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Eye,
  IdCard,
  Info,
  LayoutGrid,
  List,
  Phone,
  Plane,
  SlidersHorizontal,
} from "lucide-react";
import TourQuickViewModal from "./TourQuickViewModal";
import TourSearchWidget from "./TourSearchWidget";

// Danh sách điểm khởi hành phổ biến
const BASE_DEPARTURES = [
  "Tất cả",
  "TP. Hồ Chí Minh",
  "Vinh",
  "Hà Nội",
  "Đà Nẵng",
  "Cần Thơ",
  "Hải Phòng",
  "Nha Trang",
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

export default function TourSearchResultsView({
  searchParams = {},
  onBackToHome,
  onBookTour,
  onUpdateSearch,
  onReopenSearch,
}) {
  // Tour list & destinations state từ Catalog Service Backend
  const [tours, setTours] = useState([]);
  const [dbDestinations, setDbDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("list"); // 'list' | 'grid'
  const [sortBy, setSortBy] = useState("date_asc"); // 'date_asc' | 'price_asc' | 'price_desc' | 'rating_desc'

  // Modal xem nhanh
  const [quickViewTour, setQuickViewTour] = useState(null);

  // Bộ lọc đồng bộ với searchParams
  const [selectedCalendarDay, setSelectedCalendarDay] = useState(null);
  const [selectedDepartDate, setSelectedDepartDate] = useState(
    searchParams.departDate || "",
  );
  const [selectedDestination, setSelectedDestination] = useState(
    searchParams.destination && searchParams.destination !== "Tất cả"
      ? searchParams.destination
      : "Tất cả điểm đến",
  );
  const [selectedDeparture, setSelectedDeparture] = useState(
    searchParams.departure || "Tất cả",
  );
  const [calendarMonth, setCalendarMonth] = useState(() => {
    if (searchParams.departDate && /^\d{4}-\d{2}/.test(searchParams.departDate)) {
      return searchParams.departDate.slice(0, 7);
    }
    return "2026-11";
  });
  const [selectedTiers, setSelectedTiers] = useState([]);
  const [selectedTransports, setSelectedTransports] = useState([]);
  const [selectedPriceRanges, setSelectedPriceRanges] = useState([]);
  const [esgLeiOnly, setEsgLeiOnly] = useState(false);

  // Đồng bộ khi searchParams thay đổi từ TourSearchWidget
  useEffect(() => {
    setSelectedDestination(
      searchParams.destination && searchParams.destination !== "Tất cả"
        ? searchParams.destination
        : "Tất cả điểm đến",
    );
    setSelectedDeparture(searchParams.departure || "Tất cả");
    setSelectedDepartDate(searchParams.departDate || "");
    setSelectedCalendarDay(null);
    if (searchParams.departDate && /^\d{4}-\d{2}/.test(searchParams.departDate)) {
      setCalendarMonth(searchParams.departDate.slice(0, 7));
    }
  }, [searchParams]);

  // Lấy danh sách điểm đến động từ CSDL
  useEffect(() => {
    let isMounted = true;
    fetch("/api/v1/catalog/destinations")
      .then((res) => res.json())
      .then((json) => {
        if (isMounted && json.success && Array.isArray(json.data)) {
          setDbDestinations(json.data);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  // Lấy dữ liệu tour thật từ Catalog Service Backend theo bộ lọc hiện tại
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    const query = new URLSearchParams();
    if (selectedDeparture && selectedDeparture !== "Tất cả") {
      query.append("departure", selectedDeparture);
    }
    if (
      selectedDestination &&
      selectedDestination !== "Tất cả" &&
      selectedDestination !== "Tất cả điểm đến"
    ) {
      query.append("destination", selectedDestination);
    }
    if (selectedDepartDate) {
      query.append("departDate", selectedDepartDate);
    }
    if (sortBy) {
      query.append("sortBy", sortBy);
    }

    fetch(`/api/v1/catalog/tours?${query.toString()}`)
      .then((res) => {
        if (!res.ok) throw new Error("Catalog service error");
        return res.json();
      })
      .then((json) => {
        if (!isMounted) return;
        if (json.success && Array.isArray(json.data)) {
          setTours(json.data);
        } else {
          setTours([]);
        }
      })
      .catch(() => {
        if (isMounted) setTours([]);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedDeparture, selectedDestination, selectedDepartDate, sortBy]);

  // Danh sách điểm đến hiển thị trong bộ lọc
  const destinationOptions = useMemo(() => {
    const set = new Set(["Tất cả điểm đến"]);
    dbDestinations.forEach((d) => {
      if (d?.name) set.add(d.name);
    });
    tours.forEach((t) => {
      if (t?.destination) set.add(t.destination);
      else if (t?.location) set.add(t.location);
    });
    if (
      selectedDestination &&
      selectedDestination !== "Tất cả" &&
      selectedDestination !== "Tất cả điểm đến"
    ) {
      set.add(selectedDestination);
    }
    return Array.from(set);
  }, [dbDestinations, tours, selectedDestination]);

  // Danh sách điểm khởi hành hiển thị trong bộ lọc
  const departureOptions = useMemo(() => {
    const set = new Set(BASE_DEPARTURES);
    tours.forEach((t) => {
      if (t?.departure) set.add(t.departure);
    });
    if (selectedDeparture && selectedDeparture !== "Tất cả") {
      set.add(selectedDeparture);
    }
    return Array.from(set);
  }, [tours, selectedDeparture]);

  // Format tiền tệ VNĐ
  const formatPrice = (val) => {
    return new Intl.NumberFormat("vi-VN").format(val) + "₫";
  };

  // Format hiển thị ngày: "08 thg 11, 2026" hoặc "Tất cả ngày"
  const formatHeaderDate = (isoStr) => {
    if (!isoStr) return "Tất cả ngày";
    const parts = isoStr.split("-");
    if (parts.length === 3) {
      return `${parts[2]} thg ${parts[1]}, ${parts[0]}`;
    }
    return isoStr;
  };

  // Đếm số tour thực tế theo từng ngày YYYY-MM-DD từ CSDL
  const calendarTourCounts = useMemo(() => {
    const counts = {};
    tours.forEach((t) => {
      if (Array.isArray(t.departureDates)) {
        t.departureDates.forEach((d) => {
          counts[d] = (counts[d] || 0) + 1;
        });
      }
    });
    return counts;
  }, [tours]);

  // Cấu trúc lưới ngày theo tháng cho Interactive Calendar
  const calendarGrid = useMemo(() => {
    const [yStr, mStr] = calendarMonth.split("-");
    const year = Number(yStr) || 2026;
    const month = Number(mStr) || 11;
    const daysInMonth = new Date(year, month, 0).getDate();
    // Thứ 2 = 0 ... Chủ nhật = 6
    const firstWeekday = (new Date(year, month - 1, 1).getDay() + 6) % 7;
    const days = Array.from({ length: daysInMonth }, (_, i) => {
      const dayNum = i + 1;
      const iso = `${year}-${String(month).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
      const isSunday = new Date(year, month - 1, dayNum).getDay() === 0;
      return { dayNum, iso, isSunday, count: calendarTourCounts[iso] || 0 };
    });
    return { year, month, firstWeekday, days };
  }, [calendarMonth, calendarTourCounts]);

  const shiftCalendarMonth = (delta) => {
    const [yStr, mStr] = calendarMonth.split("-");
    const d = new Date(Number(yStr) || 2026, (Number(mStr) || 11) - 1 + delta, 1);
    setCalendarMonth(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
    );
  };

  // Bộ lọc bổ sung phía client (lịch ngày cụ thể, tier, transport, price, ESG)
  const filteredTours = useMemo(() => {
    return tours.filter((t) => {
      // 1. Lọc theo điểm đến (khớp không dấu phòng trường hợp filter client)
      if (
        selectedDestination &&
        selectedDestination !== "Tất cả điểm đến" &&
        selectedDestination !== "Tất cả"
      ) {
        const destKey = normalizeViText(selectedDestination);
        const matchDest =
          (t.destination && normalizeViText(t.destination).includes(destKey)) ||
          (t.location && normalizeViText(t.location).includes(destKey)) ||
          (t.title && normalizeViText(t.title).includes(destKey)) ||
          (t.region && normalizeViText(t.region).includes(destKey));
        if (!matchDest) return false;
      }

      // 2. Lọc theo điểm khởi hành
      if (selectedDeparture && selectedDeparture !== "Tất cả") {
        const depKey = normalizeViText(selectedDeparture);
        if (!t.departure || !normalizeViText(t.departure).includes(depKey)) {
          return false;
        }
      }

      // 3. Lọc theo ngày cụ thể khi bấm trên lịch sidebar
      if (selectedCalendarDay) {
        if (!t.departureDates || !Array.isArray(t.departureDates)) return false;
        const hasDate = t.departureDates.some(
          (d) => d === selectedCalendarDay || d.endsWith(`-${selectedCalendarDay}`),
        );
        if (!hasDate) return false;
      }

      // 4. Lọc Dòng tour (tier)
      if (selectedTiers.length > 0) {
        if (!t.tier || !selectedTiers.includes(t.tier)) return false;
      }

      // 5. Lọc Phương tiện
      if (selectedTransports.length > 0) {
        if (!t.transport || !selectedTransports.includes(t.transport)) return false;
      }

      // 6. Lọc ESG & LEI
      if (esgLeiOnly) {
        if ((t.esg || 0) < 70 || (t.lei || 0) < 70) return false;
      }

      // 7. Lọc Mức giá
      if (selectedPriceRanges.length > 0) {
        const p = t.price || 0;
        const matchesPrice = selectedPriceRanges.some((range) => {
          if (range === "under_5m") return p < 5000000;
          if (range === "5m_10m") return p >= 5000000 && p <= 10000000;
          if (range === "above_10m") return p > 10000000;
          return true;
        });
        if (!matchesPrice) return false;
      }

      return true;
    });
  }, [
    tours,
    selectedDestination,
    selectedDeparture,
    selectedCalendarDay,
    selectedTiers,
    selectedTransports,
    esgLeiOnly,
    selectedPriceRanges,
  ]);

  // Reset toàn bộ bộ lọc (cả ngày đi & bộ lọc server)
  const handleResetFilters = () => {
    setSelectedCalendarDay(null);
    setSelectedDepartDate("");
    setSelectedDestination("Tất cả điểm đến");
    setSelectedDeparture("Tất cả");
    setSelectedTiers([]);
    setSelectedTransports([]);
    setSelectedPriceRanges([]);
    setEsgLeiOnly(false);
    if (onUpdateSearch) {
      onUpdateSearch({
        tripType: "domestic",
        departure: "Tất cả",
        destination: "Tất cả",
        departDate: "",
      });
    }
  };

  // Cập nhật tìm kiếm ngay tại thanh trên cùng mà không rời khỏi /tours/search
  const handleInlineSearch = (nextParams) => {
    setSelectedDeparture(nextParams.departure || "Tất cả");
    setSelectedDestination(
      nextParams.destination && nextParams.destination !== "Tất cả"
        ? nextParams.destination
        : "Tất cả điểm đến",
    );
    setSelectedDepartDate(nextParams.departDate || "");
    setSelectedCalendarDay(null);
    if (nextParams.departDate && /^\d{4}-\d{2}/.test(nextParams.departDate)) {
      setCalendarMonth(nextParams.departDate.slice(0, 7));
    }
    if (onUpdateSearch) {
      onUpdateSearch(nextParams);
    } else if (onReopenSearch) {
      onReopenSearch();
    }
  };

  const toggleTier = (tier) => {
    setSelectedTiers((prev) =>
      prev.includes(tier) ? prev.filter((t) => t !== tier) : [...prev, tier]
    );
  };

  const toggleTransport = (tr) => {
    setSelectedTransports((prev) =>
      prev.includes(tr) ? prev.filter((t) => t !== tr) : [...prev, tr]
    );
  };

  const togglePriceRange = (range) => {
    setSelectedPriceRanges((prev) =>
      prev.includes(range) ? prev.filter((r) => r !== range) : [...prev, range]
    );
  };

  // Cuộn lên đầu trang mượt mà
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-[#f4f7fb] py-6 px-4 sm:px-6 lg:px-8 text-slate-800">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* =========================================================================
            1. THANH TÌM KIẾM TRỰC TIẾP TRÊN CÙNG (CHO PHÉP CHỈNH SỬA NGAY TẠI CHỖ)
            ========================================================================= */}
        <div className="relative z-30">
          <TourSearchWidget
            initialValues={{
              departure: selectedDeparture || "Tất cả",
              destination:
                selectedDestination && selectedDestination !== "Tất cả điểm đến"
                  ? selectedDestination
                  : "Tất cả",
              departDate: selectedDepartDate || "",
            }}
            onSearch={handleInlineSearch}
            standaloneHero={false}
          />
        </div>

        {/* =========================================================================
            2. THANH TIÊU ĐỀ KẾT QUẢ & ĐIỀU KHIỂN SẮP XẾP (SỐ LIỆU THẬT TỪ CSDL)
            ========================================================================= */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2">
          <div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 flex items-baseline gap-2">
              <span>Kết quả:</span>
              <span className="text-blue-600">
                {filteredTours.length} chương trình tour
              </span>
            </div>
            <div className="text-xs text-slate-500 italic mt-0.5">
              {filteredTours.reduce(
                (acc, t) =>
                  acc +
                  (Array.isArray(t.departureDates) && t.departureDates.length > 0
                    ? t.departureDates.length
                    : 1),
                0,
              )}{" "}
              lịch khởi hành phù hợp
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-600">
              <span className="hidden sm:inline">Sắp xếp theo:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-white border border-slate-200 text-slate-800 text-xs sm:text-sm rounded-xl px-3 py-2 font-semibold focus:outline-none focus:border-blue-500 shadow-sm cursor-pointer"
              >
                <option value="date_asc">Ngày khởi hành gần nhất</option>
                <option value="price_asc">Giá từ thấp đến cao</option>
                <option value="price_desc">Giá từ cao đến thấp</option>
                <option value="rating_desc">Đánh giá cao nhất</option>
              </select>
            </div>

            {/* Nút Toggle Chế độ xem Grid / List */}
            <div className="flex items-center bg-white rounded-xl border border-slate-200 p-0.5 shadow-sm">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                  viewMode === "grid"
                    ? "bg-blue-50 text-blue-600 font-bold"
                    : "text-slate-400 hover:text-slate-600"
                }`}
                title="Xem dạng lưới"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                  viewMode === "list"
                    ? "bg-blue-50 text-blue-600 font-bold"
                    : "text-slate-400 hover:text-slate-600"
                }`}
                title="Xem dạng danh sách"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* =========================================================================
            3. MAIN CONTENT: LAYOUT 2 CỘT (CỘT TRÁI: BỘ LỌC | CỘT PHẢI: TOUR CARDS)
            ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* =======================================================================
              CỘT TRÁI: SIDEBAR BỘ LỌC & LỊCH TƯƠNG TÁC (STICKY DƯỚI HEADER)
              ======================================================================= */}
          <aside className="lg:col-span-4 xl:col-span-3 space-y-4 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:pr-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80 space-y-6">
              {/* Header Bộ lọc + Nút Đặt lại */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2 font-bold text-slate-800 text-base">
                  <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                  <span>Bộ lọc</span>
                </div>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs font-semibold text-slate-400 hover:text-blue-600 transition-colors"
                >
                  Đặt lại
                </button>
              </div>

              {/* 1. INTERACTIVE CALENDAR WIDGET: LỊCH KHỞI HÀNH THỰC TẾ */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Ngày khởi hành
                  </div>
                  {(selectedCalendarDay || selectedDepartDate) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCalendarDay(null);
                        setSelectedDepartDate("");
                      }}
                      className="text-[11px] text-blue-600 hover:underline font-semibold cursor-pointer"
                    >
                      Tất cả ngày
                    </button>
                  )}
                </div>

                {/* Khung Lịch Động theo Tháng */}
                <div className="bg-slate-50/80 rounded-2xl p-3 border border-slate-100">
                  <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-slate-200/60 text-xs font-bold text-slate-700">
                    <button
                      type="button"
                      onClick={() => shiftCalendarMonth(-1)}
                      className="w-6 h-6 rounded-lg hover:bg-slate-200/70 flex items-center justify-center text-slate-600 cursor-pointer"
                      title="Tháng trước"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="flex items-center gap-1.5">
                      <span>Tháng {calendarGrid.month}</span>
                      <span className="text-slate-300">|</span>
                      <span>{calendarGrid.year}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => shiftCalendarMonth(1)}
                      className="w-6 h-6 rounded-lg hover:bg-slate-200/70 flex items-center justify-center text-slate-600 cursor-pointer"
                      title="Tháng sau"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Header các thứ trong tuần */}
                  <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-400 mb-1">
                    <span>Th 2</span>
                    <span>Th 3</span>
                    <span>Th 4</span>
                    <span>Th 5</span>
                    <span>Th 6</span>
                    <span>Th 7</span>
                    <span className="text-red-500">CN</span>
                  </div>

                  {/* Lưới các ngày thực tế */}
                  <div className="grid grid-cols-7 gap-1 text-center text-xs">
                    {Array.from({ length: calendarGrid.firstWeekday }).map(
                      (_, idx) => (
                        <div key={`empty-${idx}`} className="p-1"></div>
                      ),
                    )}

                    {calendarGrid.days.map((d) => {
                      const isSelected = selectedCalendarDay === d.iso;
                      if (d.count === 0) {
                        return (
                          <div
                            key={d.iso}
                            className={`p-1 ${d.isSunday ? "text-red-300" : "text-slate-400"}`}
                          >
                            {d.dayNum}
                          </div>
                        );
                      }
                      return (
                        <button
                          key={d.iso}
                          type="button"
                          onClick={() =>
                            setSelectedCalendarDay(isSelected ? null : d.iso)
                          }
                          className={`p-1 rounded-lg transition-all cursor-pointer ${
                            isSelected
                              ? "bg-blue-600 text-white font-bold shadow-md"
                              : "hover:bg-blue-50 text-slate-800"
                          }`}
                        >
                          <div
                            className={`font-bold ${
                              !isSelected && d.isSunday ? "text-red-500" : ""
                            }`}
                          >
                            {d.dayNum}
                          </div>
                          <div
                            className={`text-[8px] leading-tight font-semibold ${
                              isSelected
                                ? "text-blue-100"
                                : d.isSunday
                                  ? "text-red-500"
                                  : "text-blue-600"
                            }`}
                          >
                            {d.count} tour
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="text-[11px] text-slate-400 flex items-center gap-1.5 px-1">
                  <Info className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  <span>Chọn ngày có lịch để lọc chính xác</span>
                </div>
              </div>

              {/* 2. TOGGLE ESG & LEI */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
                    <Award className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-sm font-bold text-slate-800">ESG & LEI</span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={esgLeiOnly}
                    onChange={(e) => setEsgLeiOnly(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              {/* 3. LỌC ĐIỂM ĐẾN */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Điểm đến
                </div>
                <select
                  value={selectedDestination}
                  onChange={(e) => setSelectedDestination(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl px-3 py-2 font-semibold focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  {destinationOptions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              {/* 4. LỌC ĐIỂM KHỞI HÀNH */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Điểm khởi hành
                </div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {departureOptions.map((dep) => (
                    <label
                      key={dep}
                      className="flex items-center gap-2.5 text-xs text-slate-700 hover:text-blue-600 cursor-pointer font-medium"
                    >
                      <input
                        type="radio"
                        name="depRadio"
                        checked={selectedDeparture === dep}
                        onChange={() => setSelectedDeparture(dep)}
                        className="w-3.5 h-3.5 text-blue-600 focus:ring-blue-500 border-slate-300"
                      />
                      <span>{dep}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 5. LỌC DÒNG TOUR (TIẾT KIỆM / TIÊU CHUẨN / CAO CẤP) */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Dòng tour
                </div>
                <div className="space-y-1.5">
                  {["Tiết kiệm", "Tiêu chuẩn", "Cao cấp"].map((tier, idx) => (
                    <label
                      key={idx}
                      className="flex items-center gap-2.5 text-xs text-slate-700 hover:text-blue-600 cursor-pointer font-medium"
                    >
                      <input
                        type="checkbox"
                        checked={selectedTiers.includes(tier)}
                        onChange={() => toggleTier(tier)}
                        className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300"
                      />
                      <span>{tier}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 6. LỌC MỨC GIÁ */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Mức giá
                </div>
                <div className="space-y-1.5 text-xs">
                  <label className="flex items-center gap-2.5 text-slate-700 hover:text-blue-600 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={selectedPriceRanges.includes("under_5m")}
                      onChange={() => togglePriceRange("under_5m")}
                      className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300"
                    />
                    <span>Dưới 5.000.000₫</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-slate-700 hover:text-blue-600 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={selectedPriceRanges.includes("5m_10m")}
                      onChange={() => togglePriceRange("5m_10m")}
                      className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300"
                    />
                    <span>5.000.000₫ - 10.000.000₫</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-slate-700 hover:text-blue-600 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={selectedPriceRanges.includes("above_10m")}
                      onChange={() => togglePriceRange("above_10m")}
                      className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300"
                    />
                    <span>Trên 10.000.000₫</span>
                  </label>
                </div>
              </div>

              {/* 7. LỌC PHƯƠNG TIỆN */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Phương tiện
                </div>
                <div className="space-y-1.5 text-xs">
                  <label className="flex items-center gap-2.5 text-slate-700 hover:text-blue-600 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={selectedTransports.includes("Xe")}
                      onChange={() => toggleTransport("Xe")}
                      className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300"
                    />
                    <span>Xe ô tô / du lịch</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-slate-700 hover:text-blue-600 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={selectedTransports.includes("Máy bay")}
                      onChange={() => toggleTransport("Máy bay")}
                      className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300"
                    />
                    <span>Máy bay</span>
                  </label>
                </div>
              </div>
            </div>
          </aside>

          {/* =======================================================================
              CỘT PHẢI: DANH SÁCH TOUR CARDS NẰM NGANG CHUẨN ẢNH 2 (8.5 / 12 COLS)
              ======================================================================= */}
          <main className="lg:col-span-8 xl:col-span-9 space-y-4">
            {loading ? (
              <div className="bg-white rounded-3xl p-12 text-center shadow-sm border border-slate-200/80 space-y-4">
                <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                <div className="text-slate-600 font-semibold text-sm">
                  Đang tải danh sách chương trình tour Việt Nam từ Catalog Service...
                </div>
              </div>
            ) : filteredTours.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center shadow-sm border border-slate-200/80 space-y-4">
                <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                  <Compass className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-bold text-slate-800">
                  Không tìm thấy tour phù hợp với bộ lọc hiện tại
                </h3>
                <p className="text-slate-500 text-sm max-w-md mx-auto">
                  Bạn vui lòng thử điều chỉnh lại ngày khởi hành trên lịch, khoảng giá hoặc nhấn Đặt lại bộ lọc để xem toàn bộ tour.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-full text-xs transition-colors shadow-md shadow-blue-500/20"
                >
                  Xem toàn bộ tour
                </button>
              </div>
            ) : (
              <div className={viewMode === "grid" ? "grid grid-cols-1 md:grid-cols-2 gap-4" : "space-y-4"}>
                {filteredTours.map((tour) => {
                  const isSaved = false;

                  return (
                    <div
                      key={tour.id}
                      className="bg-white rounded-2xl border border-slate-200/90 hover:border-blue-400 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col md:flex-row group"
                    >
                      {/* 1. Phần Ảnh bên trái kèm Badges & Nút Xem nhanh (Chuẩn ảnh 2) */}
                      <div className="relative md:w-72 lg:w-80 h-52 md:h-auto flex-shrink-0 bg-slate-100 overflow-hidden">
                        <img
                          src={tour.image || (tour.images && tour.images[0])}
                          alt={tour.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-black/20"></div>

                        {/* Badge Dòng tour góc trên bên trái (VD: Tiết kiệm / Tiêu chuẩn) */}
                        <div className="absolute top-3 left-3">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold shadow-md ${
                              tour.tier === "Tiêu chuẩn"
                                ? "bg-[#0ea5e9] text-white"
                                : tour.tier === "Cao cấp"
                                ? "bg-amber-500 text-white"
                                : "bg-[#a855f7] text-white"
                            }`}
                          >
                            {tour.tier || "Tiết kiệm"}
                          </span>
                        </div>

                        {/* Badge ESG & LEI góc dưới bên trái */}
                        <div className="absolute bottom-3 left-3">
                          <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white/95 text-emerald-700 shadow-sm backdrop-blur-sm border border-emerald-100">
                            ESG: {tour.esg || 82} | LEI: {tour.lei || 74}
                          </span>
                        </div>

                        {/* Nút "Xem nhanh" góc dưới bên phải ảnh (viền bo tròn đen mờ có icon mắt) */}
                        <button
                          type="button"
                          onClick={() => setQuickViewTour(tour)}
                          className="absolute bottom-3 right-3 bg-black/65 hover:bg-black/85 text-white text-[11px] font-semibold px-3 py-1 rounded-full flex items-center gap-1.5 backdrop-blur-sm transition-colors shadow-sm"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Xem nhanh</span>
                        </button>
                      </div>

                      {/* 2. Phần Nội dung Tour bên phải (Chuẩn ảnh 2) */}
                      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3">
                        {/* Dòng 1: Tiêu đề tour kèm Huy hiệu vàng */}
                        <div className="space-y-1.5">
                          <div className="flex items-start gap-2">
                            <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                              <Award className="w-3.5 h-3.5" />
                            </span>
                            <Link
                              to={`/tours/${tour.id}`}
                              state={{ previewData: tour }}
                              className="block"
                            >
                              <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-snug group-hover:text-blue-600 transition-colors">
                                {tour.title}
                              </h3>
                            </Link>
                          </div>

                          {/* Dòng 2 & 3: Thuộc tính Mã chương trình, Điểm khởi hành, Thời gian, Phương tiện */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-1.5 gap-x-4 text-xs text-slate-600 pt-1">
                            <div className="flex items-center gap-2">
                              <IdCard className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>
                                Mã chương trình:{" "}
                                <strong className="text-slate-800">{tour.code || "NDSGN846"}</strong>
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Compass className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>
                                Điểm khởi hành:{" "}
                                <strong className="text-slate-800">{tour.departure || "TP. Hồ Chí Minh"}</strong>
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>
                                Thời gian:{" "}
                                <strong className="text-slate-800">{tour.duration || "4 ngày 3 đêm"}</strong>
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              {tour.transport === "Máy bay" ? (
                                <Plane className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              ) : (
                                <Bus className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              )}
                              <span>
                                Phương tiện:{" "}
                                <strong className="text-slate-800">{tour.transport || "Xe"}</strong>
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Dòng 4: Lịch ngày khởi hành dạng Chip clickable */}
                        {tour.departureDates && tour.departureDates.length > 0 && (
                          <div className="pt-2 border-t border-slate-100 flex items-center gap-2 flex-wrap">
                            <span className="text-xs text-slate-500 font-medium">
                              Ngày khởi hành:
                            </span>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {tour.departureDates.map((dateStr, idx) => {
                                const parts = dateStr.split("-");
                                const displayChip =
                                  parts.length === 3 ? `${parts[2]}/${parts[1]}` : dateStr;
                                const isSelected = selectedCalendarDay === dateStr;

                                return (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() =>
                                      setSelectedCalendarDay(
                                        isSelected ? null : dateStr
                                      )
                                    }
                                    className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-all border ${
                                      isSelected
                                        ? "bg-red-600 text-white border-red-600 shadow-sm"
                                        : "bg-red-50 text-red-600 border-red-200 hover:bg-red-100"
                                    }`}
                                    title={`Lọc tour ngày ${dateStr}`}
                                  >
                                    {displayChip}
                                  </button>
                                );
                              })}
                              {tour.departureDates.length > 5 && (
                                <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center cursor-pointer hover:bg-slate-200">
                                  <ChevronRight className="w-3 h-3" />
                                </span>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Dòng 5: Giá từ & Nút "Xem chi tiết" (Chuẩn ảnh 2) */}
                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-4">
                          <div>
                            <div className="text-[11px] text-slate-400 font-medium">Giá từ:</div>
                            <div className="text-xl sm:text-2xl font-black text-blue-600 tracking-tight">
                              {formatPrice(tour.price)}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onBookTour && onBookTour(tour)}
                            className="bg-[#0055d4] hover:bg-blue-700 active:bg-blue-800 text-white font-bold px-7 py-2.5 rounded-full text-xs sm:text-sm shadow-md shadow-blue-500/20 hover:shadow-lg transition-all hover:scale-[1.02]"
                          >
                            Xem chi tiết
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* =========================================================================
          4. NÚT NỔI HỖ TRỢ & CUỘN LÊN ĐẦU TRANG (FLOATING ACTION BUTTONS)
          ========================================================================= */}
      <div className="fixed bottom-6 left-6 z-40 flex flex-col gap-3">
        {/* Nút Cuộn lên đầu trang */}
        <button
          type="button"
          onClick={scrollToTop}
          className="w-11 h-11 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-xl flex items-center justify-center transition-transform hover:scale-110 active:scale-95"
          title="Lên đầu trang"
        >
          <ArrowUp className="w-4 h-4" />
        </button>

        {/* Nút Hotline / Gọi tư vấn */}
        <a
          href="tel:19001839"
          className="w-11 h-11 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-xl flex items-center justify-center transition-transform hover:scale-110 active:scale-95 animate-pulse"
          title="Gọi tổng đài tư vấn du lịch"
        >
          <Phone className="w-4 h-4" />
        </a>
      </div>

      {/* Modal Xem Nhanh Lịch Trình */}
      {quickViewTour && (
        <TourQuickViewModal
          tour={quickViewTour}
          isOpen={Boolean(quickViewTour)}
          onClose={() => setQuickViewTour(null)}
          onBookNow={(t) => {
            onBookTour && onBookTour(t);
          }}
        />
      )}
    </div>
  );
}

