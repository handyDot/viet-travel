import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bus,
  Check,
  Clock,
  Eye,
  LayoutGrid,
  List,
  Luggage,
  MapPin,
  PlaneTakeoff,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import ComboQuickViewModal from "./ComboQuickViewModal";

const COMBO_TYPES = ["Máy bay + Khách sạn", "Xe + Khách sạn", "Vui chơi"];

const DESTINATIONS = ["Đà Nẵng", "Phú Quốc", "Vũng Tàu", "Nha Trang", "Quy Nhơn", "Đà Lạt", "Sa Pa", "Hạ Long"];

const PRICE_LABELS = {
  under_3m: "Dưới 3 triệu",
  "3m_5m": "3 – 5 triệu",
  above_5m: "Trên 5 triệu",
};

function FilterGroup({ title, children }) {
  return (
    <div className="border-t border-slate-200 py-5 first:border-t-0 first:pt-0">
      <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500" style={{ fontFamily: "inherit" }}>
        {title}
      </h3>
      {children}
    </div>
  );
}

function CheckRow({ checked, onChange, label }) {
  return (
    <label className="group flex cursor-pointer items-center gap-3 py-1 text-sm text-slate-700 hover:text-slate-900">
      <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded border border-slate-400 bg-white transition-colors peer-checked:border-bamboo-800 peer-checked:bg-bamboo-800 peer-focus-visible:ring-2 peer-focus-visible:ring-bamboo-600">
        {checked && <Check className="h-3 w-3 text-cream" strokeWidth={3} />}
      </span>
      <span>{label}</span>
    </label>
  );
}

