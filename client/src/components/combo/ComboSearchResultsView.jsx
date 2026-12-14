import React, { useState, useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Clock,
  Eye,
  LayoutGrid,
  List,
  Luggage,
  MapPin,
  PlaneTakeoff,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import { Pagination, usePagination } from "../layout";
import ComboQuickViewModal from "./ComboQuickViewModal";

const COMBOS_PER_PAGE = 6;
import ComboSearchWidget from "./ComboSearchWidget";
import {
  fetchComboOptionsWithFallback,
  getOffsetIsoDate,
  normalizeSearchText,
} from "../../utils/catalogSearchUtils";

const DEFAULT_COMBO_TYPES = ["Máy bay + Khách sạn", "Máy bay + Khách sạn + Vui chơi"];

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
  onUpdateSearch,
  onReopenSearch,
}) {
  const [combos, setCombos] = useState([]);
  const [dbDestinations, setDbDestinations] = useState([]);
  const [dbComboTypes, setDbComboTypes] = useState([]);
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
  const [selectedDepartDate, setSelectedDepartDate] = useState(
    searchParams.departDate || ""
  );
  const [selectedComboTypes, setSelectedComboTypes] = useState(
    searchParams.comboType && searchParams.comboType !== "all"
      ? [
          searchParams.comboType === "flight_fun"
            ? "Máy bay + Khách sạn + Vui chơi"
            : "Máy bay + Khách sạn",
        ]
      : []
  );
  const [selectedStars, setSelectedStars] = useState([]); // [5, 4]
  const [selectedPriceRanges, setSelectedPriceRanges] = useState([]); // ['under_3m', '3m_5m', 'above_5m']
  const [onlyBuffet, setOnlyBuffet] = useState(false);
  const [onlyAirportShuttle, setOnlyAirportShuttle] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  useEffect(() => {
    let isMounted = true;
    fetchComboOptionsWithFallback().then((json) => {
      if (!isMounted || !json?.success) return;
      if (Array.isArray(json.destinations)) {
        setDbDestinations(json.destinations.map((d) => d.name).filter(Boolean));
      }
      if (Array.isArray(json.comboTypes)) {
        setDbComboTypes(json.comboTypes);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const destinationOptions = useMemo(() => {
    const set = new Set(dbDestinations);
    combos.forEach((c) => {
      const dest = (c.destination || c.location || "").trim();
      if (dest) set.add(dest);
    });
    if (selectedDestination && selectedDestination !== "Tất cả") {
      set.add(selectedDestination);
    }
    return Array.from(set);
  }, [dbDestinations, combos, selectedDestination]);

  const comboTypeOptions = useMemo(() => {
    const set = new Set(dbComboTypes);
    combos.forEach((c) => {
      if (c.comboType) set.add(c.comboType);
    });
    const list = Array.from(set);
    return list.length > 0 ? list : DEFAULT_COMBO_TYPES;
  }, [dbComboTypes, combos]);

  useEffect(() => {
    setSelectedDestination(
      searchParams.destination && searchParams.destination !== "Tất cả"
        ? searchParams.destination
        : "Tất cả",
    );
    setSelectedDeparture(searchParams.departure || "Tất cả");
    setSelectedDepartDate(searchParams.departDate || "");
  }, [searchParams]);

  // Fetch dữ liệu từ Catalog Service API
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    const query = new URLSearchParams();
    if (selectedDeparture && selectedDeparture !== "Tất cả") {
      query.append("departure", selectedDeparture);
    }
    if (selectedDestination && selectedDestination !== "Tất cả") {
      query.append("destination", selectedDestination);
    }
    if (selectedDepartDate) {
      query.append("departDate", selectedDepartDate);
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
        if (!isMounted) return;
        if (json.success && Array.isArray(json.data)) {
          setCombos(json.data);
        } else {
          setCombos([]);
        }
      })
      .catch(() => {
        if (isMounted) setCombos([]);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedDeparture, selectedDestination, selectedDepartDate, sortBy]);

  const formatPrice = (val) => {
    return new Intl.NumberFormat("vi-VN").format(val) + "₫";
  };

  const formatHeaderDate = (isoStr) => {
    const fallback = getOffsetIsoDate(7);
    const parts = String(isoStr || fallback).split("-");
    if (parts.length === 3) {
      return `${parts[2]} thg ${parts[1]}, ${parts[0]}`;
    }
    return isoStr || fallback;
  };

  // Lọc danh sách combo theo sidebar
  const filteredCombos = useMemo(() => {
    return combos.filter((c) => {
      // 1. Lọc điểm đến
      if (selectedDestination && selectedDestination !== "Tất cả") {
        const dest = normalizeSearchText(selectedDestination);
        const match =
          (c.destination && normalizeSearchText(c.destination).includes(dest)) ||
          (c.location && normalizeSearchText(c.location).includes(dest)) ||
          (c.title && normalizeSearchText(c.title).includes(dest));
        if (!match) return false;
      }

      // 2. Lọc điểm khởi hành
      if (selectedDeparture && selectedDeparture !== "Tất cả") {
        if (
          !c.departure ||
          !normalizeSearchText(c.departure).includes(
            normalizeSearchText(selectedDeparture),
          )
        ) {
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

  const syncSearchUrl = (overrides = {}) => {
    if (!onUpdateSearch) return;
    const nextDep =
      overrides.departure !== undefined ? overrides.departure : selectedDeparture;
    const nextDest =
      overrides.destination !== undefined
        ? overrides.destination
        : selectedDestination;
    const nextDate =
      overrides.departDate !== undefined
        ? overrides.departDate
        : selectedDepartDate;
    onUpdateSearch({
      comboType: searchParams.comboType || "all",
      departure: nextDep || "Tất cả",
      destination: nextDest || "Tất cả",
      departDate: nextDate || "",
    });
  };

  const handleResetFilters = () => {
    setSelectedDestination("Tất cả");
    setSelectedDeparture("Tất cả");
    setSelectedDepartDate("");
    setSelectedComboTypes([]);
    setSelectedStars([]);
    setSelectedPriceRanges([]);
    setOnlyBuffet(false);
    setOnlyAirportShuttle(false);
    if (onUpdateSearch) {
      onUpdateSearch({
        comboType: "all",
        departure: "Tất cả",
        destination: "Tất cả",
        departDate: "",
      });
    }
  };

  const handleInlineSearch = (nextParams) => {
    setSelectedDeparture(nextParams.departure || "Tất cả");
    setSelectedDestination(nextParams.destination || "Tất cả");
    setSelectedDepartDate(nextParams.departDate || "");
    if (onUpdateSearch) {
      onUpdateSearch(nextParams);
    } else if (onReopenSearch) {
      onReopenSearch();
    }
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
      ? [{
          key: "dest",
          label: `Đến: ${selectedDestination}`,
          clear: () => {
            setSelectedDestination("Tất cả");
            syncSearchUrl({ destination: "Tất cả" });
          },
        }]
      : []),
    ...(selectedDeparture && selectedDeparture !== "Tất cả"
      ? [{
          key: "dep",
          label: `Từ: ${selectedDeparture}`,
          clear: () => {
            setSelectedDeparture("Tất cả");
            syncSearchUrl({ departure: "Tất cả" });
          },
        }]
      : []),
    ...(selectedDepartDate
      ? [{
          key: "date",
          label: `Ngày ${formatHeaderDate(selectedDepartDate)}`,
          clear: () => {
            setSelectedDepartDate("");
            syncSearchUrl({ departDate: "" });
          },
        }]
      : []),
    ...selectedPriceRanges.map((r) => ({ key: `price-${r}`, label: PRICE_LABELS[r], clear: () => togglePriceRange(r) })),
    ...(onlyBuffet ? [{ key: "buffet", label: "Buffet sáng", clear: () => setOnlyBuffet(false) }] : []),
    ...(onlyAirportShuttle ? [{ key: "shuttle", label: "Đưa đón sân bay", clear: () => setOnlyAirportShuttle(false) }] : []),
  ];

  const resultsRef = useRef(null);
  const pagination = usePagination(filteredCombos, COMBOS_PER_PAGE, [
    searchParams,
    selectedDestination,
    selectedDeparture,
    selectedDepartDate,
    selectedComboTypes,
    selectedStars,
    selectedPriceRanges,
    onlyBuffet,
    onlyAirportShuttle,
    sortBy,
  ]);

  const isGrid = viewMode === "grid";

  return (
    <div className="min-h-screen bg-cream pb-20 text-slate-800">
      {/* 1. Đầu trang + thanh tìm kiếm đồng bộ phong cách Tour */}
      <div className="border-b border-slate-200">
        <div className="container-page pt-8 pb-8 sm:pt-10">
          <p className="eyebrow mb-3">Combo tiết kiệm</p>
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <h1 className="font-display text-4xl leading-[1.05] text-slate-900 sm:text-5xl">
              {loading ? (
                "Đang tìm combo…"
              ) : (
                <>
                  {filteredCombos.length} combo{" "}
                  <em className="italic text-bamboo-700">
                    {selectedDestination && selectedDestination !== "Tất cả"
                      ? `tới ${selectedDestination}`
                      : "vé & phòng trọn gói"}
                  </em>
                </>
              )}
            </h1>
            {!loading && (
              <p className="text-sm text-slate-500">
                Vé khứ hồi &amp; khách sạn 4–5 sao
              </p>
            )}
          </div>

          <div className="relative z-30 mt-8">
            <ComboSearchWidget
              initialValues={{
                comboType: searchParams.comboType || "all",
                departure: selectedDeparture || "Tất cả",
                destination: selectedDestination || "Tất cả",
                departDate: selectedDepartDate || "",
              }}
              onSearch={handleInlineSearch}
              standaloneHero={false}
            />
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
          <aside className={`${showMobileFilters ? "block" : "hidden"} lg:block lg:sticky lg:top-32 lg:col-span-4 lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto xl:col-span-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}>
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
                {comboTypeOptions.map((type) => (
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
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedDestination(val);
                    syncSearchUrl({ destination: val });
                  }}
                  className="w-full cursor-pointer rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-bamboo-700 focus:outline-none focus:ring-0"
                >
                  <option value="Tất cả">Tất cả điểm đến</option>
                  {destinationOptions.map((d) => (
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
          <div ref={resultsRef} className="min-w-0 lg:col-span-8 xl:col-span-9 scroll-mt-24">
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
              <>
                <div className={isGrid ? "grid gap-6 md:grid-cols-2" : "space-y-6"}>
                  {pagination.pagedItems.map((combo) => {
                  const original = combo.originalPrice || Math.round(combo.price * 1.3);
                  const detailUrl = searchParams.departDate
                    ? `/combos/${combo.id}?departDate=${encodeURIComponent(searchParams.departDate)}`
                    : `/combos/${combo.id}`;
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
                        <Link to={detailUrl} state={{ previewData: combo }} className="block h-full">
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
                          <PlaneTakeoff className="h-3.5 w-3.5 text-bamboo-700" />
                          {combo.vehicle || "Máy bay"}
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
                        <Link to={detailUrl} state={{ previewData: combo }}>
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
                              to={detailUrl}
                              state={{ previewData: combo }}
                              className="rounded-full px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:text-bamboo-800"
                            >
                              Chi tiết
                            </Link>
                            <button
                              type="button"
                              onClick={() =>
                                onBookCombo &&
                                onBookCombo({
                                  ...combo,
                                  selectedDepartureDate: searchParams.departDate,
                                })
                              }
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
                <Pagination
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  onPageChange={pagination.setPage}
                  scrollTargetRef={resultsRef}
                  className="mt-10"
                />
              </>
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
            onBookCombo &&
              onBookCombo({
                ...c,
                selectedDepartureDate: searchParams.departDate,
              });
          }}
        />
      )}
    </div>
  );
}
