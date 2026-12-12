import React, { useMemo, useState } from "react";
import {
  Package,
  Plus,
  Search,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Plane,
  Star,
  Clock,
} from "lucide-react";
import {
  formatPrice,
  EmptyState,
  adminFetch,
  Pagination,
  usePagination,
} from "../adminShared";
import ComboFormModal from "./ComboFormModal";

const COMBO_TYPES = [
  "Máy bay + Khách sạn",
  "Máy bay + Khách sạn + Vui chơi",
];

const emptyCombo = () => ({
  title: "",
  code: "",
  comboType: "Máy bay + Khách sạn",
  departure: "TP. Hồ Chí Minh",
  destination: "",
  hotelId: "",
  roomId: "",
  hotel: "",
  roomType: "",
  hotelStars: 5,
  vehicle: "Máy bay",
  originAirport: "SGN",
  destinationAirport: "",
  airlineCode: "VN",
  outboundFlightId: "",
  returnFlightId: "",
  extraAddonPrice: 0,
  nights: 2,
  guestsPerRoom: 2,
  comboDiscountPercent: 25,
  useFixedPrice: false,
  price: 4990000,
  originalPrice: 6500000,
  duration: "3 ngày 2 đêm",
  image: "",
  inclusions: [],
  isActive: true,
  featured: true,
});

