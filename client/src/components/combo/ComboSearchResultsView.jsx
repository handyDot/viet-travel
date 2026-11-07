import React, { useState, useEffect, useMemo } from "react";
import ComboQuickViewModal from "./ComboQuickViewModal";

// Danh sách Combo dự phòng chuẩn xác
const FALLBACK_COMBOS = [
  {
    id: 401,
    code: "CB-DAD-501",
    title: "Đà Nẵng: Combo 3N2Đ Vé máy bay khứ hồi + Furama Resort 5 sao & Buffet sáng",
    slug: "da-nang-combo-3n2d-ve-may-bay-furama-resort-5-sao",
    departure: "TP. Hồ Chí Minh",
    destination: "Đà Nẵng",
    location: "Đà Nẵng",
    duration: "3 ngày 2 đêm",
    hotel: "Furama Resort Đà Nẵng",
    hotelStars: 5,
    vehicle: "Máy bay",
    airline: "Vietnam Airlines",
    comboType: "Máy bay + Khách sạn",
    originalPrice: 4890000,
    price: 3390000,
    discountPercent: 30,
    savings: 1500000,
    rating: 4.95,
    reviewsCount: 342,
    image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80",
    roomType: "Phòng Superior Hướng Vườn",
    inclusions: [
      "Vé máy bay khứ hồi gồm 20kg ký gửi + 12kg xách tay",
      "02 đêm nghỉ tại Furama Resort 5 sao sát biển Mỹ Khê",
      "Buffet sáng hải sản chuẩn quốc tế hàng ngày",
      "Miễn phí xe đưa đón sân bay Đà Nẵng 2 chiều",
      "Tự do sử dụng 3 hồ bơi vô cực & bãi biển riêng"
    ],
    tags: ["Bán Chạy Nhất", "Tiết Kiệm 30%", "Resort 5 Sao"],
    featured: true
  },
  {
    id: 402,
    code: "CB-PQC-502",
    title: "Phú Quốc: Combo 3N2Đ Vé máy bay khứ hồi + Vinpearl Resort & Spa 5 sao + Vé VinWonders",
    slug: "phu-quoc-combo-3n2d-ve-may-bay-vinpearl-resort-vinwonders",
    departure: "Hà Nội",
    destination: "Phú Quốc",
    location: "Phú Quốc",
    duration: "3 ngày 2 đêm",
    hotel: "Vinpearl Resort & Spa Phú Quốc",
    hotelStars: 5,
    vehicle: "Máy bay",
    airline: "Vietjet Air / Bamboo",
    comboType: "Máy bay + Khách sạn + Vui chơi",
    originalPrice: 6200000,
    price: 4390000,
    discountPercent: 29,
    savings: 1810000,
    rating: 4.9,
    reviewsCount: 285,
    image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80",
    roomType: "Phòng Deluxe Hướng Biển",
    inclusions: [
      "Vé máy bay khứ hồi Hà Nội - Phú Quốc khứ hồi",
      "02 đêm lưu trú tại Vinpearl Resort 5 sao đẳng cấp Bãi Dài",
      "Buffet sáng cao cấp cho 02 người lớn mỗi ngày",
      "Tặng vé vui chơi không giới hạn tại VinWonders & Safari",
      "Xe bus VinBus đưa đón sân bay và nội khu miễn phí"
    ],
    tags: ["Combo Gia Đình", "Trọn Gói Vui Chơi", "Resort 5 Sao"],
    featured: true
  },
  {
    id: 403,
    code: "CB-VTU-401",
    title: "Vũng Tàu: Combo 2N1Đ Xe Limousine đưa đón tận nơi + The Imperial Hotel 5 sao",
    slug: "vung-tau-combo-2n1d-xe-limousine-the-imperial-hotel",
    departure: "TP. Hồ Chí Minh",
    destination: "Vũng Tàu",
    location: "Vũng Tàu",
    duration: "2 ngày 1 đêm",
    hotel: "The IMPERIAL Hotel Vũng Tàu",
    hotelStars: 5,
    vehicle: "Xe",
    airline: null,
    comboType: "Xe + Khách sạn",
    originalPrice: 2800000,
    price: 1990000,
    discountPercent: 28,
    savings: 810000,
    rating: 4.88,
    reviewsCount: 410,
    image: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80",
    roomType: "Phòng Deluxe City View phong cách Hoàng Gia",
    inclusions: [
      "Xe Limousine 9 chỗ đưa đón tận nhà TP.HCM - Vũng Tàu",
      "01 đêm tại khách sạn 5 sao cổ điển sang trọng bậc nhất Vũng Tàu",
      "Buffet sáng phong phú tại nhà hàng Dining Room",
      "Miễn phí sử dụng Beach Club riêng biệt và hồ bơi ngoài trời",
      "Giảm 15% tất cả dịch vụ ẩm thực & Spa"
    ],
    tags: ["Nghỉ Dưỡng Cuối Tuần", "Xe Đưa Đón Tận Nhà"],
    featured: true
  },
  {
    id: 404,
    code: "CB-NTR-504",
    title: "Nha Trang: Combo 3N2Đ Vé máy bay khứ hồi + Amiana Resort 5 sao & Tắm bùn khoáng",
    slug: "nha-trang-combo-3n2d-ve-may-bay-amiana-resort",
    departure: "Hà Nội",
    destination: "Nha Trang",
    location: "Nha Trang",
    duration: "3 ngày 2 đêm",
    hotel: "Amiana Resort Nha Trang",
    hotelStars: 5,
    vehicle: "Máy bay",
    airline: "Vietnam Airlines",
    comboType: "Máy bay + Khách sạn",
    originalPrice: 5900000,
    price: 4190000,
    discountPercent: 29,
    savings: 1710000,
    rating: 4.92,
    reviewsCount: 195,
    image: "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=800&q=80",
    roomType: "Deluxe Villa Hướng Biển",
    inclusions: [
      "Vé máy bay khứ hồi gồm hành lý xách tay & ký gửi",
      "02 đêm nghỉ tại Resort biệt lập vịnh Nha Trang",
      "Buffet sáng hàng ngày ngắm bình minh trên biển",
      "Tặng 01 liệu trình tắm bùn khoáng nóng thư giãn cho 2 khách",
      "Xe đưa đón vào trung tâm thành phố theo lịch trình"
    ],
    tags: ["Nghỉ Dưỡng Đẳng Cấp", "Bao Gồm Tắm Bùn", "Resort 5 Sao"],
    featured: true
  },
  {
    id: 405,
    code: "CB-QNH-505",
    title: "Quy Nhơn: Combo 3N2Đ Vé máy bay + FLC Luxury Resort 5 sao & Vé Kỳ Co - Eo Gió",
    slug: "quy-nhon-combo-3n2d-ve-may-bay-flc-luxury-resort",
    departure: "TP. Hồ Chí Minh",
    destination: "Quy Nhơn",
    location: "Quy Nhơn",
    duration: "3 ngày 2 đêm",
    hotel: "FLC Luxury Resort Quy Nhơn",
    hotelStars: 5,
    vehicle: "Máy bay",
    airline: "Bamboo Airways",
    comboType: "Máy bay + Khách sạn",
    originalPrice: 4700000,
    price: 3290000,
    discountPercent: 30,
    savings: 1410000,
    rating: 4.85,
    reviewsCount: 160,
    image: "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80",
    roomType: "Villa Hướng Biển Kèm Hồ Bơi Riêng",
    inclusions: [
      "Vé máy bay khứ hồi TP.HCM - Phù Cát (Quy Nhơn)",
      "02 đêm nghỉ tại FLC Luxury Resort 5 sao sang trọng",
      "Buffet sáng quốc tế ngắm vịnh biển Nhơn Lý",
      "Tặng tour cano khám phá biển Kỳ Co - Eo Gió lặn ngắm san hô",
      "Xe đưa đón sân bay Phù Cát 2 chiều miễn phí"
    ],
    tags: ["Check-in Kỳ Co", "Hồ Bơi Riêng", "Tiết Kiệm 30%"],
    featured: true
  },
  {
    id: 406,
    code: "CB-DLA-402",
    title: "Đà Lạt: Combo 3N2Đ Xe Limousine giường nằm đôi + Dalat Edensee Lake Resort 5 sao",
    slug: "da-lat-combo-3n2d-xe-limousine-dalat-edensee-resort",
    departure: "TP. Hồ Chí Minh",
    destination: "Đà Lạt",
    location: "Đà Lạt",
    duration: "3 ngày 2 đêm",
    hotel: "Dalat Edensee Lake Resort & Spa",
    hotelStars: 5,
    vehicle: "Xe",
    airline: null,
    comboType: "Xe + Khách sạn",
    originalPrice: 3800000,
    price: 2690000,
    discountPercent: 29,
    savings: 1110000,
    rating: 4.9,
    reviewsCount: 230,
    image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80",
    roomType: "Phòng Mimosa Superior Hướng Hồ Tuyền Lâm",
    inclusions: [
      "Vé xe Limousine phòng nằm đôi cao cấp TP.HCM - Đà Lạt khứ hồi",
      "02 đêm nghỉ dưỡng ven hồ Tuyền Lâm thông reo lãng mạn",
      "Buffet sáng phong phú phong cách Âu - Á mỗi ngày",
      "Miễn phí chèo thuyền kayak và bắn cung trên hồ",
      "Xe bus đưa đón ra trung tâm chợ Đà Lạt miễn phí"
    ],
    tags: ["Combo Cặp Đôi", "Săn Mây Hồ Tuyền Lâm"],
    featured: true
  },
  {
    id: 407,
    code: "CB-SPA-507",
    title: "Sa Pa: Combo 3N2Đ Xe Limousine VIP + Silk Path Grand Resort 5 sao + Vé Cáp Treo Fansipan",
    slug: "sa-pa-combo-3n2d-xe-limousine-silk-path-fansipan",
    departure: "Hà Nội",
    destination: "Sa Pa",
    location: "Sa Pa",
    duration: "3 ngày 2 đêm",
    hotel: "Silk Path Grand Resort & Spa Sapa",
    hotelStars: 5,
    vehicle: "Xe",
    airline: null,
    comboType: "Xe + Khách sạn + Vui chơi",
    originalPrice: 4900000,
    price: 3490000,
    discountPercent: 29,
    savings: 1410000,
    rating: 4.94,
    reviewsCount: 310,
    image: "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=800&q=80",
    roomType: "Phòng Classic Garden View ngắm dãy Hoàng Liên Sơn",
    inclusions: [
      "Xe Dcar Limousine VIP Hà Nội - Sa Pa khứ hồi đón trả tận nơi",
      "02 đêm nghỉ dưỡng tại khu resort đẳng cấp 5 sao kiến trúc Pháp",
      "Buffet sáng hàng ngày tại nhà hàng Samu",
      "Tặng vé cáp treo Sun World Fansipan Legend chinh phục Nóc nhà Đông Dương",
      "Miễn phí bể bơi nước nóng bốn mùa view mây núi"
    ],
    tags: ["Chinh Phục Fansipan", "Resort 5 Sao", "Hồ Bơi Nước Nóng"],
    featured: true
  },
  {
    id: 408,
    code: "CB-HLG-508",
    title: "Hạ Long: Combo 2N1Đ Xe đưa đón Hà Nội + Du thuyền 5 sao vịnh Di Sản & Trọn gói 4 bữa",
    slug: "ha-long-combo-2n1d-du-thuyen-5-sao-vinh-ha-long",
    departure: "Hà Nội",
    destination: "Hạ Long",
    location: "Hạ Long",
    duration: "2 ngày 1 đêm",
    hotel: "Du thuyền Catherine / Ambassador Cruise 5 sao",
    hotelStars: 5,
    vehicle: "Xe",
    airline: null,
    comboType: "Xe + Khách sạn",
    originalPrice: 4200000,
    price: 2990000,
    discountPercent: 28,
    savings: 1210000,
    rating: 4.96,
    reviewsCount: 450,
    image: "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=800&q=80",
    roomType: "Phòng Junior Suite có ban công riêng view trọn vịnh",
    inclusions: [
      "Xe du lịch đời mới cao tốc Hà Nội - Hạ Long khứ hồi",
      "01 đêm hải trình trên du thuyền 5 sao đẳng cấp thế giới",
      "Trọn gói 04 bữa ăn thượng hạng (Buffet hải sản, tiệc tối canape)",
      "Vé tham quan vịnh, hang Sửng Sốt, chèo kayak hang Luồn, đảo Ti Tốp",
      "Bể sục Jacuzzi bốn mùa và lớp học Taichi ngắm bình minh"
    ],
    tags: ["Du Thuyền 5 Sao", "Trọn Gói 4 Bữa", "Kỳ Quan Thế Giới"],
    featured: true
  }
];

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
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          setCombos(json.data);
        } else {
          setCombos(FALLBACK_COMBOS);
        }
      })
      .catch(() => {
        setCombos(FALLBACK_COMBOS);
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
            <i className="fa-solid fa-magnifying-glass text-xs"></i>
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
                title="Dạng danh sách"
              >
                <i className="fa-solid fa-bars text-sm"></i>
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
                  <i className="fa-solid fa-sliders text-blue-600"></i>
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
                <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center text-2xl mx-auto">
                  <i className="fa-solid fa-suitcase-rolling"></i>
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
                            <i className="fa-solid fa-plane-up text-blue-600"></i>
                          ) : (
                            <i className="fa-solid fa-van-shuttle text-blue-600"></i>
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
                        <i className="fa-regular fa-eye text-xs"></i>
                        <span>Xem nhanh</span>
                      </button>
                    </div>

                    {/* Phần Nội dung Combo bên phải */}
                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-1.5">
                        {/* Tiêu đề & Sao */}
                        <div className="flex items-start gap-2">
                          <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center text-xs flex-shrink-0 mt-0.5">
                            <i className="fa-solid fa-award"></i>
                          </span>
                          <div>
                            <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-snug group-hover:text-blue-600 transition-colors">
                              {combo.title}
                            </h3>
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
                            <i className="fa-regular fa-id-badge text-slate-400 w-3.5"></i>
                            <span>
                              Mã combo: <strong className="text-slate-800">{combo.code}</strong>
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <i className="fa-regular fa-compass text-slate-400 w-3.5"></i>
                            <span>
                              Khởi hành: <strong className="text-slate-800">{combo.departure}</strong>
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <i className="fa-regular fa-clock text-slate-400 w-3.5"></i>
                            <span>
                              Thời gian: <strong className="text-slate-800">{combo.duration}</strong>
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <i className="fa-solid fa-star text-amber-500 w-3.5"></i>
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
                                <i className="fa-solid fa-check text-[9px] text-blue-500"></i>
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
      <div className="fixed bottom-6 right-6 z-40 flex flex-col gap-3">
        <button
          type="button"
          onClick={scrollToTop}
          className="w-11 h-11 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-xl flex items-center justify-center transition-transform hover:scale-110 active:scale-95"
          title="Lên đầu trang"
        >
          <i className="fa-solid fa-arrow-up text-sm"></i>
        </button>
        <a
          href="tel:19001839"
          className="w-11 h-11 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-xl flex items-center justify-center transition-transform hover:scale-110 active:scale-95 animate-pulse"
          title="Hotline tư vấn Combo"
        >
          <i className="fa-solid fa-phone text-sm"></i>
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

