import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BedDouble,
  Check,
  Hotel,
  MapPin,
  Search,
  SlidersHorizontal,
  Star,
  User,
  X,
} from 'lucide-react';
import { Pagination, usePagination } from '../layout';
import HotelSearchWidget from './HotelSearchWidget';

const HOTELS_PER_PAGE = 6;

const DEFAULT_HOTEL_HERO_IMG =
  'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80';

const TYPE_OPTIONS = [
  { id: 'hotel', label: 'Khách sạn' },
  { id: 'resort', label: 'Khu nghỉ dưỡng / Resort' },
  { id: 'apartment', label: 'Căn hộ dịch vụ' },
  { id: 'villa', label: 'Biệt thự / Villa' },
];

const PRICE_OPTIONS = [
  { id: 'ALL', label: 'Tất cả mức giá' },
  { id: 'UNDER_2M', label: 'Dưới 2 triệu' },
  { id: '2M_35M', label: '2 – 3,5 triệu' },
  { id: 'OVER_35M', label: 'Trên 3,5 triệu' },
];

const AMENITY_OPTIONS = ['Bữa sáng miễn phí', 'Hồ bơi ngoài trời', 'Giáp biển', 'Điều hòa', 'Spa cao cấp', 'Phòng gym'];

const DEFAULT_TYPES = ['hotel', 'resort'];

function FilterGroup({ title, children }) {
  return (
    <div className="border-t border-slate-200 py-5 first:border-t-0 first:pt-0">
      <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500" style={{ fontFamily: 'inherit' }}>
        {title}
      </h3>
      {children}
    </div>
  );
}

function CheckRow({ checked, onChange, label, count }) {
  return (
    <label className="group flex cursor-pointer items-center gap-3 py-1 text-sm text-slate-700 hover:text-slate-900">
      <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded border border-slate-400 bg-white transition-colors peer-checked:border-bamboo-800 peer-checked:bg-bamboo-800 peer-focus-visible:ring-2 peer-focus-visible:ring-bamboo-600">
        {checked && <Check className="h-3 w-3 text-cream" strokeWidth={3} />}
      </span>
      <span className="flex-1">{label}</span>
      {count !== undefined && <span className="text-xs tabular-nums text-slate-400">{count}</span>}
    </label>
  );
}

