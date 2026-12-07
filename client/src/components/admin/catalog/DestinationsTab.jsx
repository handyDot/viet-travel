import React, { useMemo, useState } from "react";
import {
  MapPin,
  Plus,
  Search,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Compass,
  Calendar,
} from "lucide-react";
import {
  formatPrice,
  EmptyState,
  adminFetch,
  Pagination,
  usePagination,
} from "../adminShared";
import { VN_REGIONS } from "./tourPresets";
import DestinationFormModal from "./DestinationFormModal";

const emptyDestination = () => ({
  name: "",
  province: "",
  region: "Miền Bắc",
  estimatedCost: 3500000,
  bestSeason: "Quanh năm",
  imageUrl: "",
  description: "",
  popularAttractions: [],
  tags: [],
  rating: 4.9,
  isActive: true,
});

export default function DestinationsTab({
  destinations,
  setDestinations,
  askConfirm,
  hasConfirmOpen,
  showToast,
}) {
  const [search, setSearch] = useState("");
  const [regionFilter, setRegionFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [modalInitialDest, setModalInitialDest] = useState(emptyDestination);

  const filteredDestinations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return destinations.filter((d) => {
      const matchQuery =
        !q ||
        d.name?.toLowerCase().includes(q) ||
        d.province?.toLowerCase().includes(q) ||
        d.region?.toLowerCase().includes(q) ||
        (Array.isArray(d.tags) &&
          d.tags.some((t) => t.toLowerCase().includes(q)));

      const matchRegion = regionFilter === "ALL" || d.region === regionFilter;
      const isVisible = d.isActive !== false;
      const matchStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && isVisible) ||
        (statusFilter === "HIDDEN" && !isVisible);

      return matchQuery && matchRegion && matchStatus;
    });
  }, [destinations, search, regionFilter, statusFilter]);

  const pagination = usePagination(filteredDestinations, 3, [
    search,
    regionFilter,
    statusFilter,
  ]);

  const openCreateModal = () => {
    setEditingId(null);
    setModalInitialDest(emptyDestination());
    setIsModalOpen(true);
  };

  const openEditModal = (dest) => {
    setEditingId(dest.id);
    setModalInitialDest({
      ...emptyDestination(),
      ...dest,
      popularAttractions: Array.isArray(dest.popularAttractions)
        ? [...dest.popularAttractions]
        : [],
      tags: Array.isArray(dest.tags) ? [...dest.tags] : [],
      isActive: dest.isActive !== false,
    });
    setIsModalOpen(true);
  };

  const handleSaved = (savedDest, isEdit, labelName) => {
    if (savedDest) {
      setDestinations((prev) =>
        isEdit
          ? prev.map((d) => (d.id === savedDest.id ? savedDest : d))
          : [savedDest, ...prev],
      );
    }
    setIsModalOpen(false);
    showToast(
      isEdit
        ? `Đã cập nhật điểm đến "${labelName}".`
        : `Đã thêm điểm đến "${labelName}".`,
    );
  };

  const handleToggleActive = async (dest) => {
    const nextActive = dest.isActive === false;
    try {
      const res = await adminFetch(`/api/v1/catalog/destinations/${dest.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const data = await res.json();
      if (!data.success) {
        throw new Error(data.message || "Không cập nhật được trạng thái");
      }
      setDestinations((prev) =>
        prev.map((d) => (d.id === dest.id ? data.data : d)),
      );
      showToast(
        nextActive
          ? `Đã hiển thị điểm đến "${dest.name}" trên trang chủ.`
          : `Đã ẩn điểm đến "${dest.name}" khỏi trang chủ.`,
      );
    } catch (err) {
      showToast(`Lỗi: ${err.message}`, "error");
    }
  };

  const handleDelete = (dest) => {
    askConfirm({
      title: "Xóa điểm đến?",
      message: `Xóa vĩnh viễn điểm đến "${dest.name}" (${dest.province}) khỏi hệ thống?`,
      confirmLabel: "Xóa điểm đến",
      danger: true,
      onConfirm: async () => {
        try {
          const res = await adminFetch(`/api/v1/catalog/destinations/${dest.id}`, {
            method: "DELETE",
          });
          const data = await res.json();
          if (data.success) {
            setDestinations((prev) => prev.filter((d) => d.id !== dest.id));
            showToast(`Đã xóa điểm đến "${dest.name}".`);
          } else {
            throw new Error(data.message || "Xóa thất bại");
          }
        } catch (err) {
          showToast(`Lỗi xóa điểm đến: ${err.message}`, "error");
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm điểm đến, tỉnh/thành..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-slate-400 focus:outline-none text-sm text-slate-800"
            />
          </div>

          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer"
          >
            <option value="ALL">Tất cả vùng miền</option>
            {VN_REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang hiển thị</option>
            <option value="HIDDEN">Đang ẩn</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shadow-sm cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm mới</span>
        </button>
      </div>

      {/* Card Grid */}
      {filteredDestinations.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <EmptyState
            icon={MapPin}
            title="Chưa có điểm đến phù hợp"
            hint="Thử đổi bộ lọc tìm kiếm hoặc nhấn Thêm mới để tạo điểm đến."
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {pagination.pagedItems.map((dest) => {
            const isActive = dest.isActive !== false;
            return (
              <div
                key={dest.id}
                className={`bg-white rounded-2xl border transition-all overflow-hidden shadow-xs flex flex-col ${
                  isActive
                    ? "border-slate-200/80"
                    : "border-slate-200/60 opacity-75 bg-slate-50"
                }`}
              >
                <div className="relative h-44 bg-slate-900 overflow-hidden">
                  {dest.imageUrl ? (
                    <img
                      src={dest.imageUrl}
                      alt={dest.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <Compass className="w-10 h-10 opacity-40" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />

                  <div className="absolute top-3 left-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shadow-xs ${
                        isActive
                          ? "bg-emerald-500 text-white"
                          : "bg-slate-700 text-slate-200"
                      }`}
                    >
                      {isActive ? "Hiển thị" : "Đang ẩn"}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <div className="text-xs font-semibold text-white/90 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-rose-400" />
                      <span>{dest.province}</span>
                    </div>
                    <h4 className="font-bold text-base leading-snug line-clamp-1 mt-0.5">
                      {dest.name}
                    </h4>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-2 text-xs text-slate-600">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                        {dest.region || "Việt Nam"}
                      </span>
                      {dest.bestSeason && (
                        <span className="inline-flex items-center gap-1 text-slate-500 truncate">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{dest.bestSeason}</span>
                        </span>
                      )}
                    </div>
                    <p className="line-clamp-2 text-slate-600 leading-relaxed">
                      {dest.description || "Chưa có mô tả chi tiết cho điểm đến này."}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] text-slate-400 block">
                        Chi phí ước tính
                      </span>
                      <span className="text-sm font-bold text-rose-600 tabular-nums">
                        {formatPrice(dest.estimatedCost)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(dest)}
                        title={isActive ? "Ẩn điểm đến" : "Hiện điểm đến"}
                        className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        {isActive ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4 text-emerald-600" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(dest)}
                        title="Chỉnh sửa"
                        className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(dest)}
                        title="Xóa điểm đến"
                        className="p-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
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

      <DestinationFormModal
        isOpen={isModalOpen}
        initialDestination={modalInitialDest}
        editingId={editingId}
        hasBlockingOverlay={hasConfirmOpen}
        askConfirm={askConfirm}
        onClose={() => setIsModalOpen(false)}
        onSaved={handleSaved}
      />
    </div>
  );
}
