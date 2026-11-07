import React, { useState, useEffect, useMemo } from "react";
import TourQuickViewModal from "./TourQuickViewModal";

// Dữ liệu fallback dự phòng chuẩn xác bám sát Ảnh 2
const FALLBACK_TOURS = [
  {
    id: 101,
    code: "NDSGN846",
    title: "Miền Tây: Cần Thơ – Cà Mau – Đất Mũi – Bạc Liêu – Sóc Trăng",
    slug: "mien-tay-can-tho-ca-mau-dat-mui-bac-lieu-soc-trang",
    location: "Miền Tây",
    destination: "Cần Thơ, Cà Mau, Bạc Liêu, Sóc Trăng",
    price: 4790000,
    originalPrice: 5500000,
    duration: "4 ngày 3 đêm",
    tier: "Tiết kiệm",
    transport: "Xe",
    esg: 82,
    lei: 74,
    rating: 4.9,
    reviewsCount: 312,
    image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80",
    departure: "TP. Hồ Chí Minh",
    departureDates: ["2026-11-10", "2026-11-14", "2026-11-17", "2026-11-24", "2026-11-26", "2026-11-28", "2026-12-01", "2026-12-03"],
    description: "Hành trình xuôi về phương Nam khám phá vùng đất Chín Rồng trù phú, chạm tay vào cột mốc tọa độ quốc gia Đất Mũi Cà Mau, viếng nhà thờ Tắc Sậy, chiêm ngưỡng nhà công tử Bạc Liêu và chùa Chén Kiểu độc đáo.",
    highlights: [
      "Chinh phục điểm cực Nam Tổ quốc - Đất Mũi Cà Mau",
      "Du ngoạn chợ nổi Cái Răng tấp nập buổi sớm",
      "Ghé thăm dinh thự Công tử Bạc Liêu lừng lẫy",
      "Thưởng thức đờn ca tài tử và đặc sản cá lóc nướng trui"
    ]
  },
  {
    id: 102,
    code: "NDNAN866",
    title: "Miền Tây: Vinh – Cần Thơ – Cà Mau – Đất Mũi – Bạc Liêu – Sóc Trăng",
    slug: "mien-tay-vinh-can-tho-ca-mau-dat-mui-bac-lieu-soc-trang",
    location: "Miền Tây",
    destination: "Cần Thơ, Cà Mau, Bạc Liêu, Sóc Trăng",
    price: 6890000,
    originalPrice: 7900000,
    duration: "5 ngày 4 đêm",
    tier: "Tiêu chuẩn",
    transport: "Máy bay",
    esg: 85,
    lei: 78,
    rating: 4.85,
    reviewsCount: 185,
    image: "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=800&q=80",
    departure: "Vinh",
    departureDates: ["2026-11-11", "2026-11-25", "2026-12-16"],
    description: "Bay thẳng từ Vinh vào Tây Đô, trải nghiệm sông nước miền Tây nguyên sơ, khám phá rừng đước Cà Mau và văn hóa Khmer Nam Bộ đặc sắc.",
    highlights: [
      "Vé máy bay khứ hồi Vinh - Cần Thơ tiện lợi",
      "Trải nghiệm ca nô xuyên rừng ngập mặn Cà Mau",
      "Check-in điện gió Bạc Liêu rực rỡ bên bờ biển",
      "Khám phá Chùa Dơi và Chùa Som Rong lộng lẫy"
    ]
  },
  {
    id: 103,
    code: "NDDAD520",
    title: "Đà Nẵng – Bà Nà Hills – Phố cổ Hội An – Cù Lao Chàm",
    slug: "da-nang-ba-na-hills-hoi-an-cu-lao-cham",
    location: "Đà Nẵng",
    destination: "Đà Nẵng, Hội An, Quảng Nam",
    price: 5290000,
    originalPrice: 6200000,
    duration: "4 ngày 3 đêm",
    tier: "Tiêu chuẩn",
    transport: "Máy bay",
    esg: 88,
    lei: 82,
    rating: 4.95,
    reviewsCount: 420,
    image: "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=800&q=80",
    departure: "Hà Nội",
    departureDates: ["2026-11-08", "2026-11-12", "2026-11-15", "2026-11-20", "2026-11-27", "2026-12-05"],
    description: "Khám phá con đường di sản miền Trung, chiêm ngưỡng Cầu Vàng trên mây Bà Nà, thả đèn hoa đăng lung linh trên sông Hoài Phố Cổ.",
    highlights: [
      "Vé cáp treo Bà Nà & check-in Cầu Vàng danh tiếng thế giới",
      "Dạo bước phố cổ Hội An đêm rằm hoa đăng",
      "Lặn ngắm san hô tại khu bảo tồn sinh quyển Cù Lao Chàm"
    ]
  },
  {
    id: 104,
    code: "NDPQC330",
    title: "Phú Quốc: Khám phá Bắc – Nam Đảo – Grand World – Cáp treo Hòn Thơm",
    slug: "phu-quoc-kham-pha-bac-nam-dao-grand-world",
    location: "Phú Quốc",
    destination: "Phú Quốc, Kiên Giang",
    price: 6490000,
    originalPrice: 7500000,
    duration: "3 ngày 2 đêm",
    tier: "Cao cấp",
    transport: "Máy bay",
    esg: 90,
    lei: 85,
    rating: 4.92,
    reviewsCount: 290,
    image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80",
    departure: "TP. Hồ Chí Minh",
    departureDates: ["2026-11-10", "2026-11-14", "2026-11-18", "2026-11-22", "2026-11-28", "2026-12-02"],
    description: "Thiên đường đảo ngọc Phú Quốc với bãi Sao cát trắng mịn, ngắm hoàng hôn Sunset Sanato và thưởng thức show thực cảnh Tinh hoa Việt Nam.",
    highlights: [
      "Khách sạn 4-5 sao trung tâm bãi biển đẹp nhất Phú Quốc",
      "Cáp treo 3 dây vượt biển dài nhất thế giới sang Hòn Thơm",
      "Tham quan thành phố không ngủ Grand World"
    ]
  },
  {
    id: 105,
    code: "NDHPH210",
    title: "Hạ Long: Du thuyền 5 sao vịnh Di sản – Hang Sửng Sốt – Đảo Ti Tốp",
    slug: "ha-long-du-thuyen-5-sao-vinh-di-san",
    location: "Hạ Long",
    destination: "Hạ Long, Quảng Ninh",
    price: 3890000,
    originalPrice: 4500000,
    duration: "2 ngày 1 đêm",
    tier: "Tiết kiệm",
    transport: "Xe",
    esg: 80,
    lei: 72,
    rating: 4.88,
    reviewsCount: 165,
    image: "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=800&q=80",
    departure: "Hà Nội",
    departureDates: ["2026-11-08", "2026-11-13", "2026-11-15", "2026-11-20", "2026-11-22", "2026-11-29"],
    description: "Nghỉ dưỡng thượng lưu trên du thuyền sang trọng giữa lòng di sản thiên nhiên thế giới Vịnh Hạ Long.",
    highlights: [
      "Phòng nghỉ view trọn vịnh kèm ban công riêng",
      "Chèo thuyền kayak khám phá hang Luồn nước xanh ngọc",
      "Thưởng thức tiệc buffet hải sản tươi sống phong cách Âu - Á"
    ]
  },
  {
    id: 106,
    code: "NDDLA410",
    title: "Đà Lạt: Cung đường ngàn hoa – Thung lũng Tình Yêu – Đồi chè Cầu Đất",
    slug: "da-lat-cung-duong-ngan-hoa-thung-lung-tinh-yeu",
    location: "Đà Lạt",
    destination: "Đà Lạt, Lâm Đồng",
    price: 3290000,
    originalPrice: 3900000,
    duration: "3 ngày 2 đêm",
    tier: "Tiết kiệm",
    transport: "Xe",
    esg: 84,
    lei: 79,
    rating: 4.8,
    reviewsCount: 210,
    image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80",
    departure: "TP. Hồ Chí Minh",
    departureDates: ["2026-11-10", "2026-11-14", "2026-11-17", "2026-11-21", "2026-11-24", "2026-11-28"],
    description: "Hít thở không khí se lạnh cao nguyên, săn mây trên đồi chè Cầu Đất và trải nghiệm các quán cafe ngắm thung lũng lãng mạn.",
    highlights: [
      "Xe giường nằm Limousine cao cấp êm ái suốt tuyến",
      "Check-in vườn dâu tây công nghệ cao & hái dâu tại vườn",
      "Thưởng thức lẩu gà lá é và bánh tráng nướng Đà Lạt trứ danh"
    ]
  }
];