function StarRow({ count, className = 'h-3 w-3' }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${count} sao`}>
      {Array.from({ length: count }).map((_, i) => (
        <Star key={i} className={`${className} fill-brand-gold text-brand-gold`} />
      ))}
    </span>
  );
}

export default function HotelSearchResultsView({
  searchParams = {
    destination: '',
    checkIn: '',
    checkOut: '',
    nights: 1,
    rooms: 1,
    guests: { adults: 2, children: 0 }
  },
  onBackToHome,
  onBookHotel,
  onUpdateSearch,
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

  // Bộ lọc trên mobile (ẩn/hiện)
  const [showMobileFilters, setShowMobileFilters] = useState(false);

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

  const resultsRef = useRef(null);
  const pagination = usePagination(filteredHotels, HOTELS_PER_PAGE, [
    currentParams,
    selectedTypes,
    selectedStars,
    selectedPriceRange,
    selectedAmenities,
    sortBy,
  ]);

  // Ảnh đại diện điểm đến lấy trực tiếp từ khách sạn thực tế trong DB
  const destHeroImg =
    filteredHotels[0]?.image ||
    hotels[0]?.image ||
    DEFAULT_HOTEL_HERO_IMG;


  // Các bộ lọc đang áp dụng (hiển thị thành chip có thể bỏ nhanh)
  const isDefaultTypes =
    selectedTypes.length === DEFAULT_TYPES.length && DEFAULT_TYPES.every((t) => selectedTypes.includes(t));
  const activeChips = [
    ...(isDefaultTypes
      ? []
      : selectedTypes.map((t) => ({
          key: `type-${t}`,
          label: TYPE_OPTIONS.find((o) => o.id === t)?.label || t,
          clear: () => toggleType(t),
        }))),
    ...selectedStars.map((s) => ({ key: `star-${s}`, label: `${s} sao`, clear: () => toggleStar(s) })),
    ...(selectedPriceRange !== 'ALL'
      ? [{
          key: 'price',
          label: PRICE_OPTIONS.find((o) => o.id === selectedPriceRange)?.label,
          clear: () => setSelectedPriceRange('ALL'),
        }]
      : []),
    ...selectedAmenities.map((a) => ({ key: `am-${a}`, label: a, clear: () => toggleAmenity(a) })),
  ];

  const hasDestination = currentParams.destination && currentParams.destination !== 'Tất cả';
  const adults = currentParams.guests?.adults || 2;
  const children = currentParams.guests?.children || 0;

  return (
    <div className="min-h-screen bg-cream pb-20 text-slate-800">
      {/* 1. Đầu trang */}
      <div className="border-b border-slate-200">
        <div className="container-page pt-8 pb-8 sm:pt-10">
          <div className="grid items-end gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <nav className="mb-4 flex items-center gap-2 text-xs text-slate-500" aria-label="Breadcrumb">
                <button type="button" onClick={onBackToHome} className="transition-colors hover:text-bamboo-700">
                  Trang chủ
                </button>
                <span className="text-slate-300">/</span>
                <button type="button" onClick={onReopenSearch} className="transition-colors hover:text-bamboo-700">
                  Khách sạn
                </button>
                <span className="text-slate-300">/</span>
                <span className="text-slate-800">{hasDestination ? currentParams.destination : 'Toàn quốc'}</span>
              </nav>
              <p className="eyebrow mb-3">Khách sạn &amp; Resort</p>
              <h1 className="font-display text-4xl leading-[1.05] text-slate-900 sm:text-5xl">
                {loading ? (
                  'Đang tìm nơi nghỉ…'
                ) : (
                  <>
                    {filteredHotels.length} nơi nghỉ{' '}
                    <em className="italic text-bamboo-700">
                      {hasDestination ? `tại ${currentParams.destination}` : 'đang chờ bạn'}
                    </em>
                  </>
                )}
              </h1>
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
                <span>
                  {currentParams.checkIn && currentParams.checkOut
                    ? (
                      <>
                        {formatDateDisplay(currentParams.checkIn)} <span className="text-slate-400">→</span>{' '}
                        {formatDateDisplay(currentParams.checkOut)}
                      </>
                    )
                    : currentParams.checkIn
                      ? `Từ ${formatDateDisplay(currentParams.checkIn)}`
                      : 'Ngày nhận/trả linh hoạt'}
                </span>
                <span className="hidden h-1 w-1 rounded-full bg-slate-300 sm:block" />
                <span>
                  {adults} người lớn{children > 0 ? `, ${children} trẻ em` : ''}
                </span>
                <span className="hidden h-1 w-1 rounded-full bg-slate-300 sm:block" />
                <span>{currentParams.rooms || 1} phòng</span>
                <button
                  type="button"
                  onClick={() => setIsEditingSearch(!isEditingSearch)}
                  aria-expanded={isEditingSearch}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm font-medium text-slate-800 transition-colors hover:border-bamboo-700 hover:text-bamboo-800"
                >
                  {isEditingSearch ? <X className="h-3.5 w-3.5" /> : <Search className="h-3.5 w-3.5" />}
                  {isEditingSearch ? 'Đóng' : 'Đổi tìm kiếm'}
                </button>
              </div>
            </div>
            <div className="hidden lg:col-span-4 lg:block">
              <div className="relative aspect-[4/3] overflow-hidden rounded-3xl">
                <img src={destHeroImg} alt={currentParams.destination || 'Điểm đến'} className="h-full w-full object-cover" />
                <span className="absolute bottom-3 left-3 rounded-full bg-cream/90 px-3 py-1 text-xs font-medium text-slate-800 backdrop-blur">
                  <MapPin className="mr-1 inline h-3 w-3 text-terracotta-600" />
                  {hasDestination ? currentParams.destination : 'Toàn quốc'}
                </span>
              </div>
            </div>
          </div>

          {isEditingSearch && (
            <div className="rise-in relative z-30 mt-8">
              <HotelSearchWidget
                initialValues={currentParams}
                onSearch={(newParams) => {
                  setCurrentParams(newParams);
                  setIsEditingSearch(false);
                  if (onUpdateSearch) onUpdateSearch(newParams);
                }}
                standaloneHero={false}
              />
            </div>
          )}
        </div>
      </div>

      <div className="container-page pt-8">
        {/* 2. Thanh công cụ */}
        <div className="mb-8 flex flex-col-reverse gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-h-[34px] flex-wrap items-center gap-2">
            {activeChips.length === 0 ? (
              <span className="text-sm text-slate-500">Khách sạn &amp; resort — mọi mức giá</span>
            ) : (
              <>
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={chip.clear}
                    className="group inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white py-1 pl-3 pr-2 text-[13px] text-slate-800 transition-colors hover:border-terracotta-500"
                    aria-label={`Bỏ lọc ${chip.label}`}
                  >
                    {chip.label}
                    <X className="h-3.5 w-3.5 text-slate-400 group-hover:text-terracotta-600" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="ml-1 text-[13px] font-medium text-terracotta-700 underline-offset-4 hover:underline"
                >
                  Xoá tất cả
                </button>
              </>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 lg:justify-end">
            <button
              type="button"
              onClick={() => setShowMobileFilters((v) => !v)}
              aria-expanded={showMobileFilters}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Bộ lọc{activeChips.length > 0 ? ` (${activeChips.length})` : ''}
            </button>
            <label className="flex min-w-0 items-center gap-2 text-sm text-slate-500">
              <span className="hidden sm:inline">Sắp xếp</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="min-w-0 max-w-full cursor-pointer rounded-full border border-slate-300 bg-white py-2 pl-4 pr-9 text-sm font-medium text-slate-800 focus:border-bamboo-700 focus:outline-none focus:ring-0"
              >
                <option value="match">Phù hợp nhất</option>
                <option value="price_asc">Giá thấp đến cao</option>
                <option value="price_desc">Giá cao đến thấp</option>
                <option value="rating_desc">Đánh giá cao nhất</option>
                <option value="stars_desc">Nhiều sao nhất</option>
              </select>
            </label>
          </div>
        </div>

        <div className="grid items-start gap-10 lg:grid-cols-12">
          {/* 3. Sidebar bộ lọc */}
          <aside className={`${showMobileFilters ? 'block' : 'hidden'} lg:block lg:sticky lg:top-32 lg:col-span-4 lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto xl:col-span-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}>
            <div className="rounded-3xl border border-slate-200 bg-white p-6">
              <div className="mb-5 flex items-center justify-between">
                <span className="flex items-center gap-2 font-display text-xl text-slate-900">
                  <SlidersHorizontal className="h-4 w-4 text-bamboo-700" />
                  Bộ lọc
                </span>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs font-medium text-slate-500 transition-colors hover:text-terracotta-600"
                >
                  Đặt lại
                </button>
              </div>

              <FilterGroup title="Loại hình chỗ ở">
                {TYPE_OPTIONS.map((opt) => (
                  <CheckRow
                    key={opt.id}
                    checked={selectedTypes.includes(opt.id)}
                    onChange={() => toggleType(opt.id)}
                    label={opt.label}
                    count={typeCounts[opt.id]}
                  />
                ))}
              </FilterGroup>

              <FilterGroup title="Hạng sao">
                <div className="flex flex-wrap gap-2">
                  {[5, 4, 3].map((star) => {
                    const active = selectedStars.includes(star);
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => toggleStar(star)}
                        aria-pressed={active}
                        className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[13px] transition-colors ${
                          active
                            ? 'border-bamboo-800 bg-bamboo-800 text-cream'
                            : 'border-slate-300 bg-white text-slate-700 hover:border-bamboo-700'
                        }`}
                      >
                        {star}
                        <Star className={`h-3 w-3 ${active ? 'fill-cream text-cream' : 'fill-brand-gold text-brand-gold'}`} />
                      </button>
                    );
                  })}
                </div>
              </FilterGroup>

              <FilterGroup title="Giá mỗi đêm">
                <div className="flex flex-wrap gap-2">
                  {PRICE_OPTIONS.map((item) => {
                    const active = selectedPriceRange === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedPriceRange(item.id)}
                        aria-pressed={active}
                        className={`rounded-full border px-3 py-1.5 text-[13px] transition-colors ${
                          active
                            ? 'border-bamboo-800 bg-bamboo-800 text-cream'
                            : 'border-slate-300 bg-white text-slate-700 hover:border-bamboo-700'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </FilterGroup>

              <FilterGroup title="Tiện ích nổi bật">
                {AMENITY_OPTIONS.map((amenity) => (
                  <CheckRow
                    key={amenity}
                    checked={selectedAmenities.includes(amenity)}
                    onChange={() => toggleAmenity(amenity)}
                    label={amenity}
                  />
                ))}
              </FilterGroup>
            </div>
          </aside>

          {/* 4. Danh sách khách sạn */}
          <div ref={resultsRef} className="min-w-0 space-y-6 lg:col-span-8 xl:col-span-9 scroll-mt-24">
            {error && (
              <div className="flex items-center gap-3 rounded-2xl border border-terracotta-200 bg-terracotta-50 p-4 text-sm text-terracotta-800">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
                <button type="button" onClick={fetchHotels} className="ml-auto font-medium underline underline-offset-4">
                  Thử lại
                </button>
              </div>
            )}

            {loading &&
              [1, 2, 3].map((n) => (
                <div key={n} className="flex animate-pulse flex-col gap-6 rounded-3xl border border-slate-200 bg-white p-4 md:flex-row">
                  <div className="h-52 rounded-2xl bg-slate-200 md:w-72" />
                  <div className="flex-1 space-y-3 py-2">
                    <div className="h-3 w-1/4 rounded bg-slate-200" />
                    <div className="h-6 w-2/3 rounded bg-slate-200" />
                    <div className="h-3 w-1/3 rounded bg-slate-100" />
                    <div className="h-3 w-full rounded bg-slate-100" />
                    <div className="flex items-center justify-between pt-6">
                      <div className="h-7 w-32 rounded bg-slate-200" />
                      <div className="h-10 w-32 rounded-full bg-slate-200" />
                    </div>
                  </div>
                </div>
              ))}

            {!loading &&
              pagination.pagedItems.map((hotel) => (
                <article
                  key={hotel.id}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white transition-shadow hover:shadow-lg md:flex-row"
                >
                  <Link
                    to={`/hotels/${hotel.id}`}
                    state={{
                      previewData: hotel,
                      stayParams: {
                        checkIn: currentParams.checkIn,
                        checkOut: currentParams.checkOut,
                        nights: currentParams.nights,
                        rooms: currentParams.rooms,
                        guests: currentParams.guests,
                      },
                    }}
                    className="img-zoom relative block aspect-[4/3] shrink-0 overflow-hidden md:aspect-auto md:w-72 lg:w-80"
                  >
                    <img src={hotel.image} alt={hotel.name} className="h-full w-full object-cover" loading="lazy" />
                    <span className="absolute left-3 top-3 rounded-full bg-cream/95 px-2.5 py-1 backdrop-blur">
                      <StarRow count={hotel.stars || 4} />
                    </span>
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="eyebrow mb-1.5 !text-[10px]">
                          {TYPE_OPTIONS.find((o) => o.id === (hotel.type || 'hotel').toLowerCase())?.label || 'Khách sạn'}
                        </p>
                        <Link to={`/hotels/${hotel.id}`} state={{ previewData: hotel }}>
                          <h2 className="font-display text-2xl leading-tight text-slate-900 transition-colors hover:text-bamboo-700">
                            {hotel.name}
                          </h2>
                        </Link>
                        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-500">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-terracotta-600" />
                          <span className="truncate">{hotel.address || hotel.shortAddress || hotel.city}</span>
                        </p>
                      </div>
                      {hotel.rating && (
                        <div className="shrink-0 text-right">
                          <span className="inline-flex h-10 min-w-[2.5rem] items-center justify-center rounded-xl bg-bamboo-800 px-2 font-display text-lg text-cream">
                            {hotel.rating}
                          </span>
                          {hotel.ratingText && (
                            <span className="mt-1 hidden text-xs text-slate-500 sm:block">{hotel.ratingText}</span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {(hotel.tags || hotel.amenities || []).slice(0, 4).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-slate-200 bg-cream px-2.5 py-1 text-xs text-slate-600"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    {hotel.description && (
                      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-500">{hotel.description}</p>
                    )}

                    <div className="mt-auto flex flex-wrap items-end justify-between gap-4 border-t border-slate-200 pt-5">
                      <div>
                        <span className="block text-xs text-slate-500">Giá mỗi đêm từ</span>
                        <span className="font-display text-2xl text-slate-900">
                          {hotel.pricePerNight?.toLocaleString('vi-VN')}₫
                        </span>
                        <span className="block text-[11px] text-slate-400">Chưa gồm thuế và phí</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/hotels/${hotel.id}`}
                          state={{
                            previewData: hotel,
                            stayParams: {
                              checkIn: currentParams.checkIn,
                              checkOut: currentParams.checkOut,
                              nights: currentParams.nights,
                              rooms: currentParams.rooms,
                              guests: currentParams.guests,
                            },
                          }}
                          className="rounded-full px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:text-bamboo-800"
                        >
                          Chi tiết
                        </Link>
                        <button
                          type="button"
                          onClick={() => setSelectedHotelDetail(hotel)}
                          className="inline-flex items-center gap-2 rounded-full bg-bamboo-800 py-2 pl-5 pr-2 text-sm font-medium text-cream transition-colors hover:bg-bamboo-900"
                        >
                          Chọn phòng
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-terracotta-600">
                            <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}

            {!loading && filteredHotels.length > 0 && (
              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                onPageChange={pagination.setPage}
                scrollTargetRef={resultsRef}
                className="pt-4"
              />
            )}

            {!loading && filteredHotels.length === 0 && (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white/60 px-6 py-16 text-center">
                <Hotel className="mx-auto mb-4 h-10 w-10 text-slate-300" />
                <p className="font-display text-2xl text-slate-900">Chưa có nơi nghỉ phù hợp</p>
                <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                  Không tìm thấy khách sạn hoặc resort nào{hasDestination ? ` tại “${currentParams.destination}”` : ''}. Hãy
                  thử nới bộ lọc hoặc chọn điểm đến khác như Vũng Tàu, Đà Nẵng, Phú Quốc.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button type="button" onClick={handleResetFilters} className="btn-ghost">
                    Đặt lại bộ lọc
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentParams((prev) => ({ ...prev, destination: 'Vũng Tàu' }));
                      handleResetFilters();
                    }}
                    className="btn-primary"
                  >
                    Xem khách sạn tại Vũng Tàu
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 5. Hộp chọn phòng */}
      {selectedHotelDetail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-brand-ink/60 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedHotelDetail(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-label={`Chọn phòng tại ${selectedHotelDetail.name}`}
        >
          <div className="rise-in relative my-8 w-full max-w-3xl overflow-hidden rounded-3xl bg-cream shadow-2xl">
            <button
              type="button"
              onClick={() => setSelectedHotelDetail(null)}
              className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-600 transition-colors hover:text-slate-900"
              aria-label="Đóng"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex flex-col gap-5 border-b border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
              <img
                src={selectedHotelDetail.image}
                alt={selectedHotelDetail.name}
                className="h-28 w-full rounded-2xl object-cover sm:w-36"
              />
              <div className="min-w-0 pr-8">
                <StarRow count={selectedHotelDetail.stars || 4} />
                <h3 className="mt-1.5 font-display text-2xl leading-tight text-slate-900">{selectedHotelDetail.name}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-terracotta-600" />
                  <span className="truncate">{selectedHotelDetail.address}</span>
                </p>
                {selectedHotelDetail.rating && (
                  <p className="mt-2 text-sm text-slate-600">
                    <span className="mr-2 rounded-md bg-bamboo-800 px-2 py-0.5 font-medium text-cream">
                      {selectedHotelDetail.rating}
                    </span>
                    {selectedHotelDetail.ratingText}
                    {selectedHotelDetail.reviewsCount ? ` · ${selectedHotelDetail.reviewsCount} đánh giá` : ''}
                  </p>
                )}
              </div>
            </div>

            <div className="p-6">
              <p className="eyebrow mb-1">Hạng phòng</p>
              <h4 className="font-display text-xl text-slate-900">
                Chọn phòng cho {currentParams.rooms || 1} phòng · {currentParams.nights || 1} đêm · {adults + children} khách
              </h4>
              <div className="mt-4 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
                {(selectedHotelDetail.roomsAvailable || []).map((room) => (
                  <div key={room.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-display text-lg text-slate-900">{room.name}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <BedDouble className="h-3.5 w-3.5" /> {room.bed}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <User className="h-3.5 w-3.5" /> {room.capacity}
                        </span>
                        <span className="inline-flex items-center gap-1 text-bamboo-700">
                          <Check className="h-3.5 w-3.5" /> Huỷ miễn phí trước 24h
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <p className="text-right">
                        <span className="font-display text-xl text-slate-900">{room.price?.toLocaleString('vi-VN')}₫</span>
                        <span className="block text-[11px] text-slate-400">mỗi đêm</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const nightsCount = Math.max(1, Number(currentParams.nights) || 1);
                          const roomsCount = Math.max(1, Number(currentParams.rooms) || 1);
                          const hotelBooking = {
                            id: selectedHotelDetail.id,
                            bookingType: 'hotel',
                            roomId: room.id,
                            title: `${selectedHotelDetail.name} - ${room.name}`,
                            location: selectedHotelDetail.destination || selectedHotelDetail.city,
                            duration: `${nightsCount} đêm`,
                            price: room.price,
                            pricePerNight: room.price,
                            nights: nightsCount,
                            rooms: roomsCount,
                            guestsCount: adults + children,
                            roomName: room.name,
                            rating: selectedHotelDetail.rating,
                            availableSeats: selectedHotelDetail.availableRooms || 10,
                            image: selectedHotelDetail.image,
                            transport: 'Tự túc phương tiện',
                            checkInDate: currentParams.checkIn,
                            checkOutDate: currentParams.checkOut
                          };
                          setSelectedHotelDetail(null);
                          if (onBookHotel) onBookHotel(hotelBooking);
                        }}
                        className="shrink-0 rounded-full bg-bamboo-800 px-5 py-2.5 text-sm font-medium text-cream transition-colors hover:bg-bamboo-900"
                      >
                        Đặt phòng này
                      </button>
                    </div>
                  </div>
                ))}
                {(selectedHotelDetail.roomsAvailable || []).length === 0 && (
                  <p className="p-4 text-sm text-slate-500">Khách sạn tạm hết phòng trống cho ngày đã chọn.</p>
                )}
              </div>

              {(selectedHotelDetail.amenities || []).length > 0 && (
                <div className="mt-6">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Tiện ích bao gồm</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedHotelDetail.amenities.map((amenity) => (
                      <span
                        key={amenity}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600"
                      >
                        <Check className="h-3 w-3 text-bamboo-700" />
                        {amenity}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
