import React, { useState, useEffect } from "react";

export default function DestinationCatalogView({
  onSelectDestination,
  onOpenAiItinerary,
  onSelectHotelForBooking,
}) {
  // State data from Catalog Service
  const [destinations, setDestinations] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [activeCatalogTab, setActiveCatalogTab] = useState("destinations"); // 'destinations' | 'hotels'
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters state
  const [searchKeyword, setSearchKeyword] = useState("");
  const [selectedRegion, setSelectedRegion] = useState("Tất cả");
  const [selectedPriceRange, setSelectedPriceRange] = useState("ALL"); // 'ALL' | 'UNDER_3M' | '3M_5M' | 'OVER_5M'
  const [selectedRating, setSelectedRating] = useState("ALL"); // 'ALL' | '4.8' | '4.9'
  const [sortBy, setSortBy] = useState("default");

  // Fetch Destinations from API Gateway -> Catalog Service
  const fetchDestinations = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (selectedRegion !== "Tất cả") params.append("region", selectedRegion);
      if (searchKeyword.trim()) params.append("q", searchKeyword.trim());
      if (selectedRating !== "ALL") params.append("minRating", selectedRating);
      if (selectedPriceRange === "UNDER_3M")
        params.append("maxCost", "3000000");
      else if (selectedPriceRange === "3M_5M")
        params.append("maxCost", "5000000");

      const res = await fetch(
        `/api/v1/catalog/destinations?${params.toString()}`,
      );
      const json = await res.json();
      if (json.success) {
        setDestinations(json.data || []);
      } else {
        throw new Error(json.message || "Lỗi tải danh sách điểm đến");
      }
    } catch (err) {
      console.error("Fetch destinations error:", err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch Hotels from API Gateway -> Catalog Service
  const fetchHotels = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (searchKeyword.trim()) params.append("q", searchKeyword.trim());
      if (selectedPriceRange === "UNDER_3M")
        params.append("maxPrice", "2000000");
      else if (selectedPriceRange === "3M_5M")
        params.append("maxPrice", "3500000");
      if (selectedRating !== "ALL") params.append("minRating", selectedRating);

      const res = await fetch(`/api/v1/catalog/hotels?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setHotels(json.data || []);
      }
    } catch (err) {
      console.error("Fetch hotels error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // Tải trước dữ liệu cả 2 danh mục để hiển thị số lượng chính xác trên tab buttons
  useEffect(() => {
    fetchHotels();
  }, []);

  useEffect(() => {
    if (activeCatalogTab === "destinations") {
      fetchDestinations();
    } else {
      fetchHotels();
    }
  }, [activeCatalogTab, selectedRegion, selectedPriceRange, selectedRating]);

  // Handle Search Submit
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (activeCatalogTab === "destinations") fetchDestinations();
    else fetchHotels();
  };

  // Format currency
  const formatVND = (num) =>
    new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(num || 0);

  return (
    <section
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
      id="catalog-section"
    >
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Khám Phá Điểm Đến & Cơ Sở Lưu Trú
          </h2>
        </div>

        {/* Tab Selector: Điểm Đến vs Khách Sạn */}
        <div className="inline-flex p-1 bg-slate-200/80 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveCatalogTab("destinations")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
              activeCatalogTab === "destinations"
                ? "bg-white text-brand-blue shadow-xs"
                : "text-slate-600 hover:text-brand-blue"
            }`}
          >
            <i className="fa-solid fa-map-location-dot"></i>
            <span>Địa Điểm Du Lịch ({destinations.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveCatalogTab("hotels")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
              activeCatalogTab === "hotels"
                ? "bg-white text-brand-blue shadow-xs"
                : "text-slate-600 hover:text-brand-blue"
            }`}
          >
            <i className="fa-solid fa-hotel"></i>
            <span>Khách Sạn & Resort ({hotels.length})</span>
          </button>
        </div>
      </div>

      {/* ================= BỘ LỌC TÌM KIẾM ĐA TIÊU CHÍ (FILTERS BAR) ================= */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-xs border border-slate-200/80 mb-8">
        <form
          onSubmit={handleSearchSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-center"
        >
          {/* Ô tìm kiếm từ khóa */}
          <div className="lg:col-span-4 relative">
            <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
            <input
              type="text"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="Tìm theo tên điểm đến, di tích, tỉnh thành..."
              className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:border-brand-blue focus:ring-1 focus:ring-brand-blue/30"
            />
          </div>

          {/* Lọc theo Vùng Miền */}
          {activeCatalogTab === "destinations" ? (
            <div className="lg:col-span-2">
              <select
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 cursor-pointer focus:border-brand-blue"
              >
                <option value="Tất cả">Vùng: Tất cả</option>
                <option value="Miền Bắc">Miền Bắc</option>
                <option value="Miền Trung">Miền Trung</option>
                <option value="Miền Nam">Miền Nam</option>
                <option value="Tây Bắc">Tây Bắc</option>
              </select>
            </div>
          ) : (
            <div className="lg:col-span-2">
              <select
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 cursor-pointer focus:border-brand-blue"
              >
                <option value="Tất cả">Thành phố: Tất cả</option>
                <option value="Đà Nẵng">Đà Nẵng</option>
                <option value="Hạ Long">Hạ Long</option>
                <option value="Sa Pa">Sa Pa</option>
                <option value="Hà Nội">Hà Nội</option>
                <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
              </select>
            </div>
          )}

          {/* Lọc theo Khoảng Giá */}
          <div className="lg:col-span-2">
            <select
              value={selectedPriceRange}
              onChange={(e) => setSelectedPriceRange(e.target.value)}
              className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 cursor-pointer focus:border-brand-blue"
            >
              <option value="ALL">Mức giá: Tất cả</option>
              <option value="UNDER_3M">Dưới 3.000.000đ</option>
              <option value="3M_5M">Từ 3M - 5.000.000đ</option>
              <option value="OVER_5M">Cao cấp (Trên 5M)</option>
            </select>
          </div>

          {/* Lọc theo Điểm Đánh Giá */}
          <div className="lg:col-span-2">
            <select
              value={selectedRating}
              onChange={(e) => setSelectedRating(e.target.value)}
              className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 cursor-pointer focus:border-brand-blue"
            >
              <option value="ALL">Đánh giá: Tất cả</option>
              <option value="4.8">Từ 4.8 ⭐ trở lên</option>
              <option value="4.9">Xuất sắc 4.9+ ⭐</option>
            </select>
          </div>

          {/* Nút Tìm kiếm & Reset */}
          <div className="lg:col-span-2 flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 py-2.5 px-3 bg-brand-blue hover:bg-brand-darkBlue text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-1.5"
            >
              <i className="fa-solid fa-filter text-xs"></i>
              <span>Lọc API</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSearchKeyword("");
                setSelectedRegion("Tất cả");
                setSelectedPriceRange("ALL");
                setSelectedRating("ALL");
              }}
              className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs transition"
              title="Đặt lại bộ lọc"
            >
              <i className="fa-solid fa-rotate-left"></i>
            </button>
          </div>
        </form>
      </div>

      {/* ================= HIỂN THỊ DANH SÁCH (GRID CARDS) ================= */}
      {isLoading ? (
        <div className="py-20 text-center">
          <div className="inline-block w-8 h-8 border-4 border-brand-blue border-t-transparent rounded-full animate-spin mb-3"></div>
          <p className="text-xs text-slate-500 font-semibold">
            Đang truy vấn dữ liệu từ Catalog Service (MongoDB)...
          </p>
        </div>
      ) : error ? (
        <div className="py-12 px-6 bg-red-50 border border-red-200 rounded-2xl text-center text-red-700 text-xs">
          <i className="fa-solid fa-triangle-exclamation text-2xl mb-2"></i>
          <p className="font-bold">Không thể tải dữ liệu từ Catalog Service</p>
          <p className="mt-1">{error}</p>
          <button
            onClick={fetchDestinations}
            className="mt-3 px-4 py-1.5 bg-red-600 text-white rounded-lg font-bold"
          >
            Thử lại
          </button>
        </div>
      ) : activeCatalogTab === "destinations" ? (
        /* GRID 1: ĐỊA ĐIỂM DU LỊCH */
        destinations.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
            Chưa có địa điểm du lịch nào phù hợp trong cơ sở dữ liệu.
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {destinations.map((dest) => (
            <div
              key={dest.id || dest._id}
              className="bg-white rounded-2xl overflow-hidden border border-slate-200/80 shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col group"
            >
              {/* Ảnh bìa & Huy hiệu */}
              <div className="relative h-52 overflow-hidden bg-slate-100">
                {dest.imageUrl ? (
                  <img
                    src={dest.imageUrl}
                    alt={dest.name || "Điểm đến du lịch"}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                    <i className="fa-regular fa-image text-2xl"></i>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20"></div>

                {/* Vùng miền badge */}
                <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-md text-slate-800 text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider shadow-xs">
                  {dest.region || "Việt Nam"} {dest.province ? `• ${dest.province}` : ""}
                </div>

                {/* Rating badge */}
                <div className="absolute top-3 right-3 bg-amber-500 text-slate-900 font-black text-xs px-2.5 py-1 rounded-full flex items-center gap-1 shadow-xs">
                  <i className="fa-solid fa-star text-[10px]"></i>
                  <span>{dest.rating || 5.0}</span>
                </div>

                {/* Giá ước tính */}
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs">
                  <span className="font-medium text-slate-200">
                    Chi phí ước tính:
                  </span>
                  <span className="text-sm font-black text-amber-300">
                    {formatVND(dest.estimatedCost || 2500000)}
                  </span>
                </div>
              </div>

              {/* Thông tin chi tiết */}
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900 group-hover:text-brand-blue transition-colors">
                    {dest.name}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-1.5 leading-relaxed">
                    {dest.description || `Khám phá hành trình du lịch tuyệt đẹp tại ${dest.name}`}
                  </p>

                  {/* Danh sách địa danh nổi tiếng */}
                  <div className="mt-3">
                    <span className="text-[11px] font-bold text-slate-400 block mb-1 uppercase tracking-wider">
                      Điểm tham quan tiêu biểu:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {(Array.isArray(dest.popularAttractions)
                        ? dest.popularAttractions
                        : []
                      )
                        .slice(0, 4)
                        .map((att, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-semibold rounded-md border border-slate-200/60"
                          >
                            {att}
                          </span>
                        ))}
                    </div>
                  </div>

                  {/* Thời điểm lý tưởng */}
                  <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
                    <i className="fa-regular fa-calendar-check text-brand-blue"></i>
                    <span>
                      Mùa đẹp nhất: <strong>{dest.bestSeason || "Quanh năm"}</strong>
                    </span>
                  </div>
                </div>

                {/* Nút hành động */}
                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAiItinerary &&
                      onOpenAiItinerary(dest.province || dest.name)
                    }
                    className="flex-1 py-2 px-3 bg-blue-50 hover:bg-blue-100 text-brand-blue font-bold text-xs rounded-xl border border-blue-200 transition flex items-center justify-center gap-1.5"
                    title="Gọi Itinerary Service sinh lịch trình tự động"
                  >
                    <i className="fa-solid fa-wand-magic-sparkles text-brand-yellow"></i>
                    <span>Sinh lịch trình AI</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (onSelectDestination) onSelectDestination(dest);
                      setActiveCatalogTab("hotels");
                    }}
                    className="py-2 px-3.5 bg-brand-blue hover:bg-brand-darkBlue text-white font-bold text-xs rounded-xl shadow-xs transition"
                  >
                    Xem cơ sở
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
        )
      ) : (
        /* GRID 2: KHÁCH SẠN & RESORT */
        hotels.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
            Chưa có cơ sở lưu trú nào phù hợp trong cơ sở dữ liệu.
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {hotels.map((hotel) => (
            <div
              key={hotel.id || hotel._id}
              className="bg-white rounded-2xl overflow-hidden border border-slate-200/80 shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col group"
            >
              <div className="relative h-48 overflow-hidden bg-slate-100">
                {(hotel.image || hotel.images?.[0] || hotel.imageUrl) ? (
                  <img
                    src={hotel.image || hotel.images?.[0] || hotel.imageUrl}
                    alt={hotel.name || "Khách sạn"}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                    <i className="fa-regular fa-image text-2xl"></i>
                  </div>
                )}
                <div className="absolute top-3 left-3 bg-white/90 text-slate-800 text-[10px] font-bold px-2.5 py-1 rounded-full">
                  {hotel.city || hotel.destination || "Việt Nam"}
                </div>
                <div className="absolute top-3 right-3 bg-amber-500 text-slate-900 font-black text-xs px-2 py-0.5 rounded-full flex items-center gap-1">
                  <span>{hotel.stars || 5}</span>
                  <i className="fa-solid fa-star text-[10px]"></i>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 group-hover:text-brand-blue transition-colors">
                    {hotel.name}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                    <i className="fa-solid fa-location-dot text-brand-red text-[10px]"></i>
                    <span className="truncate">{hotel.address || hotel.shortAddress || hotel.city || "Việt Nam"}</span>
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1">
                    {(Array.isArray(hotel.amenities) ? hotel.amenities : [])
                      .slice(0, 3)
                      .map((amenity, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-medium rounded"
                        >
                          {amenity}
                        </span>
                      ))}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 block">
                      Giá mỗi đêm từ
                    </span>
                    <span className="text-base font-black text-brand-blue">
                      {formatVND(hotel.pricePerNight || hotel.price)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onSelectHotelForBooking && onSelectHotelForBooking(hotel)
                    }
                    className="py-2 px-4 bg-brand-blue hover:bg-brand-darkBlue text-white font-bold text-xs rounded-xl shadow-xs transition"
                  >
                    Đặt phòng ngay
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
        )
      )}
    </section>
  );
}
