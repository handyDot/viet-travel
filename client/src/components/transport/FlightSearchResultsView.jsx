import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CloudMoon,
  CloudSun,
  Luggage,
  Moon,
  Plane,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sun,
  Tag,
  X,
} from 'lucide-react';
import { Pagination, usePagination } from '../layout';
import FlightSearchWidget from './FlightSearchWidget';

const FLIGHTS_PER_PAGE = 8;

function parseDurationMinutes(flight) {
  if (Number.isFinite(Number(flight?.durationMinutes))) {
    return Number(flight.durationMinutes);
  }
  const m = String(flight?.duration || '').match(/(\d+)\s*h\s*(\d+)?/i);
  if (!m) return 999;
  return Number(m[1]) * 60 + Number(m[2] || 0);
}

export default function FlightSearchResultsView({
  searchParams = {
    tripType: 'roundtrip',
    origin: '',
    destination: '',
    departDate: '',
    returnDate: '',
    passengers: { adults: 2, children: 0, infants: 0 }
  },
  onBackToHome,
  onBookFlight,
  onReopenSearch,
  onUpdateSearch,
}) {
  // Current active step: 1 (Chiều đi) | 2 (Chiều về)
  const [activeStep, setActiveStep] = useState(1);
  const [selectedOutboundFlight, setSelectedOutboundFlight] = useState(null);
  const [selectedInboundFlight, setSelectedInboundFlight] = useState(null);

  // Toggle edit search bar
  const [isEditingSearch, setIsEditingSearch] = useState(false);
  const [currentSearchParams, setCurrentSearchParams] = useState(searchParams);

  useEffect(() => {
    setCurrentSearchParams(searchParams);
    setActiveStep(1);
    setSelectedOutboundFlight(null);
    setSelectedInboundFlight(null);
  }, [searchParams]);

  // Real data state from Catalog Service Backend
  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  const adultsCount = Math.max(1, Number(currentSearchParams.passengers?.adults ?? 1));
  const childrenCount = Math.max(0, Number(currentSearchParams.passengers?.children ?? 0));
  const infantsCount = Math.max(0, Number(currentSearchParams.passengers?.infants ?? 0));
  const totalPassengers = adultsCount + childrenCount + infantsCount;

  const legOrigin =
    activeStep === 1
      ? currentSearchParams.origin
      : currentSearchParams.destination ||
        (selectedOutboundFlight
          ? `${selectedOutboundFlight.arrivalCity} (${selectedOutboundFlight.arrivalAirport})`
          : '');
  const legDestination =
    activeStep === 1
      ? currentSearchParams.destination
      : currentSearchParams.origin ||
        (selectedOutboundFlight
          ? `${selectedOutboundFlight.departureCity} (${selectedOutboundFlight.departureAirport})`
          : '');
  const legDate = activeStep === 1 ? currentSearchParams.departDate : currentSearchParams.returnDate;

  // Fetch flights from Catalog Service API for current leg (outbound or inbound)
  const fetchFlights = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (legOrigin) qs.set('origin', legOrigin);
      if (legDestination) qs.set('destination', legDestination);
      if (legDate) qs.set('departDate', legDate);
      qs.set('adults', String(adultsCount));
      qs.set('children', String(childrenCount));
      qs.set('infants', String(infantsCount));

      const res = await fetch(`/api/v1/catalog/flights?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Không thể tải danh sách chuyến bay từ máy chủ.');
      }
      setFlights(Array.isArray(json.data) ? json.data : []);
    } catch (err) {
      setError(err.message || 'Không thể kết nối máy chủ chuyến bay. Vui lòng thử lại.');
      setFlights([]);
    } finally {
      setLoading(false);
    }
  }, [legOrigin, legDestination, legDate, adultsCount, childrenCount, infantsCount]);

  useEffect(() => {
    fetchFlights();
  }, [fetchFlights]);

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
    let result = [...flights];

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
      result.sort((a, b) => parseDurationMinutes(a) - parseDurationMinutes(b));
    } else if (sortBy === 'depart_early') {
      result.sort((a, b) => String(a.departureTime || '').localeCompare(String(b.departureTime || '')));
    } else {
      result.sort((a, b) => {
        if (Boolean(b.isBestChoice) !== Boolean(a.isBestChoice)) {
          return b.isBestChoice ? 1 : -1;
        }
        return a.price - b.price;
      });
    }

    return result;
  }, [flights, selectedAirlines, selectedTimeSlots, sortBy]);

  const resultsRef = useRef(null);
  const pagination = usePagination(filteredFlights, FLIGHTS_PER_PAGE, [
    currentSearchParams,
    activeStep,
    selectedAirlines,
    selectedTimeSlots,
    sortBy,
  ]);

  // Find lowest price and shortest duration from real leg results
  const lowestPriceFlight = useMemo(() => {
    if (!flights.length) return null;
    return [...flights].sort((a, b) => a.price - b.price)[0];
  }, [flights]);

  const shortestDurationFlight = useMemo(() => {
    if (!flights.length) return null;
    return [...flights].sort((a, b) => parseDurationMinutes(a) - parseDurationMinutes(b))[0];
  }, [flights]);

  // Format price VND
  const formatPrice = (val) => {
    return new Intl.NumberFormat('vi-VN').format(Math.round(Number(val) || 0)) + 'đ';
  };

  // Format date display without UTC timezone shift
  const formatDateVN = (isoStr) => {
    if (!isoStr) return '';
    const m = String(isoStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) {
      return `${Number(m[3])} thg ${Number(m[2])}, ${m[1]}`;
    }
    try {
      const d = new Date(isoStr);
      return `${d.getDate()} thg ${d.getMonth() + 1}, ${d.getFullYear()}`;
    } catch {
      return isoStr;
    }
  };

  // Handle Select Flight
  const handleSelectFlight = (flight) => {
    const legTotal = Number(flight.estimatedGroupTotal ?? flight.price * totalPassengers);
    if (activeStep === 1) {
      setSelectedOutboundFlight(flight);
      if (currentSearchParams.tripType === 'roundtrip') {
        // Chuyển sang bước 2 (tải chuyến chiều về từ backend)
        setActiveStep(2);
        window.scrollTo({ top: 120, behavior: 'smooth' });
      } else {
        // Một chiều -> Mở thanh toán / đặt vé ngay
        if (onBookFlight) {
          onBookFlight({
            tripType: 'oneway',
            departDate: currentSearchParams.departDate,
            outbound: flight,
            passengers: currentSearchParams.passengers,
            outboundTotal: legTotal,
            totalPrice: legTotal,
          });
        }
      }
    } else {
      // Đã chọn chiều về
      setSelectedInboundFlight(flight);
      const outboundTotal = Number(
        selectedOutboundFlight?.estimatedGroupTotal ??
          (selectedOutboundFlight?.price || 0) * totalPassengers,
      );
      if (onBookFlight) {
        onBookFlight({
          tripType: 'roundtrip',
          departDate: currentSearchParams.departDate,
          returnDate: currentSearchParams.returnDate,
          outbound: selectedOutboundFlight,
          inbound: flight,
          passengers: currentSearchParams.passengers,
          outboundTotal,
          inboundTotal: legTotal,
          totalPrice: outboundTotal + legTotal,
        });
      }
    }
  };

  // ===== Hiển thị =====
  const cityOf = (label, fallback) => (label ? String(label).replace(/\s*\(.*\)\s*$/, '') : fallback);
  const codeOf = (label, fallback = '') => {
    const m = String(label || '').match(/\(([A-Z]{3})\)/);
    return m ? m[1] : (label || fallback);
  };
  const originCity = cityOf(currentSearchParams.origin, 'Mọi điểm đi');
  const destCity = cityOf(currentSearchParams.destination, 'Mọi điểm đến');
  const isRoundtrip = currentSearchParams.tripType === 'roundtrip';
  const legFrom =
    activeStep === 1
      ? originCity
      : currentSearchParams.destination
        ? destCity
        : selectedOutboundFlight?.arrivalCity || destCity;
  const legTo =
    activeStep === 1
      ? destCity
      : currentSearchParams.origin
        ? originCity
        : selectedOutboundFlight?.departureCity || originCity;

  const cheapest = filteredFlights.length
    ? filteredFlights.reduce((min, f) => (f.price < min.price ? f : min), filteredFlights[0])
    : null;

  const AIRLINES = useMemo(() => {
    const map = new Map();
    flights.forEach((f) => {
      if (f?.airline && !map.has(f.airline)) {
        map.set(f.airline, { name: f.airline, color: f.color || '#2e5339' });
      }
    });
    selectedAirlines.forEach((a) => {
      if (!map.has(a)) map.set(a, { name: a, color: '#2e5339' });
    });
    return Array.from(map.values());
  }, [flights, selectedAirlines]);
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
    const from = flight.departureAirport;
    const to = flight.arrivalAirport;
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
              <span>{formatDateVN(legDate) || 'Mọi ngày bay'}</span>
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
                          {s.step === 1 ? 'Chiều đi' : 'Chiều về'}
                          {s.date ? ` · ${formatDateVN(s.date)}` : ''}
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
                  if (onUpdateSearch) onUpdateSearch(newParams);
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
          <div ref={resultsRef} className="min-w-0 space-y-8 lg:col-span-8 xl:col-span-9 scroll-mt-24">
            {/* So sánh nhanh */}
            {!loading && !error && lowestPriceFlight && shortestDurationFlight && (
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
            )}

            {!loading && !error && cheapest && sortBy !== 'price_asc' && (
              <section>
                <h2 className="mb-4 font-display text-2xl text-slate-900">Gợi ý cho bạn</h2>
                {renderFlightRow(cheapest, true)}
              </section>
            )}

            <section>
              <h2 className="mb-4 font-display text-2xl text-slate-900">
                {activeStep === 1 ? 'Chọn chuyến chiều đi' : 'Chọn chuyến chiều về'}
                {(codeOf(legOrigin) || codeOf(legDestination)) && (
                  <span className="ml-2 font-sans text-sm text-slate-500">
                    {codeOf(legOrigin, 'Mọi điểm đi')}
                    {' → '}
                    {codeOf(legDestination, 'Mọi điểm đến')}
                  </span>
                )}
              </h2>
              {loading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-36 animate-pulse rounded-3xl border border-slate-200 bg-white p-6" />
                  ))}
                </div>
              ) : error ? (
                <div className="rounded-3xl border border-terracotta-200 bg-white px-6 py-14 text-center">
                  <AlertTriangle className="mx-auto mb-3 h-9 w-9 text-terracotta-600" />
                  <p className="font-display text-2xl text-slate-900">Không tải được chuyến bay</p>
                  <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">{error}</p>
                  <button
                    type="button"
                    onClick={fetchFlights}
                    className="btn-primary mt-6 inline-flex items-center gap-2"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Thử lại
                  </button>
                </div>
              ) : filteredFlights.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white/60 px-6 py-16 text-center">
                  <Plane className="mx-auto mb-4 h-10 w-10 text-slate-300" />
                  <p className="font-display text-2xl text-slate-900">Không có chuyến bay phù hợp</p>
                  <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                    {flights.length === 0
                      ? 'Chặng bay này hiện chưa có lịch khai thác phù hợp. Hãy thử đổi điểm đi/đến hoặc ngày bay khác.'
                      : 'Hãy bỏ bớt bộ lọc hãng bay hoặc giờ bay.'}
                  </p>
                  {flights.length > 0 && (
                    <button type="button" onClick={handleResetFilters} className="btn-primary mt-6">
                      Đặt lại bộ lọc
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="space-y-4">{pagination.pagedItems.map((flight) => renderFlightRow(flight))}</div>
                  <Pagination
                    page={pagination.page}
                    totalPages={pagination.totalPages}
                    onPageChange={pagination.setPage}
                    scrollTargetRef={resultsRef}
                    className="mt-8"
                  />
                </>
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
          <div className="rise-in flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-cream shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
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

            <div className="flex shrink-0 gap-6 border-b border-slate-200 bg-white px-6 text-sm" role="tablist">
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

            <div className="flex-1 overflow-y-auto p-6 text-sm">
              {detailModal.tab === 'price' && (
                <dl className="space-y-2.5">
                  {detailModal.flight.pricingBreakdown ? (
                    <>
                      <div className="flex justify-between text-slate-600">
                        <dt>Giá gốc theo chặng</dt>
                        <dd className="tabular-nums text-slate-900">
                          {formatPrice(detailModal.flight.pricingBreakdown.baseRoutePrice)}
                        </dd>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <dt>Hệ số hãng bay ({detailModal.flight.airlineCode})</dt>
                        <dd className="tabular-nums text-slate-900">
                          ×{detailModal.flight.pricingBreakdown.airlineFactor}
                        </dd>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <dt>Khung giờ ({detailModal.flight.pricingBreakdown.timeSlotLabel})</dt>
                        <dd className="tabular-nums text-slate-900">
                          ×{detailModal.flight.pricingBreakdown.timeSlotFactor}
                        </dd>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <dt>Thời điểm đặt ({detailModal.flight.pricingBreakdown.advanceLabel})</dt>
                        <dd className="tabular-nums text-slate-900">
                          ×{detailModal.flight.pricingBreakdown.advanceFactor}
                        </dd>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <dt>Hạng vé ({detailModal.flight.cabinClass})</dt>
                        <dd className="tabular-nums text-slate-900">
                          ×{detailModal.flight.pricingBreakdown.cabinFactor}
                        </dd>
                      </div>
                    </>
                  ) : (
                    [
                      ['Giá vé cơ bản (1 người lớn)', 0.75],
                      ['Thuế VAT (8%)', 0.08],
                      ['Phí an ninh & dịch vụ sân bay', 0.12],
                      ['Phụ thu nhiên liệu', 0.05],
                    ].map(([label, ratio]) => (
                      <div key={label} className="flex justify-between text-slate-600">
                        <dt>{label}</dt>
                        <dd className="tabular-nums text-slate-900">{formatPrice(detailModal.flight.price * ratio)}</dd>
                      </div>
                    ))
                  )}
                  <div className="flex items-baseline justify-between border-t border-slate-200 pt-3">
                    <dt className="font-medium text-slate-900">Đơn giá 1 người lớn</dt>
                    <dd className="font-display text-2xl text-slate-900">{formatPrice(detailModal.flight.price)}</dd>
                  </div>
                  {(totalPassengers > 1 || childrenCount > 0 || infantsCount > 0) && (
                    <>
                      {adultsCount > 1 && (
                        <div className="flex justify-between text-slate-600">
                          <dt>Người lớn ({adultsCount} khách)</dt>
                          <dd className="tabular-nums text-slate-900">
                            {formatPrice(detailModal.flight.price * adultsCount)}
                          </dd>
                        </div>
                      )}
                      {childrenCount > 0 && (
                        <div className="flex justify-between text-slate-600">
                          <dt>Trẻ em ({childrenCount} × 75%)</dt>
                          <dd className="tabular-nums text-slate-900">
                            {formatPrice((detailModal.flight.childUnitPrice ?? Math.round(detailModal.flight.price * 0.75)) * childrenCount)}
                          </dd>
                        </div>
                      )}
                      {infantsCount > 0 && (
                        <div className="flex justify-between text-slate-600">
                          <dt>Em bé ({infantsCount} × 10%)</dt>
                          <dd className="tabular-nums text-slate-900">
                            {formatPrice((detailModal.flight.infantUnitPrice ?? Math.round(detailModal.flight.price * 0.1)) * infantsCount)}
                          </dd>
                        </div>
                      )}
                      <div className="flex items-baseline justify-between border-t border-dashed border-slate-200 pt-2.5">
                        <dt className="font-medium text-bamboo-800">Tổng dự kiến ({totalPassengers} khách)</dt>
                        <dd className="font-display text-xl text-bamboo-800">
                          {formatPrice(detailModal.flight.estimatedGroupTotal ?? detailModal.flight.price * totalPassengers)}
                        </dd>
                      </div>
                    </>
                  )}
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
