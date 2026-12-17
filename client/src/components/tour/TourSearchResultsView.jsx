import React, { useState, useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUp,
  Bus,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Eye,
  LayoutGrid,
  List,
  MapPin,
  Plane,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import TourQuickViewModal from "./TourQuickViewModal";
import TourSearchWidget from "./TourSearchWidget";
import DepartureDateStrip from "./DepartureDateStrip";
import { Pagination, usePagination } from "../layout";
import { fetchTourOptionsWithFallback, normalizeViText, matchesTourDestination } from "../../utils/tourSearchUtils";

const TOURS_PER_PAGE = 6;

function FilterGroup({ title, children, action }) {
  return (
  <div className="border-t border-slate-200 py-5 first:border-t-0 first:pt-0">
    <div className="mb-3 flex items-center justify-between">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500" style={{ fontFamily: "inherit" }}>
        {title}
      </h3>
      {action}
    </div>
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


export default function TourSearchResultsView({
  searchParams = {},
  onBackToHome,
  onBookTour,
  onUpdateSearch,
  onReopenSearch,
}) {
  // Tour list & options state từ Catalog Service Backend
  const [tours, setTours] = useState([]);
  const [dbDestinations, setDbDestinations] = useState([]);
  const [dbDepartures, setDbDepartures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("list"); // 'list' | 'grid'
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [sortBy, setSortBy] = useState("date_asc"); // 'date_asc' | 'price_asc' | 'price_desc' | 'rating_desc'

  // Modal xem nhanh
  const [quickViewTour, setQuickViewTour] = useState(null);

  // Bộ lọc đồng bộ với searchParams
  const [selectedCalendarDay, setSelectedCalendarDay] = useState(null);
  const [selectedDepartDate, setSelectedDepartDate] = useState(
    searchParams.departDate || "",
  );
  const [selectedDestination, setSelectedDestination] = useState(
    searchParams.destination && searchParams.destination !== "Tất cả"
      ? searchParams.destination
      : "Tất cả điểm đến",
  );
  const [selectedDeparture, setSelectedDeparture] = useState(
    searchParams.departure || "Tất cả",
  );
  const [calendarMonth, setCalendarMonth] = useState(() => {
    if (searchParams.departDate && /^\d{4}-\d{2}/.test(searchParams.departDate)) {
      return searchParams.departDate.slice(0, 7);
    }
    return new Date().toISOString().slice(0, 7);
  });
  const [selectedTiers, setSelectedTiers] = useState([]);
  const [selectedTransports, setSelectedTransports] = useState([]);
  const [selectedPriceRanges, setSelectedPriceRanges] = useState([]);
  const [onlyFlashSale, setOnlyFlashSale] = useState(
    Boolean(searchParams.isFlashSale),
  );

  // Đồng bộ khi searchParams thay đổi từ TourSearchWidget / URL
  useEffect(() => {
    setSelectedDestination(
      searchParams.destination && searchParams.destination !== "Tất cả"
        ? searchParams.destination
        : "Tất cả điểm đến",
    );
    setSelectedDeparture(searchParams.departure || "Tất cả");
    setSelectedDepartDate(searchParams.departDate || "");
    setOnlyFlashSale(Boolean(searchParams.isFlashSale));
    setSelectedCalendarDay(null);
    if (searchParams.departDate && /^\d{4}-\d{2}/.test(searchParams.departDate)) {
      setCalendarMonth(searchParams.departDate.slice(0, 7));
    }
  }, [searchParams]);

  // Lấy danh sách điểm khởi hành, điểm đến & lịch trình thật từ DB
  useEffect(() => {
    let isMounted = true;
    fetchTourOptionsWithFallback()
      .then((json) => {
        if (!isMounted || !json?.success) return;
        if (Array.isArray(json.destinations)) {
          setDbDestinations(json.destinations);
        }
        if (Array.isArray(json.departures)) {
          setDbDepartures(json.departures.map((d) => d.name).filter(Boolean));
        }
        if (!searchParams.departDate && Array.isArray(json.departureDates) && json.departureDates.length > 0) {
          const curMonth = new Date().toISOString().slice(0, 7);
          const hasCurrentMonth = json.departureDates.some((d) => d.startsWith(curMonth));
          if (!hasCurrentMonth) {
            const nextAvail = json.departureDates.find((d) => d.slice(0, 7) >= curMonth) || json.departureDates[0];
            if (nextAvail && /^\d{4}-\d{2}/.test(nextAvail)) {
              setCalendarMonth(nextAvail.slice(0, 7));
            }
          }
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [searchParams.departDate]);

  // Lấy dữ liệu tour thật từ Catalog Service Backend theo bộ lọc hiện tại
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    const query = new URLSearchParams();
    if (selectedDeparture && selectedDeparture !== "Tất cả") {
      query.append("departure", selectedDeparture);
    }
    if (
      selectedDestination &&
      selectedDestination !== "Tất cả" &&
      selectedDestination !== "Tất cả điểm đến"
    ) {
      query.append("destination", selectedDestination);
    }
    if (selectedDepartDate) {
      query.append("departDate", selectedDepartDate);
    }
    if (onlyFlashSale) {
      query.append("isFlashSale", "true");
    }
    if (sortBy) {
      query.append("sortBy", sortBy);
    }

    fetch(`/api/v1/catalog/tours?${query.toString()}`)
      .then((res) => {
        if (!res.ok) throw new Error("Không thể tải danh sách tour");
        return res.json();
      })
      .then((json) => {
        if (!isMounted) return;
        if (json.success && Array.isArray(json.data)) {
          setTours(json.data);
        } else {
          setTours([]);
        }
      })
      .catch(() => {
        if (isMounted) setTours([]);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedDeparture, selectedDestination, selectedDepartDate, onlyFlashSale, sortBy]);

  // Danh sách điểm đến hiển thị trong bộ lọc
  const destinationOptions = useMemo(() => {
    const set = new Set(["Tất cả điểm đến"]);
    dbDestinations.forEach((d) => {
      if (d?.name) set.add(d.name);
    });
    tours.forEach((t) => {
      if (t?.location) set.add(t.location);
      else if (t?.destination) set.add(t.destination);
    });
    if (
      selectedDestination &&
      selectedDestination !== "Tất cả" &&
      selectedDestination !== "Tất cả điểm đến"
    ) {
      set.add(selectedDestination);
    }
    return Array.from(set);
  }, [dbDestinations, tours, selectedDestination]);

  // Danh sách điểm khởi hành hiển thị trong bộ lọc
  const departureOptions = useMemo(() => {
    const set = new Set(["Tất cả", ...dbDepartures]);
    tours.forEach((t) => {
      if (t?.departure) set.add(t.departure);
    });
    if (selectedDeparture && selectedDeparture !== "Tất cả") {
      set.add(selectedDeparture);
    }
    return Array.from(set);
  }, [dbDepartures, tours, selectedDeparture]);

  // Format tiền tệ VNĐ
  const formatPrice = (val) => {
    return new Intl.NumberFormat("vi-VN").format(val) + "₫";
  };

  // Format hiển thị ngày: "08 thg 11, 2026" hoặc "Tất cả ngày"
  const formatHeaderDate = (isoStr) => {
    if (!isoStr) return "Tất cả ngày";
    const parts = isoStr.split("-");
    if (parts.length === 3) {
      return `${parts[2]} thg ${parts[1]}, ${parts[0]}`;
    }
    return isoStr;
  };

  // Đếm số tour thực tế theo từng ngày YYYY-MM-DD từ CSDL
  const calendarTourCounts = useMemo(() => {
    const counts = {};
    tours.forEach((t) => {
      if (Array.isArray(t.departureDates)) {
        t.departureDates.forEach((d) => {
          counts[d] = (counts[d] || 0) + 1;
        });
      }
    });
    return counts;
  }, [tours]);

  // Cấu trúc lưới ngày theo tháng cho Interactive Calendar
  const calendarGrid = useMemo(() => {
    const [yStr, mStr] = calendarMonth.split("-");
    const year = Number(yStr) || 2026;
    const month = Number(mStr) || 11;
    const daysInMonth = new Date(year, month, 0).getDate();
    // Thứ 2 = 0 ... Chủ nhật = 6
    const firstWeekday = (new Date(year, month - 1, 1).getDay() + 6) % 7;
    const days = Array.from({ length: daysInMonth }, (_, i) => {
      const dayNum = i + 1;
      const iso = `${year}-${String(month).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
      const isSunday = new Date(year, month - 1, dayNum).getDay() === 0;
      return { dayNum, iso, isSunday, count: calendarTourCounts[iso] || 0 };
    });
    return { year, month, firstWeekday, days };
  }, [calendarMonth, calendarTourCounts]);

  const shiftCalendarMonth = (delta) => {
    const [yStr, mStr] = calendarMonth.split("-");
    const d = new Date(Number(yStr) || 2026, (Number(mStr) || 11) - 1 + delta, 1);
    setCalendarMonth(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
    );
  };

  // Bộ lọc bổ sung phía client (lịch ngày cụ thể, tier, transport, price)
  const filteredTours = useMemo(() => {
    return tours.filter((t) => {
      // 1. Lọc theo điểm đến (khớp linh hoạt theo địa danh giống backend)
      if (
        selectedDestination &&
        selectedDestination !== "Tất cả điểm đến" &&
        selectedDestination !== "Tất cả"
      ) {
        if (!matchesTourDestination(t, selectedDestination)) return false;
      }

      // 2. Lọc theo điểm khởi hành
      if (selectedDeparture && selectedDeparture !== "Tất cả") {
        const depKey = normalizeViText(selectedDeparture);
        if (!t.departure || !normalizeViText(t.departure).includes(depKey)) {
          return false;
        }
      }

      // 3. Lọc theo ngày cụ thể khi bấm trên lịch sidebar
      if (selectedCalendarDay) {
        if (!t.departureDates || !Array.isArray(t.departureDates)) return false;
        const hasDate = t.departureDates.some(
          (d) => d === selectedCalendarDay || d.endsWith(`-${selectedCalendarDay}`),
        );
        if (!hasDate) return false;
      }

      // 4. Lọc Dòng tour (tier)
      if (selectedTiers.length > 0) {
        if (!t.tier || !selectedTiers.includes(t.tier)) return false;
      }

      // 5. Lọc Phương tiện (khớp chuỗi con giống backend, vd: "Xe" khớp cả "Xe & Du thuyền")
      if (selectedTransports.length > 0) {
        const trNorm = normalizeViText(t.transport || "");
        const matchTransport = selectedTransports.some((sel) =>
          trNorm.includes(normalizeViText(sel)),
        );
        if (!matchTransport) return false;
      }

      // 6. Lọc Mức giá
      if (selectedPriceRanges.length > 0) {
        const p = t.price || 0;
        const matchesPrice = selectedPriceRanges.some((range) => {
          if (range === "under_5m") return p < 5000000;
          if (range === "5m_10m") return p >= 5000000 && p <= 10000000;
          if (range === "above_10m") return p > 10000000;
          return true;
        });
        if (!matchesPrice) return false;
      }

      // 7. Lọc Ưu đãi giờ chót (Flash Sale)
      if (onlyFlashSale && !t.isFlashSale) {
        return false;
      }

      return true;
    });
  }, [
    tours,
    selectedDestination,
    selectedDeparture,
    selectedCalendarDay,
    selectedTiers,
    selectedTransports,
    selectedPriceRanges,
    onlyFlashSale,
  ]);

  const syncSearchUrl = (overrides = {}) => {
    if (!onUpdateSearch) return;
    const nextDep =
      overrides.departure !== undefined ? overrides.departure : selectedDeparture;
    const nextDestRaw =
      overrides.destination !== undefined
        ? overrides.destination
        : selectedDestination;
    const nextDate =
      overrides.departDate !== undefined
        ? overrides.departDate
        : selectedDepartDate;
    const nextFlash =
      overrides.isFlashSale !== undefined
        ? Boolean(overrides.isFlashSale)
        : onlyFlashSale;
    onUpdateSearch({
      tripType: "domestic",
      departure: nextDep || "Tất cả",
      destination:
        nextDestRaw && nextDestRaw !== "Tất cả điểm đến" ? nextDestRaw : "Tất cả",
      departDate: nextDate || "",
      isFlashSale: nextFlash,
    });
  };

  // Reset toàn bộ bộ lọc (cả ngày đi & bộ lọc server)
  const handleResetFilters = () => {
    setSelectedCalendarDay(null);
    setSelectedDepartDate("");
    setSelectedDestination("Tất cả điểm đến");
    setSelectedDeparture("Tất cả");
    setSelectedTiers([]);
    setSelectedTransports([]);
    setSelectedPriceRanges([]);
    setOnlyFlashSale(false);
    if (onUpdateSearch) {
      onUpdateSearch({
        tripType: "domestic",
        departure: "Tất cả",
        destination: "Tất cả",
        departDate: "",
        isFlashSale: false,
      });
    }
  };

  // Cập nhật tìm kiếm ngay tại thanh trên cùng mà không rời khỏi /tours/search
  const handleInlineSearch = (nextParams) => {
    setSelectedDeparture(nextParams.departure || "Tất cả");
    setSelectedDestination(
      nextParams.destination && nextParams.destination !== "Tất cả"
        ? nextParams.destination
        : "Tất cả điểm đến",
    );
    setSelectedDepartDate(nextParams.departDate || "");
    setSelectedCalendarDay(null);
    if (nextParams.departDate && /^\d{4}-\d{2}/.test(nextParams.departDate)) {
      setCalendarMonth(nextParams.departDate.slice(0, 7));
    }
    if (onUpdateSearch) {
      onUpdateSearch({ ...nextParams, isFlashSale: onlyFlashSale });
    } else if (onReopenSearch) {
      onReopenSearch();
    }
  };

  const toggleTier = (tier) => {
    setSelectedTiers((prev) =>
      prev.includes(tier) ? prev.filter((t) => t !== tier) : [...prev, tier]
    );
  };

  const toggleTransport = (tr) => {
    setSelectedTransports((prev) =>
      prev.includes(tr) ? prev.filter((t) => t !== tr) : [...prev, tr]
    );
  };

  const togglePriceRange = (range) => {
    setSelectedPriceRanges((prev) =>
      prev.includes(range) ? prev.filter((r) => r !== range) : [...prev, range]
    );
  };

  // Cuộn lên đầu trang mượt mà
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const PRICE_LABELS = {
    under_5m: "Dưới 5 triệu",
    "5m_10m": "5 – 10 triệu",
    above_10m: "Trên 10 triệu",
  };

  const activeChips = [
    selectedDestination &&
      selectedDestination !== "Tất cả điểm đến" &&
      selectedDestination !== "Tất cả" && {
        key: "dest",
        label: `Đến: ${selectedDestination}`,
        clear: () => {
          setSelectedDestination("Tất cả điểm đến");
          syncSearchUrl({ destination: "Tất cả" });
        },
      },
    selectedDeparture &&
      selectedDeparture !== "Tất cả" && {
        key: "dep",
        label: `Từ: ${selectedDeparture}`,
        clear: () => {
          setSelectedDeparture("Tất cả");
          syncSearchUrl({ departure: "Tất cả" });
        },
      },
    selectedDepartDate && {
      key: "date",
      label: `Từ ngày ${formatHeaderDate(selectedDepartDate)}`,
      clear: () => {
        setSelectedDepartDate("");
        syncSearchUrl({ departDate: "" });
      },
    },
    selectedCalendarDay && {
      key: "day",
      label: `Ngày ${formatHeaderDate(selectedCalendarDay)}`,
      clear: () => setSelectedCalendarDay(null),
    },
    ...selectedTiers.map((t) => ({ key: `tier-${t}`, label: t, clear: () => toggleTier(t) })),
    ...selectedTransports.map((t) => ({ key: `tr-${t}`, label: t, clear: () => toggleTransport(t) })),
    ...selectedPriceRanges.map((r) => ({
      key: `p-${r}`,
      label: PRICE_LABELS[r] || r,
      clear: () => togglePriceRange(r),
    })),
    onlyFlashSale && {
      key: "flash-sale",
      label: "Ưu đãi giờ chót",
      clear: () => {
        setOnlyFlashSale(false);
        syncSearchUrl({ isFlashSale: false });
      },
    },
  ].filter(Boolean);

  const departureCount = filteredTours.reduce(
    (acc, t) =>
      acc + (Array.isArray(t.departureDates) && t.departureDates.length > 0 ? t.departureDates.length : 1),
    0,
  );

  const resultsRef = useRef(null);
  const pagination = usePagination(filteredTours, TOURS_PER_PAGE, [
    searchParams,
    selectedCalendarDay,
    selectedDepartDate,
    selectedDestination,
    selectedDeparture,
    selectedTiers,
    selectedTransports,
    selectedPriceRanges,
    onlyFlashSale,
    sortBy,
  ]);

  return (
    <div className="min-h-screen bg-cream pb-20 text-slate-800">
      {/* 1. Đầu trang + thanh tìm kiếm */}
      <div className="border-b border-slate-200">
        <div className="container-page pt-8 pb-8 sm:pt-10">
          <p className="eyebrow mb-3">{onlyFlashSale ? "Ưu đãi giờ chót" : "Tour trọn gói"}</p>
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <h1 className="font-display text-4xl leading-[1.05] text-slate-900 sm:text-5xl">
              {loading ? (
                "Đang tìm hành trình…"
              ) : (
                <>
                  {filteredTours.length} hành trình{" "}
                  <em className="italic text-bamboo-700">
                    {selectedDestination && selectedDestination !== "Tất cả điểm đến" && selectedDestination !== "Tất cả"
                      ? `tới ${selectedDestination}`
                      : "đang chờ bạn"}
                  </em>
                </>
              )}
            </h1>
            {!loading && (
              <p className="text-sm text-slate-500">
                {departureCount} lịch khởi hành phù hợp
              </p>
            )}
          </div>

          <div className="relative z-30 mt-8">
            <TourSearchWidget
              initialValues={{
                departure: selectedDeparture || "Tất cả",
                destination:
                  selectedDestination && selectedDestination !== "Tất cả điểm đến" ? selectedDestination : "Tất cả",
                departDate: selectedDepartDate || "",
              }}
              onSearch={handleInlineSearch}
              standaloneHero={false}
            />
          </div>
        </div>
      </div>

      <div className="container-page pt-8">
        {/* 2. Thanh công cụ: bộ lọc đang áp dụng + sắp xếp + kiểu xem */}
        <div className="mb-8 flex flex-col-reverse gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-h-[34px] flex-wrap items-center gap-2">
            {activeChips.length === 0 ? (
              <span className="text-sm text-slate-500">
                {onlyFlashSale ? "Đang hiển thị tất cả ưu đãi giờ chót" : "Đang hiển thị tất cả tour"}
              </span>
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
                <option value="date_asc">Ngày khởi hành gần nhất</option>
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

              <FilterGroup
                title="Ngày khởi hành"
                action={
                  (selectedCalendarDay || selectedDepartDate) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCalendarDay(null);
                        setSelectedDepartDate("");
                        syncSearchUrl({ departDate: "" });
                      }}
                      className="text-[11px] font-medium text-bamboo-700 hover:underline"
                    >
                      Mọi ngày
                    </button>
                  )
                }
              >
                <div className="mb-3 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => shiftCalendarMonth(-1)}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
                    aria-label="Tháng trước"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="font-display text-base text-slate-900">
                    Tháng {calendarGrid.month}, {calendarGrid.year}
                  </span>
                  <button
                    type="button"
                    onClick={() => shiftCalendarMonth(1)}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
                    aria-label="Tháng sau"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-medium uppercase text-slate-400">
                  {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => (
                    <span key={d} className="py-1">
                      {d}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-y-1 text-center text-[13px]">
                  {Array.from({ length: calendarGrid.firstWeekday }).map((_, idx) => (
                    <span key={`empty-${idx}`} />
                  ))}
                  {calendarGrid.days.map((d) => {
                    const isSelected = selectedCalendarDay === d.iso;
                    if (d.count === 0) {
                      return (
                        <span key={d.iso} className="flex h-9 items-center justify-center text-slate-300">
                          {d.dayNum}
                        </span>
                      );
                    }
                    return (
                      <button
                        key={d.iso}
                        type="button"
                        onClick={() => setSelectedCalendarDay(isSelected ? null : d.iso)}
                        title={`${d.count} tour khởi hành`}
                        aria-pressed={isSelected}
                        className={`relative mx-auto flex h-9 w-9 flex-col items-center justify-center rounded-full font-semibold transition-colors ${
                          isSelected ? "bg-bamboo-800 text-cream" : "text-slate-900 hover:bg-bamboo-50"
                        }`}
                      >
                        {d.dayNum}
                        <span
                          className={`absolute bottom-1 h-1 w-1 rounded-full ${
                            isSelected ? "bg-terracotta-300" : "bg-terracotta-600"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
                  <span className="h-1 w-1 rounded-full bg-terracotta-600" /> Ngày có tour khởi hành
                </p>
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
                  {destinationOptions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </FilterGroup>

              <FilterGroup title="Khởi hành từ">
                <div className="flex flex-wrap gap-1.5">
                  {departureOptions.map((dep) => {
                    const active = selectedDeparture === dep;
                    return (
                      <button
                        key={dep}
                        type="button"
                        onClick={() => {
                          setSelectedDeparture(dep);
                          syncSearchUrl({ departure: dep });
                        }}
                        aria-pressed={active}
                        className={`rounded-full border px-3 py-1 text-[13px] transition-colors ${
                          active
                            ? "border-bamboo-800 bg-bamboo-800 text-cream"
                            : "border-slate-300 text-slate-700 hover:border-slate-500"
                        }`}
                      >
                        {dep}
                      </button>
                    );
                  })}
                </div>
              </FilterGroup>

              <FilterGroup title="Khuyến mãi">
                <CheckRow
                  checked={onlyFlashSale}
                  onChange={() => {
                    const nextVal = !onlyFlashSale;
                    setOnlyFlashSale(nextVal);
                    syncSearchUrl({ isFlashSale: nextVal });
                  }}
                  label="Chỉ xem ưu đãi giờ chót"
                />
              </FilterGroup>

              <FilterGroup title="Dòng tour">
                {["Tiết kiệm", "Tiêu chuẩn", "Cao cấp"].map((tier) => (
                  <CheckRow
                    key={tier}
                    checked={selectedTiers.includes(tier)}
                    onChange={() => toggleTier(tier)}
                    label={tier}
                  />
                ))}
              </FilterGroup>

              <FilterGroup title="Mức giá / khách">
                {Object.entries(PRICE_LABELS).map(([key, label]) => (
                  <CheckRow
                    key={key}
                    checked={selectedPriceRanges.includes(key)}
                    onChange={() => togglePriceRange(key)}
                    label={label}
                  />
                ))}
              </FilterGroup>

              <FilterGroup title="Phương tiện">
                <CheckRow
                  checked={selectedTransports.includes("Xe")}
                  onChange={() => toggleTransport("Xe")}
                  label="Xe du lịch"
                />
                <CheckRow
                  checked={selectedTransports.includes("Máy bay")}
                  onChange={() => toggleTransport("Máy bay")}
                  label="Máy bay"
                />
              </FilterGroup>
            </div>
          </aside>

          {/* 4. Danh sách tour */}
          <main ref={resultsRef} className="lg:col-span-8 xl:col-span-9 scroll-mt-24">
            {loading ? (
              <div className="space-y-6">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex animate-pulse flex-col gap-6 md:flex-row">
                    <div className="aspect-[4/3] rounded-2xl bg-slate-200 md:w-80" />
                    <div className="flex-1 space-y-3 py-2">
                      <div className="h-3 w-32 rounded bg-slate-200" />
                      <div className="h-7 w-3/4 rounded bg-slate-200" />
                      <div className="h-4 w-1/2 rounded bg-slate-200" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredTours.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 px-6 py-20 text-center">
                <Compass className="mx-auto h-8 w-8 text-bamboo-700" />
                <h2 className="mt-5 font-display text-3xl text-slate-900">Chưa có hành trình phù hợp</h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                  Thử chọn ngày khác trên lịch, nới khoảng giá, hoặc xoá bớt bộ lọc để xem toàn bộ tour.
                </p>
                <button type="button" onClick={handleResetFilters} className="btn-primary mt-7">
                  Xem toàn bộ tour
                </button>
              </div>
            ) : (
              <>
                <div
                  className={
                    viewMode === "grid"
                      ? "grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3"
                      : "divide-y divide-slate-200 border-y border-slate-200"
                  }
                >
                  {pagination.pagedItems.map((tour) => {
                  const isGrid = viewMode === "grid";
                  const hasDiscount = Number(tour.originalPrice) > Number(tour.price);
                  const detailLink = { to: `/tours/${tour.id}`, state: { previewData: tour } };
                  return (
                    <article
                      key={tour.id}
                      className={`group flex gap-6 ${isGrid ? "flex-col" : "flex-col py-7 first:pt-7 md:flex-row"}`}
                    >
                      <div
                        className={`relative shrink-0 overflow-hidden rounded-2xl bg-slate-200 ${
                          isGrid ? "aspect-[4/3] w-full" : "aspect-[4/3] w-full md:w-72 lg:w-80"
                        }`}
                      >
                        <Link {...detailLink} className="block h-full w-full" aria-label={tour.title}>
                          <img
                            src={tour.image || (tour.images && tour.images[0])}
                            alt={tour.title}
                            className="img-zoom h-full w-full object-cover"
                            loading="lazy"
                          />
                        </Link>
                        <span className="absolute left-3 top-3 rounded-full bg-cream/95 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-800">
                          {tour.tier || "Tiết kiệm"}
                        </span>
                        {hasDiscount && (
                          <span className="absolute right-3 top-3 rounded-full bg-terracotta-600 px-2.5 py-1 text-[11px] font-semibold text-white">
                            −{Math.round((1 - Number(tour.price) / Number(tour.originalPrice)) * 100)}%
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            setQuickViewTour(tour);
                          }}
                          className="pointer-events-none absolute bottom-3 right-3 flex translate-y-1 items-center gap-1.5 rounded-full bg-cream/95 px-3 py-1.5 text-[11px] font-semibold text-slate-900 opacity-0 transition-all group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100"
                        >
                          <Eye className="h-3.5 w-3.5" /> Xem nhanh
                        </button>
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col">
                        <p className="mb-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-slate-500">
                          {tour.region && <span>{tour.region}</span>}
                          {tour.region && <span className="h-1 w-1 rounded-full bg-slate-300" />}
                          <span className="font-mono">{tour.code || `TOUR-${tour.id}`}</span>
                          {tour.rating && (
                            <>
                              <span className="h-1 w-1 rounded-full bg-slate-300" />
                              <span className="inline-flex items-center gap-1 text-slate-700">
                                <Star className="h-3.5 w-3.5 fill-brand-gold text-brand-gold" />
                                {tour.rating}
                              </span>
                            </>
                          )}
                        </p>

                        <Link {...detailLink}>
                          <h2
                            className={`font-display leading-snug text-slate-900 transition-colors group-hover:text-bamboo-800 ${
                              isGrid ? "text-lg line-clamp-2" : "text-2xl"
                            }`}
                          >
                            {tour.title}
                          </h2>
                        </Link>

                        <ul
                          className={`mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-slate-600 ${
                            isGrid ? "" : "sm:mt-4"
                          }`}
                        >
                          <li className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" />
                            {tour.departure || "TP. Hồ Chí Minh"}
                          </li>
                          <li className="inline-flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            {tour.duration || "Liên hệ"}
                          </li>
                          <li className="inline-flex items-center gap-1.5">
                            {tour.transport === "Máy bay" ? (
                              <Plane className="h-3.5 w-3.5 text-slate-400" />
                            ) : (
                              <Bus className="h-3.5 w-3.5 text-slate-400" />
                            )}
                            {tour.transport || "Xe"}
                          </li>
                        </ul>

                        {tour.departureDates && tour.departureDates.length > 0 && (
                          <div className="mt-4">
                            <DepartureDateStrip
                              dates={tour.departureDates}
                              maxVisible={isGrid ? 3 : 6}
                              selectedDate={selectedCalendarDay}
                              onSelectDate={setSelectedCalendarDay}
                            />
                          </div>
                        )}

                        <div
                          className={`mt-auto flex items-end justify-between gap-4 pt-5 ${
                            isGrid ? "border-t border-slate-200 mt-5 pt-4" : ""
                          }`}
                        >
                          <div>
                            <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500">Trọn gói từ</p>
                            <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
                              <span className={`font-display text-slate-900 ${isGrid ? "text-xl" : "text-[1.75rem]"}`}>
                                {formatPrice(tour.price)}
                              </span>
                              {hasDiscount && (
                                <span className="text-xs text-slate-400 line-through">
                                  {formatPrice(tour.originalPrice)}
                                </span>
                              )}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            {!isGrid && (
                              <Link {...detailLink} className="btn-ghost hidden px-4 py-2 sm:inline-flex">
                                Chi tiết
                              </Link>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                if (!onBookTour) return;
                                const pickedDate =
                                  selectedCalendarDay ||
                                  (selectedDepartDate &&
                                    tour.departureDates?.find((d) => d >= selectedDepartDate)) ||
                                  "";
                                onBookTour(
                                  pickedDate
                                    ? { ...tour, selectedDepartureDate: pickedDate }
                                    : tour,
                                );
                              }}
                              className={`btn-primary ${isGrid ? "px-4 py-2" : "px-5 py-2"}`}
                            >
                              Đặt tour
                              <ArrowRight className="h-4 w-4" />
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
          </main>
        </div>
      </div>

      {/* Nút lên đầu trang */}
      <button
        type="button"
        onClick={scrollToTop}
        className="fixed bottom-6 left-6 z-40 hidden h-11 w-11 sm:flex items-center justify-center rounded-full border border-slate-300 bg-cream text-slate-800 shadow-md transition-colors hover:bg-slate-900 hover:text-cream"
        title="Lên đầu trang"
        aria-label="Lên đầu trang"
      >
        <ArrowUp className="h-4 w-4" />
      </button>

      {quickViewTour && (
        <TourQuickViewModal
          tour={quickViewTour}
          isOpen={Boolean(quickViewTour)}
          onClose={() => setQuickViewTour(null)}
          onBookNow={(t) => {
            if (!onBookTour) return;
            const pickedDate =
              selectedCalendarDay ||
              (selectedDepartDate &&
                t.departureDates?.find((d) => d >= selectedDepartDate)) ||
              "";
            onBookTour(
              pickedDate ? { ...t, selectedDepartureDate: pickedDate } : t,
            );
          }}
        />
      )}
    </div>
  );
}
