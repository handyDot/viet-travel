import React, { useState, useMemo } from "react";
import {
  Plus,
  Eye,
  Edit3,
  Trash2,
  Search,
  MapPin,
  Clock,
  Compass,
  Flame,
} from "lucide-react";
import TourQuickViewModal from "../../tour/TourQuickViewModal";
import TourFormModal from "./TourFormModal";
import {
  formatPrice,
  EmptyState,
  adminFetch,
  Pagination,
  usePagination,
} from "../adminShared";
import {
  VN_REGIONS,
  createEmptyTourForm,
  normalizeTourForEdit,
} from "./tourPresets";

export default function ToursTab({
  tours,
  setTours,
  askConfirm,
  hasConfirmOpen,
  showToast,
}) {
  const [search, setSearch] = useState("");
  const [regionFilter, setRegionFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTourId, setEditingTourId] = useState(null);
  const [initialFormTour, setInitialFormTour] = useState(null);
  const [previewTour, setPreviewTour] = useState(null);

  const filteredTours = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tours.filter((t) => {
      const matchSearch =
        !q ||
        [t.title, t.code, t.location, t.destination, t.departure, t.region]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q));
      const matchRegion =
        regionFilter === "ALL" || t.region === regionFilter;
      const isOpen = t.isActive !== false;
      const isFlash = Boolean(t.isFlashSale);
      const matchStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && isOpen) ||
        (statusFilter === "FLASH_SALE" && isFlash) ||
        (statusFilter === "HIDDEN" && !isOpen);
      return matchSearch && matchRegion && matchStatus;
    });
  }, [tours, search, regionFilter, statusFilter]);

  const pagination = usePagination(filteredTours, 4, [
    search,
    regionFilter,
    statusFilter,
  ]);

  const handleOpenCreate = () => {
    setEditingTourId(null);
    setInitialFormTour(createEmptyTourForm());
    setIsFormOpen(true);
  };

  const handleOpenEdit = (tour) => {
    setEditingTourId(tour.id);
    setInitialFormTour(normalizeTourForEdit(tour));
    setIsFormOpen(true);
  };

  const handleToggleActive = async (tour) => {
    const nextActive = tour.isActive === false;
    try {
      const res = await adminFetch(`/api/v1/catalog/tours/${tour.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const data = await res.json();
      if (data.success) {
        setTours((prev) =>
          prev.map((t) =>
            t.id === tour.id ? { ...t, isActive: nextActive } : t,
          ),
        );
        showToast(
          `Đã ${nextActive ? "mở hiển thị" : "tạm ẩn"} tour "${tour.title}".`,
        );
      } else {
        throw new Error(data.message || "Cập nhật thất bại");
      }
    } catch (err) {
      showToast(`Lỗi cập nhật tour: ${err.message}`, "error");
    }
  };

  const handleToggleFlashSale = async (tour) => {
    const nextFlash = !tour.isFlashSale;
    try {
      const res = await adminFetch(`/api/v1/catalog/tours/${tour.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isFlashSale: nextFlash }),
      });
      const data = await res.json();
      if (data.success) {
        setTours((prev) =>
          prev.map((t) =>
            t.id === tour.id ? { ...t, isFlashSale: nextFlash } : t,
          ),
        );
        showToast(
          nextFlash
            ? `Đã đưa tour "${tour.title}" vào Ưu đãi giờ chót.`
            : `Đã gỡ tour "${tour.title}" khỏi Ưu đãi giờ chót.`,
        );
      } else {
        throw new Error(data.message || "Cập nhật thất bại");
      }
    } catch (err) {
      showToast(`Lỗi cập nhật ưu đãi: ${err.message}`, "error");
    }
  };

  const handleDelete = (tour) => {
    askConfirm({
      title: "Xóa tour du lịch này?",
      message: `Tour "${tour.title}" (${tour.code}) sẽ bị xóa khỏi danh sách và không thể khôi phục.`,
      confirmLabel: "Xóa tour",
      danger: true,
      onConfirm: async () => {
        try {
          const res = await adminFetch(`/api/v1/catalog/tours/${tour.id}`, {
            method: "DELETE",
          });
          const data = await res.json();
          if (data.success) {
            setTours((prev) => prev.filter((t) => t.id !== tour.id));
            showToast("Đã xóa tour du lịch.");
          } else {
            throw new Error(data.message || "Không xóa được");
          }
        } catch (err) {
          showToast(`Không xóa được tour: ${err.message}`, "error");
        }
      },
    });
  };

  const handleTourSaved = (savedData, isEdit, savedTitle) => {
    if (isEdit) {
      setTours((prev) =>
        prev.map((t) => (t.id === editingTourId ? savedData : t)),
      );
    } else {
      setTours((prev) => [savedData, ...prev]);
    }
    setIsFormOpen(false);
    showToast(`Đã lưu tour "${savedTitle}" thành công.`);
  };

  return (
    <div className="space-y-6">
      {/* Thanh công cụ tìm kiếm & thao tác */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row gap-2 flex-1">
          <label className="relative block flex-1 min-w-[240px]">
            <span className="sr-only">Tìm kiếm tour</span>
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên tour, mã, địa danh..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:border-bamboo-700 focus:ring-2 focus:ring-bamboo-700/20"
            />
          </label>
          <select
            aria-label="Lọc theo vùng miền"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 cursor-pointer"
          >
            <option value="ALL">Tất cả vùng miền</option>
            {VN_REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select
            aria-label="Lọc theo trạng thái"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 cursor-pointer"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang mở bán</option>
            <option value="FLASH_SALE">Ưu đãi giờ chót</option>
            <option value="HIDDEN">Đang ẩn</option>
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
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

      <p className="text-sm text-slate-500">
        Hiển thị {filteredTours.length} / {tours.length} tour du lịch Việt Nam (
        {tours.filter((t) => t.isActive !== false).length} đang mở bán)
      </p>

      {/* Danh sách Tour */}
      {filteredTours.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200">
          <EmptyState
            icon={Compass}
            title="Chưa có tour phù hợp"
            hint="Thử đổi từ khóa lọc hoặc bấm Thêm mới để tạo chương trình du lịch Việt Nam."
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {pagination.pagedItems.map((tour) => {
            const isOpen = tour.isActive !== false;
            const isFlash = Boolean(tour.isFlashSale);
            return (
              <div
                key={tour.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col sm:flex-row"
              >
                {/* Ảnh Tour */}
                <div className="relative sm:w-52 h-48 sm:h-auto shrink-0 bg-slate-100">
                  {tour.image ? (
                    <img
                      src={tour.image}
                      alt={tour.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                      Chưa có ảnh
                    </div>
                  )}
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-900/75 text-white backdrop-blur-xs">
                    {tour.region || "Việt Nam"}
                  </span>
                  {tour.featured && (
                    <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400 text-slate-950 shadow">
                      Nổi bật
                    </span>
                  )}
                  {isFlash && (
                    <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-terracotta-600 text-white shadow">
                      <Flame className="w-3 h-3" aria-hidden="true" />
                      Flash Sale
                    </span>
                  )}
                </div>

                {/* Nội dung & Hành động */}
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3 min-w-0">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="font-mono text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                        {tour.code || `TOUR-${tour.id}`}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          isOpen
                            ? "bg-bamboo-50 text-bamboo-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {isOpen ? "● Đang mở bán" : "○ Đang ẩn"}
                      </span>
                    </div>

                    <h4 className="font-bold text-slate-900 text-base leading-snug line-clamp-2">
                      {tour.title}
                    </h4>

                    <div className="mt-2 space-y-1 text-xs text-slate-500">
                      <div className="flex items-center gap-1.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span className="truncate">
                          Từ <strong>{tour.departure}</strong> →{" "}
                          <strong>{tour.location}</strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {tour.duration}
                        </span>
                        <span>• {tour.transport}</span>
                        <span>• Còn {tour.availableSeats ?? 0} chỗ</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-base font-extrabold text-rose-600 tabular-nums">
                        {formatPrice(tour.price)}
                      </span>
                      {Number(tour.originalPrice) > Number(tour.price) && (
                        <span className="ml-2 text-xs text-slate-400 line-through tabular-nums">
                          {formatPrice(tour.originalPrice)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isOpen}
                        aria-label={`Hiển thị tour ${tour.title}`}
                        onClick={() => handleToggleActive(tour)}
                        title={isOpen ? "Ẩn tour" : "Mở hiển thị tour"}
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
                        onClick={() => handleToggleFlashSale(tour)}
                        aria-pressed={isFlash}
                        aria-label={`${isFlash ? "Gỡ khỏi" : "Đưa vào"} Ưu đãi giờ chót: ${tour.title}`}
                        title={
                          isFlash
                            ? "Đang ở Ưu đãi giờ chót (bấm để gỡ)"
                            : "Đưa vào Ưu đãi giờ chót"
                        }
                        className={`p-2 rounded-xl border transition cursor-pointer ${
                          isFlash
                            ? "bg-terracotta-50 border-terracotta-300 text-terracotta-700 hover:bg-terracotta-100"
                            : "bg-white border-slate-200 text-slate-400 hover:text-terracotta-600 hover:border-terracotta-200"
                        }`}
                      >
                        <Flame className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setPreviewTour(tour)}
                        title="Xem chi tiết như khách hàng"
                        aria-label={`Xem trước ${tour.title}`}
                        className="p-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 transition cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenEdit(tour)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Sửa</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(tour)}
                        aria-label={`Xóa tour ${tour.title}`}
                        title="Xóa tour"
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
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
          />
        </>
      )}

      {/* Modal Thêm / Sửa Tour */}
      <TourFormModal
        isOpen={isFormOpen}
        initialTour={initialFormTour}
        editingTourId={editingTourId}
        hasBlockingOverlay={Boolean(hasConfirmOpen || previewTour)}
        askConfirm={askConfirm}
        onClose={() => setIsFormOpen(false)}
        onSaved={handleTourSaved}
        onPreviewTour={setPreviewTour}
      />

      {/* Xem trước chi tiết Tour */}
      {previewTour && (
        <TourQuickViewModal
          tour={previewTour}
          isOpen={Boolean(previewTour)}
          onClose={() => setPreviewTour(null)}
          onBookNow={() => {
            alert(
              `Khách hàng bấm "Đặt tour ngay" sẽ mở biểu mẫu đặt chỗ cho tour "${previewTour.title}".`,
            );
            setPreviewTour(null);
          }}
        />
      )}
    </div>
  );
}
