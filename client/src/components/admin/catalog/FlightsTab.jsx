import React, { useState, useMemo, useEffect } from "react";
import {
  Plus,
  Edit3,
  Trash2,
  Search,
  Plane,
  Clock,
  Luggage,
  Armchair,
} from "lucide-react";
import FlightFormModal, {
  DEFAULT_ADMIN_AIRPORTS,
  DEFAULT_ADMIN_AIRLINES,
  createEmptyFlightForm,
  normalizeFlightForEdit,
} from "./FlightFormModal";
import {
  formatPrice,
  EmptyState,
  adminFetch,
  Pagination,
  usePagination,
} from "../adminShared";

export default function FlightsTab({
  flights,
  setFlights,
  askConfirm,
  hasConfirmOpen,
  showToast,
}) {
  const [search, setSearch] = useState("");
  const [airlineFilter, setAirlineFilter] = useState("ALL");
  const [originFilter, setOriginFilter] = useState("ALL");
  const [destFilter, setDestFilter] = useState("ALL");
  const [directFilter, setDirectFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [airports, setAirports] = useState(DEFAULT_ADMIN_AIRPORTS);
  const [airlines, setAirlines] = useState(DEFAULT_ADMIN_AIRLINES);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingFlightId, setEditingFlightId] = useState(null);
  const [initialFormFlight, setInitialFormFlight] = useState(null);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/catalog/flights/airports")
      .then((res) => res.json())
      .then((json) => {
        if (!active || !json?.success) return;
        if (Array.isArray(json.airports) && json.airports.length > 0) {
          setAirports(json.airports);
        }
        if (Array.isArray(json.airlines) && json.airlines.length > 0) {
          setAirlines(json.airlines);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filteredFlights = useMemo(() => {
    const q = search.trim().toLowerCase();
    return flights.filter((f) => {
      const matchSearch =
        !q ||
        [
          f.flightNumber,
          f.airline,
          f.airlineCode,
          f.departureAirport,
          f.departureCity,
          f.arrivalAirport,
          f.arrivalCity,
          f.routeKey,
          `${f.departureAirport}-${f.arrivalAirport}`,
        ]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q));

      const matchAirline =
        airlineFilter === "ALL" || f.airlineCode === airlineFilter;
      const matchOrigin =
        originFilter === "ALL" || f.departureAirport === originFilter;
      const matchDest =
        destFilter === "ALL" || f.arrivalAirport === destFilter;
      const isDirect = f.isDirect !== false;
      const matchDirect =
        directFilter === "ALL" ||
        (directFilter === "DIRECT" && isDirect) ||
        (directFilter === "CONNECTING" && !isDirect);
      const isOpen = f.isActive !== false;
      const matchStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && isOpen) ||
        (statusFilter === "HIDDEN" && !isOpen);

      return (
        matchSearch &&
        matchAirline &&
        matchOrigin &&
        matchDest &&
        matchDirect &&
        matchStatus
      );
    });
  }, [
    flights,
    search,
    airlineFilter,
    originFilter,
    destFilter,
    directFilter,
    statusFilter,
  ]);

  const pagination = usePagination(filteredFlights, 8, [
    search,
    airlineFilter,
    originFilter,
    destFilter,
    directFilter,
    statusFilter,
  ]);

  const hasActiveFilter =
    Boolean(search.trim()) ||
    airlineFilter !== "ALL" ||
    originFilter !== "ALL" ||
    destFilter !== "ALL" ||
    directFilter !== "ALL" ||
    statusFilter !== "ALL";

  const handleResetFilters = () => {
    setSearch("");
    setAirlineFilter("ALL");
    setOriginFilter("ALL");
    setDestFilter("ALL");
    setDirectFilter("ALL");
    setStatusFilter("ALL");
  };

  const handleOpenCreate = () => {
    setEditingFlightId(null);
    setInitialFormFlight(createEmptyFlightForm());
    setIsFormOpen(true);
  };

  const handleOpenEdit = (flight) => {
    setEditingFlightId(flight.id);
    setInitialFormFlight(normalizeFlightForEdit(flight));
    setIsFormOpen(true);
  };

  const handleToggleActive = async (flight) => {
    const nextActive = flight.isActive === false;
    try {
      const res = await adminFetch(
        `/api/v1/catalog/flights/${encodeURIComponent(flight.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: nextActive }),
        },
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Cập nhật thất bại");
      }
      setFlights((prev) =>
        prev.map((item) =>
          item.id === flight.id ? { ...item, isActive: nextActive } : item,
        ),
      );
      showToast(
        `Đã ${nextActive ? "mở bán" : "tạm ẩn"} chuyến bay ${flight.flightNumber}.`,
      );
    } catch (err) {
      showToast(`Lỗi cập nhật chuyến bay: ${err.message}`, "error");
    }
  };

  const handleDelete = (flight) => {
    askConfirm({
      title: "Xóa lịch chuyến bay này?",
      message: `Chuyến bay ${flight.flightNumber} (${flight.departureAirport} → ${flight.arrivalAirport}, ${flight.departureTime}) sẽ bị xóa khỏi hệ thống.`,
      confirmLabel: "Xóa chuyến bay",
      danger: true,
      onConfirm: async () => {
        try {
          const res = await adminFetch(
            `/api/v1/catalog/flights/${encodeURIComponent(flight.id)}`,
            { method: "DELETE" },
          );
          const data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error(data.message || "Không xóa được");
          }
          setFlights((prev) => prev.filter((item) => item.id !== flight.id));
          showToast(`Đã xóa chuyến bay ${flight.flightNumber}.`);
        } catch (err) {
          showToast(`Không xóa được chuyến bay: ${err.message}`, "error");
        }
      },
    });
  };

  const handleFlightSaved = (savedData, isEdit, label) => {
    if (isEdit) {
      setFlights((prev) =>
        prev.map((item) => (item.id === editingFlightId ? savedData : item)),
      );
    } else {
      setFlights((prev) => [savedData, ...prev]);
    }
    setIsFormOpen(false);
    showToast(`Đã lưu chuyến bay ${label} thành công.`);
  };

  return (
    <div className="space-y-6">
      {/* Thanh công cụ tìm kiếm & lọc */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row gap-2 flex-1">
            <label className="relative block flex-1 min-w-[220px]">
              <span className="sr-only">Tìm kiếm chuyến bay</span>
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm số hiệu (VJ1140), hãng, mã sân bay..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:border-bamboo-700 focus:ring-2 focus:ring-bamboo-700/20"
              />
            </label>

            <select
              aria-label="Lọc theo hãng bay"
              value={airlineFilter}
              onChange={(e) => setAirlineFilter(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 cursor-pointer"
            >
              <option value="ALL">Tất cả hãng bay</option>
              {airlines.map((a) => (
                <option key={a.code} value={a.code}>
                  {a.name} ({a.code})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3.5 py-2.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 transition cursor-pointer"
              >
                Đặt lại lọc
              </button>
            )}
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-bamboo-800 hover:bg-bamboo-900 text-cream text-sm font-medium transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm mới</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          <select
            aria-label="Lọc điểm đi"
            value={originFilter}
            onChange={(e) => setOriginFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 cursor-pointer"
          >
            <option value="ALL">Điểm đi: Tất cả</option>
            {airports.map((ap) => (
              <option key={ap.code} value={ap.code}>
                Đi: {ap.city} ({ap.code})
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc điểm đến"
            value={destFilter}
            onChange={(e) => setDestFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 cursor-pointer"
          >
            <option value="ALL">Điểm đến: Tất cả</option>
            {airports.map((ap) => (
              <option key={ap.code} value={ap.code}>
                Đến: {ap.city} ({ap.code})
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc hình thức bay"
            value={directFilter}
            onChange={(e) => setDirectFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 cursor-pointer"
          >
            <option value="ALL">Hình thức: Tất cả</option>
            <option value="DIRECT">Bay thẳng</option>
            <option value="CONNECTING">Nối chuyến</option>
          </select>

          <select
            aria-label="Lọc trạng thái"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 cursor-pointer"
          >
            <option value="ALL">Trạng thái: Tất cả</option>
            <option value="ACTIVE">Đang mở bán</option>
            <option value="HIDDEN">Đang ẩn</option>
          </select>
        </div>
      </div>

      <p className="text-sm text-slate-500">
        Hiển thị {filteredFlights.length} / {flights.length} lịch chuyến bay (
        {flights.filter((f) => f.isActive !== false).length} đang mở bán)
      </p>

      {/* Danh sách chuyến bay */}
      {filteredFlights.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200">
          <EmptyState
            icon={Plane}
            title="Chưa có chuyến bay phù hợp"
            hint="Thử đổi bộ lọc tìm kiếm hoặc bấm Thêm mới để tạo lịch chuyến bay."
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {pagination.pagedItems.map((flight) => {
              const isOpen = flight.isActive !== false;
              const isDirect = flight.isDirect !== false;
              return (
                <div
                  key={flight.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0"
                        style={{ backgroundColor: flight.color || "#0f766e" }}
                      >
                        {flight.airlineCode}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold bg-slate-100 text-slate-800 px-2 py-0.5 rounded">
                            {flight.flightNumber}
                          </span>
                          <span className="font-bold text-slate-900 text-sm truncate">
                            {flight.airline}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          {flight.cabinClass} · {flight.aircraft}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                        isOpen
                          ? "bg-bamboo-50 text-bamboo-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {isOpen ? "● Đang mở" : "○ Đang ẩn"}
                    </span>
                  </div>

                  {/* Hành trình */}
                  <div className="rounded-xl bg-slate-50 border border-slate-100 px-4 py-3 flex items-center gap-3">
                    <div>
                      <p className="font-display text-2xl leading-none text-slate-900 tabular-nums">
                        {flight.departureTime}
                      </p>
                      <p className="text-xs font-semibold text-slate-700 mt-1">
                        {flight.departureAirport} · {flight.departureCity}
                      </p>
                    </div>
                    <div className="flex-1 flex flex-col items-center text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {flight.duration}
                      </span>
                      <span className="my-1 flex w-full items-center gap-1">
                        <span className="h-px flex-1 bg-slate-300" />
                        <Plane className="w-3.5 h-3.5 text-terracotta-600" />
                        <span className="h-px flex-1 bg-slate-300" />
                      </span>
                      <span>{isDirect ? "Bay thẳng" : "Nối chuyến"}</span>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-2xl leading-none text-slate-900 tabular-nums">
                        {flight.arrivalTime}
                        {flight.isNextDay && (
                          <sup className="ml-0.5 text-[10px] font-sans text-terracotta-600">
                            +1
                          </sup>
                        )}
                      </p>
                      <p className="text-xs font-semibold text-slate-700 mt-1">
                        {flight.arrivalAirport} · {flight.arrivalCity}
                      </p>
                    </div>
                  </div>

                  {/* Thông số & Thao tác */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
                    <div className="space-y-0.5">
                      <div className="flex items-baseline gap-2">
                        <span className="text-base font-extrabold text-rose-600 tabular-nums">
                          {formatPrice(flight.basePrice ?? flight.price)}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          giá gốc chặng
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Armchair className="w-3.5 h-3.5 text-slate-400" />
                          {flight.availableSeats ?? 0} ghế
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Luggage className="w-3.5 h-3.5 text-slate-400" />
                          {flight.baggage || "7kg"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isOpen}
                        aria-label={`Hiển thị chuyến bay ${flight.flightNumber}`}
                        onClick={() => handleToggleActive(flight)}
                        title={isOpen ? "Ẩn chuyến bay" : "Mở bán chuyến bay"}
                        className={`relative w-9 h-5 rounded-full transition-colors cursor-pointer mr-1 ${
                          isOpen ? "bg-bamboo-600" : "bg-slate-300"
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                            isOpen ? "translate-x-4" : ""
                          }`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(flight)}
                        title="Chỉnh sửa"
                        aria-label={`Chỉnh sửa chuyến bay ${flight.flightNumber}`}
                        className="p-2 rounded-lg text-slate-600 hover:bg-blue-50 hover:text-blue-600 transition cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(flight)}
                        title="Xóa chuyến bay"
                        aria-label={`Xóa chuyến bay ${flight.flightNumber}`}
                        className="p-2 rounded-lg text-slate-600 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={pagination.setPage}
            className="pt-2"
          />
        </>
      )}

      <FlightFormModal
        isOpen={isFormOpen}
        initialFlight={initialFormFlight}
        editingId={editingFlightId}
        airports={airports}
        airlines={airlines}
        hasBlockingOverlay={hasConfirmOpen}
        askConfirm={(cfg) => askConfirm(cfg)}
        onClose={() => setIsFormOpen(false)}
        onSaved={handleFlightSaved}
      />
    </div>
  );
}
