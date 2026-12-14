import React, { useMemo, useState } from "react";
import {
  Building2,
  Plus,
  Search,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Star,
  MapPin,
  BedDouble,
} from "lucide-react";
import {
  formatPrice,
  EmptyState,
  adminFetch,
  Pagination,
  usePagination,
} from "../adminShared";
import HotelFormModal from "./HotelFormModal";

const TYPE_LABELS = {
  hotel: "Khách sạn",
  resort: "Khu nghỉ dưỡng",
  villa: "Biệt thự",
  apartment: "Căn hộ",
};

const emptyHotel = () => ({
  name: "",
  city: "",
  address: "",
  type: "hotel",
  stars: 4,
  pricePerNight: 1800000,
  availableRooms: 12,
  image: "",
  images: [],
  amenities: [],
  description: "",
  isActive: true,
  featured: false,
});

export default function HotelsTab({
  hotels,
  setHotels,
  askConfirm,
  hasConfirmOpen,
  showToast,
}) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [modalInitialHotel, setModalInitialHotel] = useState(emptyHotel);

  const filteredHotels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return hotels.filter((h) => {
      const matchQuery =
        !q ||
        h.name?.toLowerCase().includes(q) ||
        h.city?.toLowerCase().includes(q) ||
        h.address?.toLowerCase().includes(q);

      const matchType = typeFilter === "ALL" || h.type === typeFilter;
      const isVisible = h.isActive !== false;
      const matchStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && isVisible) ||
        (statusFilter === "HIDDEN" && !isVisible);

      return matchQuery && matchType && matchStatus;
    });
  }, [hotels, search, typeFilter, statusFilter]);

  const pagination = usePagination(filteredHotels, 3, [
    search,
    typeFilter,
    statusFilter,
  ]);

  const openCreateModal = () => {
    setEditingId(null);
    setModalInitialHotel(emptyHotel());
    setIsModalOpen(true);
  };

  const openEditModal = (hotel) => {
    setEditingId(hotel.id);
    setModalInitialHotel({
      ...emptyHotel(),
      ...hotel,
      image: hotel.image || hotel.images?.[0] || "",
      images: Array.isArray(hotel.images) ? [...hotel.images] : [],
      amenities: Array.isArray(hotel.amenities) ? [...hotel.amenities] : [],
      isActive: hotel.isActive !== false,
      featured: Boolean(hotel.featured),
    });
    setIsModalOpen(true);
  };

  const handleSaved = (savedHotel, isEdit, labelName) => {
    if (savedHotel) {
      setHotels((prev) =>
        isEdit
          ? prev.map((h) => (h.id === savedHotel.id ? savedHotel : h))
          : [savedHotel, ...prev],
      );
    }
    setIsModalOpen(false);
    showToast(
      isEdit
        ? `Đã cập nhật cơ sở lưu trú "${labelName}".`
        : `Đã thêm cơ sở lưu trú "${labelName}".`,
    );
  };

  const handleToggleActive = async (hotel) => {
    const nextActive = hotel.isActive === false;
    try {
      const res = await adminFetch(`/api/v1/catalog/hotels/${hotel.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const data = await res.json();
      if (!data.success) {
        throw new Error(data.message || "Không cập nhật được trạng thái");
      }
      setHotels((prev) =>
        prev.map((h) => (h.id === hotel.id ? data.data : h)),
      );
      showToast(
        nextActive
          ? `Đã mở hiển thị "${hotel.name}" trên trang chủ.`
          : `Đã ẩn "${hotel.name}" khỏi trang chủ.`,
      );
    } catch (err) {
      showToast(`Lỗi: ${err.message}`, "error");
    }
  };

  const handleDelete = (hotel) => {
    askConfirm({
      title: "Xóa khách sạn / resort?",
      message: `Xóa vĩnh viễn "${hotel.name}" (${hotel.city}) khỏi hệ thống?`,
      confirmLabel: "Xóa khách sạn",
      danger: true,
      onConfirm: async () => {
        try {
          const res = await adminFetch(`/api/v1/catalog/hotels/${hotel.id}`, {
            method: "DELETE",
          });
          const data = await res.json();
          if (data.success) {
            setHotels((prev) => prev.filter((h) => h.id !== hotel.id));
            showToast(`Đã xóa cơ sở lưu trú "${hotel.name}".`);
          } else {
            throw new Error(data.message || "Xóa thất bại");
          }
        } catch (err) {
          showToast(`Lỗi xóa khách sạn: ${err.message}`, "error");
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
              placeholder="Tìm tên, thành phố, địa chỉ..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-slate-400 focus:outline-none text-sm text-slate-800"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer"
          >
            <option value="ALL">Tất cả loại hình</option>
            {Object.entries(TYPE_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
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
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-bamboo-800 hover:bg-bamboo-900 text-cream text-sm font-medium cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm khách sạn</span>
        </button>
      </div>

      {/* Card Grid */}
      {filteredHotels.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <EmptyState
            icon={Building2}
            title="Chưa có cơ sở lưu trú phù hợp"
            hint="Thử đổi bộ lọc tìm kiếm hoặc nhấn Thêm mới để tạo cơ sở lưu trú."
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {pagination.pagedItems.map((hotel) => {
            const isActive = hotel.isActive !== false;
            const thumb = hotel.image || hotel.images?.[0] || "";
            return (
              <div
                key={hotel.id}
                className={`bg-white rounded-2xl border transition-all overflow-hidden shadow-xs flex flex-col ${
                  isActive
                    ? "border-slate-200/80"
                    : "border-slate-200/60 opacity-75 bg-slate-50"
                }`}
              >
                <div className="relative h-44 bg-slate-900 overflow-hidden">
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={hotel.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <Building2 className="w-10 h-10 opacity-40" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />

                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shadow-xs ${
                        isActive
                          ? "bg-bamboo-600 text-white"
                          : "bg-slate-700 text-slate-200"
                      }`}
                    >
                      {isActive ? "Hiển thị" : "Đang ẩn"}
                    </span>
                    {hotel.featured && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-400 text-slate-950 shadow-xs">
                        Nổi bật
                      </span>
                    )}
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <div className="text-xs font-semibold text-white/90 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-rose-400" />
                      <span>{hotel.city}</span>
                    </div>
                    <h4 className="font-bold text-base leading-snug line-clamp-1 mt-0.5">
                      {hotel.name}
                    </h4>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-2 text-xs text-slate-600">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                        {TYPE_LABELS[hotel.type] || "Khách sạn"}
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{hotel.stars || 4} sao</span>
                      </span>
                    </div>
                    {hotel.address && (
                      <p className="line-clamp-1 text-slate-500">
                        {hotel.address}
                      </p>
                    )}
                    <div className="flex items-center gap-1.5 text-slate-500">
                      <BedDouble className="w-3.5 h-3.5 text-slate-400" />
                      <span>Phòng trống: {hotel.availableRooms ?? 0} phòng</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] text-slate-400 block">
                        Giá mỗi đêm
                      </span>
                      <span className="text-sm font-bold text-rose-600 tabular-nums">
                        {formatPrice(hotel.pricePerNight)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(hotel)}
                        aria-label={isActive ? `Đang hiển thị ${hotel.name}, bấm để ẩn` : `Đang ẩn ${hotel.name}, bấm để hiển thị`}
                        title={isActive ? "Đang hiển thị (bấm để ẩn)" : "Đang ẩn (bấm để hiển thị)"}
                        className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"
                      >
                        {isActive ? (
                          <Eye className="w-4 h-4 text-bamboo-700" />
                        ) : (
                          <EyeOff className="w-4 h-4 text-slate-400" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(hotel)}
                        title="Chỉnh sửa"
                        className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(hotel)}
                        title="Xóa khách sạn"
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

      <HotelFormModal
        isOpen={isModalOpen}
        initialHotel={modalInitialHotel}
        editingId={editingId}
        hasBlockingOverlay={hasConfirmOpen}
        askConfirm={askConfirm}
        onClose={() => setIsModalOpen(false)}
        onSaved={handleSaved}
      />
    </div>
  );
}
