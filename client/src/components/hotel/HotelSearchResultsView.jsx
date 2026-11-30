import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BedDouble,
  Check,
  ChevronUp,
  Hotel,
  MapPin,
  Phone,
  Search,
  SlidersHorizontal,
  Star,
  User,
  X,
} from 'lucide-react';
import HotelSearchWidget from './HotelSearchWidget';

// Bản đồ ảnh đại diện các thành phố / điểm đến nổi tiếng
const DESTINATION_HERO_IMAGES = {
  'Vũng Tàu': 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80',
  'Đà Nẵng': 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=800&q=80',
  'Phú Quốc': 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80',
  'Nha Trang': 'https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=800&q=80',
  'Đà Lạt': 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80',
  'Hội An': 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=800&q=80',
  'Hà Nội': 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80',
  'TP. Hồ Chí Minh': 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80',
  'Hạ Long': 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=800&q=80',
  'Sa Pa': 'https://images.unsplash.com/photo-1570789210967-2cac24afeb00?auto=format&fit=crop&w=800&q=80'
};

export default function HotelSearchResultsView({
  searchParams = {
    destination: 'Vũng Tàu',
    checkIn: '2026-11-14',
    checkOut: '2026-11-15',
    nights: 1,
    rooms: 1,
    guests: { adults: 2, children: 0 }
  },
  onBackToHome,
  onBookHotel,
  onReopenSearch
}) {
  // Toggle inline editing form
  const [isEditingSearch, setIsEditingSearch] = useState(false);
  const [currentParams, setCurrentParams] = useState(searchParams);

  // Sorting: 'match' | 'price_asc' | 'price_desc' | 'rating_desc' | 'stars_desc'
  const [sortBy, setSortBy] = useState('match');

  // Filters State
  const [selectedTypes, setSelectedTypes] = useState(['hotel', 'resort']); // 'hotel', 'resort', 'apartment', 'villa'
  const [selectedStars, setSelectedStars] = useState([]); // 5, 4, 3
  const [selectedPriceRange, setSelectedPriceRange] = useState('ALL'); // 'ALL', 'UNDER_2M', '2M_35M', 'OVER_35M'
  const [selectedAmenities, setSelectedAmenities] = useState([]);

  // Accordion open/close states
  const [isTypeFilterOpen, setIsTypeFilterOpen] = useState(true);
  const [isStarFilterOpen, setIsStarFilterOpen] = useState(true);
  const [isPriceFilterOpen, setIsPriceFilterOpen] = useState(true);

  // Modal Detail State
  const [selectedHotelDetail, setSelectedHotelDetail] = useState(null);

  // Dữ liệu thực từ Catalog Service Backend
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Gọi API Backend lấy danh sách khách sạn thực tế
  const fetchHotels = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const dest = currentParams.destination ? currentParams.destination.trim() : '';
      const params = new URLSearchParams();
      if (dest && dest !== 'Tất cả') {
        params.append('destination', dest);
      }

      // Gọi qua API Gateway Reverse Proxy -> Catalog Service
      const res = await fetch(`/api/v1/catalog/hotels?${params.toString()}`);
      const json = await res.json();

      if (json.success && Array.isArray(json.data)) {
        setHotels(json.data);
      } else {
        setHotels([]);
      }
    } catch (err) {
      console.error('❌ Lỗi khi tải dữ liệu khách sạn từ Catalog Service:', err);
      setError('Không thể kết nối đến hệ thống cơ sở dữ liệu khách sạn. Vui lòng thử lại sau.');
    } finally {
      setLoading(false);
    }
  }, [currentParams.destination]);

  useEffect(() => {
    fetchHotels();
  }, [fetchHotels]);

  // Cập nhật currentParams khi props searchParams thay đổi
  useEffect(() => {
    if (searchParams) {
      setCurrentParams(searchParams);
    }
  }, [searchParams]);

  // Đếm số lượng thực tế theo từng loại hình chỗ ở
  const typeCounts = useMemo(() => {
    const counts = { hotel: 0, resort: 0, apartment: 0, villa: 0 };
    hotels.forEach((h) => {
      const t = (h.type || 'hotel').toLowerCase();
      if (counts[t] !== undefined) {
        counts[t]++;
      }
    });
    return counts;
  }, [hotels]);

  // Toggle Property Type Filter
  const toggleType = (type) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  // Toggle Star Filter
  const toggleStar = (star) => {
    setSelectedStars((prev) =>
      prev.includes(star) ? prev.filter((s) => s !== star) : [...prev, star]
    );
  };

  // Toggle Amenity Filter
  const toggleAmenity = (amenity) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity]
    );
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSelectedTypes(['hotel', 'resort']);
    setSelectedStars([]);
    setSelectedPriceRange('ALL');
    setSelectedAmenities([]);
    setSortBy('match');
  };

  // Format Date Helper
  const formatDateDisplay = (dateStr) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return `${d.getDate()} thg ${d.getMonth() + 1}, ${d.getFullYear()}`;
    } catch {
      return dateStr;
    }
  };

  // Lọc và sắp xếp dữ liệu thực tế
  const filteredHotels = useMemo(() => {
    let result = [...hotels];

    // 1. Lọc theo Loại hình chỗ ở (hotel, resort, apartment, villa)
    if (selectedTypes.length > 0) {
      result = result.filter((h) => selectedTypes.includes((h.type || 'hotel').toLowerCase()));
    }

    // 2. Lọc theo Xếp hạng sao
    if (selectedStars.length > 0) {
      result = result.filter((h) => selectedStars.includes(h.stars));
    }

    // 3. Lọc theo Khoảng giá
    if (selectedPriceRange === 'UNDER_2M') {
      result = result.filter((h) => h.pricePerNight < 2000000);
    } else if (selectedPriceRange === '2M_35M') {
      result = result.filter((h) => h.pricePerNight >= 2000000 && h.pricePerNight <= 3500000);
    } else if (selectedPriceRange === 'OVER_35M') {
      result = result.filter((h) => h.pricePerNight > 3500000);
    }

    // 4. Lọc theo Tiện ích
    if (selectedAmenities.length > 0) {
      result = result.filter((h) =>
        selectedAmenities.every((amenity) =>
          (h.amenities || []).some((ha) => ha.toLowerCase().includes(amenity.toLowerCase()))
        )
      );
    }

    // 5. Sắp xếp
    if (sortBy === 'price_asc') {
      result.sort((a, b) => a.pricePerNight - b.pricePerNight);
    } else if (sortBy === 'price_desc') {
      result.sort((a, b) => b.pricePerNight - a.pricePerNight);
    } else if (sortBy === 'rating_desc') {
      result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (sortBy === 'stars_desc') {
      result.sort((a, b) => b.stars - a.stars);
    }

    return result;
  }, [hotels, selectedTypes, selectedStars, selectedPriceRange, selectedAmenities, sortBy]);

  // Ảnh đại diện điểm đến
  const destHeroImg = DESTINATION_HERO_IMAGES[currentParams.destination] || 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80';

  return (
    <div className="bg-[#f8fafc] min-h-screen pb-16">
      {/* 1. TOP BREADCRUMBS */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <nav className="flex items-center gap-2 text-xs text-slate-500 font-medium">
            <button
              type="button"
              onClick={onBackToHome}
              className="hover:text-[#005baa] transition"
            >
              Du lịch
            </button>
            <span className="text-slate-300">/</span>
            <button
              type="button"
              onClick={onReopenSearch}
              className="hover:text-[#005baa] transition"
            >
              Khách sạn
            </button>
            <span className="text-slate-300">/</span>
            <span className="text-slate-800 font-bold">
              {currentParams.destination || 'Toàn quốc'}
            </span>
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        {/* INLINE EDIT SEARCH WIDGET (nếu bật chế độ chỉnh sửa) */}
        {isEditingSearch && (
          <div className="mb-6 animate-in fade-in duration-200">
            <HotelSearchWidget
              initialValues={currentParams}
              onSearch={(newParams) => {
                setCurrentParams(newParams);
                setIsEditingSearch(false);
              }}
              standaloneHero={false}
            />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ========================================================= */}
          {/* CỘT TRÁI (SIDEBAR): ẢNH ĐIỂM ĐẾN + BỘ LỌC (Cols 1 - 3) */}
          {/* ========================================================= */}
          <div className="lg:col-span-3 space-y-4">
            {/* Card 1: Ảnh đại diện Điểm đến (Destination Card) */}
            <div className="relative rounded-2xl overflow-hidden shadow-md group">
              <img
                src={destHeroImg}
                alt={currentParams.destination}
                className="w-full h-44 object-cover group-hover:scale-105 transition duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end p-4">
                <span className="text-white font-extrabold text-base tracking-wider uppercase drop-shadow">
                  {currentParams.destination || 'TOÀN QUỐC'}
                </span>
              </div>
            </div>

            {/* Card 2: Bộ lọc (Filter Card) */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4">
              {/* Filter Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
                  <SlidersHorizontal className="w-4 h-4 text-slate-500" />
                  <span>Bộ lọc</span>
                </div>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs text-[#005baa] hover:underline font-semibold"
                >
                  Đặt lại
                </button>
              </div>

              {/* SECTION: Loại hình chỗ ở */}
              <div className="py-4 border-b border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsTypeFilterOpen(!isTypeFilterOpen)}
                  className="w-full flex items-center justify-between text-xs font-bold text-slate-800 mb-2.5"
                >
                  <span>Loại hình chỗ ở</span>
                  <ChevronUp
                    className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                      !isTypeFilterOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isTypeFilterOpen && (
                  <div className="space-y-2 text-xs">
                    <label className="flex items-center justify-between cursor-pointer group">
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={selectedTypes.includes('hotel')}
                          onChange={() => toggleType('hotel')}
                          className="w-4 h-4 rounded text-[#005baa] focus:ring-[#005baa] border-slate-300"
                        />
                        <span className="text-slate-700 group-hover:text-slate-900 font-medium">
                          Khách sạn
                        </span>
                      </div>
                      <span className="text-slate-400 text-[11px] font-medium">
                        {typeCounts.hotel}
                      </span>
                    </label>

                    <label className="flex items-center justify-between cursor-pointer group">
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={selectedTypes.includes('resort')}
                          onChange={() => toggleType('resort')}
                          className="w-4 h-4 rounded text-[#005baa] focus:ring-[#005baa] border-slate-300"
                        />
                        <span className="text-slate-700 group-hover:text-slate-900 font-medium">
                          Khu nghỉ dưỡng / Resort
                        </span>
                      </div>
                      <span className="text-slate-400 text-[11px] font-medium">
                        {typeCounts.resort}
                      </span>
                    </label>

                    <label className="flex items-center justify-between cursor-pointer group">
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={selectedTypes.includes('apartment')}
                          onChange={() => toggleType('apartment')}
                          className="w-4 h-4 rounded text-[#005baa] focus:ring-[#005baa] border-slate-300"
                        />
                        <span className="text-slate-700 group-hover:text-slate-900 font-medium">
                          Căn hộ dịch vụ
                        </span>
                      </div>
                      <span className="text-slate-400 text-[11px] font-medium">
                        {typeCounts.apartment}
                      </span>
                    </label>

                    <label className="flex items-center justify-between cursor-pointer group">
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={selectedTypes.includes('villa')}
                          onChange={() => toggleType('villa')}
                          className="w-4 h-4 rounded text-[#005baa] focus:ring-[#005baa] border-slate-300"
                        />
                        <span className="text-slate-700 group-hover:text-slate-900 font-medium">
                          Biệt thự / Villa
                        </span>
                      </div>
                      <span className="text-slate-400 text-[11px] font-medium">
                        {typeCounts.villa}
                      </span>
                    </label>
                  </div>
                )}
              </div>

              {/* SECTION: Hạng sao */}
              <div className="py-4 border-b border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsStarFilterOpen(!isStarFilterOpen)}
                  className="w-full flex items-center justify-between text-xs font-bold text-slate-800 mb-2.5"
                >
                  <span>Hạng sao</span>
                  <ChevronUp
                    className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                      !isStarFilterOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isStarFilterOpen && (
                  <div className="space-y-2 text-xs">
                    {[5, 4, 3].map((star) => (
                      <label key={star} className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedStars.includes(star)}
                          onChange={() => toggleStar(star)}
                          className="w-4 h-4 rounded text-[#005baa] focus:ring-[#005baa] border-slate-300"
                        />
                        <span className="flex items-center text-amber-400 gap-0.5">
                          {Array.from({ length: star }).map((_, i) => (
                            <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />
                          ))}
                        </span>
                        <span className="text-slate-600 font-medium text-xs">
                          ({star} sao)
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* SECTION: Khoảng giá */}
              <div className="py-4 border-b border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsPriceFilterOpen(!isPriceFilterOpen)}
                  className="w-full flex items-center justify-between text-xs font-bold text-slate-800 mb-2.5"
                >
                  <span>Khoảng giá mỗi đêm</span>
                  <ChevronUp
                    className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                      !isPriceFilterOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isPriceFilterOpen && (
                  <div className="space-y-2 text-xs">
                    {[
                      { id: 'ALL', label: 'Tất cả mức giá' },
                      { id: 'UNDER_2M', label: 'Dưới 2,000,000₫' },
                      { id: '2M_35M', label: '2,000,000₫ - 3,500,000₫' },
                      { id: 'OVER_35M', label: 'Trên 3,500,000₫' }
                    ].map((item) => (
                      <label key={item.id} className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="radio"
                          name="hotelPriceRange"
                          checked={selectedPriceRange === item.id}
                          onChange={() => setSelectedPriceRange(item.id)}
                          className="w-4 h-4 text-[#005baa] focus:ring-[#005baa] border-slate-300"
                        />
                        <span className="text-slate-700 font-medium">{item.label}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* SECTION: Tiện ích nổi bật */}
              <div className="pt-4">
                <span className="block text-xs font-bold text-slate-800 mb-2.5">
                  Tiện ích nổi bật
                </span>
                <div className="space-y-2 text-xs">
                  {['Bữa sáng miễn phí', 'Hồ bơi ngoài trời', 'Giáp biển', 'Điều hòa', 'Spa cao cấp', 'Phòng gym'].map((amenity) => (
                    <label key={amenity} className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedAmenities.includes(amenity)}
                        onChange={() => toggleAmenity(amenity)}
                        className="w-4 h-4 rounded text-[#005baa] focus:ring-[#005baa] border-slate-300"
                      />
                      <span className="text-slate-700 font-medium">{amenity}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* CỘT PHẢI (MAIN CONTENT): BANNER TÓM TẮT + LIST (Cols 4 - 12) */}
          {/* ========================================================= */}
          <div className="lg:col-span-9 space-y-4">
            {/* 1. TOP SUMMARY BANNER */}
            <div
              className="relative rounded-2xl overflow-hidden shadow-sm p-4 sm:p-5 flex items-center justify-between bg-cover bg-right"
              style={{
                backgroundColor: '#0a192f',
                backgroundImage: `linear-gradient(to right, rgba(10, 25, 47, 0.95) 40%, rgba(10, 25, 47, 0.4) 100%), url('${destHeroImg}')`
              }}
            >
              {/* White floating pill badge */}
              <div className="bg-white/95 backdrop-blur-sm rounded-full py-2.5 px-4 sm:px-6 flex items-center gap-3.5 shadow-md border border-white/50 max-w-xl">
                <div className="w-8 h-8 rounded-full bg-blue-50 text-[#005baa] flex items-center justify-center flex-shrink-0">
                  <BedDouble className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 leading-tight">
                    {currentParams.destination || 'Tất cả điểm đến'}
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">
                    {formatDateDisplay(currentParams.checkIn)} &gt;{' '}
                    {formatDateDisplay(currentParams.checkOut)} |{' '}
                    {currentParams.guests?.adults || 2} khách |{' '}
                    {currentParams.rooms || 1} phòng
                  </p>
                </div>
              </div>

              {/* Nút Đổi tìm kiếm */}
              <button
                type="button"
                onClick={() => setIsEditingSearch(!isEditingSearch)}
                className="bg-white/90 hover:bg-white text-slate-800 text-xs font-bold px-4 py-2.5 rounded-full shadow-sm hover:shadow transition flex items-center gap-1.5"
              >
                <Search className="w-3.5 h-3.5 text-slate-500" />
                <span>Đổi tìm kiếm</span>
              </button>
            </div>

            {/* 2. HEADER KẾT QUẢ & SORTING */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <h3 className="text-sm font-bold text-slate-800">
                Tất cả các <span className="font-extrabold text-[#005baa]">khách sạn &amp; resort:</span>{' '}
                <span className="text-xs font-normal text-slate-500">
                  ({loading ? 'Đang tải dữ liệu...' : `${filteredHotels.length} kết quả`})
                </span>
              </h3>

              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500">Sắp xếp theo:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#005baa] focus:ring-0 focus:border-[#005baa] cursor-pointer"
                >
                  <option value="match">Khách sạn phù hợp nhất</option>
                  <option value="price_asc">Giá từ thấp đến cao</option>
                  <option value="price_desc">Giá từ cao đến thấp</option>
                  <option value="rating_desc">Điểm đánh giá cao nhất</option>
                  <option value="stars_desc">Nhiều sao nhất</option>
                </select>
              </div>
            </div>

            {/* ERROR MESSAGE IF ANY */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{error}</span>
                <button
                  type="button"
                  onClick={fetchHotels}
                  className="ml-auto underline font-bold"
                >
                  Thử lại
                </button>
              </div>
            )}

            {/* 3. DANH SÁCH HOTEL CARDS HOẶC LOADING SKELETON */}
            <div className="space-y-4">
              {/* SKELETON LOADING STATE */}
              {loading && (
                <div className="space-y-4">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 sm:p-5 flex flex-col md:flex-row gap-5 animate-pulse"
                    >
                      <div className="md:w-64 h-48 bg-slate-200 rounded-xl"></div>
                      <div className="flex-1 space-y-3 py-2">
                        <div className="h-5 bg-slate-200 rounded w-2/3"></div>
                        <div className="h-3 bg-slate-200 rounded w-1/3"></div>
                        <div className="h-4 bg-slate-100 rounded w-full"></div>
                        <div className="h-4 bg-slate-100 rounded w-3/4"></div>
                        <div className="pt-6 flex justify-between items-center">
                          <div className="h-6 bg-slate-200 rounded w-28"></div>
                          <div className="h-8 bg-slate-200 rounded-full w-28"></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* RENDER DỮ LIỆU THẬT */}
              {!loading && filteredHotels.map((hotel) => (
                <div
                  key={hotel.id}
                  className="bg-white rounded-2xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow overflow-hidden p-4 sm:p-5 flex flex-col md:flex-row gap-5"
                >
                  {/* Cột 1: Ảnh khách sạn + Sao vàng */}
                  <Link
                    to={`/hotels/${hotel.id}`}
                    state={{ previewData: hotel }}
                    className="md:w-64 flex-shrink-0 relative rounded-xl overflow-hidden h-48 md:h-auto block group"
                  >
                    <img
                      src={hotel.image}
                      alt={hotel.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                    {/* Stars in ảnh */}
                    <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-xs px-2 py-0.5 rounded text-amber-400 flex items-center gap-0.5">
                      {Array.from({ length: hotel.stars || 4 }).map((_, i) => (
                        <Star key={i} className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                  </Link>

                  {/* Cột 2: Thông tin chi tiết */}
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      {/* Tiêu đề & Đánh giá badge */}
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            to={`/hotels/${hotel.id}`}
                            state={{ previewData: hotel }}
                            className="inline-block"
                          >
                            <h4 className="text-base font-bold text-slate-900 hover:text-[#005baa] cursor-pointer transition">
                              {hotel.name}
                            </h4>
                          </Link>
                          <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                            <MapPin className="w-3.5 h-3.5 text-[#005baa] shrink-0" />
                            <span>{hotel.shortAddress || hotel.city}</span>
                            <span className="text-slate-300">•</span>
                            <span className="text-slate-400 text-[11px] truncate max-w-xs">
                              {hotel.address}
                            </span>
                          </p>
                        </div>

                        {/* Rating Badge */}
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <span className="w-8 h-8 rounded-lg bg-[#005baa] text-white font-extrabold text-xs flex items-center justify-center">
                            {hotel.rating}
                          </span>
                          <span className="text-xs font-bold text-[#005baa] hidden sm:inline">
                            {hotel.ratingText}
                          </span>
                        </div>
                      </div>

                      {/* Tiện ích Badges (Tags) */}
                      <div className="flex flex-wrap items-center gap-1.5 mt-3">
                        {(hotel.tags || ['Bữa sáng miễn phí', 'Điều hòa', 'Wifi miễn phí']).map((tag, idx) => (
                          <span
                            key={idx}
                            className={`text-[11px] font-medium px-2.5 py-1 rounded-md ${
                              tag.startsWith('+')
                                ? 'bg-slate-700 text-white font-bold'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      <p className="text-xs text-slate-500 mt-2.5 line-clamp-2">
                        {hotel.description}
                      </p>
                    </div>

                    {/* Hàng Giá & Nút Chọn phòng */}
                    <div className="flex items-end justify-between pt-4 mt-3 border-t border-slate-100">
                      <div>
                        <span className="text-xs text-slate-400 block font-medium">Giá từ:</span>
                        <div className="flex items-baseline gap-1">
                          <span className="text-lg font-black text-red-600">
                            {hotel.pricePerNight?.toLocaleString('vi-VN')}₫
                          </span>
                          <span className="text-xs font-semibold text-slate-500">/ đêm</span>
                        </div>
                        <span className="text-[10px] text-slate-400 block">
                          (Giá chưa bao gồm thuế và phí)
                        </span>
                      </div>

                      {/* Nút Xem chi tiết */}
                      <button
                        type="button"
                        onClick={() => setSelectedHotelDetail(hotel)}
                        className="bg-[#f59e0b] hover:bg-[#d97706] active:scale-[0.98] text-slate-900 font-bold text-xs px-5 py-2.5 rounded-full shadow transition"
                      >
                        Xem chi tiết
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {/* EMPTY STATE */}
              {!loading && filteredHotels.length === 0 && (
                <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
                  <Hotel className="w-10 h-10 text-slate-300 mb-3 mx-auto" />
                  <p className="font-bold text-slate-700 text-sm">
                    Không tìm thấy khách sạn hoặc resort nào tại &quot;{currentParams.destination}&quot;
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Vui lòng thử chọn địa điểm khác (Vũng Tàu, Đà Nẵng, Phú Quốc, Nha Trang, Đà Lạt...) hoặc bấm &quot;Đặt lại&quot; bộ lọc.
                  </p>
                  <div className="flex justify-center gap-3 mt-4">
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="px-4 py-2 bg-slate-100 text-slate-700 rounded-full text-xs font-bold hover:bg-slate-200"
                    >
                      Đặt lại bộ lọc
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentParams(prev => ({ ...prev, destination: 'Vũng Tàu' }));
                        handleResetFilters();
                      }}
                      className="px-4 py-2 bg-[#005baa] text-white rounded-full text-xs font-bold hover:bg-[#004888]"
                    >
                      Xem khách sạn tại Vũng Tàu
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* FLOATING CALL BUTTON */}
      <a
        href="tel:1800646888"
        className="fixed bottom-6 left-6 w-12 h-12 rounded-full bg-[#005baa] hover:bg-[#004888] text-white flex items-center justify-center shadow-2xl hover:scale-110 transition-transform z-40"
        title="Tổng đài hỗ trợ 24/7: 1800 646 888"
      >
        <Phone className="w-5 h-5" />
      </a>

      {/* MODAL CHI TIẾT KHÁCH SẠN & ĐẶT PHÒNG */}
      {selectedHotelDetail && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200 relative my-8">
            <button
              type="button"
              onClick={() => setSelectedHotelDetail(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header Modal */}
            <div className="flex items-start gap-4 pb-4 border-b border-slate-100">
              <img
                src={selectedHotelDetail.image}
                alt={selectedHotelDetail.name}
                className="w-24 h-24 rounded-xl object-cover"
              />
              <div>
                <span className="text-[10px] uppercase font-bold text-[#005baa] bg-blue-50 px-2 py-0.5 rounded-full">
                  {selectedHotelDetail.stars} Sao Quốc Tế
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1">
                  {selectedHotelDetail.name}
                </h3>
                <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-[#005baa] shrink-0" />
                  {selectedHotelDetail.address}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs font-bold text-white bg-[#005baa] px-2 py-0.5 rounded">
                    {selectedHotelDetail.rating} / 10
                  </span>
                  <span className="text-xs text-slate-600 font-semibold">
                    {selectedHotelDetail.ratingText} ({selectedHotelDetail.reviewsCount} đánh giá)
                  </span>
                </div>
              </div>
            </div>

            {/* Danh sách các phòng trống (Rooms Available) */}
            <div className="py-4">
              <h4 className="text-sm font-bold text-slate-800 mb-3">
                Chọn phòng phù hợp ({currentParams.nights} đêm, {currentParams.guests?.adults || 2} khách):
              </h4>
              <div className="space-y-3">
                {(selectedHotelDetail.roomsAvailable || []).map((room) => (
                  <div
                    key={room.id}
                    className="border border-slate-200 rounded-xl p-3.5 hover:border-[#005baa] transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50/50"
                  >
                    <div>
                      <p className="font-bold text-slate-900 text-sm">{room.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5 flex items-center flex-wrap gap-x-2">
                        <span className="inline-flex items-center gap-1">
                          <BedDouble className="w-3.5 h-3.5 text-slate-400" /> {room.bed}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="inline-flex items-center gap-1">
                          <User className="w-3.5 h-3.5 text-slate-400" /> {room.capacity}
                        </span>
                      </p>
                      <span className="inline-block mt-1 text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-medium">
                        ✓ Miễn phí hủy phòng trước 24h
                      </span>
                    </div>

                    <div className="text-left sm:text-right w-full sm:w-auto flex sm:flex-col items-center sm:items-end justify-between">
                      <p className="text-base font-extrabold text-red-600">
                        {room.price?.toLocaleString('vi-VN')}₫
                        <span className="text-xs text-slate-400 font-normal"> / đêm</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const hotelBooking = {
                            id: selectedHotelDetail.id,
                            title: `${selectedHotelDetail.name} - ${room.name}`,
                            location: selectedHotelDetail.destination || selectedHotelDetail.city,
                            duration: `${currentParams.nights} đêm`,
                            price: room.price * currentParams.nights,
                            pricePerNight: room.price,
                            nights: currentParams.nights,
                            roomName: room.name,
                            rating: selectedHotelDetail.rating,
                            image: selectedHotelDetail.image,
                            transport: 'Tự túc phương tiện',
                            checkInDate: currentParams.checkIn,
                            checkOutDate: currentParams.checkOut
                          };
                          setSelectedHotelDetail(null);
                          if (onBookHotel) onBookHotel(hotelBooking);
                        }}
                        className="mt-1.5 px-4 py-2 bg-[#005baa] hover:bg-[#004888] text-white text-xs font-bold rounded-lg shadow-sm"
                      >
                        Đặt phòng này
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tiện ích khách sạn */}
            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs font-bold text-slate-700 mb-2">Tiện ích bao gồm:</p>
              <div className="flex flex-wrap gap-2">
                {(selectedHotelDetail.amenities || []).map((amenity, i) => (
                  <span
                    key={i}
                    className="text-xs text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full flex items-center gap-1"
                  >
                    <Check className="w-3 h-3 text-emerald-600" />
                    {amenity}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
