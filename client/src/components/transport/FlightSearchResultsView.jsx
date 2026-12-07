import React, { useState, useMemo } from 'react';
import {
  ArrowRight,
  Check,
  CloudMoon,
  CloudSun,
  Luggage,
  Moon,
  Plane,
  Search,
  SlidersHorizontal,
  Sun,
  Tag,
  X,
} from 'lucide-react';
import FlightSearchWidget from './FlightSearchWidget';

// Danh sách dữ liệu chuyến bay mẫu phong phú (Mock Data)
const MOCK_FLIGHTS = [
  {
    id: 'fl_vj_1140',
    airline: 'VIETJET AIR',
    airlineCode: 'VJ',
    flightNumber: 'VJ1140',
    cabinClass: 'Phổ thông',
    departureTime: '23:55',
    departureAirport: 'SGN',
    departureCity: 'TP HCM',
    arrivalTime: '02:05',
    arrivalAirport: 'HAN',
    arrivalCity: 'Hà Nội',
    isNextDay: true,
    duration: '2h 10m',
    isDirect: true,
    price: 1695881,
    baggage: '7kg',
    aircraft: 'Airbus A321-200',
    isLowestPrice: true,
    isBestChoice: true,
    timeSlot: 'night', // 18:00 - 24:00
    color: '#ed1b24',
    logoText: 'VIETJET'
  },
  {
    id: 'fl_vu_102',
    airline: 'VIETRAVEL AIRLINES',
    airlineCode: 'VU',
    flightNumber: 'VU102',
    cabinClass: 'Phổ thông',
    departureTime: '05:40',
    departureAirport: 'SGN',
    departureCity: 'TP HCM',
    arrivalTime: '07:50',
    arrivalAirport: 'HAN',
    arrivalCity: 'Hà Nội',
    isNextDay: false,
    duration: '2h 10m',
    isDirect: true,
    price: 1952921,
    baggage: '7kg',
    aircraft: 'Airbus A321ceo',
    isLowestPrice: false,
    isBestChoice: false,
    timeSlot: 'early_morning', // 00:00 - 06:00
    color: '#00438b',
    logoText: 'VIETRAVEL'
  },
  {
    id: 'fl_vn_206',
    airline: 'VIETNAM AIRLINES',
    airlineCode: 'VN',
    flightNumber: 'VN206',
    cabinClass: 'Phổ thông linh hoạt',
    departureTime: '06:00',
    departureAirport: 'SGN',
    departureCity: 'TP HCM',
    arrivalTime: '08:10',
    arrivalAirport: 'HAN',
    arrivalCity: 'Hà Nội',
    isNextDay: false,
    duration: '2h 10m',
    isDirect: true,
    price: 2473681,
    baggage: '12kg + 23kg',
    aircraft: 'Boeing 787-9 Dreamliner',
    isLowestPrice: false,
    isBestChoice: false,
    timeSlot: 'morning', // 06:00 - 12:00
    color: '#005baa',
    logoText: 'VIETNAM AIRLINES'
  },
  {
    id: 'fl_spa_302',
    airline: 'Sun PhuQuoc Airways',
    airlineCode: 'SPA',
    flightNumber: 'SPA302',
    cabinClass: 'Phổ thông',
    departureTime: '08:30',
    departureAirport: 'SGN',
    departureCity: 'TP HCM',
    arrivalTime: '10:45',
    arrivalAirport: 'HAN',
    arrivalCity: 'Hà Nội',
    isNextDay: false,
    duration: '2h 15m',
    isDirect: true,
    price: 2150000,
    baggage: '7kg',
    aircraft: 'Airbus A320neo',
    isLowestPrice: false,
    isBestChoice: false,
    timeSlot: 'morning', // 06:00 - 12:00
    color: '#f58220',
    logoText: 'SUN PHUQUOC'
  },
  {
    id: 'fl_vj_1152',
    airline: 'VIETJET AIR',
    airlineCode: 'VJ',
    flightNumber: 'VJ1152',
    cabinClass: 'Phổ thông',
    departureTime: '14:20',
    departureAirport: 'SGN',
    departureCity: 'TP HCM',
    arrivalTime: '16:30',
    arrivalAirport: 'HAN',
    arrivalCity: 'Hà Nội',
    isNextDay: false,
    duration: '2h 10m',
    isDirect: true,
    price: 1820000,
    baggage: '7kg',
    aircraft: 'Airbus A321neo',
    isLowestPrice: false,
    isBestChoice: false,
    timeSlot: 'afternoon', // 12:00 - 18:00
    color: '#ed1b24',
    logoText: 'VIETJET'
  },
  {
    id: 'fl_vn_218',
    airline: 'VIETNAM AIRLINES',
    airlineCode: 'VN',
    flightNumber: 'VN218',
    cabinClass: 'Thương gia (Business)',
    departureTime: '19:00',
    departureAirport: 'SGN',
    departureCity: 'TP HCM',
    arrivalTime: '21:05',
    arrivalAirport: 'HAN',
    arrivalCity: 'Hà Nội',
    isNextDay: false,
    duration: '2h 05m',
    isDirect: true,
    price: 4850000,
    baggage: '18kg + 32kg + Phòng chờ Bông Sen',
    aircraft: 'Airbus A350-900',
    isLowestPrice: false,
    isBestChoice: false,
    timeSlot: 'night', // 18:00 - 24:00
    color: '#005baa',
    logoText: 'VIETNAM AIRLINES'
  }
];