export default function CombosTab({
  combos,
  setCombos,
  hotels = [],
  flights = [],
  askConfirm,
  hasConfirmOpen,
  showToast,
}) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [modalInitialCombo, setModalInitialCombo] = useState(emptyCombo);

  const filteredCombos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return combos.filter((c) => {
      const matchQuery =
        !q ||
        c.title?.toLowerCase().includes(q) ||
        c.code?.toLowerCase().includes(q) ||
        c.destination?.toLowerCase().includes(q) ||
        c.hotel?.toLowerCase().includes(q);

      const matchType = typeFilter === "ALL" || c.comboType === typeFilter;
      const isVisible = c.isActive !== false;
      const matchStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && isVisible) ||
        (statusFilter === "HIDDEN" && !isVisible);

      return matchQuery && matchType && matchStatus;
    });
  }, [combos, search, typeFilter, statusFilter]);

  const pagination = usePagination(filteredCombos, 3, [
    search,
    typeFilter,
    statusFilter,
  ]);

  const openCreateModal = () => {
    setEditingId(null);
    setModalInitialCombo(emptyCombo());
    setIsModalOpen(true);
  };

  const openEditModal = (combo) => {
    setEditingId(combo.id);
    setModalInitialCombo({
      ...emptyCombo(),
      ...combo,
      destination: combo.destination || combo.location || "",
      hotelId: combo.hotelId || "",
      roomId: combo.roomId || "",
      originAirport: combo.originAirport || "",
      destinationAirport: combo.destinationAirport || "",
      airlineCode: combo.airlineCode || "",
      outboundFlightId: combo.outboundFlightId || "",
      returnFlightId: combo.returnFlightId || "",
      extraAddonPrice: combo.extraAddonPrice ?? 0,
      nights: combo.nights ?? 2,
      guestsPerRoom: combo.guestsPerRoom ?? 2,
      comboDiscountPercent: combo.comboDiscountPercent ?? combo.discountPercent ?? 25,
      useFixedPrice: Boolean(combo.useFixedPrice),
      inclusions: Array.isArray(combo.inclusions) ? [...combo.inclusions] : [],
      isActive: combo.isActive !== false,
      featured: combo.featured !== false,
    });
    setIsModalOpen(true);
  };

  const handleSaved = (savedCombo, isEdit, labelTitle) => {
    if (savedCombo) {
      setCombos((prev) =>
        isEdit
          ? prev.map((c) => (c.id === savedCombo.id ? savedCombo : c))
          : [savedCombo, ...prev],
      );
    }
    setIsModalOpen(false);
    showToast(
      isEdit
        ? `Đã cập nhật gói combo "${labelTitle}".`
        : `Đã thêm gói combo "${labelTitle}".`,
    );
  };

  const handleToggleActive = async (combo) => {
    const nextActive = combo.isActive === false;
    try {
      const res = await adminFetch(`/api/v1/catalog/combos/${combo.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const data = await res.json();
      if (!data.success) {
        throw new Error(data.message || "Không cập nhật được trạng thái");
      }
      setCombos((prev) =>
        prev.map((c) => (c.id === combo.id ? data.data : c)),
      );
      showToast(
        nextActive
          ? `Đã mở bán gói combo "${combo.title}".`
          : `Đã tạm ẩn gói combo "${combo.title}".`,
      );
    } catch (err) {
      showToast(`Lỗi: ${err.message}`, "error");
    }
  };

  const handleDelete = (combo) => {
    askConfirm({
      title: "Xóa gói Combo?",
      message: `Xóa vĩnh viễn gói combo "${combo.title}" khỏi hệ thống?`,
      confirmLabel: "Xóa Combo",
      danger: true,
      onConfirm: async () => {
        try {
          const res = await adminFetch(`/api/v1/catalog/combos/${combo.id}`, {
            method: "DELETE",
          });
          const data = await res.json();
          if (data.success) {
            setCombos((prev) => prev.filter((c) => c.id !== combo.id));
            showToast(`Đã xóa gói combo "${combo.title}".`);
          } else {
            throw new Error(data.message || "Xóa thất bại");
          }
        } catch (err) {
          showToast(`Lỗi xóa combo: ${err.message}`, "error");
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
              placeholder="Tìm tiêu đề, mã, điểm đến..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-slate-400 focus:outline-none text-sm text-slate-800"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer"
          >
            <option value="ALL">Tất cả loại combo</option>
            {COMBO_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang mở bán</option>
            <option value="HIDDEN">Đang ẩn</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-bamboo-800 hover:bg-bamboo-900 text-cream text-sm font-medium cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm mới</span>
        </button>
      </div>

      {/* Card Grid */}
      {filteredCombos.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <EmptyState
            icon={Package}
            title="Chưa có gói combo phù hợp"
            hint="Thử đổi bộ lọc tìm kiếm hoặc nhấn Thêm mới để tạo gói ưu đãi."
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {pagination.pagedItems.map((combo) => {
            const isActive = combo.isActive !== false;
            const discountPct =
              combo.originalPrice > combo.price && combo.originalPrice > 0
                ? Math.round(
                    ((combo.originalPrice - combo.price) /
                      combo.originalPrice) *
                      100,
                  )
                : 0;

            return (
              <div
                key={combo.id}
                className={`bg-white rounded-2xl border transition-all overflow-hidden shadow-xs flex flex-col ${
                  isActive
                    ? "border-slate-200/80"
                    : "border-slate-200/60 opacity-75 bg-slate-50"
                }`}
              >
                <div className="relative h-44 bg-slate-900 overflow-hidden">
                  {combo.image ? (
                    <img
                      src={combo.image}
                      alt={combo.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <Package className="w-10 h-10 opacity-40" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent" />

                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shadow-xs ${
                        isActive
                          ? "bg-bamboo-600 text-white"
                          : "bg-slate-700 text-slate-200"
                      }`}
                    >
                      {isActive ? "Mở bán" : "Đang ẩn"}
                    </span>
                    {discountPct > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-600 text-white shadow-xs">
                        -{discountPct}%
                      </span>
                    )}
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <div className="text-[11px] font-semibold text-white/90 flex items-center gap-1.5">
                      <Plane className="w-3.5 h-3.5 text-sky-300" />
                      <span>
                        {combo.departure || "Toàn quốc"} →{" "}
                        {combo.destination || combo.location}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm leading-snug line-clamp-2 mt-0.5">
                      {combo.title}
                    </h4>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {combo.code && (
                          <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-mono text-[11px] font-bold shrink-0">
                            {combo.code}
                          </span>
                        )}
                        <span className="font-semibold text-slate-700 truncate">
                          {combo.hotel || combo.comboType}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold shrink-0">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {combo.hotelStars || 5} sao
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-500">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{combo.duration || "3 ngày 2 đêm"}</span>
                      <span className="text-slate-300">•</span>
                      <span className="truncate">
                        {combo.pricingBreakdown?.outboundFlightNumber
                          ? `${combo.pricingBreakdown.outboundFlightNumber}${combo.pricingBreakdown.returnFlightNumber ? ` · ${combo.pricingBreakdown.returnFlightNumber}` : ""}`
                          : combo.comboType}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      {combo.originalPrice > combo.price && (
                        <span className="text-[11px] text-slate-400 line-through block tabular-nums">
                          {formatPrice(combo.originalPrice)}
                        </span>
                      )}
                      <span className="text-sm font-bold text-rose-600 tabular-nums">
                        {formatPrice(combo.price)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(combo)}
                        title={isActive ? "Ẩn Combo" : "Mở bán Combo"}
                        className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        {isActive ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4 text-bamboo-700" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(combo)}
                        title="Chỉnh sửa"
                        className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(combo)}
                        title="Xóa Combo"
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

      <ComboFormModal
        isOpen={isModalOpen}
        initialCombo={modalInitialCombo}
        editingId={editingId}
        hotelsList={hotels}
        flightsList={flights}
        hasBlockingOverlay={hasConfirmOpen}
        askConfirm={askConfirm}
        onClose={() => setIsModalOpen(false)}
        onSaved={handleSaved}
      />
    </div>
  );
}
