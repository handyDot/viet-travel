import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUp,
  Award,
  Bus,
  Check,
  Clock,
  Compass,
  Eye,
  IdCard,
  LayoutGrid,
  List,
  Luggage,
  Phone,
  PlaneTakeoff,
  Search,
  SlidersHorizontal,
  Star,
} from "lucide-react";
import ComboQuickViewModal from "./ComboQuickViewModal";

export default function ComboSearchResultsView({
  searchParams = {},
  onBackToHome,
  onBookCombo,
  onReopenSearch,
}) {
  const [combos, setCombos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("list"); // 'list' | 'grid'
  const [sortBy, setSortBy] = useState("savings_desc"); // 'savings_desc' | 'price_asc' | 'price_desc' | 'rating_desc'
  const [quickViewCombo, setQuickViewCombo] = useState(null);

  // Bộ lọc Sidebar
  const [selectedDestination, setSelectedDestination] = useState(
    searchParams.destination && searchParams.destination !== "Tất cả"
      ? searchParams.destination
      : "Tất cả"
  );
  const [selectedDeparture, setSelectedDeparture] = useState(
    searchParams.departure || "Tất cả"
  );
  const [selectedComboTypes, setSelectedComboTypes] = useState(
    searchParams.comboType && searchParams.comboType !== "all"
      ? [searchParams.comboType === "flight_hotel" ? "Máy bay + Khách sạn" : "Xe + Khách sạn"]
      : []
  );
  const [selectedStars, setSelectedStars] = useState([]); // [5, 4]
  const [selectedPriceRanges, setSelectedPriceRanges] = useState([]); // ['under_3m', '3m_5m', 'above_5m']
  const [onlyBuffet, setOnlyBuffet] = useState(false);
  const [onlyAirportShuttle, setOnlyAirportShuttle] = useState(false);

  // Fetch dữ liệu từ Catalog Service API
  useEffect(() => {
    setLoading(true);
    const query = new URLSearchParams();
    if (searchParams.departure && searchParams.departure !== "Tất cả") {
      query.append("departure", searchParams.departure);
    }
    if (searchParams.destination && searchParams.destination !== "Tất cả") {
      query.append("destination", searchParams.destination);
    }
    if (sortBy) {
      query.append("sortBy", sortBy);
    }

    fetch(`/api/v1/catalog/combos?${query.toString()}`)
      .then((res) => {
        if (!res.ok) throw new Error("Catalog service error");
        return res.json();
      })
      .then((json) => {
        if (json.success && Array.isArray(json.data)) {
          setCombos(json.data);
        } else {
          setCombos([]);
        }
      })
      .catch(() => {
        setCombos([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [searchParams, sortBy]);

  const formatPrice = (val) => {
    return new Intl.NumberFormat("vi-VN").format(val) + "₫";
  };

  const formatHeaderDate = (isoStr) => {
    if (!isoStr) return "08 thg 11, 2026";
    const parts = isoStr.split("-");
    if (parts.length === 3) {
      return `${parts[2]} thg ${parts[1]}, ${parts[0]}`;
    }
    return isoStr;
  };

  // Lọc danh sách combo theo sidebar
  const filteredCombos = useMemo(() => {
    return combos.filter((c) => {
      // 1. Lọc điểm đến
      if (selectedDestination && selectedDestination !== "Tất cả") {
        const dest = selectedDestination.toLowerCase();
        const match =
          (c.destination && c.destination.toLowerCase().includes(dest)) ||
          (c.location && c.location.toLowerCase().includes(dest)) ||
          (c.title && c.title.toLowerCase().includes(dest));
        if (!match) return false;
      }

      // 2. Lọc điểm khởi hành
      if (selectedDeparture && selectedDeparture !== "Tất cả") {
        if (!c.departure || !c.departure.toLowerCase().includes(selectedDeparture.toLowerCase())) {
          return false;
        }
      }

      // 3. Lọc loại combo
      if (selectedComboTypes.length > 0) {
        const matchType = selectedComboTypes.some((t) => c.comboType && c.comboType.includes(t));
        if (!matchType) return false;
      }

      // 4. Lọc số sao
      if (selectedStars.length > 0) {
        if (!selectedStars.includes(c.hotelStars)) return false;
      }

      // 5. Lọc mức giá
      if (selectedPriceRanges.length > 0) {
        const p = c.price || 0;
        const matches = selectedPriceRanges.some((range) => {
          if (range === "under_3m") return p < 3000000;
          if (range === "3m_5m") return p >= 3000000 && p <= 5000000;
          if (range === "above_5m") return p > 5000000;
          return true;
        });
        if (!matches) return false;
      }

      // 6. Tiện ích: Buffet sáng
      if (onlyBuffet) {
        const hasBuffet = c.inclusions && c.inclusions.some((inc) => inc.toLowerCase().includes("buffet"));
        if (!hasBuffet) return false;
      }

      // 7. Tiện ích: Đưa đón sân bay / tận nơi
      if (onlyAirportShuttle) {
        const hasShuttle = c.inclusions && c.inclusions.some((inc) => inc.toLowerCase().includes("đưa đón"));
        if (!hasShuttle) return false;
      }

      return true;
    });
  }, [
    combos,
    selectedDestination,
    selectedDeparture,
    selectedComboTypes,
    selectedStars,
    selectedPriceRanges,
    onlyBuffet,
    onlyAirportShuttle,
  ]);

  const handleResetFilters = () => {
    setSelectedDestination("Tất cả");
    setSelectedDeparture("Tất cả");
    setSelectedComboTypes([]);
    setSelectedStars([]);
    setSelectedPriceRanges([]);
    setOnlyBuffet(false);
    setOnlyAirportShuttle(false);
  };

  const toggleComboType = (type) => {
    setSelectedComboTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const toggleStar = (star) => {
    setSelectedStars((prev) =>
      prev.includes(star) ? prev.filter((s) => s !== star) : [...prev, star]
    );
  };

  const togglePriceRange = (range) => {
    setSelectedPriceRanges((prev) =>
      prev.includes(range) ? prev.filter((r) => r !== range) : [...prev, range]
    );
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-[#f4f7fb] py-6 px-4 sm:px-6 lg:px-8 text-slate-800">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* =========================================================================
            1. THANH TÓM TẮT THÔNG TIN TÌM KIẾM TRÊN CÙNG
            ========================================================================= */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-200/80 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="w-full flex-1 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
            {/* Cột 1: Gói Combo */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center flex-shrink-0 text-base font-black">
                %
              </div>
              <div>
                <div className="text-xs text-slate-400 font-medium">Gói Combo</div>
                <div className="text-sm font-bold text-rose-600 truncate">
                  {searchParams.comboType === "flight_hotel"
                    ? "Vé bay + Khách sạn"
                    : searchParams.comboType === "car_hotel"
                    ? "Xe + Khách sạn"
                    : "Tất cả combo"}
                </div>
              </div>
            </div>

            {/* Cột 2: Điểm khởi hành */}
            <div className="sm:pl-6 pt-2 sm:pt-0">
              <div className="text-xs text-slate-400 font-medium">Điểm khởi hành</div>
              <div className="text-sm font-bold text-blue-600 truncate">
                {searchParams.departure || "Tất cả"}
              </div>
            </div>

            {/* Cột 3: Điểm đến */}
            <div className="sm:pl-6 pt-2 sm:pt-0">
              <div className="text-xs text-slate-400 font-medium">Điểm đến nghỉ dưỡng</div>
              <div className="text-sm font-bold text-blue-600 truncate">
                {searchParams.destination && searchParams.destination !== "Tất cả"
                  ? searchParams.destination
                  : "Tất cả"}
              </div>
            </div>

            {/* Cột 4: Ngày đi */}
            <div className="sm:pl-6 pt-2 sm:pt-0">
              <div className="text-xs text-slate-400 font-medium">Ngày khởi hành</div>
              <div className="text-sm font-bold text-blue-600">
                {formatHeaderDate(searchParams.departDate)}
              </div>
            </div>
          </div>

          {/* Nút Đổi tìm kiếm */}
          <button
            type="button"
            onClick={onReopenSearch}
            className="w-full md:w-auto bg-[#0055d4] hover:bg-blue-700 active:bg-blue-800 text-white font-bold px-6 py-2.5 rounded-full flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 transition-all hover:scale-[1.02] flex-shrink-0"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="text-sm">Đổi tìm kiếm</span>
          </button>
        </div>

        {/* =========================================================================
            2. THANH TIÊU ĐỀ KẾT QUẢ & CÔNG CỤ SẮP XẾP
            ========================================================================= */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2">
          <div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 flex items-baseline gap-2">
              <span>Kết quả:</span>
              <span className="text-blue-600">{filteredCombos.length} gói combo tiết kiệm</span>
            </div>
            <div className="text-xs text-slate-500 italic mt-0.5">
              Giá trọn gói đã bao gồm Vé vận chuyển + Khách sạn & Resort 4-5 sao
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-600">
              <span className="hidden sm:inline">Sắp xếp:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-white border border-slate-200 text-slate-800 text-xs sm:text-sm rounded-xl px-3 py-2 font-semibold focus:outline-none focus:border-blue-500 shadow-sm cursor-pointer"
              >
                <option value="savings_desc">Tiết kiệm nhiều nhất</option>
                <option value="price_asc">Giá từ thấp đến cao</option>
                <option value="price_desc">Giá từ cao đến thấp</option>
                <option value="rating_desc">Đánh giá cao nhất</option>
              </select>
            </div>

            {/* Chuyển chế độ Grid / List */}
            <div className="flex items-center bg-white rounded-xl border border-slate-200 p-0.5 shadow-sm">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                  viewMode === "grid"
                    ? "bg-blue-50 text-blue-600 font-bold"
                    : "text-slate-400 hover:text-slate-600"
                }`}
                title="Dạng lưới"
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
                title="Dạng danh sách"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* =========================================================================
            3. LAYOUT 2 CỘT (SIDEBAR BỘ LỌC + DANH SÁCH CARDS)
            ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* SIDEBAR BỘ LỌC (4 / 12 COLS) */}
          <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80 space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2 font-bold text-slate-800 text-base">
                  <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                  <span>Bộ lọc Combo</span>
                </div>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs font-semibold text-slate-400 hover:text-blue-600 transition-colors"
                >
                  Đặt lại
                </button>
              </div>

              {/* Lọc loại combo */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Loại gói combo
                </div>
                <div className="space-y-1.5 text-xs">
                  {["Máy bay + Khách sạn", "Xe + Khách sạn", "Vui chơi"].map((type, idx) => (
                    <label
                      key={idx}
                      className="flex items-center gap-2.5 text-slate-700 hover:text-blue-600 cursor-pointer font-medium"
                    >
                      <input
                        type="checkbox"
                        checked={selectedComboTypes.includes(type)}
                        onChange={() => toggleComboType(type)}
                        className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300"
                      />
                      <span>{type}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Lọc Hạng sao Khách sạn */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Hạng sao Khách sạn / Resort
                </div>
                <div className="space-y-1.5 text-xs">
                  <label className="flex items-center gap-2.5 text-slate-700 hover:text-blue-600 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={selectedStars.includes(5)}
                      onChange={() => toggleStar(5)}
                      className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300"
                    />
                    <span className="flex items-center gap-1">
                      <span className="font-bold">5 Sao</span>
                      <span className="text-amber-500">★★★★★</span>
                    </span>
                  </label>
                  <label className="flex items-center gap-2.5 text-slate-700 hover:text-blue-600 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={selectedStars.includes(4)}
                      onChange={() => toggleStar(4)}
                      className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300"
                    />
                    <span className="flex items-center gap-1">
                      <span className="font-bold">4 Sao</span>
                      <span className="text-amber-500">★★★★</span>
                    </span>
                  </label>
                </div>
              </div>

              {/* Lọc Điểm đến */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Điểm đến
                </div>
                <select
                  value={selectedDestination}
                  onChange={(e) => setSelectedDestination(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl px-3 py-2 font-semibold focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="Tất cả">Tất cả điểm đến</option>
                  <option value="Đà Nẵng">Đà Nẵng</option>
                  <option value="Phú Quốc">Phú Quốc</option>
                  <option value="Vũng Tàu">Vũng Tàu</option>
                  <option value="Nha Trang">Nha Trang</option>
                  <option value="Quy Nhơn">Quy Nhơn</option>
                  <option value="Đà Lạt">Đà Lạt</option>
                  <option value="Sa Pa">Sa Pa</option>
                  <option value="Hạ Long">Hạ Long</option>
                </select>
              </div>

              {/* Lọc Mức giá */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Mức giá trọn gói
                </div>
                <div className="space-y-1.5 text-xs">
                  <label className="flex items-center gap-2.5 text-slate-700 hover:text-blue-600 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={selectedPriceRanges.includes("under_3m")}
                      onChange={() => togglePriceRange("under_3m")}
                      className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300"
                    />
                    <span>Dưới 3.000.000₫</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-slate-700 hover:text-blue-600 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={selectedPriceRanges.includes("3m_5m")}
                      onChange={() => togglePriceRange("3m_5m")}
                      className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300"
                    />
                    <span>3.000.000₫ - 5.000.000₫</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-slate-700 hover:text-blue-600 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={selectedPriceRanges.includes("above_5m")}
                      onChange={() => togglePriceRange("above_5m")}
                      className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300"
                    />
                    <span>Trên 5.000.000₫</span>
                  </label>
                </div>
              </div>

              {/* Lọc Tiện ích đính kèm */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Quyền lợi bao gồm
                </div>
                <div className="space-y-1.5 text-xs">
                  <label className="flex items-center gap-2.5 text-slate-700 hover:text-blue-600 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={onlyBuffet}
                      onChange={(e) => setOnlyBuffet(e.target.checked)}
                      className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300"
                    />
                    <span>Miễn phí Buffet sáng</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-slate-700 hover:text-blue-600 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={onlyAirportShuttle}
                      onChange={(e) => setOnlyAirportShuttle(e.target.checked)}
                      className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300"
                    />
                    <span>Xe đón tiễn sân bay</span>
                  </label>
                </div>
              </div>
            </div>
          </aside>

          {/* DANH SÁCH COMBO CARDS (8 / 12 COLS) */}
          <main className="lg:col-span-8 xl:col-span-9 space-y-4">
            {loading ? (
              <div className="bg-white rounded-3xl p-12 text-center shadow-sm border border-slate-200/80 space-y-4">
                <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                <div className="text-slate-600 font-semibold text-sm">
                  Đang tải danh sách gói combo tiết kiệm từ Catalog Service...
                </div>
              </div>
            ) : filteredCombos.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center shadow-sm border border-slate-200/80 space-y-4">
                <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                  <Luggage className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-bold text-slate-800">
                  Không tìm thấy gói combo phù hợp với bộ lọc
                </h3>
                <p className="text-slate-500 text-sm max-w-md mx-auto">
                  Vui lòng điều chỉnh lại điểm đến, khoảng giá hoặc nhấn Đặt lại bộ lọc để xem toàn bộ combo.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-full text-xs transition-colors shadow-md shadow-blue-500/20"
                >
                  Xem toàn bộ Combo
                </button>
              </div>
            ) : (
              <div className={viewMode === "grid" ? "grid grid-cols-1 md:grid-cols-2 gap-4" : "space-y-4"}>
                {filteredCombos.map((combo) => (
                  <div
                    key={combo.id}
                    className="bg-white rounded-2xl border border-slate-200/90 hover:border-blue-400 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col md:flex-row group"
                  >
                    {/* Phần Ảnh bên trái */}
                    <div className="relative md:w-72 lg:w-80 h-52 md:h-auto flex-shrink-0 bg-slate-100 overflow-hidden">
                      <img
                        src={combo.image || (combo.images && combo.images[0])}
                        alt={combo.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-black/20"></div>

                      {/* Badge Giảm giá */}
                      <div className="absolute top-3 left-3">
                        <span className="px-3 py-1 rounded-full text-xs font-black bg-rose-600 text-white shadow-md flex items-center gap-1">
                          <span>-{combo.discountPercent || 30}%</span>
                          <span className="text-[10px] font-medium opacity-90">Tiết kiệm {formatPrice(combo.savings || 1500000)}</span>
                        </span>
                      </div>

                      {/* Badge Phương tiện */}
                      <div className="absolute bottom-3 left-3">
                        <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white/95 text-slate-800 shadow-sm backdrop-blur-sm border border-slate-200 flex items-center gap-1.5">
                          {combo.vehicle === "Máy bay" ? (
                            <PlaneTakeoff className="w-3.5 h-3.5 text-blue-600" />
                          ) : (
                            <Bus className="w-3.5 h-3.5 text-blue-600" />
                          )}
                          <span>{combo.vehicle}</span>
                          {combo.airline && <span className="text-slate-400 font-normal">({combo.airline})</span>}
                        </span>
                      </div>

                      {/* Nút Xem nhanh */}
                      <button
                        type="button"
                        onClick={() => setQuickViewCombo(combo)}
                        className="absolute bottom-3 right-3 bg-black/65 hover:bg-black/85 text-white text-[11px] font-semibold px-3 py-1 rounded-full flex items-center gap-1.5 backdrop-blur-sm transition-colors shadow-sm"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Xem nhanh</span>
                      </button>
                    </div>

                    {/* Phần Nội dung Combo bên phải */}
                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-1.5">
                        {/* Tiêu đề & Sao */}
                        <div className="flex items-start gap-2">
                          <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <Award className="w-3.5 h-3.5" />
                          </span>
                          <div>
                            <Link
                              to={`/combos/${combo.id}`}
                              state={{ previewData: combo }}
                              className="block"
                            >
                              <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-snug group-hover:text-blue-600 transition-colors">
                                {combo.title}
                              </h3>
                            </Link>
                            <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                              <span className="text-amber-500 font-bold">
                                {"★".repeat(combo.hotelStars || 5)}
                              </span>
                              <span>•</span>
                              <span className="font-semibold text-slate-700">{combo.hotel}</span>
                              <span>•</span>
                              <span className="text-emerald-600 font-medium">{combo.roomType}</span>
                            </div>
                          </div>
                        </div>

                        {/* Thuộc tính combo */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-1.5 gap-x-4 text-xs text-slate-600 pt-1">
                          <div className="flex items-center gap-2">
                            <IdCard className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>
                              Mã combo: <strong className="text-slate-800">{combo.code}</strong>
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Compass className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>
                              Khởi hành: <strong className="text-slate-800">{combo.departure}</strong>
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>
                              Thời gian: <strong className="text-slate-800">{combo.duration}</strong>
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 shrink-0" />
                            <span>
                              Đánh giá: <strong className="text-slate-800">{combo.rating} ({combo.reviewsCount}+)</strong>
                            </span>
                          </div>
                        </div>

                        {/* Danh sách chip quyền lợi nổi bật */}
                        {combo.inclusions && combo.inclusions.length > 0 && (
                          <div className="pt-2 flex flex-wrap gap-1.5">
                            {combo.inclusions.slice(0, 3).map((inc, i) => (
                              <span
                                key={i}
                                className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-100 rounded text-[11px] font-medium flex items-center gap-1"
                              >
                                <Check className="w-3 h-3 text-blue-500" />
                                {inc}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Hàng Giá & Nút Đặt Combo */}
                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-400 line-through">
                              {formatPrice(combo.originalPrice || combo.price * 1.3)}
                            </span>
                            <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
                              Tiết kiệm {formatPrice(combo.savings || 1200000)}
                            </span>
                          </div>
                          <div className="text-xl sm:text-2xl font-black text-blue-600 tracking-tight">
                            {formatPrice(combo.price)}{" "}
                            <span className="text-xs font-normal text-slate-400">/ khách</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onBookCombo && onBookCombo(combo)}
                          className="bg-[#0055d4] hover:bg-blue-700 active:bg-blue-800 text-white font-bold px-7 py-2.5 rounded-full text-xs sm:text-sm shadow-md shadow-blue-500/20 hover:shadow-lg transition-all hover:scale-[1.02]"
                        >
                          Xem chi tiết
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Floating Action Buttons */}
      <div className="fixed bottom-6 left-6 z-40 flex flex-col gap-3">
        <button
          type="button"
          onClick={scrollToTop}
          className="w-11 h-11 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-xl flex items-center justify-center transition-transform hover:scale-110 active:scale-95"
          title="Lên đầu trang"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
        <a
          href="tel:19001839"
          className="w-11 h-11 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-xl flex items-center justify-center transition-transform hover:scale-110 active:scale-95 animate-pulse"
          title="Hotline tư vấn Combo"
        >
          <Phone className="w-4 h-4" />
        </a>
      </div>

      {/* Quick View Modal */}
      {quickViewCombo && (
        <ComboQuickViewModal
          combo={quickViewCombo}
          isOpen={Boolean(quickViewCombo)}
          onClose={() => setQuickViewCombo(null)}
          onBookNow={(c) => {
            onBookCombo && onBookCombo(c);
          }}
        />
      )}
    </div>
  );
}

