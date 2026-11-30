import React, { useState, useEffect } from "react";
import {
  AlertTriangle,
  CalendarCheck,
  Filter,
  Hotel,
  MapPin,
  MapPinned,
  RotateCcw,
  Search,
  Star,
} from "lucide-react";
import {
  HorizontalCarousel,
  CAROUSEL_CARD_CLASS,
  LayeredPromoCard,
} from "../layout";

export default function DestinationCatalogView({
  onSelectDestination,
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
            <MapPinned className="w-3.5 h-3.5" />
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
            <Hotel className="w-3.5 h-3.5" />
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
            <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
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
              <Filter className="w-3.5 h-3.5" />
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
              <RotateCcw className="w-3.5 h-3.5" />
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
          <AlertTriangle className="w-6 h-6 mx-auto mb-2" />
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
        <HorizontalCarousel itemCount={destinations.length}>
          {destinations.map((dest) => (
            <LayeredPromoCard
              key={dest.id || dest._id}
              className={CAROUSEL_CARD_CLASS}
              image={dest.imageUrl}
              imageAlt={dest.name || "Điểm đến du lịch"}
              detailTo={`/destinations/${dest.id || dest._id}`}
              detailState={{ previewData: dest }}
              onDetailClick={() => {
                if (onSelectDestination) onSelectDestination(dest);
              }}
              topLeftBadge={
                <span className="inline-block bg-sky-100/95 text-sky-800 text-[11px] font-bold px-3 py-1 rounded-full shadow-xs">
                  {dest.region || "Việt Nam"}
                </span>
              }
              bottomLeftOverlay={
                <span className="inline-flex items-center gap-1 bg-emerald-50/95 text-emerald-800 border border-emerald-200 text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow-xs">
                  <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                  <span>{dest.rating || 5.0}</span>
                </span>
              }
              title={dest.name}
              metaLeft={
                <>
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{dest.province || dest.region || "Việt Nam"}</span>
                </>
              }
              metaRight={
                <>
                  <CalendarCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{dest.bestSeason || "Quanh năm"}</span>
                </>
              }
              priceLabel="Chi phí ước tính:"
              priceText={formatVND(dest.estimatedCost || 2500000)}
            >
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {(Array.isArray(dest.popularAttractions)
                  ? dest.popularAttractions
                  : []
                )
                  .slice(0, 4)
                  .map((att, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 bg-sky-50/70 text-sky-800 text-[10px] font-semibold rounded border border-sky-200/80 whitespace-nowrap"
                    >
                      {att}
                    </span>
                  ))}
              </div>
            </LayeredPromoCard>
          ))}
        </HorizontalCarousel>
        )
      ) : (
        /* GRID 2: KHÁCH SẠN & RESORT */
        hotels.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
            Chưa có cơ sở lưu trú nào phù hợp trong cơ sở dữ liệu.
          </div>
        ) : (
        <HorizontalCarousel itemCount={hotels.length}>
          {hotels.map((hotel) => (
            <LayeredPromoCard
              key={hotel.id || hotel._id}
              className={CAROUSEL_CARD_CLASS}
              image={hotel.image || hotel.images?.[0] || hotel.imageUrl}
              imageAlt={hotel.name || "Khách sạn"}
              detailTo={`/hotels/${hotel.id || hotel._id}`}
              detailState={{ previewData: hotel }}
              topLeftBadge={
                <span className="inline-block bg-purple-100/95 text-purple-800 text-[11px] font-bold px-3 py-1 rounded-full shadow-xs">
                  {hotel.city || hotel.destination || "Việt Nam"}
                </span>
              }
              bottomLeftOverlay={
                <span className="inline-flex items-center gap-1 bg-emerald-50/95 text-emerald-800 border border-emerald-200 text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow-xs">
                  <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                  <span>{hotel.stars || 5} sao</span>
                </span>
              }
              title={hotel.name}
              metaLeft={
                <>
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{hotel.address || hotel.shortAddress || hotel.city || "Việt Nam"}</span>
                </>
              }
              priceLabel="Giá mỗi đêm từ:"
              priceText={formatVND(hotel.pricePerNight || hotel.price)}
            >
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {(Array.isArray(hotel.amenities) ? hotel.amenities : [])
                  .slice(0, 4)
                  .map((amenity, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 bg-sky-50/70 text-sky-800 text-[10px] font-semibold rounded border border-sky-200/80 whitespace-nowrap"
                    >
                      {amenity}
                    </span>
                  ))}
              </div>
            </LayeredPromoCard>
          ))}
        </HorizontalCarousel>
        )
      )}
    </section>
  );
}