function Pill({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[13px] transition-colors ${
        active ? "border-bamboo-800 bg-bamboo-800 text-cream" : "border-slate-300 bg-white text-slate-700 hover:border-bamboo-700"
      }`}
    >
      {children}
    </button>
  );
}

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
  const [showMobileFilters, setShowMobileFilters] = useState(false);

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
        if (!res.ok) throw new Error("Không thể tải danh sách combo");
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


  const activeChips = [
    ...selectedComboTypes.map((t) => ({ key: `type-${t}`, label: t, clear: () => toggleComboType(t) })),
    ...selectedStars.map((s) => ({ key: `star-${s}`, label: `${s} sao`, clear: () => toggleStar(s) })),
    ...(selectedDestination && selectedDestination !== "Tất cả"
      ? [{ key: "dest", label: selectedDestination, clear: () => setSelectedDestination("Tất cả") }]
      : []),
    ...(selectedDeparture && selectedDeparture !== "Tất cả"
      ? [{ key: "dep", label: `Từ ${selectedDeparture}`, clear: () => setSelectedDeparture("Tất cả") }]
      : []),
    ...selectedPriceRanges.map((r) => ({ key: `price-${r}`, label: PRICE_LABELS[r], clear: () => togglePriceRange(r) })),
    ...(onlyBuffet ? [{ key: "buffet", label: "Buffet sáng", clear: () => setOnlyBuffet(false) }] : []),
    ...(onlyAirportShuttle ? [{ key: "shuttle", label: "Đưa đón sân bay", clear: () => setOnlyAirportShuttle(false) }] : []),
  ];

  const comboTypeLabel =
    searchParams.comboType === "flight_hotel"
      ? "Vé bay + Khách sạn"
      : searchParams.comboType === "car_hotel"
      ? "Xe + Khách sạn"
      : "Tất cả combo";

  const summary = [
    { label: "Gói", value: comboTypeLabel },
    { label: "Khởi hành", value: searchParams.departure || "Tất cả" },
    {
      label: "Điểm đến",
      value: searchParams.destination && searchParams.destination !== "Tất cả" ? searchParams.destination : "Tất cả",
    },
    { label: "Ngày đi", value: formatHeaderDate(searchParams.departDate) },
  ];

  const isGrid = viewMode === "grid";

  return (
    <div className="min-h-screen bg-cream pb-20 text-slate-800">
      {/* 1. Đầu trang */}
      <div className="border-b border-slate-200">
        <div className="container-page pt-8 pb-8 sm:pt-10">
          <nav className="mb-4 flex items-center gap-2 text-xs text-slate-500" aria-label="Breadcrumb">
            <button type="button" onClick={onBackToHome} className="transition-colors hover:text-bamboo-700">
              Trang chủ
            </button>
            <span className="text-slate-300">/</span>
            <span className="text-slate-800">Combo du lịch</span>
          </nav>
          <p className="eyebrow mb-3">Combo tiết kiệm</p>
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <h1 className="font-display text-4xl leading-[1.05] text-slate-900 sm:text-5xl">
              {loading ? (
                "Đang tìm combo…"
              ) : (
                <>
                  {filteredCombos.length} combo{" "}
                  <em className="italic text-bamboo-700">vé &amp; phòng trọn gói</em>
                </>
              )}
            </h1>
            <p className="max-w-sm text-sm text-slate-500">
              Giá đã gồm vận chuyển khứ hồi và khách sạn, resort 4–5 sao.
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 md:flex-row md:items-center">
            <dl className="grid flex-1 grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4 sm:divide-x sm:divide-slate-200 [&>div]:sm:pl-6 [&>div:first-child]:sm:pl-0">
              {summary.map((item) => (
                <div key={item.label} className="min-w-0">
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">{item.label}</dt>
                  <dd className="mt-1 truncate font-display text-lg text-slate-900">{item.value}</dd>
                </div>
              ))}
            </dl>
            <button
              type="button"
              onClick={onReopenSearch}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-bamboo-800 px-6 py-3 text-sm font-medium text-cream transition-colors hover:bg-bamboo-900"
            >
              <Search className="h-4 w-4" />
              Đổi tìm kiếm
            </button>
          </div>
        </div>
      </div>

      <div className="container-page pt-8">
        {/* 2. Thanh công cụ */}
        <div className="mb-8 flex flex-col-reverse gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-h-[34px] flex-wrap items-center gap-2">
            {activeChips.length === 0 ? (
              <span className="text-sm text-slate-500">Đang hiển thị tất cả combo</span>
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
              Bộ lọc{activeChips.length > 0 ? ` (${activeChips.length})` : ""}
            </button>
            <label className="flex min-w-0 items-center gap-2 text-sm text-slate-500">
              <span className="hidden sm:inline">Sắp xếp</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="min-w-0 max-w-full cursor-pointer rounded-full border border-slate-300 bg-white py-2 pl-4 pr-9 text-sm font-medium text-slate-800 focus:border-bamboo-700 focus:outline-none focus:ring-0"
              >
                <option value="savings_desc">Tiết kiệm nhiều nhất</option>
                <option value="price_asc">Giá thấp đến cao</option>
                <option value="price_desc">Giá cao đến thấp</option>
                <option value="rating_desc">Đánh giá cao nhất</option>
              </select>
            </label>
            <div className="hidden shrink-0 rounded-full border border-slate-300 bg-white p-0.5 sm:flex" role="group" aria-label="Kiểu hiển thị">
              {[
                { mode: "list", Icon: List, label: "Danh sách" },
                { mode: "grid", Icon: LayoutGrid, label: "Lưới" },
              ].map(({ mode, Icon, label }) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  aria-pressed={viewMode === mode}
                  title={`Xem dạng ${label.toLowerCase()}`}
                  className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
                    viewMode === mode ? "bg-slate-900 text-cream" : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid items-start gap-10 lg:grid-cols-12">
          {/* 3. Sidebar bộ lọc */}
          <aside className={`${showMobileFilters ? "block" : "hidden"} lg:block lg:sticky lg:top-32 lg:col-span-4 xl:col-span-3`}>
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

              <FilterGroup title="Loại combo">
                {COMBO_TYPES.map((type) => (
                  <CheckRow
                    key={type}
                    checked={selectedComboTypes.includes(type)}
                    onChange={() => toggleComboType(type)}
                    label={type}
                  />
                ))}
              </FilterGroup>

              <FilterGroup title="Điểm đến">
                <select
                  value={selectedDestination}
                  onChange={(e) => setSelectedDestination(e.target.value)}
                  className="w-full cursor-pointer rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-bamboo-700 focus:outline-none focus:ring-0"
                >
                  <option value="Tất cả">Tất cả điểm đến</option>
                  {DESTINATIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </FilterGroup>

              <FilterGroup title="Hạng khách sạn">
                <div className="flex flex-wrap gap-2">
                  {[5, 4].map((star) => {
                    const active = selectedStars.includes(star);
                    return (
                      <Pill key={star} active={active} onClick={() => toggleStar(star)}>
                        {star}
                        <Star className={`h-3 w-3 ${active ? "fill-cream text-cream" : "fill-brand-gold text-brand-gold"}`} />
                      </Pill>
                    );
                  })}
                </div>
              </FilterGroup>

              <FilterGroup title="Giá trọn gói / khách">
                <div className="flex flex-wrap gap-2">
                  {Object.entries(PRICE_LABELS).map(([id, label]) => (
                    <Pill key={id} active={selectedPriceRanges.includes(id)} onClick={() => togglePriceRange(id)}>
                      {label}
                    </Pill>
                  ))}
                </div>
              </FilterGroup>

              <FilterGroup title="Quyền lợi bao gồm">
                <CheckRow checked={onlyBuffet} onChange={(e) => setOnlyBuffet(e.target.checked)} label="Buffet sáng miễn phí" />
                <CheckRow
                  checked={onlyAirportShuttle}
                  onChange={(e) => setOnlyAirportShuttle(e.target.checked)}
                  label="Xe đưa đón sân bay"
                />
              </FilterGroup>
            </div>
          </aside>

          {/* 4. Danh sách combo */}
          <div className="min-w-0 lg:col-span-8 xl:col-span-9">
            {loading ? (
              <div className="space-y-6">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="flex animate-pulse flex-col gap-6 rounded-3xl border border-slate-200 bg-white p-4 md:flex-row">
                    <div className="h-52 rounded-2xl bg-slate-200 md:w-72" />
                    <div className="flex-1 space-y-3 py-2">
                      <div className="h-3 w-1/4 rounded bg-slate-200" />
                      <div className="h-6 w-2/3 rounded bg-slate-200" />
                      <div className="h-3 w-1/2 rounded bg-slate-100" />
                      <div className="flex items-center justify-between pt-8">
                        <div className="h-7 w-32 rounded bg-slate-200" />
                        <div className="h-10 w-32 rounded-full bg-slate-200" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredCombos.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white/60 px-6 py-16 text-center">
                <Luggage className="mx-auto mb-4 h-10 w-10 text-slate-300" />
                <p className="font-display text-2xl text-slate-900">Chưa có combo phù hợp</p>
                <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                  Hãy thử đổi điểm đến, khoảng giá hoặc đặt lại bộ lọc để xem toàn bộ combo.
                </p>
                <button type="button" onClick={handleResetFilters} className="btn-primary mt-6">
                  Xem toàn bộ combo
                </button>
              </div>
            ) : (
              <div className={isGrid ? "grid gap-6 md:grid-cols-2" : "space-y-6"}>
                {filteredCombos.map((combo) => {
                  const VehicleIcon = combo.vehicle === "Máy bay" ? PlaneTakeoff : Bus;
                  const original = combo.originalPrice || Math.round(combo.price * 1.3);
                  return (
                    <article
                      key={combo.id}
                      className={`group flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white transition-shadow hover:shadow-lg ${
                        isGrid ? "" : "md:flex-row"
                      }`}
                    >
                      <div
                        className={`img-zoom relative shrink-0 overflow-hidden bg-slate-100 ${
                          isGrid ? "aspect-[4/3]" : "aspect-[4/3] md:aspect-auto md:w-72 lg:w-80"
                        }`}
                      >
                        <Link to={`/combos/${combo.id}`} state={{ previewData: combo }} className="block h-full">
                          <img
                            src={combo.image || (combo.images && combo.images[0])}
                            alt={combo.title}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        </Link>
                        {combo.discountPercent > 0 && (
                          <span className="absolute left-3 top-3 rounded-full bg-terracotta-600 px-2.5 py-1 text-xs font-semibold text-cream">
                            −{combo.discountPercent}%
                          </span>
                        )}
                        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-cream/95 px-2.5 py-1 text-xs font-medium text-slate-800 backdrop-blur">
                          <VehicleIcon className="h-3.5 w-3.5 text-bamboo-700" />
                          {combo.vehicle}
                          {combo.airline && <span className="text-slate-500">· {combo.airline}</span>}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuickViewCombo(combo)}
                          className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-brand-ink/70 px-3 py-1 text-xs font-medium text-cream opacity-100 backdrop-blur transition-opacity hover:bg-brand-ink/90 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Xem nhanh
                        </button>
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-6">
                        <p className="eyebrow mb-1.5 !text-[10px]">
                          {combo.comboType || "Combo"}
                          {combo.code && <span className="ml-2 font-mono normal-case tracking-normal text-slate-400">{combo.code}</span>}
                        </p>
                        <Link to={`/combos/${combo.id}`} state={{ previewData: combo }}>
                          <h2 className="font-display text-2xl leading-tight text-slate-900 transition-colors hover:text-bamboo-700">
                            {combo.title}
                          </h2>
                        </Link>

                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
                          {combo.hotel && (
                            <span className="inline-flex items-center gap-1.5">
                              <span className="inline-flex gap-0.5" aria-label={`${combo.hotelStars || 5} sao`}>
                                {Array.from({ length: combo.hotelStars || 5 }).map((_, i) => (
                                  <Star key={i} className="h-3 w-3 fill-brand-gold text-brand-gold" />
                                ))}
                              </span>
                              <span className="text-slate-700">{combo.hotel}</span>
                            </span>
                          )}
                          {combo.departure && (
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 text-terracotta-600" />
                              Từ {combo.departure}
                            </span>
                          )}
                          {combo.duration && (
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="h-3.5 w-3.5" />
                              {combo.duration}
                            </span>
                          )}
                          {combo.rating && (
                            <span className="inline-flex items-center gap-1">
                              <Star className="h-3.5 w-3.5 fill-brand-gold text-brand-gold" />
                              <span className="text-slate-700">{combo.rating}</span>
                              {combo.reviewsCount ? <span>({combo.reviewsCount})</span> : null}
                            </span>
                          )}
                        </div>

                        {combo.inclusions && combo.inclusions.length > 0 && (
                          <ul className="mt-4 flex flex-wrap gap-1.5">
                            {combo.inclusions.slice(0, isGrid ? 2 : 3).map((inc) => (
                              <li
                                key={inc}
                                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-cream px-2.5 py-1 text-xs text-slate-600"
                              >
                                <Check className="h-3 w-3 text-bamboo-700" />
                                {inc}
                              </li>
                            ))}
                          </ul>
                        )}

                        <div className="mt-auto flex flex-wrap items-end justify-between gap-4 border-t border-slate-200 pt-5">
                          <div>
                            <div className="flex items-center gap-2 text-xs">
                              <span className="text-slate-400 line-through">{formatPrice(original)}</span>
                              {combo.savings > 0 && (
                                <span className="font-medium text-terracotta-700">Tiết kiệm {formatPrice(combo.savings)}</span>
                              )}
                            </div>
                            <span className="font-display text-2xl text-slate-900">{formatPrice(combo.price)}</span>
                            <span className="ml-1 text-xs text-slate-500">/ khách</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/combos/${combo.id}`}
                              state={{ previewData: combo }}
                              className="rounded-full px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:text-bamboo-800"
                            >
                              Chi tiết
                            </Link>
                            <button
                              type="button"
                              onClick={() => onBookCombo && onBookCombo(combo)}
                              className="inline-flex items-center gap-2 rounded-full bg-bamboo-800 py-2 pl-5 pr-2 text-sm font-medium text-cream transition-colors hover:bg-bamboo-900"
                            >
                              Đặt combo
                              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-terracotta-600">
                                <ArrowRight className="h-3.5 w-3.5" />
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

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