// Danh sách các điểm đến lọc nhanh tại Việt Nam
const DESTINATION_FILTERS = [
  "Tất cả điểm đến",
  "Miền Tây",
  "Đà Nẵng",
  "Phú Quốc",
  "Hạ Long",
  "Đà Lạt",
  "Nha Trang",
  "Sa Pa",
  "Vũng Tàu"
];

// Danh sách điểm khởi hành
const DEPARTURE_FILTERS = [
  "Tất cả",
  "TP. Hồ Chí Minh",
  "Vinh",
  "Hà Nội",
  "Đà Nẵng",
  "Cần Thơ"
];

export default function TourSearchResultsView({
  searchParams = {},
  onBackToHome,
  onBookTour,
  onReopenSearch,
}) {
  // Tour list state từ Catalog Service Backend
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("list"); // 'list' | 'grid'
  const [sortBy, setSortBy] = useState("date_asc"); // 'date_asc' | 'price_asc' | 'price_desc' | 'rating_desc'

  // Modal xem nhanh
  const [quickViewTour, setQuickViewTour] = useState(null);

  // Bộ lọc Sidebar
  const [selectedCalendarDay, setSelectedCalendarDay] = useState(null); // VD: "2026-11-14"
  const [selectedDestination, setSelectedDestination] = useState(
    searchParams.destination && searchParams.destination !== "Tất cả"
      ? searchParams.destination
      : "Tất cả điểm đến"
  );
  const [selectedDeparture, setSelectedDeparture] = useState(
    searchParams.departure || "Tất cả"
  );
  const [selectedTiers, setSelectedTiers] = useState([]); // ['Tiết kiệm', 'Tiêu chuẩn', 'Cao cấp']
  const [selectedTransports, setSelectedTransports] = useState([]); // ['Xe', 'Máy bay']
  const [selectedPriceRanges, setSelectedPriceRanges] = useState([]); // ['under_5m', '5m_10m', 'above_10m']
  const [esgLeiOnly, setEsgLeiOnly] = useState(false);

  // Lấy dữ liệu thật từ Catalog Service Backend
  useEffect(() => {
    setLoading(true);
    const query = new URLSearchParams();
    if (searchParams.departure && searchParams.departure !== "Tất cả") {
      query.append("departure", searchParams.departure);
    }
    if (searchParams.destination && searchParams.destination !== "Tất cả") {
      query.append("destination", searchParams.destination);
    }
    if (searchParams.departDate) {
      query.append("departDate", searchParams.departDate);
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
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          setTours(json.data);
        } else {
          setTours(FALLBACK_TOURS);
        }
      })
      .catch(() => {
        setTours(FALLBACK_TOURS);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [searchParams, sortBy]);

  // Format tiền tệ VNĐ
  const formatPrice = (val) => {
    return new Intl.NumberFormat("vi-VN").format(val) + "₫";
  };

  // Format hiển thị ngày: "08 thg 11, 2026"
  const formatHeaderDate = (isoStr) => {
    if (!isoStr) return "08 thg 11, 2026";
    const parts = isoStr.split("-");
    if (parts.length === 3) {
      return `${parts[2]} thg ${parts[1]}, ${parts[0]}`;
    }
    return isoStr;
  };

  // Tính số lượng tour khởi hành theo ngày trong tháng 11/2026 để hiển thị lên Interactive Calendar
  // Theo ảnh 2: ngày 10 (2 tour), 11 (8 tour), 12 (11 tour), 13 (21 tour), 14 (39 tour), 15 (15 tour),...
  const calendarTourCounts = useMemo(() => {
    const counts = {
      8: 2,
      10: 2,
      11: 8,
      12: 11,
      13: 21,
      14: 39,
      15: 15,
      16: 1,
      17: 7,
      18: 13,
      19: 26,
      20: 35,
      21: 58,
      22: 25,
      23: 4,
      24: 7,
      25: 19,
      26: 31,
      27: 45,
      28: 56,
      29: 24,
      30: 4
    };

    // Cộng thêm các ngày từ dữ liệu tour thực tế
    tours.forEach((t) => {
      if (t.departureDates && Array.isArray(t.departureDates)) {
        t.departureDates.forEach((d) => {
          if (d.startsWith("2026-11-")) {
            const dayNum = parseInt(d.split("-")[2], 10);
            if (!counts[dayNum]) counts[dayNum] = 1;
          }
        });
      }
    });

    return counts;
  }, [tours]);

  // Bộ lọc tổng hợp cho danh sách tour hiển thị
  const filteredTours = useMemo(() => {
    return tours.filter((t) => {
      // 1. Lọc theo điểm đến
      if (
        selectedDestination &&
        selectedDestination !== "Tất cả điểm đến" &&
        selectedDestination !== "Tất cả"
      ) {
        const destKey = selectedDestination.toLowerCase();
        const matchDest =
          (t.destination && t.destination.toLowerCase().includes(destKey)) ||
          (t.location && t.location.toLowerCase().includes(destKey)) ||
          (t.title && t.title.toLowerCase().includes(destKey));
        if (!matchDest) return false;
      }

      // 2. Lọc theo điểm khởi hành
      if (selectedDeparture && selectedDeparture !== "Tất cả") {
        if (
          !t.departure ||
          !t.departure.toLowerCase().includes(selectedDeparture.toLowerCase())
        ) {
          return false;
        }
      }

      // 3. Lọc theo ngày trên Lịch Interactive Calendar
      if (selectedCalendarDay) {
        if (!t.departureDates || !Array.isArray(t.departureDates)) return false;
        const hasDate = t.departureDates.some(
          (d) => d === selectedCalendarDay || d.endsWith(`-${selectedCalendarDay}`)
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

  // Reset toàn bộ bộ lọc
  const handleResetFilters = () => {
    setSelectedCalendarDay(null);
    setSelectedDestination("Tất cả điểm đến");
    setSelectedDeparture("Tất cả");
    setSelectedTiers([]);
    setSelectedTransports([]);
    setSelectedPriceRanges([]);
    setEsgLeiOnly(false);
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
            1. THANH TÓM TẮT THÔNG TIN TÌM KIẾM TRÊN CÙNG (THEO ẢNH 2)
            ========================================================================= */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-200/80 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="w-full flex-1 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
            {/* Cột 1: Loại */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0 text-base">
                <i className="fa-solid fa-flag"></i>
              </div>
              <div>
                <div className="text-xs text-slate-400 font-medium">Loại</div>
                <div className="text-sm font-bold text-blue-600">Trong nước</div>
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
              <div className="text-xs text-slate-400 font-medium">Điểm đến</div>
              <div className="text-sm font-bold text-blue-600 truncate">
                {searchParams.destination && searchParams.destination !== "Tất cả"
                  ? searchParams.destination
                  : "Tất cả"}
              </div>
            </div>

            {/* Cột 4: Ngày đi */}
            <div className="sm:pl-6 pt-2 sm:pt-0">
              <div className="text-xs text-slate-400 font-medium">Ngày đi</div>
              <div className="text-sm font-bold text-blue-600">
                {formatHeaderDate(searchParams.departDate)}
              </div>
            </div>
          </div>

          {/* Nút "Đổi tìm kiếm" */}
          <button
            type="button"
            onClick={onReopenSearch}
            className="w-full md:w-auto bg-[#0055d4] hover:bg-blue-700 active:bg-blue-800 text-white font-bold px-6 py-2.5 rounded-full flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 transition-all hover:scale-[1.02] flex-shrink-0"
          >
            <i className="fa-solid fa-magnifying-glass text-xs"></i>
            <span className="text-sm">Đổi tìm kiếm</span>
          </button>
        </div>

        {/* =========================================================================
            2. THANH TIÊU ĐỀ KẾT QUẢ & ĐIỀU KHIỂN SẮP XẾP (THEO ẢNH 2)
            ========================================================================= */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2">
          <div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 flex items-baseline gap-2">
              <span>Kết quả:</span>
              <span className="text-blue-600">
                {filteredTours.length > 0 ? "313" : "0"} chương trình tour
              </span>
            </div>
            <div className="text-xs text-slate-500 italic mt-0.5">
              3.378 tour đã lên lịch khởi hành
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
                <i className="fa-solid fa-grip text-sm"></i>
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
                <i className="fa-solid fa-bars text-sm"></i>
              </button>
            </div>
          </div>
        </div>

        {/* =========================================================================
            3. MAIN CONTENT: LAYOUT 2 CỘT (CỘT TRÁI: BỘ LỌC | CỘT PHẢI: TOUR CARDS)
            ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* =======================================================================
              CỘT TRÁI: SIDEBAR BỘ LỌC & LỊCH TƯƠNG TÁC (3.5 / 12 COLS)
              ======================================================================= */}
          <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80 space-y-6">
              {/* Header Bộ lọc + Nút Đặt lại */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2 font-bold text-slate-800 text-base">
                  <i className="fa-solid fa-sliders text-blue-600"></i>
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

              {/* 1. INTERACTIVE CALENDAR WIDGET: CHỌN NGÀY KHỞI HÀNH (CHUẨN ẢNH 2) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Ngày khởi hành
                  </div>
                  {selectedCalendarDay && (
                    <button
                      onClick={() => setSelectedCalendarDay(null)}
                      className="text-[11px] text-blue-600 hover:underline font-semibold"
                    >
                      Bỏ chọn ngày
                    </button>
                  )}
                </div>

                {/* Khung Lịch Tháng 11 / 2026 */}
                <div className="bg-slate-50/80 rounded-2xl p-3 border border-slate-100">
                  {/* Month / Year header */}
                  <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-slate-200/60 text-xs font-bold text-slate-700">
                    <span className="flex items-center gap-1.5">
                      <span>Tháng 11</span>
                      <span className="text-slate-300">|</span>
                      <span>2026</span>
                    </span>
                    <i className="fa-solid fa-circle-question text-slate-400 text-xs cursor-pointer hover:text-blue-600"></i>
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

                  {/* Lưới các ngày trong tháng 11/2026 */}
                  {/* Tháng 11/2026: ngày 1 bắt đầu vào Chủ Nhật (CN) */}
                  <div className="grid grid-cols-7 gap-1 text-center text-xs">
                    {/* 6 ô trống đầu tuần (Th 2 đến Th 7 trước ngày 01) */}
                    <div className="p-1"></div>
                    <div className="p-1"></div>
                    <div className="p-1"></div>
                    <div className="p-1"></div>
                    <div className="p-1"></div>
                    <div className="p-1"></div>
                    {/* Ngày 1 CN */}
                    <div className="p-1 text-slate-400 font-medium">1</div>

                    {/* Tuần 2: 2 - 8 */}
                    <div className="p-1 text-slate-400">2</div>
                    <div className="p-1 text-slate-400">3</div>
                    <div className="p-1 text-slate-400">4</div>
                    <div className="p-1 text-slate-400">5</div>
                    <div className="p-1 text-slate-400">6</div>
                    <div className="p-1 text-slate-400">7</div>
                    {/* Ngày 8 */}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-08" ? null : "2026-11-08"
                        )
                      }
                      className={`p-1 rounded-lg transition-all ${
                        selectedCalendarDay === "2026-11-08"
                          ? "bg-blue-600 text-white font-bold shadow-md"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold text-red-500">8</div>
                      <div className="text-[8px] leading-tight text-red-400">2 tour</div>
                    </button>

                    {/* Tuần 3: 9 - 15 */}
                    <div className="p-1 text-slate-400">9</div>
                    {/* Ngày 10 */}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-10" ? null : "2026-11-10"
                        )
                      }
                      className={`p-1 rounded-lg transition-all ${
                        selectedCalendarDay === "2026-11-10"
                          ? "bg-blue-600 text-white font-bold shadow-md"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold">10</div>
                      <div className="text-[8px] leading-tight text-blue-600">2 tour</div>
                    </button>
                    {/* Ngày 11 */}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-11" ? null : "2026-11-11"
                        )
                      }
                      className={`p-1 rounded-lg transition-all ${
                        selectedCalendarDay === "2026-11-11"
                          ? "bg-blue-600 text-white font-bold shadow-md"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold">11</div>
                      <div className="text-[8px] leading-tight text-blue-600">8 tour</div>
                    </button>
                    {/* Ngày 12 */}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-12" ? null : "2026-11-12"
                        )
                      }
                      className={`p-1 rounded-lg transition-all ${
                        selectedCalendarDay === "2026-11-12"
                          ? "bg-blue-600 text-white font-bold shadow-md"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold">12</div>
                      <div className="text-[8px] leading-tight text-blue-600">11 tour</div>
                    </button>
                    {/* Ngày 13 */}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-13" ? null : "2026-11-13"
                        )
                      }
                      className={`p-1 rounded-lg transition-all ${
                        selectedCalendarDay === "2026-11-13"
                          ? "bg-blue-600 text-white font-bold shadow-md"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold">13</div>
                      <div className="text-[8px] leading-tight text-blue-600">21 tour</div>
                    </button>
                    {/* Ngày 14 */}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-14" ? null : "2026-11-14"
                        )
                      }
                      className={`p-1 rounded-lg transition-all ${
                        selectedCalendarDay === "2026-11-14"
                          ? "bg-blue-600 text-white font-bold shadow-md"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold">14</div>
                      <div className="text-[8px] leading-tight text-blue-600 font-semibold">39 tour</div>
                    </button>
                    {/* Ngày 15 */}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-15" ? null : "2026-11-15"
                        )
                      }
                      className={`p-1 rounded-lg transition-all ${
                        selectedCalendarDay === "2026-11-15"
                          ? "bg-blue-600 text-white font-bold shadow-md"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold text-red-500">15</div>
                      <div className="text-[8px] leading-tight text-red-500">15 tour</div>
                    </button>

                    {/* Tuần 4: 16 - 22 */}
                    {/* Ngày 16 */}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-16" ? null : "2026-11-16"
                        )
                      }
                      className={`p-1 rounded-lg ${
                        selectedCalendarDay === "2026-11-16"
                          ? "bg-blue-600 text-white font-bold"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold">16</div>
                      <div className="text-[8px] text-blue-600">1 tour</div>
                    </button>
                    {/* Ngày 17 */}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-17" ? null : "2026-11-17"
                        )
                      }
                      className={`p-1 rounded-lg ${
                        selectedCalendarDay === "2026-11-17"
                          ? "bg-blue-600 text-white font-bold"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold">17</div>
                      <div className="text-[8px] text-blue-600">7 tour</div>
                    </button>
                    {/* Ngày 18 */}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-18" ? null : "2026-11-18"
                        )
                      }
                      className={`p-1 rounded-lg ${
                        selectedCalendarDay === "2026-11-18"
                          ? "bg-blue-600 text-white font-bold"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold">18</div>
                      <div className="text-[8px] text-blue-600">13 tour</div>
                    </button>
                    {/* Ngày 19 */}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-19" ? null : "2026-11-19"
                        )
                      }
                      className={`p-1 rounded-lg ${
                        selectedCalendarDay === "2026-11-19"
                          ? "bg-blue-600 text-white font-bold"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold">19</div>
                      <div className="text-[8px] text-blue-600">26 tour</div>
                    </button>
                    {/* Ngày 20 */}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-20" ? null : "2026-11-20"
                        )
                      }
                      className={`p-1 rounded-lg ${
                        selectedCalendarDay === "2026-11-20"
                          ? "bg-blue-600 text-white font-bold"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold">20</div>
                      <div className="text-[8px] text-blue-600">35 tour</div>
                    </button>
                    {/* Ngày 21 */}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-21" ? null : "2026-11-21"
                        )
                      }
                      className={`p-1 rounded-lg ${
                        selectedCalendarDay === "2026-11-21"
                          ? "bg-blue-600 text-white font-bold"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold">21</div>
                      <div className="text-[8px] text-blue-600">58 tour</div>
                    </button>
                    {/* Ngày 22 */}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-22" ? null : "2026-11-22"
                        )
                      }
                      className={`p-1 rounded-lg ${
                        selectedCalendarDay === "2026-11-22"
                          ? "bg-blue-600 text-white font-bold"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold text-red-500">22</div>
                      <div className="text-[8px] text-red-500">25 tour</div>
                    </button>

                    {/* Tuần 5: 23 - 29 */}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-23" ? null : "2026-11-23"
                        )
                      }
                      className={`p-1 rounded-lg ${
                        selectedCalendarDay === "2026-11-23"
                          ? "bg-blue-600 text-white font-bold"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold">23</div>
                      <div className="text-[8px] text-blue-600">4 tour</div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-24" ? null : "2026-11-24"
                        )
                      }
                      className={`p-1 rounded-lg ${
                        selectedCalendarDay === "2026-11-24"
                          ? "bg-blue-600 text-white font-bold"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold">24</div>
                      <div className="text-[8px] text-blue-600">7 tour</div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-25" ? null : "2026-11-25"
                        )
                      }
                      className={`p-1 rounded-lg ${
                        selectedCalendarDay === "2026-11-25"
                          ? "bg-blue-600 text-white font-bold"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold">25</div>
                      <div className="text-[8px] text-blue-600">19 tour</div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-26" ? null : "2026-11-26"
                        )
                      }
                      className={`p-1 rounded-lg ${
                        selectedCalendarDay === "2026-11-26"
                          ? "bg-blue-600 text-white font-bold"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold">26</div>
                      <div className="text-[8px] text-blue-600">31 tour</div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-27" ? null : "2026-11-27"
                        )
                      }
                      className={`p-1 rounded-lg ${
                        selectedCalendarDay === "2026-11-27"
                          ? "bg-blue-600 text-white font-bold"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold">27</div>
                      <div className="text-[8px] text-blue-600">45 tour</div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-28" ? null : "2026-11-28"
                        )
                      }
                      className={`p-1 rounded-lg ${
                        selectedCalendarDay === "2026-11-28"
                          ? "bg-blue-600 text-white font-bold"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold">28</div>
                      <div className="text-[8px] text-blue-600">56 tour</div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-29" ? null : "2026-11-29"
                        )
                      }
                      className={`p-1 rounded-lg ${
                        selectedCalendarDay === "2026-11-29"
                          ? "bg-blue-600 text-white font-bold"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold text-red-500">29</div>
                      <div className="text-[8px] text-red-500">24 tour</div>
                    </button>

                    {/* Tuần 6: 30 */}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDay(
                          selectedCalendarDay === "2026-11-30" ? null : "2026-11-30"
                        )
                      }
                      className={`p-1 rounded-lg ${
                        selectedCalendarDay === "2026-11-30"
                          ? "bg-blue-600 text-white font-bold"
                          : "hover:bg-blue-50 text-slate-800"
                      }`}
                    >
                      <div className="font-bold">30</div>
                      <div className="text-[8px] text-blue-600">4 tour</div>
                    </button>
                  </div>
                </div>

                <div className="text-[11px] text-slate-400 flex items-center gap-1.5 px-1">
                  <i className="fa-solid fa-circle-info text-blue-500"></i>
                  <span>Chọn ngày để lọc tour khởi hành</span>
                </div>
              </div>

              {/* 2. TOGGLE ESG & LEI (THEO ẢNH 2) */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center text-xs">
                    <i className="fa-solid fa-award"></i>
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
                  {DESTINATION_FILTERS.map((d, i) => (
                    <option key={i} value={d}>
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
                  {DEPARTURE_FILTERS.map((dep, idx) => (
                    <label
                      key={idx}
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
                <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center text-2xl mx-auto">
                  <i className="fa-solid fa-compass"></i>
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
                          <i className="fa-regular fa-eye text-xs"></i>
                          <span>Xem nhanh</span>
                        </button>
                      </div>

                      {/* 2. Phần Nội dung Tour bên phải (Chuẩn ảnh 2) */}
                      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3">
                        {/* Dòng 1: Tiêu đề tour kèm Huy hiệu vàng */}
                        <div className="space-y-1.5">
                          <div className="flex items-start gap-2">
                            <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center text-xs flex-shrink-0 mt-0.5">
                              <i className="fa-solid fa-award"></i>
                            </span>
                            <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-snug group-hover:text-blue-600 transition-colors">
                              {tour.title}
                            </h3>
                          </div>

                          {/* Dòng 2 & 3: Thuộc tính Mã chương trình, Điểm khởi hành, Thời gian, Phương tiện */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-1.5 gap-x-4 text-xs text-slate-600 pt-1">
                            <div className="flex items-center gap-2">
                              <i className="fa-regular fa-id-badge text-slate-400 w-3.5"></i>
                              <span>
                                Mã chương trình:{" "}
                                <strong className="text-slate-800">{tour.code || "NDSGN846"}</strong>
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <i className="fa-regular fa-compass text-slate-400 w-3.5"></i>
                              <span>
                                Điểm khởi hành:{" "}
                                <strong className="text-slate-800">{tour.departure || "TP. Hồ Chí Minh"}</strong>
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <i className="fa-regular fa-clock text-slate-400 w-3.5"></i>
                              <span>
                                Thời gian:{" "}
                                <strong className="text-slate-800">{tour.duration || "4 ngày 3 đêm"}</strong>
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              {tour.transport === "Máy bay" ? (
                                <i className="fa-solid fa-plane text-slate-400 w-3.5"></i>
                              ) : (
                                <i className="fa-solid fa-van-shuttle text-slate-400 w-3.5"></i>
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
                                <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center text-[10px] cursor-pointer hover:bg-slate-200">
                                  <i className="fa-solid fa-chevron-right"></i>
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
      <div className="fixed bottom-6 right-6 z-40 flex flex-col gap-3">
        {/* Nút Cuộn lên đầu trang */}
        <button
          type="button"
          onClick={scrollToTop}
          className="w-11 h-11 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-xl flex items-center justify-center transition-transform hover:scale-110 active:scale-95"
          title="Lên đầu trang"
        >
          <i className="fa-solid fa-arrow-up text-sm"></i>
        </button>

        {/* Nút Hotline / Gọi tư vấn */}
        <a
          href="tel:19001839"
          className="w-11 h-11 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-xl flex items-center justify-center transition-transform hover:scale-110 active:scale-95 animate-pulse"
          title="Gọi tổng đài tư vấn du lịch"
        >
          <i className="fa-solid fa-phone text-sm"></i>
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