export default function FlightSearchResultsView({
  searchParams = {
    tripType: 'roundtrip',
    origin: 'TP HCM (SGN)',
    destination: 'Hà Nội (HAN)',
    departDate: '2026-11-08',
    returnDate: '2026-11-09',
    passengers: { adults: 2, children: 0, infants: 0 }
  },
  onBackToHome,
  onBookFlight,
  onReopenSearch
}) {
  // Current active step: 1 (Chiều đi) | 2 (Chiều về)
  const [activeStep, setActiveStep] = useState(1);
  const [selectedOutboundFlight, setSelectedOutboundFlight] = useState(null);
  const [selectedInboundFlight, setSelectedInboundFlight] = useState(null);

  // Toggle edit search bar
  const [isEditingSearch, setIsEditingSearch] = useState(false);
  const [currentSearchParams, setCurrentSearchParams] = useState(searchParams);

  // Sorting: 'newest' | 'price_asc' | 'duration_asc' | 'depart_early'
  const [sortBy, setSortBy] = useState('newest');

  // Filters State
  const [selectedAirlines, setSelectedAirlines] = useState([]);
  const [selectedTimeSlots, setSelectedTimeSlots] = useState([]);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Flight Detail Modal State
  const [detailModal, setDetailModal] = useState({
    isOpen: false,
    flight: null,
    tab: 'price' // 'price' | 'schedule' | 'baggage'
  });

  // Toggle Airline filter
  const toggleAirline = (airline) => {
    setSelectedAirlines(prev =>
      prev.includes(airline) ? prev.filter(a => a !== airline) : [...prev, airline]
    );
  };

  // Toggle Time Slot filter
  const toggleTimeSlot = (slot) => {
    setSelectedTimeSlots(prev =>
      prev.includes(slot) ? prev.filter(s => s !== slot) : [...prev, slot]
    );
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSelectedAirlines([]);
    setSelectedTimeSlots([]);
    setSortBy('newest');
  };

  // Filtered & Sorted Flights
  const filteredFlights = useMemo(() => {
    let result = [...MOCK_FLIGHTS];

    // Filter by Airline
    if (selectedAirlines.length > 0) {
      result = result.filter(f => selectedAirlines.includes(f.airline));
    }

    // Filter by Time Slot
    if (selectedTimeSlots.length > 0) {
      result = result.filter(f => selectedTimeSlots.includes(f.timeSlot));
    }

    // Sort
    if (sortBy === 'price_asc') {
      result.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'duration_asc') {
      result.sort((a, b) => a.duration.localeCompare(b.duration));
    } else if (sortBy === 'depart_early') {
      result.sort((a, b) => a.departureTime.localeCompare(b.departureTime));
    }

    return result;
  }, [selectedAirlines, selectedTimeSlots, sortBy]);

  // Find lowest price and shortest duration
  const lowestPriceFlight = useMemo(() => {
    return [...MOCK_FLIGHTS].sort((a, b) => a.price - b.price)[0];
  }, []);

  const shortestDurationFlight = useMemo(() => {
    return [...MOCK_FLIGHTS].sort((a, b) => a.duration.localeCompare(b.duration))[0];
  }, []);

  // Format price VND
  const formatPrice = (val) => {
    return new Intl.NumberFormat('vi-VN').format(val) + 'đ';
  };

  // Format date display
  const formatDateVN = (isoStr) => {
    if (!isoStr) return '';
    try {
      const d = new Date(isoStr);
      return `${d.getDate()} thg ${d.getMonth() + 1}, ${d.getFullYear()}`;
    } catch {
      return isoStr;
    }
  };

  // Total passengers count
  const totalPassengers =
    (currentSearchParams.passengers?.adults || 2) +
    (currentSearchParams.passengers?.children || 0) +
    (currentSearchParams.passengers?.infants || 0);

  // Handle Select Flight
  const handleSelectFlight = (flight) => {
    if (activeStep === 1) {
      setSelectedOutboundFlight(flight);
      if (currentSearchParams.tripType === 'roundtrip') {
        // Chuyển sang bước 2 (chiều về)
        setActiveStep(2);
        window.scrollTo({ top: 120, behavior: 'smooth' });
      } else {
        // Một chiều -> Mở thanh toán / đặt vé ngay
        if (onBookFlight) {
          onBookFlight({
            tripType: 'oneway',
            outbound: flight,
            passengers: currentSearchParams.passengers,
            totalPrice: flight.price * totalPassengers
          });
        }
      }
    } else {
      // Đã chọn chiều về
      setSelectedInboundFlight(flight);
      if (onBookFlight) {
        onBookFlight({
          tripType: 'roundtrip',
          outbound: selectedOutboundFlight,
          inbound: flight,
          passengers: currentSearchParams.passengers,
          totalPrice: (selectedOutboundFlight.price + flight.price) * totalPassengers
        });
      }
    }
  };

  // ===== Hiển thị =====
  const cityOf = (label, fallback) => (label ? String(label).replace(/\s*\(.*\)\s*$/, '') : fallback);
  const codeOf = (label, fallback) => {
    const m = String(label || '').match(/\(([A-Z]{3})\)/);
    return m ? m[1] : fallback;
  };
  const originCity = cityOf(currentSearchParams.origin, 'TP HCM');
  const destCity = cityOf(currentSearchParams.destination, 'Hà Nội');
  const isRoundtrip = currentSearchParams.tripType === 'roundtrip';
  const legFrom = activeStep === 1 ? originCity : destCity;
  const legTo = activeStep === 1 ? destCity : originCity;
  const legDate = activeStep === 1 ? currentSearchParams.departDate : currentSearchParams.returnDate;

  const cheapest = filteredFlights.length
    ? filteredFlights.reduce((min, f) => (f.price < min.price ? f : min), filteredFlights[0])
    : null;

  const AIRLINES = [
    { name: 'VIETNAM AIRLINES', color: '#005baa' },
    { name: 'VIETJET AIR', color: '#ed1b24' },
    { name: 'VIETRAVEL AIRLINES', color: '#00438b' },
    { name: 'Sun PhuQuoc Airways', color: '#f58220' },
  ];
  const TIME_SLOTS = [
    { id: 'early_morning', label: 'Sáng sớm', range: '00–06h', Icon: Moon },
    { id: 'morning', label: 'Buổi sáng', range: '06–12h', Icon: Sun },
    { id: 'afternoon', label: 'Buổi chiều', range: '12–18h', Icon: CloudSun },
    { id: 'night', label: 'Buổi tối', range: '18–24h', Icon: CloudMoon },
  ];

  const activeChips = [
    ...selectedAirlines.map((a) => ({ key: a, label: a, clear: () => toggleAirline(a) })),
    ...selectedTimeSlots.map((s) => ({
      key: s,
      label: TIME_SLOTS.find((t) => t.id === s)?.label || s,
      clear: () => toggleTimeSlot(s),
    })),
  ];

  const closeModal = () => setDetailModal({ isOpen: false, flight: null, tab: 'price' });

  const renderFlightRow = (flight, highlight = false) => {
    const from = activeStep === 1 ? flight.departureAirport : flight.arrivalAirport;
    const to = activeStep === 1 ? flight.arrivalAirport : flight.departureAirport;
    return (
      <article
        key={`${highlight ? 'best-' : ''}${flight.id}`}
        className={`rounded-3xl border bg-white transition-shadow hover:shadow-lg ${
          highlight ? 'border-bamboo-700 ring-1 ring-bamboo-700' : 'border-slate-200'
        }`}
      >
        {highlight && (
          <div className="flex items-center gap-2 rounded-t-3xl border-b border-bamboo-100 bg-bamboo-50 px-5 py-2 text-xs font-medium text-bamboo-800">
            <Tag className="h-3.5 w-3.5" />
            Giá tốt nhất cho hành trình của bạn
          </div>
        )}
        <div className="grid gap-5 p-5 sm:p-6 md:grid-cols-12 md:items-center">
          {/* Hãng bay */}
          <div className="flex items-center gap-3 md:col-span-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold tracking-tight text-white"
              style={{ backgroundColor: flight.color }}
            >
              {flight.airlineCode}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{flight.airline}</p>
              <p className="truncate text-xs text-slate-500">
                <span className="font-mono">{flight.flightNumber}</span> · {flight.cabinClass}
              </p>
            </div>
          </div>

          {/* Hành trình */}
          <div className="flex items-center gap-3 md:col-span-5">
            <div className="text-left">
              <p className="font-display text-3xl leading-none text-slate-900 tabular-nums">{flight.departureTime}</p>
              <p className="mt-1 text-xs font-medium tracking-wider text-slate-500">{from}</p>
            </div>
            <div className="flex flex-1 flex-col items-center text-[11px] text-slate-500">
              <span>{flight.duration}</span>
              <span className="my-1 flex w-full items-center gap-1">
                <span className="h-px flex-1 bg-slate-300" />
                <Plane className="h-3.5 w-3.5 text-terracotta-600" />
                <span className="h-px flex-1 bg-slate-300" />
              </span>
              <span>{flight.isDirect ? 'Bay thẳng' : 'Nối chuyến'}</span>
            </div>
            <div className="text-right">
              <p className="font-display text-3xl leading-none text-slate-900 tabular-nums">
                {flight.arrivalTime}
                {flight.isNextDay && <sup className="ml-0.5 text-[10px] font-sans text-terracotta-600">+1</sup>}
              </p>
              <p className="mt-1 text-xs font-medium tracking-wider text-slate-500">{to}</p>
            </div>
          </div>

          {/* Giá */}
          <div className="flex items-center justify-between gap-4 border-t border-slate-200 pt-4 md:col-span-4 md:justify-end md:border-0 md:pt-0">
            <div className="md:text-right">
              <p className="font-display text-2xl text-slate-900">{formatPrice(flight.price)}</p>
              <p className="text-[11px] text-slate-500">mỗi khách</p>
            </div>
            <button
              type="button"
              onClick={() => handleSelectFlight(flight)}
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-bamboo-800 py-2 pl-5 pr-2 text-sm font-medium text-cream transition-colors hover:bg-bamboo-900"
            >
              Chọn
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-terracotta-600">
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-dashed border-slate-200 px-5 py-3 text-xs text-slate-500 sm:px-6">
          <span className="inline-flex items-center gap-1.5">
            <Luggage className="h-3.5 w-3.5" />
            {flight.baggage}
          </span>
          <span className="hidden text-slate-300 sm:inline">·</span>
          {[
            { tab: 'price', label: 'Chi tiết giá' },
            { tab: 'schedule', label: 'Lịch trình' },
            { tab: 'baggage', label: 'Hành lý' },
          ].map((l) => (
            <button
              key={l.tab}
              type="button"
              onClick={() => setDetailModal({ isOpen: true, flight, tab: l.tab })}
              className="font-medium text-bamboo-700 underline-offset-4 hover:underline"
            >
              {l.label}
            </button>
          ))}
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-screen bg-cream pb-20 text-slate-800" data-purpose="flight-search-results">
      {/* 1. Đầu trang */}
      <div className="border-b border-slate-200">
        <div className="container-page pt-8 pb-8 sm:pt-10">
          <nav className="mb-4 flex items-center gap-2 text-xs text-slate-500" aria-label="Breadcrumb">
            <button type="button" onClick={onBackToHome} className="transition-colors hover:text-bamboo-700">
              Trang chủ
            </button>
            <span className="text-slate-300">/</span>
            <span className="text-slate-800">Vé máy bay</span>
          </nav>
          <p className="eyebrow mb-3">
            {isRoundtrip ? `Khứ hồi · Chặng ${activeStep}/2` : 'Một chiều'}
          </p>
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <h1 className="font-display text-4xl leading-[1.05] text-slate-900 sm:text-5xl">
              {legFrom} <em className="italic text-bamboo-700">đến</em> {legTo}
            </h1>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
              <span>{formatDateVN(legDate)}</span>
              <span className="hidden h-1 w-1 rounded-full bg-slate-300 sm:block" />
              <span>{totalPassengers} hành khách</span>
              <button
                type="button"
                onClick={() => {
                  if (onReopenSearch) onReopenSearch();
                  else setIsEditingSearch(!isEditingSearch);
                }}
                aria-expanded={isEditingSearch}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm font-medium text-slate-800 transition-colors hover:border-bamboo-700 hover:text-bamboo-800"
              >
                {isEditingSearch ? <X className="h-3.5 w-3.5" /> : <Search className="h-3.5 w-3.5" />}
                {isEditingSearch ? 'Đóng' : 'Đổi tìm kiếm'}
              </button>
            </div>
          </div>

          {/* Các bước chọn chuyến */}
          {isRoundtrip && (
            <ol className="mt-8 grid gap-3 sm:grid-cols-2">
              {[
                {
                  step: 1,
                  title: `${originCity} → ${destCity}`,
                  date: currentSearchParams.departDate,
                  picked: selectedOutboundFlight,
                  enabled: true,
                },
                {
                  step: 2,
                  title: `${destCity} → ${originCity}`,
                  date: currentSearchParams.returnDate,
                  picked: selectedInboundFlight,
                  enabled: Boolean(selectedOutboundFlight),
                },
              ].map((s) => {
                const active = activeStep === s.step;
                return (
                  <li key={s.step}>
                    <button
                      type="button"
                      disabled={!s.enabled}
                      onClick={() => setActiveStep(s.step)}
                      aria-current={active ? 'step' : undefined}
                      className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-colors ${
                        active
                          ? 'border-bamboo-800 bg-bamboo-800 text-cream'
                          : s.enabled
                          ? 'border-slate-300 bg-white hover:border-bamboo-700'
                          : 'cursor-not-allowed border-slate-200 bg-white/50 opacity-60'
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-lg ${
                          active ? 'bg-cream text-bamboo-800' : s.picked ? 'bg-bamboo-700 text-cream' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {s.picked && !active ? <Check className="h-4 w-4" /> : s.step}
                      </span>
                      <span className="min-w-0">
                        <span className={`block text-xs ${active ? 'text-cream/70' : 'text-slate-500'}`}>
                          {s.step === 1 ? 'Chiều đi' : 'Chiều về'} · {formatDateVN(s.date)}
                        </span>
                        <span className="block truncate font-medium">{s.title}</span>
                        <span className={`block text-xs ${active ? 'text-cream/70' : 'text-slate-500'}`}>
                          {s.picked
                            ? `Đã chọn ${s.picked.flightNumber} · ${s.picked.departureTime}`
                            : s.enabled
                            ? 'Chưa chọn chuyến'
                            : 'Chọn chiều đi trước'}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}

          {isEditingSearch && (
            <div className="rise-in relative z-30 mt-8">
              <FlightSearchWidget
                initialValues={currentSearchParams}
                onSearch={(newParams) => {
                  setCurrentSearchParams(newParams);
                  setIsEditingSearch(false);
                  setActiveStep(1);
                  setSelectedOutboundFlight(null);
                  setSelectedInboundFlight(null);
                }}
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
              <span className="text-sm text-slate-500">{filteredFlights.length} chuyến bay · mọi hãng, mọi giờ</span>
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
                <option value="newest">Đề xuất</option>
                <option value="price_asc">Giá tăng dần</option>
                <option value="duration_asc">Bay nhanh nhất</option>
                <option value="depart_early">Cất cánh sớm nhất</option>
              </select>
            </label>
          </div>
        </div>

        <div className="grid items-start gap-10 lg:grid-cols-12">
          {/* 3. Sidebar bộ lọc */}
          <aside className={`${showMobileFilters ? 'block' : 'hidden'} lg:block lg:sticky lg:top-32 lg:col-span-4 xl:col-span-3`}>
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

              <div className="py-1">
                <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500" style={{ fontFamily: 'inherit' }}>
                  Hãng bay
                </h3>
                {AIRLINES.map((airline) => {
                  const checked = selectedAirlines.includes(airline.name);
                  return (
                    <label key={airline.name} className="flex cursor-pointer items-center gap-3 py-1 text-sm text-slate-700 hover:text-slate-900">
                      <input type="checkbox" checked={checked} onChange={() => toggleAirline(airline.name)} className="peer sr-only" />
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded border border-slate-400 bg-white transition-colors peer-checked:border-bamboo-800 peer-checked:bg-bamboo-800 peer-focus-visible:ring-2 peer-focus-visible:ring-bamboo-600">
                        {checked && <Check className="h-3 w-3 text-cream" strokeWidth={3} />}
                      </span>
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: airline.color }} />
                      <span className="truncate">{airline.name}</span>
                    </label>
                  );
                })}
              </div>

              <div className="mt-5 border-t border-slate-200 pt-5">
                <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500" style={{ fontFamily: 'inherit' }}>
                  Giờ cất cánh
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {TIME_SLOTS.map((slot) => {
                    const active = selectedTimeSlots.includes(slot.id);
                    const SlotIcon = slot.Icon;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => toggleTimeSlot(slot.id)}
                        aria-pressed={active}
                        className={`flex flex-col items-start rounded-2xl border p-3 text-left transition-colors ${
                          active
                            ? 'border-bamboo-800 bg-bamboo-800 text-cream'
                            : 'border-slate-300 bg-white text-slate-700 hover:border-bamboo-700'
                        }`}
                      >
                        <SlotIcon className={`mb-2 h-4 w-4 ${active ? 'text-cream' : 'text-terracotta-600'}`} />
                        <span className="text-[13px] font-medium">{slot.label}</span>
                        <span className={`text-[11px] ${active ? 'text-cream/70' : 'text-slate-500'}`}>{slot.range}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </aside>

          {/* 4. Danh sách chuyến bay */}
          <div className="min-w-0 space-y-8 lg:col-span-8 xl:col-span-9">
            {/* So sánh nhanh */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSortBy('price_asc')}
                aria-pressed={sortBy === 'price_asc'}
                className={`rounded-2xl border p-4 text-left transition-colors ${
                  sortBy === 'price_asc' ? 'border-bamboo-800 bg-white ring-1 ring-bamboo-800' : 'border-slate-200 bg-white hover:border-bamboo-700'
                }`}
              >
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Rẻ nhất</span>
                <span className="mt-1 block font-display text-xl text-slate-900">{formatPrice(lowestPriceFlight.price)}</span>
                <span className="text-xs text-slate-500">
                  {lowestPriceFlight.airline} · {lowestPriceFlight.duration}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSortBy('duration_asc')}
                aria-pressed={sortBy === 'duration_asc'}
                className={`rounded-2xl border p-4 text-left transition-colors ${
                  sortBy === 'duration_asc' ? 'border-bamboo-800 bg-white ring-1 ring-bamboo-800' : 'border-slate-200 bg-white hover:border-bamboo-700'
                }`}
              >
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Nhanh nhất</span>
                <span className="mt-1 block font-display text-xl text-slate-900">{shortestDurationFlight.duration}</span>
                <span className="text-xs text-slate-500">
                  {shortestDurationFlight.airline} · {formatPrice(shortestDurationFlight.price)}
                </span>
              </button>
            </div>

            {cheapest && sortBy !== 'price_asc' && (
              <section>
                <h2 className="mb-4 font-display text-2xl text-slate-900">Gợi ý cho bạn</h2>
                {renderFlightRow(cheapest, true)}
              </section>
            )}

            <section>
              <h2 className="mb-4 font-display text-2xl text-slate-900">
                {activeStep === 1 ? 'Chọn chuyến chiều đi' : 'Chọn chuyến chiều về'}
                <span className="ml-2 font-sans text-sm text-slate-500">
                  {codeOf(activeStep === 1 ? currentSearchParams.origin : currentSearchParams.destination, '')}
                  {' → '}
                  {codeOf(activeStep === 1 ? currentSearchParams.destination : currentSearchParams.origin, '')}
                </span>
              </h2>
              {filteredFlights.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white/60 px-6 py-16 text-center">
                  <Plane className="mx-auto mb-4 h-10 w-10 text-slate-300" />
                  <p className="font-display text-2xl text-slate-900">Không có chuyến bay phù hợp</p>
                  <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">Hãy bỏ bớt bộ lọc hãng bay hoặc giờ bay.</p>
                  <button type="button" onClick={handleResetFilters} className="btn-primary mt-6">
                    Đặt lại bộ lọc
                  </button>
                </div>
              ) : (
                <div className="space-y-4">{filteredFlights.map((flight) => renderFlightRow(flight))}</div>
              )}
            </section>
          </div>
        </div>
      </div>

      {/* 5. Hộp chi tiết chuyến bay */}
      {detailModal.isOpen && detailModal.flight && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-ink/60 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
          role="dialog"
          aria-modal="true"
          aria-label={`Chi tiết chuyến ${detailModal.flight.flightNumber}`}
        >
          <div className="rise-in w-full max-w-lg overflow-hidden rounded-3xl bg-cream shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
              <div className="flex items-center gap-3">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[11px] font-bold text-white"
                  style={{ backgroundColor: detailModal.flight.color }}
                >
                  {detailModal.flight.airlineCode}
                </span>
                <div>
                  <p className="font-display text-lg leading-tight text-slate-900">{detailModal.flight.airline}</p>
                  <p className="font-mono text-xs text-slate-500">{detailModal.flight.flightNumber}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                aria-label="Đóng"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex gap-6 border-b border-slate-200 bg-white px-6 text-sm" role="tablist">
              {[
                { id: 'price', label: 'Giá vé' },
                { id: 'schedule', label: 'Lịch trình' },
                { id: 'baggage', label: 'Hành lý' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={detailModal.tab === t.id}
                  onClick={() => setDetailModal((prev) => ({ ...prev, tab: t.id }))}
                  className={`-mb-px border-b-2 py-3 transition-colors ${
                    detailModal.tab === t.id
                      ? 'border-terracotta-600 font-medium text-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="p-6 text-sm">
              {detailModal.tab === 'price' && (
                <dl className="space-y-2.5">
                  {[
                    ['Giá vé cơ bản (1 người lớn)', 0.75],
                    ['Thuế VAT (8%)', 0.08],
                    ['Phí an ninh & dịch vụ sân bay', 0.12],
                    ['Phụ thu nhiên liệu', 0.05],
                  ].map(([label, ratio]) => (
                    <div key={label} className="flex justify-between text-slate-600">
                      <dt>{label}</dt>
                      <dd className="tabular-nums text-slate-900">{formatPrice(detailModal.flight.price * ratio)}</dd>
                    </div>
                  ))}
                  <div className="flex items-baseline justify-between border-t border-slate-200 pt-3">
                    <dt className="font-medium text-slate-900">Tổng mỗi khách</dt>
                    <dd className="font-display text-2xl text-slate-900">{formatPrice(detailModal.flight.price)}</dd>
                  </div>
                </dl>
              )}

              {detailModal.tab === 'schedule' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4">
                    <div>
                      <p className="font-display text-2xl text-slate-900">{detailModal.flight.departureTime}</p>
                      <p className="text-xs text-slate-500">{detailModal.flight.departureAirport}</p>
                    </div>
                    <div className="flex flex-1 items-center gap-1 text-slate-400">
                      <span className="h-px flex-1 bg-slate-300" />
                      <Plane className="h-3.5 w-3.5 text-terracotta-600" />
                      <span className="h-px flex-1 bg-slate-300" />
                    </div>
                    <div className="text-right">
                      <p className="font-display text-2xl text-slate-900">{detailModal.flight.arrivalTime}</p>
                      <p className="text-xs text-slate-500">{detailModal.flight.arrivalAirport}</p>
                    </div>
                  </div>
                  <dl className="space-y-2 text-slate-600">
                    <div className="flex justify-between">
                      <dt>Máy bay</dt>
                      <dd className="text-slate-900">{detailModal.flight.aircraft}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Thời gian bay</dt>
                      <dd className="text-slate-900">{detailModal.flight.duration}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Hạng vé</dt>
                      <dd className="text-slate-900">{detailModal.flight.cabinClass}</dd>
                    </div>
                  </dl>
                </div>
              )}

              {detailModal.tab === 'baggage' && (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 rounded-2xl border border-bamboo-100 bg-bamboo-50 p-4 text-bamboo-900">
                    <Luggage className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p className="font-medium">Hành lý: {detailModal.flight.baggage}</p>
                      <p className="text-xs text-bamboo-800/80">Xách tay tối đa 56 × 36 × 23 cm</p>
                    </div>
                  </div>
                  <ul className="space-y-2 text-slate-600">
                    <li>Có thể mua thêm hành lý ký gửi khi đặt vé.</li>
                    <li>Chất lỏng tối đa 100ml mỗi chai, đựng trong túi zip trong suốt.</li>
                    <li>Pin dự phòng phải để trong hành lý xách tay.</li>
                  </ul>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  const f = detailModal.flight;
                  closeModal();
                  handleSelectFlight(f);
                }}
                className="mt-6 w-full rounded-full bg-bamboo-800 py-3 text-sm font-medium text-cream transition-colors hover:bg-bamboo-900"
              >
                Chọn chuyến bay này
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
