import React, { useState, useMemo } from 'react';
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
  const [isItineraryExpanded, setIsItineraryExpanded] = useState(true);
  const [isAirlineFilterExpanded, setIsAirlineFilterExpanded] = useState(true);
  const [isTimeFilterExpanded, setIsTimeFilterExpanded] = useState(true);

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

  return (
    <div className="bg-[#f8fafc] min-h-screen pb-20 font-sans text-slate-800 antialiased" data-purpose="flight-search-results">
      {/* 1. Breadcrumb Bar */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between text-xs text-slate-500">
          <nav className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={onBackToHome}
              className="hover:text-[#005baa] font-medium transition cursor-pointer"
            >
              Du lịch
            </button>
            <span>/</span>
            <button
              type="button"
              onClick={() => setIsEditingSearch(true)}
              className="hover:text-[#005baa] font-medium transition cursor-pointer"
            >
              Vé máy bay
            </button>
            <span>/</span>
            <span className="font-bold text-[#005baa]">
              {activeStep === 1 ? 'TP HCM - Hà Nội' : 'Hà Nội - TP HCM (Chiều về)'}
            </span>
          </nav>

          <button
            type="button"
            onClick={onBackToHome}
            className="flex items-center gap-1 text-slate-500 hover:text-slate-800 transition"
          >
            <i className="fa-solid fa-arrow-left text-xs"></i>
            <span>Về trang chủ</span>
          </button>
        </div>
      </div>

      {/* Optional Search Widget (if user toggles 'Đổi tìm kiếm') */}
      {isEditingSearch && (
        <div className="bg-white border-b border-slate-200 shadow-sm py-4 animate-in slide-in-from-top-4 duration-200">
          <div className="max-w-7xl mx-auto px-4 flex justify-between items-center mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Điều chỉnh tìm kiếm</span>
            <button
              type="button"
              onClick={() => setIsEditingSearch(false)}
              className="text-xs text-slate-500 hover:text-slate-800"
            >
              Đóng ✕
            </button>
          </div>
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

      {/* Main 2-Column Content Layout (Matching Image 2) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* ========================================================
              LEFT COLUMN (Sidebar): Itinerary Summary & Filters
              ======================================================== */}
          <aside className="lg:col-span-3 space-y-4">
            
            {/* Card 1: Tóm tắt hành trình bay (Itinerary Summary) */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200/90 overflow-hidden">
              <div
                onClick={() => setIsItineraryExpanded(!isItineraryExpanded)}
                className="p-4 flex items-center justify-between cursor-pointer hover:bg-slate-50 transition border-b border-slate-100"
              >
                <div className="flex items-center gap-2">
                  <i className="fa-solid fa-plane text-[#005baa] text-sm"></i>
                  <span className="font-bold text-sm text-slate-900">TP HCM → Hà Nội</span>
                </div>
                <i className={`fa-solid fa-chevron-up text-xs text-slate-400 transition-transform ${!isItineraryExpanded ? 'rotate-180' : ''}`}></i>
              </div>

              {isItineraryExpanded && (
                <div className="p-4 space-y-3.5 text-xs">
                  {/* Step 1: Chiều đi */}
                  <div
                    onClick={() => setActiveStep(1)}
                    className={`flex items-start gap-3 p-2.5 rounded-xl cursor-pointer transition ${
                      activeStep === 1
                        ? 'bg-blue-50/70 border border-blue-200'
                        : 'hover:bg-slate-50 opacity-70'
                    }`}
                  >
                    <div className="w-5 h-5 rounded-full bg-[#005baa] text-white font-bold flex items-center justify-center text-[10px] mt-0.5 flex-shrink-0 shadow-xs">
                      1
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 block">CN, 8 tháng 11, 2026</span>
                      <span className="font-bold text-sm text-[#005baa] block">TP HCM → Hà Nội</span>
                      {selectedOutboundFlight && (
                        <span className="text-[11px] text-emerald-600 font-medium block mt-0.5">
                          ✓ Đã chọn: {selectedOutboundFlight.airlineCode} ({selectedOutboundFlight.departureTime})
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Step 2: Chiều về (if roundtrip) */}
                  {currentSearchParams.tripType === 'roundtrip' && (
                    <div
                      onClick={() => {
                        if (selectedOutboundFlight) setActiveStep(2);
                      }}
                      className={`flex items-start gap-3 p-2.5 rounded-xl transition ${
                        activeStep === 2
                          ? 'bg-blue-50/70 border border-blue-200 cursor-pointer'
                          : selectedOutboundFlight
                          ? 'hover:bg-slate-50 cursor-pointer opacity-90'
                          : 'opacity-40 cursor-not-allowed'
                      }`}
                    >
                      <div className="w-5 h-5 rounded-full bg-slate-200 text-slate-600 font-bold flex items-center justify-center text-[10px] mt-0.5 flex-shrink-0">
                        2
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-500 block">Thứ 2, 9 tháng 11, 2026</span>
                        <span className="font-bold text-sm text-slate-700 block">Hà Nội → TP HCM</span>
                        {selectedInboundFlight ? (
                          <span className="text-[11px] text-emerald-600 font-medium block mt-0.5">
                            ✓ Đã chọn: {selectedInboundFlight.airlineCode} ({selectedInboundFlight.departureTime})
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 block mt-0.5">
                            {selectedOutboundFlight ? 'Đang chọn vé chiều về' : 'Chọn vé chiều đi trước'}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Card 2: Bộ lọc (Filter Card) */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200/90 overflow-hidden relative">
              {/* Filter Header */}
              <div className="p-4 flex items-center justify-between border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <i className="fa-solid fa-sliders text-[#005baa] text-sm"></i>
                  <span className="font-bold text-sm text-slate-900">Bộ lọc</span>
                </div>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs text-[#005baa] hover:underline font-semibold cursor-pointer"
                >
                  Đặt lại
                </button>
              </div>

              {/* Accordion 1: Hãng bay */}
              <div className="border-b border-slate-100 p-4">
                <div
                  onClick={() => setIsAirlineFilterExpanded(!isAirlineFilterExpanded)}
                  className="flex items-center justify-between cursor-pointer mb-3"
                >
                  <span className="font-bold text-xs uppercase tracking-wider text-slate-700">Hãng bay</span>
                  <i className={`fa-solid fa-chevron-up text-xs text-slate-400 transition-transform ${!isAirlineFilterExpanded ? 'rotate-180' : ''}`}></i>
                </div>

                {isAirlineFilterExpanded && (
                  <div className="space-y-2.5 text-xs">
                    {[
                      { name: 'VIETRAVEL AIRLINES', logoColor: '#00438b', icon: 'fa-plane' },
                      { name: 'VIETJET AIR', logoColor: '#ed1b24', icon: 'fa-jet-fighter' },
                      { name: 'Sun PhuQuoc Airways', logoColor: '#f58220', icon: 'fa-sun' },
                      { name: 'VIETNAM AIRLINES', logoColor: '#005baa', icon: 'fa-fan' }
                    ].map(airline => {
                      const isChecked = selectedAirlines.includes(airline.name);
                      return (
                        <label
                          key={airline.name}
                          className="flex items-center gap-2.5 cursor-pointer hover:bg-slate-50 p-1.5 rounded-lg transition"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleAirline(airline.name)}
                            className="w-4 h-4 rounded text-[#005baa] focus:ring-[#005baa] border-slate-300"
                          />
                          <div
                            className="w-4 h-4 rounded-full flex items-center justify-center text-white text-[9px]"
                            style={{ backgroundColor: airline.logoColor }}
                          >
                            <i className={`fa-solid ${airline.icon}`}></i>
                          </div>
                          <span className="font-semibold text-slate-800 text-xs">{airline.name}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Accordion 2: Giờ bay */}
              <div className="p-4 border-b border-slate-100">
                <div
                  onClick={() => setIsTimeFilterExpanded(!isTimeFilterExpanded)}
                  className="flex items-center justify-between cursor-pointer mb-3"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-xs uppercase tracking-wider text-slate-700">Giờ bay</span>
                    <span className="w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {selectedTimeSlots.length || 1}
                    </span>
                  </div>
                  <i className={`fa-solid fa-chevron-up text-xs text-slate-400 transition-transform ${!isTimeFilterExpanded ? 'rotate-180' : ''}`}></i>
                </div>

                {isTimeFilterExpanded && (
                  <div className="space-y-2.5 text-xs">
                    {[
                      { id: 'early_morning', label: 'Sáng sớm (00:00 - 06:00)', icon: 'fa-moon' },
                      { id: 'morning', label: 'Buổi sáng (06:00 - 12:00)', icon: 'fa-sun' },
                      { id: 'afternoon', label: 'Buổi chiều (12:00 - 18:00)', icon: 'fa-cloud-sun' },
                      { id: 'night', label: 'Buổi tối (18:00 - 24:00)', icon: 'fa-cloud-moon' }
                    ].map(slot => {
                      const isChecked = selectedTimeSlots.includes(slot.id);
                      return (
                        <label
                          key={slot.id}
                          className="flex items-center gap-2.5 cursor-pointer hover:bg-slate-50 p-1.5 rounded-lg transition"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleTimeSlot(slot.id)}
                            className="w-4 h-4 rounded text-[#005baa] focus:ring-[#005baa] border-slate-300"
                          />
                          <i className={`fa-solid ${slot.icon} text-slate-400 text-xs`}></i>
                          <span className="text-slate-700">{slot.label}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Cute Mascot Avatar illustration in bottom left */}
              <div className="p-3 bg-slate-50/70 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xs shadow-sm">
                  🚀
                </div>
                <div className="text-[11px] text-slate-500 leading-tight">
                  <strong className="text-slate-700">Trợ lý VietVoyage:</strong> Đang hiển thị {filteredFlights.length} chuyến bay giá tốt nhất hôm nay!
                </div>
              </div>
            </div>

          </aside>

          {/* ========================================================
              RIGHT COLUMN: Top Banner + Best Deal + Flight List
              ======================================================== */}
          <main className="lg:col-span-9 space-y-5">
            
            {/* Top Flight Search Header Banner (Matching Image 2 Navy Card) */}
            <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-[#0a2347] via-[#0b2b57] to-[#103b75] text-white p-5 shadow-lg border border-blue-900/40">
              {/* Background Airplane graphic */}
              <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-25 pointer-events-none overflow-hidden flex items-center justify-end pr-4">
                <i className="fa-solid fa-plane text-[130px] rotate-[-15deg] translate-x-6 text-white/40"></i>
              </div>

              {/* Top Row: Route & Info + "Đổi tìm kiếm" button */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-300 text-lg shadow-inner">
                    <i className="fa-solid fa-ticket"></i>
                  </div>
                  <div>
                    <h1 className="text-lg sm:text-xl font-black tracking-tight text-white flex items-center gap-2">
                      <span>{activeStep === 1 ? 'TP HCM (SGN) → Hà Nội (HAN)' : 'Hà Nội (HAN) → TP HCM (SGN)'}</span>
                    </h1>
                    <p className="text-xs text-blue-200/80 font-medium mt-0.5">
                      {formatDateVN(activeStep === 1 ? currentSearchParams.departDate : currentSearchParams.returnDate)} | {totalPassengers} hành khách
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (onReopenSearch) {
                      onReopenSearch();
                    } else {
                      setIsEditingSearch(!isEditingSearch);
                    }
                  }}
                  className="bg-white hover:bg-blue-50 text-[#005baa] font-bold text-xs px-4 py-2 rounded-full shadow-md transition-transform hover:scale-105 flex items-center gap-1.5 cursor-pointer"
                >
                  <i className="fa-solid fa-magnifying-glass text-xs"></i>
                  <span>Đổi tìm kiếm</span>
                </button>
              </div>

              {/* Bottom Row: 3 Comparison & Sorting Cards */}
              <div className="relative z-10 pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* 1. Giá thấp nhất */}
                <div
                  onClick={() => setSortBy('price_asc')}
                  className={`bg-white rounded-xl p-3 text-slate-800 shadow-sm cursor-pointer transition border ${
                    sortBy === 'price_asc' ? 'ring-2 ring-blue-400 border-transparent' : 'border-slate-100 hover:border-blue-200'
                  }`}
                >
                  <span className="block text-[11px] text-slate-500 font-medium">Giá thấp nhất</span>
                  <div className="mt-0.5 flex items-baseline gap-1.5">
                    <span className="text-sm font-black text-red-600">
                      {lowestPriceFlight ? formatPrice(lowestPriceFlight.price) : '1,695,881đ'}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">- 2h 10m</span>
                  </div>
                </div>

                {/* 2. Thời gian bay ngắn nhất */}
                <div
                  onClick={() => setSortBy('duration_asc')}
                  className={`bg-white rounded-xl p-3 text-slate-800 shadow-sm cursor-pointer transition border ${
                    sortBy === 'duration_asc' ? 'ring-2 ring-blue-400 border-transparent' : 'border-slate-100 hover:border-blue-200'
                  }`}
                >
                  <span className="block text-[11px] text-slate-500 font-medium">Thời gian bay ngắn nhất</span>
                  <div className="mt-0.5 flex items-baseline gap-1.5">
                    <span className="text-sm font-black text-red-600">
                      {shortestDurationFlight ? shortestDurationFlight.duration : '2h 5m'}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">- 2,473,681đ</span>
                  </div>
                </div>

                {/* 3. Sắp xếp theo (Dropdown) */}
                <div className="bg-white rounded-xl p-3 text-slate-800 shadow-sm border border-slate-100">
                  <label className="block text-[11px] text-slate-500 font-medium">Sắp xếp theo</label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="w-full bg-transparent border-none p-0 text-xs font-bold text-slate-800 focus:ring-0 cursor-pointer mt-0.5"
                  >
                    <option value="newest">Chuyến bay mới nhất</option>
                    <option value="price_asc">Giá tăng dần</option>
                    <option value="duration_asc">Thời gian bay ngắn nhất</option>
                    <option value="depart_early">Cất cánh sớm nhất</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Section 1 Heading: Chuyến bay tốt nhất theo tìm kiếm của bạn! */}
            <div className="pt-2">
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <span>Chuyến bay tốt nhất theo tìm kiếm của bạn!</span>
              </h2>
            </div>

            {/* Flight Card 1: Best Deal Card (Vietjet Air VJ1140 as shown in Image 2) */}
            {filteredFlights.length > 0 && (
              <div className="bg-white rounded-2xl shadow-sm hover:shadow-md border border-slate-200/90 overflow-hidden transition relative">
                {/* Top Badge: "Giá thấp nhất" */}
                <div className="bg-blue-50 px-4 py-1.5 border-b border-blue-100 flex items-center gap-1.5 text-xs text-[#005baa] font-bold">
                  <i className="fa-solid fa-tag text-xs"></i>
                  <span>Giá thấp nhất</span>
                </div>

                <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Left: Airline Branding & Info Links */}
                  <div className="md:w-1/4">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-red-600 text-white font-black text-xs flex items-center justify-center tracking-tighter shadow-xs">
                        VJ
                      </div>
                      <div>
                        <h3 className="font-extrabold text-sm text-slate-900 leading-tight">VIETJET AIR</h3>
                        <p className="text-[11px] text-slate-500 font-medium">VJ1140 / Phổ thông</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 mt-2">
                      <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 text-[11px] font-semibold px-2 py-0.5 rounded">
                        <i className="fa-solid fa-suitcase text-slate-400"></i> 7kg
                      </span>
                    </div>

                    {/* Links: Giá vé | Lịch trình bay | Hành lý */}
                    <div className="flex items-center gap-2 text-[11px] text-[#005baa] mt-2 font-medium">
                      <button
                        type="button"
                        onClick={() => setDetailModal({ isOpen: true, flight: filteredFlights[0], tab: 'price' })}
                        className="hover:underline cursor-pointer"
                      >
                        Giá vé
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() => setDetailModal({ isOpen: true, flight: filteredFlights[0], tab: 'schedule' })}
                        className="hover:underline cursor-pointer"
                      >
                        Lịch trình bay
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() => setDetailModal({ isOpen: true, flight: filteredFlights[0], tab: 'baggage' })}
                        className="hover:underline cursor-pointer"
                      >
                        Hành lý
                      </button>
                    </div>
                  </div>

                  {/* Center: Flight Route Timeline */}
                  <div className="md:w-2/4 flex items-center justify-between gap-2 px-2">
                    {/* Departure */}
                    <div className="text-center md:text-left">
                      <div className="text-2xl font-black text-slate-900 leading-none">23:55</div>
                      <div className="text-xs font-bold text-slate-400 mt-1 uppercase">SGN</div>
                      <div className="text-[10px] text-slate-400 hidden sm:block">Tân Sơn Nhất</div>
                    </div>

                    {/* Timeline Line */}
                    <div className="flex-1 px-3 flex flex-col items-center">
                      <span className="text-[11px] text-slate-400 font-medium">Bay thẳng</span>
                      <div className="w-full flex items-center gap-1 my-1">
                        <div className="h-[2px] flex-1 border-t-2 border-dotted border-slate-300"></div>
                        <i className="fa-solid fa-plane text-slate-400 text-xs rotate-90"></i>
                        <div className="h-[2px] flex-1 border-t-2 border-dotted border-slate-300"></div>
                      </div>
                      <span className="text-[11px] text-slate-500 font-semibold">2h 10m</span>
                    </div>

                    {/* Arrival */}
                    <div className="text-center md:text-right">
                      <div className="text-[11px] font-bold text-red-500 leading-none mb-0.5">+1 Ngày</div>
                      <div className="text-2xl font-black text-slate-900 leading-none">02:05</div>
                      <div className="text-xs font-bold text-slate-400 mt-1 uppercase">HAN</div>
                      <div className="text-[10px] text-slate-400 hidden sm:block">Nội Bài</div>
                    </div>
                  </div>

                  {/* Right: Price & CTA Button */}
                  <div className="md:w-1/4 flex flex-col md:items-end justify-center pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                    <div className="text-right">
                      <span className="text-xl sm:text-2xl font-black text-red-600">1,695,881đ</span>
                      <span className="text-xs text-slate-500 font-medium block">/ Khách</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectFlight(filteredFlights[0])}
                      className="mt-2 w-full md:w-auto bg-[#002b66] hover:bg-[#001d47] active:scale-95 text-white font-bold text-xs px-7 py-2.5 rounded-full shadow-md transition"
                    >
                      Chọn
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Section 2 Heading: Chọn vé chiều đi */}
            <div className="pt-4">
              <h2 className="text-base font-extrabold text-slate-900">
                {activeStep === 1 ? 'Chọn vé chiều đi' : 'Chọn vé chiều về (Hà Nội → TP HCM)'}
              </h2>
            </div>

            {/* Flight Cards List */}
            <div className="space-y-3">
              {filteredFlights.map((flight) => {
                return (
                  <div
                    key={flight.id}
                    className="bg-white rounded-2xl shadow-sm hover:shadow-md border border-slate-200/90 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition"
                  >
                    {/* Airline & Specs */}
                    <div className="md:w-1/4">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-8 h-8 rounded-lg text-white font-black text-xs flex items-center justify-center tracking-tighter shadow-xs"
                          style={{ backgroundColor: flight.color }}
                        >
                          {flight.airlineCode}
                        </div>
                        <div>
                          <h3 className="font-extrabold text-sm text-slate-900 leading-tight">{flight.airline}</h3>
                          <p className="text-[11px] text-slate-500 font-medium">
                            {flight.flightNumber} / {flight.cabinClass}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 mt-2">
                        <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 text-[11px] font-semibold px-2 py-0.5 rounded">
                          <i className="fa-solid fa-suitcase text-slate-400"></i> {flight.baggage}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-[#005baa] mt-2 font-medium">
                        <button
                          type="button"
                          onClick={() => setDetailModal({ isOpen: true, flight, tab: 'price' })}
                          className="hover:underline cursor-pointer"
                        >
                          Giá vé
                        </button>
                        <span className="text-slate-300">|</span>
                        <button
                          type="button"
                          onClick={() => setDetailModal({ isOpen: true, flight, tab: 'schedule' })}
                          className="hover:underline cursor-pointer"
                        >
                          Lịch trình bay
                        </button>
                        <span className="text-slate-300">|</span>
                        <button
                          type="button"
                          onClick={() => setDetailModal({ isOpen: true, flight, tab: 'baggage' })}
                          className="hover:underline cursor-pointer"
                        >
                          Hành lý
                        </button>
                      </div>
                    </div>

                    {/* Timeline */}
                    <div className="md:w-2/4 flex items-center justify-between gap-2 px-2">
                      <div className="text-center md:text-left">
                        <div className="text-2xl font-black text-slate-900 leading-none">{flight.departureTime}</div>
                        <div className="text-xs font-bold text-slate-400 mt-1 uppercase">
                          {activeStep === 1 ? flight.departureAirport : flight.arrivalAirport}
                        </div>
                      </div>

                      <div className="flex-1 px-3 flex flex-col items-center">
                        <span className="text-[11px] text-slate-400 font-medium">Bay thẳng</span>
                        <div className="w-full flex items-center gap-1 my-1">
                          <div className="h-[2px] flex-1 border-t-2 border-dotted border-slate-300"></div>
                          <i className="fa-solid fa-plane text-slate-400 text-xs rotate-90"></i>
                          <div className="h-[2px] flex-1 border-t-2 border-dotted border-slate-300"></div>
                        </div>
                        <span className="text-[11px] text-slate-500 font-semibold">{flight.duration}</span>
                      </div>

                      <div className="text-center md:text-right">
                        {flight.isNextDay && (
                          <div className="text-[11px] font-bold text-red-500 leading-none mb-0.5">+1 Ngày</div>
                        )}
                        <div className="text-2xl font-black text-slate-900 leading-none">{flight.arrivalTime}</div>
                        <div className="text-xs font-bold text-slate-400 mt-1 uppercase">
                          {activeStep === 1 ? flight.arrivalAirport : flight.departureAirport}
                        </div>
                      </div>
                    </div>

                    {/* Price & Button */}
                    <div className="md:w-1/4 flex flex-col md:items-end justify-center pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                      <div className="text-right">
                        <span className="text-xl sm:text-2xl font-black text-red-600">{formatPrice(flight.price)}</span>
                        <span className="text-xs text-slate-500 font-medium block">/ Khách</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectFlight(flight)}
                        className="mt-2 w-full md:w-auto bg-[#002b66] hover:bg-[#001d47] active:scale-95 text-white font-bold text-xs px-7 py-2.5 rounded-full shadow-md transition cursor-pointer"
                      >
                        Chọn
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

          </main>
        </div>
      </div>

      {/* Floating Support Button (Exact match with Image 2 Bottom Right) */}
      <a
        href="tel:19001808"
        className="fixed bottom-8 right-8 z-40 w-14 h-14 rounded-full bg-[#005baa] hover:bg-blue-700 active:scale-95 text-white flex items-center justify-center shadow-2xl transition-transform hover:scale-110"
        title="Hotline hỗ trợ đặt vé 24/7"
      >
        <i className="fa-solid fa-phone text-xl animate-pulse"></i>
      </a>

      {/* Detail Modal: Giá vé / Lịch trình / Hành lý */}
      {detailModal.isOpen && detailModal.flight && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="font-bold text-base text-slate-900">{detailModal.flight.airline}</span>
                <span className="text-xs bg-slate-100 px-2 py-0.5 rounded font-mono text-slate-600">
                  {detailModal.flight.flightNumber}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDetailModal({ isOpen: false, flight: null, tab: 'price' })}
                className="text-slate-400 hover:text-slate-700 text-lg"
              >
                ✕
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex border-b border-slate-100 my-4 text-xs font-bold">
              <button
                type="button"
                onClick={() => setDetailModal(prev => ({ ...prev, tab: 'price' }))}
                className={`py-2 px-4 border-b-2 ${
                  detailModal.tab === 'price'
                    ? 'border-[#005baa] text-[#005baa]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Chi tiết giá vé
              </button>
              <button
                type="button"
                onClick={() => setDetailModal(prev => ({ ...prev, tab: 'schedule' }))}
                className={`py-2 px-4 border-b-2 ${
                  detailModal.tab === 'schedule'
                    ? 'border-[#005baa] text-[#005baa]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Lịch trình bay
              </button>
              <button
                type="button"
                onClick={() => setDetailModal(prev => ({ ...prev, tab: 'baggage' }))}
                className={`py-2 px-4 border-b-2 ${
                  detailModal.tab === 'baggage'
                    ? 'border-[#005baa] text-[#005baa]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Quy định hành lý
              </button>
            </div>

            {/* Tab 1: Giá vé */}
            {detailModal.tab === 'price' && (
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 text-slate-600">
                  <span>Giá vé cơ bản (1 người lớn)</span>
                  <span className="font-semibold text-slate-800">{formatPrice(detailModal.flight.price * 0.75)}</span>
                </div>
                <div className="flex justify-between py-1 text-slate-600">
                  <span>Thuế VAT (8%)</span>
                  <span className="font-semibold text-slate-800">{formatPrice(detailModal.flight.price * 0.08)}</span>
                </div>
                <div className="flex justify-between py-1 text-slate-600">
                  <span>Phí soi chiếu an ninh & dịch vụ sân bay</span>
                  <span className="font-semibold text-slate-800">{formatPrice(detailModal.flight.price * 0.12)}</span>
                </div>
                <div className="flex justify-between py-1 text-slate-600">
                  <span>Phụ thu nhiên liệu</span>
                  <span className="font-semibold text-slate-800">{formatPrice(detailModal.flight.price * 0.05)}</span>
                </div>
                <div className="flex justify-between pt-3 border-t border-slate-200 text-sm font-black text-red-600">
                  <span>Tổng tiền / Khách:</span>
                  <span>{formatPrice(detailModal.flight.price)}</span>
                </div>
              </div>
            )}

            {/* Tab 2: Lịch trình bay */}
            {detailModal.tab === 'schedule' && (
              <div className="space-y-3 text-xs">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <p className="font-bold text-slate-800 text-sm">Chặng bay: TP HCM (SGN) ➔ Hà Nội (HAN)</p>
                  <p className="text-slate-500 mt-1">Dòng máy bay: <strong>{detailModal.flight.aircraft}</strong></p>
                  <p className="text-slate-500">Thời gian bay dự kiến: <strong>{detailModal.flight.duration}</strong></p>
                </div>
                <div className="space-y-1 text-slate-600">
                  <p>• Khởi hành từ Nhà ga T1 - Sân bay quốc tế Tân Sơn Nhất</p>
                  <p>• Hạ cánh tại Nhà ga T1 - Sân bay quốc tế Nội Bài</p>
                  <p>• Tỷ lệ đúng giờ (OTP): <strong>94.8%</strong></p>
                </div>
              </div>
            )}

            {/* Tab 3: Hành lý */}
            {detailModal.tab === 'baggage' && (
              <div className="space-y-3 text-xs">
                <div className="flex items-start gap-2 bg-blue-50 p-3 rounded-xl border border-blue-100 text-blue-900">
                  <i className="fa-solid fa-suitcase-rolling text-base mt-0.5 text-[#005baa]"></i>
                  <div>
                    <strong className="block font-bold">Hành lý xách tay: {detailModal.flight.baggage}</strong>
                    <span className="text-[11px] text-blue-700">Kích thước tối đa: 56cm x 36cm x 23cm</span>
                  </div>
                </div>
                <div className="space-y-1.5 text-slate-600">
                  <p>• <strong>Hành lý ký gửi:</strong> Có thể mua thêm với ưu đãi 40% khi đặt trước</p>
                  <p>• <strong>Chất lỏng:</strong> Tối đa 100ml mỗi chai đựng trong túi zip trong suốt</p>
                  <p>• Pin dự phòng (Powerbank) bắt buộc để trong hành lý xách tay</p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                const f = detailModal.flight;
                setDetailModal({ isOpen: false, flight: null, tab: 'price' });
                handleSelectFlight(f);
              }}
              className="mt-6 w-full py-2.5 bg-[#002b66] hover:bg-[#001d47] text-white font-bold rounded-xl text-xs shadow-md transition"
            >
              Chọn chuyến bay này
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

