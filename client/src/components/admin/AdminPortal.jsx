import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Database,
  Radio,
  Users,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  ArrowUpRight,
  Sparkles,
  Plus,
  Edit3,
  Trash2,
  Save,
  RotateCcw,
  Eye,
  Check,
  X,
  Image as ImageIcon,
  Layers,
  PhoneCall,
  Calendar,
  MapPin,
  ExternalLink,
  Tag,
  Search,
  Inbox,
  AlertTriangle,
  Pause,
  Play,
} from "lucide-react";
import TourQuickViewModal from "../tour/TourQuickViewModal";
import AdminSidebar from "./AdminSidebar";

const PRESET_IMAGES = [
  {
    label: "Vịnh Hạ Long",
    url: "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1600&q=85",
  },
  {
    label: "Phú Quốc Biển Ngọc",
    url: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1600&q=85",
  },
  {
    label: "Nhật Bản Hoa Anh Đào",
    url: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1600&q=85",
  },
  {
    label: "Đà Nẵng & Bà Nà",
    url: "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=1600&q=85",
  },
  {
    label: "Ấn Độ Ahmedabad",
    url: "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1600&q=85",
  },
  {
    label: "Nước Nga Tuyết Trắng",
    url: "https://images.unsplash.com/photo-1513622470522-26c3c8a854bc?auto=format&fit=crop&w=1600&q=85",
  },
  {
    label: "Sa Pa Ruộng Bậc Thang",
    url: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=85",
  },
];

const PRESET_TONES = [
  { label: "Vàng Hổ Phách", val: "amber", dot: "bg-amber-400" },
  { label: "Xanh Ngọc Cyan", val: "cyan", dot: "bg-cyan-400" },
  { label: "Hồng Anh Đào", val: "pink", dot: "bg-pink-500" },
  { label: "Xanh Lục Bảo", val: "emerald", dot: "bg-emerald-500" },
  { label: "Đỏ Rực Rỡ", val: "rose", dot: "bg-rose-500" },
];

const PRESET_GRADIENTS = [
  {
    label: "Hổ Phách Vàng",
    val: "from-amber-700 via-amber-600 to-yellow-600",
    dot: "bg-amber-500",
  },
  {
    label: "Đại Dương Xanh",
    val: "from-sky-800 via-blue-700 to-cyan-700",
    dot: "bg-blue-600",
  },
  {
    label: "Rừng Ngọc Xanh",
    val: "from-emerald-800 via-teal-700 to-cyan-700",
    dot: "bg-emerald-600",
  },
  {
    label: "Hoàng Hôn Tím Hồng",
    val: "from-rose-700 via-pink-600 to-purple-700",
    dot: "bg-rose-500",
  },
  {
    label: "Hoàng Gia Đậm",
    val: "from-indigo-900 via-purple-800 to-blue-900",
    dot: "bg-indigo-700",
  },
  {
    label: "Huyền Bí Đen Vàng",
    val: "from-slate-900 via-zinc-800 to-amber-900",
    dot: "bg-slate-800",
  },
];

const PRESET_ICONS = [
  { label: "Tia chớp", icon: "fa-bolt" },
  { label: "Mặt trời", icon: "fa-sun" },
  { label: "Cổng Torii", icon: "fa-torii-gate" },
  { label: "Máy bay", icon: "fa-plane-departure" },
  { label: "Hộ chiếu", icon: "fa-passport" },
  { label: "Hot Deal", icon: "fa-fire" },
  { label: "Ngôi sao", icon: "fa-star" },
  { label: "Giảm giá", icon: "fa-tag" },
  { label: "Danh thắng", icon: "fa-mountain-sun" },
];

const PAGE_META = {
  orders: {
    title: "Đơn hàng",
    desc: "Theo dõi đơn đặt tour và tiến trình thanh toán của từng đơn.",
  },
  transactions: {
    title: "Giao dịch",
    desc: "Đối soát thanh toán VietQR với mã giao dịch ngân hàng.",
  },
  banners: {
    title: "Banner trang chủ",
    desc: "Chỉnh sửa banner và trang giới thiệu tour hiển thị ở đầu trang chủ.",
  },
  users: {
    title: "Người dùng",
    desc: "Tài khoản và vai trò của người dùng trong hệ thống.",
  },
  topology: {
    title: "Kiến trúc dịch vụ",
    desc: "Dịch vụ đang chạy, cổng kết nối và cơ sở dữ liệu của từng dịch vụ.",
  },
  events: {
    title: "Sự kiện Redis",
    desc: "Sự kiện đặt chỗ và thanh toán được ghi nhận theo thời gian thực.",
  },
};

const STATUS_TONES = {
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  amber: "bg-amber-50 text-amber-800 ring-amber-600/20",
  rose: "bg-rose-50 text-rose-700 ring-rose-600/20",
  slate: "bg-slate-100 text-slate-600 ring-slate-500/20",
};

const STATUS_META = {
  CONFIRMED: { label: "Đã xác nhận", tone: "emerald", icon: CheckCircle2 },
  SUCCESS: { label: "Thành công", tone: "emerald", icon: CheckCircle2 },
  PENDING_PAYMENT: { label: "Chờ thanh toán", tone: "amber", icon: Clock },
  INITIATED: { label: "Đang xử lý", tone: "amber", icon: Clock },
  CANCELLED: { label: "Đã hủy", tone: "slate", icon: XCircle },
  EXPIRED: { label: "Hết hạn", tone: "slate", icon: XCircle },
  FAILED: { label: "Thất bại", tone: "rose", icon: XCircle },
};

function StatusBadge({ status }) {
  const meta = STATUS_META[status] || {
    label: status || "Không rõ",
    tone: "slate",
    icon: XCircle,
  };
  const Icon = meta.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ring-1 ring-inset whitespace-nowrap ${STATUS_TONES[meta.tone]}`}
    >
      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
      {meta.label}
    </span>
  );
}

function EmptyState({ icon: Icon = Inbox, title, hint }) {
  return (
    <div className="flex flex-col items-center text-center py-14 px-6">
      <div className="w-11 h-11 rounded-full bg-slate-100 flex items-center justify-center mb-3">
        <Icon className="w-5 h-5 text-slate-400" />
      </div>
      <p className="font-semibold text-slate-800">{title}</p>
      {hint && <p className="text-sm text-slate-500 mt-1 max-w-sm">{hint}</p>}
    </div>
  );
}

function TableToolbar({
  search,
  onSearch,
  placeholder,
  status,
  onStatus,
  options,
}) {
  return (
    <div className="flex flex-col sm:flex-row gap-2">
      <label className="relative block">
        <span className="sr-only">Tìm kiếm</span>
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={placeholder}
          className="w-full sm:w-72 pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
        />
      </label>
      {options.length > 1 && (
        <select
          aria-label="Lọc theo trạng thái"
          value={status}
          onChange={(e) => onStatus(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 cursor-pointer"
        >
          {options.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

function DataTable({
  title,
  subtitle,
  toolbar,
  columns,
  rows,
  rowKey,
  loading,
  empty,
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900">{title}</h3>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
        {toolbar}
      </div>
      <div className="overflow-auto max-h-[70vh]">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs font-semibold sticky top-0 z-10">
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  className={`px-5 py-3 whitespace-nowrap ${c.align === "right" ? "text-right" : ""}`}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {columns.map((c) => (
                    <td key={c.key} className="px-5 py-4">
                      <div className="h-4 rounded bg-slate-100 animate-pulse motion-reduce:animate-none" />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>
                  <EmptyState title={empty.title} hint={empty.hint} />
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={rowKey(row)}
                  className="hover:bg-slate-50/70 transition-colors"
                >
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={`px-5 py-3.5 text-slate-700 ${c.align === "right" ? "text-right" : ""}`}
                    >
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ConfirmDialog({ state, onClose }) {
  useEffect(() => {
    if (!state) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state, onClose]);
  if (!state) return null;
  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-950/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-desc"
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="confirm-title" className="text-lg font-bold text-slate-900">
          {state.title}
        </h3>
        <p id="confirm-desc" className="text-sm text-slate-600 mt-2">
          {state.message}
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={() => {
              const run = state.onConfirm;
              onClose();
              run();
            }}
            className={`px-4 py-2.5 rounded-xl text-white text-sm font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
              state.danger
                ? "bg-rose-600 hover:bg-rose-700 focus-visible:ring-rose-500"
                : "bg-slate-900 hover:bg-slate-800 focus-visible:ring-slate-500"
            }`}
          >
            {state.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminPortal({
  currentUser,
  onOpenRoleSwitcher,
  onNavigateHome,
  onLogout,
  eventCount = 0,
}) {
  const navigate = useNavigate();
  const { tab: urlTab } = useParams();
  const goHome = onNavigateHome || (() => navigate("/"));

  const VALID_TABS = [
    "topology",
    "events",
    "orders",
    "users",
    "transactions",
    "banners",
  ];

  const [activeTab, setActiveTabState] = useState(() => {
    if (urlTab && VALID_TABS.includes(urlTab)) {
      return urlTab;
    }
    return "orders";
  });

  // Sync state if urlTab changes (e.g. browser back/forward buttons or direct navigation)
  useEffect(() => {
    if (urlTab && VALID_TABS.includes(urlTab) && urlTab !== activeTab) {
      setActiveTabState(urlTab);
    }
  }, [urlTab]);

  const handleTabChange = (tabId) => {
    setActiveTabState(tabId);
    setSearch("");
    setStatusFilter("ALL");
    navigate(`/admin/${tabId}`, { replace: true });
  };
  const [topology, setTopology] = useState(null);
  const [events, setEvents] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [pausedEvents, setPausedEvents] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [formError, setFormError] = useState("");
  const askConfirm = (cfg) => setConfirmState(cfg);

  // Banner Editor Modal States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBannerId, setEditingBannerId] = useState(null);
  const [formTab, setFormTab] = useState("banner"); // 'banner' | 'tour'
  const [bannerForm, setBannerForm] = useState(null);
  const [previewTour, setPreviewTour] = useState(null);
  const [bannerToast, setBannerToast] = useState(null);
  const [isSavingBanner, setIsSavingBanner] = useState(false);

  const showBannerToast = (msg) => {
    const type = msg.startsWith("❌") ? "error" : "success";
    setBannerToast({ type, text: msg.replace(/^[^\p{L}\p{N}]+/u, "") });
    setTimeout(() => setBannerToast(null), 4000);
  };

  const ENDPOINTS = [
    "/api/v1/system/topology",
    "/api/v1/system/events",
    "/api/v1/bookings?scope=admin",
    "/api/v1/auth/users",
    "/api/v1/payments/transactions",
    "/api/v1/catalog/banners?all=true",
  ];

  // background=true: tải ngầm, không bật spinner để tránh nhấp nháy mỗi lần tự làm mới
  const fetchData = async (background = false) => {
    if (!background) setLoading(true);
    const results = await Promise.allSettled(
      ENDPOINTS.map(async (url) => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      }),
    );
    const [top, evt, ord, usr, tx, ban] = results.map((r) =>
      r.status === "fulfilled" && r.value?.success ? r.value : null,
    );
    if (top) setTopology(top);
    if (evt) setEvents(evt.events || []);
    if (ord) setOrders(ord.data || []);
    if (usr) setUsers(usr.data || []);
    if (tx) setTransactions(tx.data || []);
    if (ban) setBanners(ban.data || []);

    const failed = [top, evt, ord, usr, tx, ban].filter((x) => !x).length;
    setFetchError(
      failed
        ? `${failed}/${ENDPOINTS.length} nguồn dữ liệu chưa phản hồi`
        : null,
    );
    if (failed < ENDPOINTS.length) setLastUpdated(new Date());
    setLoading(false);
    setInitialLoading(false);
  };

  useEffect(() => {
    fetchData();
    // Tự làm mới mỗi 10 giây, tạm dừng khi tab trình duyệt đang ẩn
    const interval = setInterval(() => {
      if (!document.hidden) fetchData(true);
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const formatPrice = (amount) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount || 0);
  };

  // Banner Actions
  const handleOpenCreateBanner = () => {
    setEditingBannerId(null);
    setBannerForm({
      id: `banner-${Date.now()}`,
      title: "",
      subtitle: "",
      badge: "KHUYẾN MÃI MÙA VÀNG",
      badgeIcon: "fa-bolt",
      secondaryBadge: "★ Ưu đãi độc quyền VietVoyage",
      dealBadge: "Tiết kiệm tới 25%",
      countdownSeconds: 0,
      accentTone: "amber",
      bgGradient: "from-slate-900 via-amber-950 to-slate-900",
      price: 9990000,
      priceDisplay: "9.990.000 ₫",
      priceLabel: "Giá trọn gói chỉ từ",
      originalPrice: 12990000,
      buttonText: "Khám phá ngay",
      hotline: "1800 646 888",
      image: PRESET_IMAGES[0].url,
      watermarkIcon: "fa-plane",
      isActive: true,
      sortOrder: banners.length + 1,
      tour: {
        id: Date.now(),
        code: `TOUR-${Math.floor(100 + Math.random() * 900)}`,
        title: "",
        location: "Việt Nam",
        category: "Trọn gói cao cấp",
        price: 9990000,
        originalPrice: 12990000,
        duration: "4 ngày 3 đêm",
        departure: "Hà Nội / TP.HCM",
        transport: "Máy bay khứ hồi & Xe du lịch 5 sao",
        rating: 4.9,
        reviewsCount: 100,
        availableSeats: 12,
        tier: "Cao cấp",
        esg: 85,
        lei: 88,
        image: PRESET_IMAGES[0].url,
        description: "",
        highlights: [
          "Vé máy bay khứ hồi chất lượng",
          "Khách sạn 4-5 sao trung tâm tiện nghi",
          "Thưởng thức đặc sản bản địa phong phú",
          "Bảo hiểm du lịch trọn gói an tâm",
        ],
        departureDates: ["2026-12-15", "2026-12-25", "2027-01-05"],
      },
    });
    setFormTab("banner");
    setIsFormOpen(true);
  };

  const handleOpenEditBanner = (banner) => {
    setEditingBannerId(banner.id);
    const cloned = JSON.parse(JSON.stringify(banner));
    cloned.secondaryBadge = cloned.secondaryBadge || "";
    cloned.dealBadge = cloned.dealBadge || "";
    cloned.priceLabel = cloned.priceLabel || "Giá trọn gói chỉ từ";
    cloned.countdownSeconds = Number(cloned.countdownSeconds) || 0;
    cloned.accentTone = cloned.accentTone || "amber";
    cloned.originalPrice = Number(cloned.originalPrice) || 0;
    if (!cloned.tour) {
      cloned.tour = {
        id: cloned.tourId || cloned.id,
        code: `PROMO-${cloned.id}`,
        title: cloned.title,
        location: cloned.subtitle || "Điểm đến cao cấp",
        category: "Trọn gói khuyến mãi",
        price: cloned.price || 0,
        originalPrice: cloned.originalPrice || 0,
        duration: "Trọn gói hấp dẫn",
        departure: "Hà Nội / TP.HCM",
        transport: "Máy bay & Xe du lịch",
        rating: 4.9,
        reviewsCount: 88,
        availableSeats: 8,
        image: cloned.image,
        description: cloned.subtitle,
        highlights: [cloned.badge, "Khách sạn 4-5 sao", "Bảo hiểm trọn gói"],
        departureDates: ["2026-12-20", "2027-01-10"],
      };
    }
    setBannerForm(cloned);
    setFormTab("banner");
    setIsFormOpen(true);
  };

  const handleToggleBannerActive = async (banner) => {
    try {
      const res = await fetch(`/api/v1/catalog/banners/${banner.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !banner.isActive }),
      });
      const data = await res.json();
      if (data.success) {
        setBanners((prev) =>
          prev.map((b) =>
            b.id === banner.id ? { ...b, isActive: !banner.isActive } : b,
          ),
        );
        showBannerToast(
          `✅ Đã ${!banner.isActive ? "bật hiển thị" : "tắt hiển thị"} banner "${banner.title}"`,
        );
      }
    } catch (err) {
      showBannerToast(`❌ Lỗi cập nhật: ${err.message}`);
    }
  };

  const handleDeleteBanner = (banner) => {
    askConfirm({
      title: "Xóa banner này?",
      message: `Banner "${banner.title}" sẽ bị gỡ khỏi trang chủ và không thể khôi phục.`,
      confirmLabel: "Xóa banner",
      danger: true,
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/v1/catalog/banners/${banner.id}`, {
            method: "DELETE",
          });
          const data = await res.json();
          if (data.success) {
            setBanners((prev) => prev.filter((b) => b.id !== banner.id));
            showBannerToast("Đã xóa banner");
          } else {
            throw new Error(data.message || "Không xóa được");
          }
        } catch (err) {
          showBannerToast(`❌ Không xóa được banner: ${err.message}`);
        }
      },
    });
  };

  const handleResetBanners = () => {
    askConfirm({
      title: "Khôi phục bộ banner mẫu?",
      message:
        "Toàn bộ banner hiện tại sẽ được thay bằng bộ mẫu ban đầu. Các thay đổi đã lưu sẽ mất.",
      confirmLabel: "Khôi phục",
      danger: true,
      onConfirm: async () => {
        try {
          const res = await fetch("/api/v1/catalog/banners/reset", {
            method: "POST",
          });
          const data = await res.json();
          if (data.success) {
            setBanners(data.data || []);
            showBannerToast("Đã khôi phục bộ banner mẫu");
          } else {
            throw new Error(data.message || "Không khôi phục được");
          }
        } catch (err) {
          showBannerToast(`❌ Không khôi phục được: ${err.message}`);
        }
      },
    });
  };

  const handleSaveBanner = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!bannerForm.title || !bannerForm.title.trim()) {
      setFormTab("banner");
      setFormError("Nhập tiêu đề chính cho banner trước khi lưu.");
      return;
    }
    setFormError("");

    setIsSavingBanner(true);
    try {
      const isEdit = Boolean(editingBannerId);
      const url = isEdit
        ? `/api/v1/catalog/banners/${editingBannerId}`
        : "/api/v1/catalog/banners";
      const method = isEdit ? "PUT" : "POST";

      const payload = {
        ...bannerForm,
        tour: {
          ...(bannerForm.tour || {}),
          id: bannerForm.tour?.id || bannerForm.id,
          title: bannerForm.tour?.title || bannerForm.title,
          image: bannerForm.tour?.image || bannerForm.image,
          price: Number(bannerForm.price) || 0,
          originalPrice: Number(bannerForm.originalPrice) || 0,
        },
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success) {
        if (isEdit) {
          setBanners((prev) =>
            prev.map((b) => (b.id === editingBannerId ? data.data : b)),
          );
        } else {
          setBanners((prev) => [...prev, data.data]);
        }
        setIsFormOpen(false);
        showBannerToast(`🎉 Đã lưu banner "${payload.title}" thành công!`);
      } else {
        throw new Error(data.message || "Lưu thất bại");
      }
    } catch (err) {
      setFormError(`Không lưu được banner: ${err.message}`);
    } finally {
      setIsSavingBanner(false);
    }
  };

  const counts = {
    orders: orders.length,
    transactions: transactions.length,
    banners: banners.length,
    users: users.length,
    events: events.length,
    topology: topology?.services?.length,
  };
  const serviceCount = topology?.services?.length ?? 0;

  const q = search.trim().toLowerCase();
  const hasFilter = Boolean(q) || statusFilter !== "ALL";
  const matches = (...vals) =>
    !q ||
    vals.some((v) =>
      String(v ?? "")
        .toLowerCase()
        .includes(q),
    );
  const statusLabel = (s) => STATUS_META[s]?.label || s;
  const optionsFrom = (rows, key, labeler) => [
    ["ALL", "Tất cả"],
    ...[...new Set(rows.map((r) => r[key]).filter(Boolean))].map((v) => [
      v,
      labeler(v),
    ]),
  ];
  const countLabel = (shown, total, noun) =>
    shown === total ? `${total} ${noun}` : `${shown} / ${total} ${noun}`;
  const toolbarFor = (placeholder, rows, key, labeler) => (
    <TableToolbar
      search={search}
      onSearch={setSearch}
      placeholder={placeholder}
      status={statusFilter}
      onStatus={setStatusFilter}
      options={optionsFrom(rows, key, labeler)}
    />
  );
  const emptyState = {
    title: hasFilter ? "Không tìm thấy kết quả phù hợp" : "Chưa có dữ liệu",
    hint: hasFilter
      ? "Thử đổi từ khóa hoặc bỏ bộ lọc trạng thái."
      : "Dữ liệu sẽ xuất hiện ở đây khi hệ thống ghi nhận.",
  };

  const filteredOrders = orders.filter(
    (o) =>
      matches(
        o.id,
        o.orderCode,
        o.customerName,
        o.tourTitle,
        o.items?.[0]?.itemName,
      ) &&
      (statusFilter === "ALL" || o.status === statusFilter),
  );
  const filteredTx = transactions.filter(
    (t) =>
      matches(t.id, t.orderId, t.transactionRef, t.paymentMethod) &&
      (statusFilter === "ALL" || t.status === statusFilter),
  );
  const filteredUsers = users.filter(
    (u) =>
      matches(u.fullName, u.email, u.phone) &&
      (statusFilter === "ALL" || u.role === statusFilter),
  );
  const shownEvents = pausedEvents ?? events;

  const orderColumns = [
    {
      key: "id",
      header: "Mã đơn",
      render: (o) => (
        <span className="font-mono font-semibold text-slate-900">
          {o.id || o.orderCode || o.order_code}
        </span>
      ),
    },
    {
      key: "customer",
      header: "Khách hàng",
      render: (o) => (
        <span className="font-medium text-slate-900">
          {o.customerName || o.customer_name || "Khách hàng"}
        </span>
      ),
    },
    {
      key: "tour",
      header: "Tour",
      render: (o) => {
        const t = o.tourTitle || o.items?.[0]?.itemName || o.notes;
        return (
          <span className="block max-w-xs truncate" title={t}>
            {t || "—"}
          </span>
        );
      },
    },
    {
      key: "total",
      header: "Tổng tiền",
      align: "right",
      render: (o) => (
        <span className="font-semibold text-slate-900 tabular-nums">
          {formatPrice(o.totalPrice || o.totalAmount || o.total_amount)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Trạng thái",
      render: (o) => <StatusBadge status={o.status} />,
    },
    {
      key: "time",
      header: "Thời gian",
      render: (o) => {
        const dateVal = o.createdAt || o.created_at;
        return (
          <span className="text-slate-500 whitespace-nowrap">
            {dateVal
              ? new Date(dateVal).toLocaleString("vi-VN", {
                  dateStyle: "short",
                  timeStyle: "short",
                })
              : "—"}
          </span>
        );
      },
    },
  ];

  const txColumns = [
    {
      key: "id",
      header: "Mã giao dịch",
      render: (t) => (
        <span className="font-mono font-semibold text-slate-900">
          {t.id || t.transaction_code}
        </span>
      ),
    },
    {
      key: "order",
      header: "Mã đơn",
      render: (t) => (
        <span className="font-mono">{t.orderId || t.order_id}</span>
      ),
    },
    {
      key: "amount",
      header: "Số tiền",
      align: "right",
      render: (t) => (
        <span className="font-semibold text-slate-900 tabular-nums">
          {formatPrice(t.amount)}
        </span>
      ),
    },
    {
      key: "method",
      header: "Kênh thanh toán",
      render: (t) =>
        `${t.paymentMethod || t.payment_method || "VietQR"} (${t.bankCode || t.bank_code || "MB"})`,
    },
    {
      key: "ref",
      header: "Mã FT ngân hàng",
      render: (t) => (
        <span className="font-mono text-slate-500">
          {t.transactionRef || t.transaction_ref || "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Trạng thái",
      render: (t) => <StatusBadge status={t.status} />,
    },
  ];

  const userColumns = [
    {
      key: "name",
      header: "Họ và tên",
      render: (u) => (
        <span className="font-medium text-slate-900">{u.fullName}</span>
      ),
    },
    {
      key: "email",
      header: "Email",
      render: (u) => <span className="text-slate-600">{u.email}</span>,
    },
    {
      key: "role",
      header: "Vai trò",
      render: (u) => (
        <span
          className={`px-2.5 py-1 rounded-full font-semibold text-xs ${
            u.role === "ADMIN"
              ? "bg-rose-50 text-rose-700"
              : u.role === "PROVIDER"
                ? "bg-indigo-50 text-indigo-700"
                : "bg-teal-50 text-teal-700"
          }`}
        >
          {u.role}
        </span>
      ),
    },
    { key: "phone", header: "Số điện thoại", render: (u) => u.phone || "—" },
    {
      key: "status",
      header: "Trạng thái",
      render: (u) =>
        u.isActive === false ? (
          <span className="inline-flex items-center gap-1.5 text-slate-500">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            Đã khóa
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-emerald-700">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Hoạt động
          </span>
        ),
    },
  ];

  // Đóng form có xác nhận nếu đã chỉnh sửa; Escape cũng dùng cùng logic
  const snapshotRef = useRef("");
  const closeGuardRef = useRef(() => {});
  const requestCloseForm = () => {
    if (confirmState || previewTour) return;
    if (JSON.stringify(bannerForm) === snapshotRef.current) {
      setIsFormOpen(false);
      return;
    }
    askConfirm({
      title: "Đóng mà không lưu?",
      message: "Các thay đổi chưa lưu trong banner này sẽ bị mất.",
      confirmLabel: "Đóng và bỏ thay đổi",
      danger: true,
      onConfirm: () => setIsFormOpen(false),
    });
  };
  closeGuardRef.current = requestCloseForm;

  useEffect(() => {
    if (!isFormOpen) return undefined;
    snapshotRef.current = JSON.stringify(bannerForm);
    setFormError("");
    const onKey = (e) => {
      if (e.key === "Escape") closeGuardRef.current();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isFormOpen]);

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 flex flex-col">
      {/* Toast Notification */}
      {bannerToast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 right-4 sm:right-6 z-[70] max-w-sm text-white text-sm font-medium px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 animate-in slide-in-from-bottom-4 ${
            bannerToast.type === "error" ? "bg-rose-700" : "bg-slate-900"
          }`}
        >
          {bannerToast.type === "error" ? (
            <XCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          )}
          <span>{bannerToast.text}</span>
        </div>
      )}

      <ConfirmDialog
        state={confirmState}
        onClose={() => setConfirmState(null)}
      />

      {/* Main Layout: Left Sidebar + Right Content Area */}
      <div className="flex flex-col lg:flex-row gap-6 items-start flex-1">
        {/* ================= THANH ĐIỀU HƯỚNG BÊN TRÁI (ADMIN SIDEBAR) ================= */}
        <AdminSidebar
          activeTab={activeTab}
          onTabChange={handleTabChange}
          counts={counts}
          fetchError={fetchError}
          serviceCount={serviceCount}
          lastUpdated={lastUpdated}
          currentUser={currentUser}
          onOpenRoleSwitcher={onOpenRoleSwitcher}
          onNavigateHome={goHome}
          onLogout={onLogout}
          eventCount={eventCount}
        />

        {/* ================= KHÔNG GIAN LÀM VIỆC CHÍNH (MAIN WORKSPACE) ================= */}
        <section className="flex-1 min-w-0 w-full space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                {PAGE_META[activeTab]?.title || "Bảng điều khiển"}
              </h2>
              <p className="text-sm text-slate-500 mt-1 max-w-2xl">
                {PAGE_META[activeTab]?.desc || ""}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {lastUpdated && (
                <span className="hidden md:inline text-xs text-slate-400">
                  Cập nhật lúc {lastUpdated.toLocaleTimeString("vi-VN")}
                </span>
              )}
              <button
                type="button"
                onClick={() => fetchData()}
                disabled={loading}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-sm font-semibold transition cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                <RefreshCw
                  className={`w-4 h-4 ${loading ? "animate-spin text-rose-600" : ""}`}
                />
                <span>{loading ? "Đang tải…" : "Làm mới"}</span>
              </button>
            </div>
          </div>

          {fetchError && (
            <div
              role="alert"
              className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                {fetchError}. Dữ liệu đang hiển thị có thể chưa mới nhất.
              </span>
              <button
                type="button"
                onClick={() => fetchData()}
                className="ml-auto font-semibold underline underline-offset-2 cursor-pointer"
              >
                Thử lại
              </button>
            </div>
          )}

          {/* Kiến trúc microservices */}
          {activeTab === "topology" && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {initialLoading && !topology
                ? [0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-44 rounded-2xl bg-slate-100 animate-pulse motion-reduce:animate-none"
                    />
                  ))
                : (topology?.services || []).map((svc) => (
                    <div
                      key={svc.id}
                      className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-bold text-slate-900 truncate">
                            {svc.name}
                          </h3>
                          <p className="text-xs text-slate-500 font-mono mt-0.5 truncate">
                            {svc.id}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Hoạt động
                        </span>
                      </div>
                      <dl className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                        <dt className="text-slate-500">Cổng</dt>
                        <dd className="font-mono text-slate-800">{svc.port}</dd>
                        <dt className="text-slate-500">Cơ sở dữ liệu</dt>
                        <dd className="text-slate-800">{svc.db}</dd>
                        <dt className="text-slate-500">Địa chỉ</dt>
                        <dd className="font-mono text-xs text-slate-600 break-all">
                          {svc.targetUrl}
                        </dd>
                      </dl>
                    </div>
                  ))}
              {!initialLoading && !topology?.services?.length && (
                <div className="md:col-span-2 xl:col-span-3 bg-white rounded-2xl border border-slate-200">
                  <EmptyState
                    icon={Database}
                    title="Chưa lấy được danh sách dịch vụ"
                    hint="Kiểm tra API gateway rồi bấm Làm mới."
                  />
                </div>
              )}
            </div>
          )}

          {/* Luồng sự kiện Redis */}
          {activeTab === "events" && (
            <div className="bg-slate-900 rounded-2xl shadow-lg border border-slate-800 text-white overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-slate-800">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                    <Radio
                      className={`w-4 h-4 ${pausedEvents ? "text-slate-500" : "text-emerald-400"}`}
                    />
                    <span>
                      {pausedEvents ? "Đã tạm dừng" : "Đang theo dõi trực tiếp"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 font-mono mt-1 truncate">
                    travel.booking.events, travel.payment.events
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400">
                    {pausedEvents && events.length > pausedEvents.length
                      ? `${events.length - pausedEvents.length} sự kiện mới đang chờ`
                      : `${shownEvents.length} sự kiện`}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPausedEvents(pausedEvents ? null : events)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                  >
                    {pausedEvents ? (
                      <Play className="w-3.5 h-3.5" />
                    ) : (
                      <Pause className="w-3.5 h-3.5" />
                    )}
                    <span>{pausedEvents ? "Tiếp tục" : "Tạm dừng"}</span>
                  </button>
                </div>
              </div>

              <div className="p-4 space-y-3 max-h-[60vh] overflow-y-auto font-mono">
                {shownEvents.length === 0 ? (
                  <div className="py-12 text-center text-slate-400 font-sans">
                    <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">
                      Chưa có sự kiện nào. Sự kiện sẽ hiện ở đây ngay khi dịch
                      vụ phát đi.
                    </p>
                  </div>
                ) : (
                  shownEvents.map((evt, idx) => (
                    <div
                      key={`${evt.timestamp || "t"}-${idx}`}
                      className="p-3.5 bg-slate-950/80 rounded-xl border border-slate-800"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                        <span className="font-semibold text-amber-400">
                          {evt.event || "UNKNOWN_EVENT"}
                        </span>
                        <span>
                          {evt.timestamp
                            ? new Date(evt.timestamp).toLocaleTimeString(
                                "vi-VN",
                              )
                            : "Vừa xong"}
                        </span>
                      </div>
                      <pre className="text-emerald-400 overflow-x-auto text-xs leading-relaxed">
                        {JSON.stringify(
                          evt.payload || evt.data || evt,
                          null,
                          2,
                        )}
                      </pre>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Đơn hàng */}
          {activeTab === "orders" && (
            <DataTable
              title="Danh sách đơn đặt tour"
              subtitle={countLabel(
                filteredOrders.length,
                orders.length,
                "đơn hàng",
              )}
              toolbar={toolbarFor(
                "Tìm mã đơn, khách hàng, tour",
                orders,
                "status",
                statusLabel,
              )}
              columns={orderColumns}
              rows={filteredOrders}
              rowKey={(o) =>
                o.id || o.orderCode || o.order_code || Math.random()
              }
              loading={initialLoading && orders.length === 0}
              empty={emptyState}
            />
          )}

          {/* Người dùng */}
          {activeTab === "users" && (
            <DataTable
              title="Tài khoản người dùng"
              subtitle={countLabel(
                filteredUsers.length,
                users.length,
                "tài khoản",
              )}
              toolbar={toolbarFor(
                "Tìm tên, email, số điện thoại",
                users,
                "role",
                (r) => r,
              )}
              columns={userColumns}
              rows={filteredUsers}
              rowKey={(u) => u.id || u.email || Math.random()}
              loading={initialLoading && users.length === 0}
              empty={emptyState}
            />
          )}

          {/* Giao dịch */}
          {activeTab === "transactions" && (
            <DataTable
              title="Lịch sử giao dịch"
              subtitle={countLabel(
                filteredTx.length,
                transactions.length,
                "giao dịch",
              )}
              toolbar={toolbarFor(
                "Tìm mã giao dịch, mã đơn, mã FT",
                transactions,
                "status",
                statusLabel,
              )}
              columns={txColumns}
              rows={filteredTx}
              rowKey={(t) =>
                t.id || t.transactionRef || t.transaction_ref || Math.random()
              }
              loading={initialLoading && transactions.length === 0}
              empty={emptyState}
            />
          )}

          {/* =========================================================================
          TAB 6: QUẢN LÝ BANNER QUẢNG CÁO HERO PROMO (MONGODB catalog_db: banners)
          ========================================================================= */}
          {activeTab === "banners" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-slate-500">
                  {banners.length} banner, trong đó{" "}
                  {banners.filter((b) => b.isActive !== false).length} đang hiển
                  thị
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetBanners}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-sm font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                  >
                    <RotateCcw className="w-4 h-4 text-slate-500" />
                    <span>Khôi phục bộ mẫu</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenCreateBanner}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shadow-sm transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Thêm banner</span>
                  </button>
                </div>
              </div>

              {/* Grid of Banners */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {banners.map((banner) => (
                  <div
                    key={banner.id}
                    className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between"
                  >
                    {/* Visual Preview (Bản xem trước khớp Carousel Trang Chủ) */}
                    <div
                      className={`relative p-6 text-white bg-gradient-to-r ${
                        banner.bgGradient ||
                        "from-slate-900 via-amber-950 to-slate-900"
                      } min-h-[210px] flex flex-col justify-between overflow-hidden`}
                    >
                      {banner.image && (
                        <img
                          src={banner.image}
                          alt={banner.title}
                          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/60 to-transparent pointer-events-none" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30 pointer-events-none" />

                      <div className="relative z-10">
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            <span className="inline-flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-black px-3 py-1 rounded-full text-[11px] uppercase tracking-wider shadow">
                              <i
                                className={`fa-solid ${banner.badgeIcon || "fa-bolt"} text-[10px]`}
                              ></i>
                              <span className="truncate">{banner.badge}</span>
                            </span>
                            {banner.secondaryBadge && (
                              <span className="inline-flex items-center bg-black/40 backdrop-blur-md text-amber-300 border border-amber-400/30 px-2.5 py-0.5 rounded-full text-[11px] font-bold truncate max-w-[220px]">
                                {banner.secondaryBadge}
                              </span>
                            )}
                          </div>

                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-bold shrink-0 ${
                              banner.isActive !== false
                                ? "bg-emerald-400 text-slate-950"
                                : "bg-slate-800 text-white"
                            }`}
                          >
                            {banner.isActive !== false
                              ? "● Đang hiển thị"
                              : "○ Đang ẩn"}
                          </span>
                        </div>

                        <h4 className="text-lg font-black leading-tight drop-shadow-sm line-clamp-2">
                          {banner.title}
                        </h4>
                        <p className="text-xs text-slate-200 mt-1 line-clamp-1">
                          {banner.subtitle}
                        </p>
                      </div>

                      <div className="relative z-10 flex items-end justify-between mt-4">
                        <div className="bg-black/40 backdrop-blur-md border border-white/20 px-3 py-1.5 rounded-xl">
                          <div className="text-[10px] text-amber-300 uppercase font-semibold">
                            {banner.priceLabel || "Giá trọn gói chỉ từ"}
                          </div>
                          <div className="flex items-baseline gap-2">
                            <span className="text-xl font-extrabold text-white">
                              {banner.price
                                ? `${Number(banner.price).toLocaleString("vi-VN")} ₫`
                                : banner.priceDisplay || "Liên hệ"}
                            </span>
                            {Number(banner.originalPrice) >
                              Number(banner.price) && (
                              <span className="text-[11px] text-slate-300 line-through">
                                {Number(banner.originalPrice).toLocaleString(
                                  "vi-VN",
                                )}{" "}
                                ₫
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="bg-brand-red text-white text-xs font-bold px-4 py-2 rounded-full shadow-md">
                          {banner.buttonText || "Khám phá ngay"} →
                        </span>
                      </div>
                    </div>

                    {/* Banner Metadata & Action Bar */}
                    <div className="p-5 bg-white space-y-4">
                      <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-700">
                            {banner.id}
                          </span>
                          <span>•</span>
                          <span>
                            Thứ tự:{" "}
                            <strong className="text-slate-800">
                              {banner.sortOrder || 1}
                            </strong>
                          </span>
                        </div>

                        {banner.hotline && (
                          <span className="font-semibold text-slate-700 flex items-center gap-1">
                            <PhoneCall className="w-3.5 h-3.5 text-rose-600" />
                            {banner.hotline}
                          </span>
                        )}
                      </div>

                      {/* Tour Link Info */}
                      <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-xs text-slate-600">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-xs text-slate-400 uppercase font-bold block mb-0.5">
                              Trang Giới Thiệu Tour Liên Kết:
                            </span>
                            <p className="font-bold text-slate-900 line-clamp-1">
                              {banner.tour?.title || banner.title}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Mã:{" "}
                              <strong className="font-mono text-blue-600">
                                {banner.tour?.code || "NDSGN846"}
                              </strong>{" "}
                              • Thời lượng: {banner.tour?.duration || "4N3Đ"} •
                              Khởi hành: {banner.tour?.departure || "Hà Nội"}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setPreviewTour(banner.tour || banner)
                            }
                            className="p-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 transition cursor-pointer flex-shrink-0"
                            title="Xem trang giới thiệu tour như khách hàng thấy"
                            aria-label="Xem trước trang giới thiệu tour"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={banner.isActive !== false}
                            aria-label={`Hiển thị banner ${banner.title}`}
                            onClick={() => handleToggleBannerActive(banner)}
                            className={`relative w-10 h-6 rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 ${
                              banner.isActive !== false
                                ? "bg-emerald-500"
                                : "bg-slate-300"
                            }`}
                          >
                            <span
                              className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                                banner.isActive !== false ? "translate-x-4" : ""
                              }`}
                            />
                          </button>
                          <span className="text-sm text-slate-600">
                            {banner.isActive !== false
                              ? "Đang hiển thị"
                              : "Đang ẩn"}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditBanner(banner)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                          >
                            <Edit3 className="w-4 h-4" />
                            <span>Chỉnh sửa</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteBanner(banner)}
                            aria-label={`Xóa banner ${banner.title}`}
                            title="Xóa banner"
                            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Modal / Form Chỉnh Sửa & Thêm Mới Banner */}
              {isFormOpen && bannerForm && (
                <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="banner-form-title"
                    className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-slate-200 my-auto animate-in zoom-in-95 max-h-[92vh] flex flex-col"
                  >
                    <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4">
                      <div>
                        <h3
                          id="banner-form-title"
                          className="text-lg font-bold text-slate-900"
                        >
                          {editingBannerId
                            ? "Chỉnh sửa banner"
                            : "Thêm banner mới"}
                        </h3>
                        <p className="text-sm text-slate-500 mt-0.5">
                          Banner hiển thị ở đầu trang chủ. Khi khách bấm vào,
                          trang giới thiệu tour sẽ mở ra.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={requestCloseForm}
                        aria-label="Đóng"
                        className="w-9 h-9 shrink-0 rounded-full text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div
                      role="tablist"
                      aria-label="Các phần của banner"
                      className="flex border-b border-slate-100 bg-slate-50 px-4 sm:px-6 pt-2 overflow-x-auto"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={formTab === "banner"}
                        onClick={() => setFormTab("banner")}
                        className={`pb-3 px-4 font-semibold text-sm border-b-2 transition cursor-pointer flex items-center gap-2 focus-visible:outline-none focus-visible:text-rose-700 ${
                          formTab === "banner"
                            ? "border-rose-600 text-rose-700"
                            : "border-transparent text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        <Layers className="w-4 h-4" />
                        <span>Banner ngoài trang chủ</span>
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={formTab === "tour"}
                        onClick={() => setFormTab("tour")}
                        className={`pb-3 px-4 font-semibold text-sm border-b-2 transition cursor-pointer flex items-center gap-2 focus-visible:outline-none focus-visible:text-rose-700 ${
                          formTab === "tour"
                            ? "border-rose-600 text-rose-700"
                            : "border-transparent text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        <MapPin className="w-4 h-4" />
                        <span>Trang giới thiệu tour</span>
                      </button>
                    </div>

                    <form
                      onSubmit={handleSaveBanner}
                      className="flex-1 min-h-0 flex flex-col text-sm"
                    >
                      <div className="p-6 overflow-y-auto space-y-5 flex-1">
                        {/* TAB 1: CẤU HÌNH BANNER NGOÀI TRANG CHỦ */}
                        {formTab === "banner" && (
                          <div className="space-y-4">
                            {/* Tiêu đề & Phụ đề */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <label className="block font-bold text-slate-700 mb-1">
                                  Tiêu đề chính Banner *
                                </label>
                                <input
                                  type="text"
                                  value={bannerForm.title}
                                  onChange={(e) =>
                                    setBannerForm({
                                      ...bannerForm,
                                      title: e.target.value,
                                    })
                                  }
                                  required
                                  placeholder="Ví dụ: Hà Nội - Ahmedabad"
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 font-semibold text-slate-800"
                                />
                              </div>

                              <div>
                                <label className="block font-bold text-slate-700 mb-1">
                                  Nội dung giới thiệu / Phụ đề
                                </label>
                                <input
                                  type="text"
                                  value={bannerForm.subtitle}
                                  onChange={(e) =>
                                    setBannerForm({
                                      ...bannerForm,
                                      subtitle: e.target.value,
                                    })
                                  }
                                  placeholder="Ví dụ: Hành trình huyền bí & di sản thế giới"
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                                />
                              </div>
                            </div>

                            {/* Nhãn nổi bật (Badge) & Icon */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <label className="block font-bold text-slate-700 mb-1">
                                  Nhãn nổi bật (Badge)
                                </label>
                                <input
                                  type="text"
                                  value={bannerForm.badge}
                                  onChange={(e) =>
                                    setBannerForm({
                                      ...bannerForm,
                                      badge: e.target.value,
                                    })
                                  }
                                  placeholder="Ví dụ: Khám phá cung đường vàng, Miễn Visa..."
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                                />
                              </div>

                              <div>
                                <label className="block font-bold text-slate-700 mb-1">
                                  Icon biểu tượng nhãn
                                </label>
                                <div className="flex flex-wrap gap-1.5 pt-0.5">
                                  {PRESET_ICONS.map((p) => (
                                    <button
                                      key={p.icon}
                                      type="button"
                                      onClick={() =>
                                        setBannerForm({
                                          ...bannerForm,
                                          badgeIcon: p.icon,
                                        })
                                      }
                                      className={`px-2.5 py-1 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                                        bannerForm.badgeIcon === p.icon
                                          ? "bg-amber-100 border-amber-300 text-amber-900 font-bold"
                                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                                      }`}
                                    >
                                      <i
                                        className={`fa-solid ${p.icon} text-xs`}
                                      ></i>
                                      <span>{p.label}</span>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>

                            {/* Nhãn nổi phụ & Nhãn ưu đãi góc phải (Carousel) */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <label className="block font-bold text-slate-700 mb-1">
                                  Nhãn nổi phụ (Floating Badge)
                                </label>
                                <input
                                  type="text"
                                  value={bannerForm.secondaryBadge || ""}
                                  onChange={(e) =>
                                    setBannerForm({
                                      ...bannerForm,
                                      secondaryBadge: e.target.value,
                                    })
                                  }
                                  placeholder="Ví dụ: ★ Top 1 Vịnh Biển Đẹp Nhất Thế Giới"
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                                />
                              </div>

                              <div>
                                <label className="block font-bold text-slate-700 mb-1">
                                  Nhãn ưu đãi góc phải
                                </label>
                                <input
                                  type="text"
                                  value={bannerForm.dealBadge || ""}
                                  onChange={(e) =>
                                    setBannerForm({
                                      ...bannerForm,
                                      dealBadge: e.target.value,
                                    })
                                  }
                                  placeholder="Ví dụ: Tiết kiệm tới 35% (bỏ trống nếu dùng đếm ngược)"
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                                />
                              </div>
                            </div>

                            {/* Mức giá hiển thị & Chữ nút bấm */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                              <div>
                                <label className="block font-bold text-slate-700 mb-1">
                                  Giá số (VND tính đơn hàng)
                                </label>
                                <input
                                  type="number"
                                  value={bannerForm.price}
                                  onChange={(e) =>
                                    setBannerForm({
                                      ...bannerForm,
                                      price: Number(e.target.value),
                                    })
                                  }
                                  placeholder="3290000"
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 font-bold text-amber-700"
                                />
                              </div>

                              <div>
                                <label className="block font-bold text-slate-700 mb-1">
                                  Giá gốc gạch ngang (VND)
                                </label>
                                <input
                                  type="number"
                                  value={bannerForm.originalPrice || 0}
                                  onChange={(e) =>
                                    setBannerForm({
                                      ...bannerForm,
                                      originalPrice: Number(e.target.value),
                                    })
                                  }
                                  placeholder="4800000"
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                                />
                              </div>

                              <div>
                                <label className="block font-bold text-slate-700 mb-1">
                                  Chữ trên nút bấm
                                </label>
                                <input
                                  type="text"
                                  value={bannerForm.buttonText}
                                  onChange={(e) =>
                                    setBannerForm({
                                      ...bannerForm,
                                      buttonText: e.target.value,
                                    })
                                  }
                                  placeholder="Ví dụ: Khám phá ngay, Săn Deal Hot"
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                                />
                              </div>
                            </div>

                            {/* Nhãn giá, Giá ngắn gọn & Đếm ngược */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                              <div>
                                <label className="block font-bold text-slate-700 mb-1">
                                  Nhãn tiêu đề giá
                                </label>
                                <input
                                  type="text"
                                  value={bannerForm.priceLabel || ""}
                                  onChange={(e) =>
                                    setBannerForm({
                                      ...bannerForm,
                                      priceLabel: e.target.value,
                                    })
                                  }
                                  placeholder="Giá trọn gói chỉ từ"
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                                />
                              </div>

                              <div>
                                <label className="block font-bold text-slate-700 mb-1">
                                  Giá hiển thị thay thế
                                </label>
                                <input
                                  type="text"
                                  value={bannerForm.priceDisplay}
                                  onChange={(e) =>
                                    setBannerForm({
                                      ...bannerForm,
                                      priceDisplay: e.target.value,
                                    })
                                  }
                                  placeholder="3.290.000 ₫"
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                                />
                              </div>

                              <div>
                                <label className="block font-bold text-slate-700 mb-1">
                                  Đếm ngược ưu đãi (giây)
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  value={bannerForm.countdownSeconds || 0}
                                  onChange={(e) =>
                                    setBannerForm({
                                      ...bannerForm,
                                      countdownSeconds: Math.max(
                                        0,
                                        Number(e.target.value),
                                      ),
                                    })
                                  }
                                  placeholder="0 (tắt) hoặc 7200"
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                                />
                              </div>
                            </div>

                            {/* Tông màu nhấn Carousel */}
                            <div>
                              <label className="block font-bold text-slate-700 mb-1.5">
                                Tông màu nhấn Carousel (Badge & Giá)
                              </label>
                              <div className="flex flex-wrap gap-2">
                                {PRESET_TONES.map((t) => (
                                  <button
                                    key={t.val}
                                    type="button"
                                    onClick={() =>
                                      setBannerForm({
                                        ...bannerForm,
                                        accentTone: t.val,
                                      })
                                    }
                                    className={`px-3 py-2 rounded-xl border text-xs flex items-center gap-2 transition cursor-pointer ${
                                      (bannerForm.accentTone || "amber") ===
                                      t.val
                                        ? "border-rose-600 bg-rose-50/60 font-bold text-slate-900 ring-1 ring-rose-600"
                                        : "border-slate-200 hover:bg-slate-50 text-slate-700 font-medium"
                                    }`}
                                  >
                                    <span
                                      className={`w-3.5 h-3.5 rounded-full ${t.dot}`}
                                    />
                                    <span>{t.label}</span>
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Tông màu Gradient nền */}
                            <div>
                              <label className="block font-bold text-slate-700 mb-1.5">
                                Tông màu Gradient nền (khi chưa tải ảnh)
                              </label>
                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                {PRESET_GRADIENTS.map((g) => (
                                  <button
                                    key={g.val}
                                    type="button"
                                    onClick={() =>
                                      setBannerForm({
                                        ...bannerForm,
                                        bgGradient: g.val,
                                      })
                                    }
                                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition cursor-pointer ${
                                      bannerForm.bgGradient === g.val
                                        ? "border-rose-600 bg-blue-50/50 shadow-xs ring-1 ring-rose-600"
                                        : "border-slate-200 hover:bg-slate-50"
                                    }`}
                                  >
                                    <span
                                      className={`w-4 h-4 rounded-full ${g.dot} shrink-0`}
                                    ></span>
                                    <span className="font-semibold text-slate-800 truncate">
                                      {g.label}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Đường dẫn ảnh Banner & Presets chọn nhanh */}
                            <div>
                              <label className="block font-bold text-slate-700 mb-1">
                                Đường dẫn ảnh Banner (Image URL)
                              </label>
                              <input
                                type="url"
                                value={bannerForm.image}
                                onChange={(e) =>
                                  setBannerForm({
                                    ...bannerForm,
                                    image: e.target.value,
                                  })
                                }
                                placeholder="https://images.unsplash.com/..."
                                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800 font-mono text-xs"
                              />

                              <div className="mt-2">
                                <span className="text-xs text-slate-400 font-bold uppercase block mb-1">
                                  Chọn nhanh ảnh phong cảnh mẫu chất lượng cao:
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                  {PRESET_IMAGES.map((img) => (
                                    <button
                                      key={img.url}
                                      type="button"
                                      onClick={() =>
                                        setBannerForm({
                                          ...bannerForm,
                                          image: img.url,
                                        })
                                      }
                                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition cursor-pointer"
                                    >
                                      {img.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>

                            {/* Hotline & Thứ tự hiển thị */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                              <div>
                                <label className="block font-bold text-slate-700 mb-1">
                                  Hotline tư vấn
                                </label>
                                <input
                                  type="text"
                                  value={bannerForm.hotline}
                                  onChange={(e) =>
                                    setBannerForm({
                                      ...bannerForm,
                                      hotline: e.target.value,
                                    })
                                  }
                                  placeholder="1800 646 888"
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                                />
                              </div>

                              <div>
                                <label className="block font-bold text-slate-700 mb-1">
                                  Thứ tự sắp xếp (Sort Order)
                                </label>
                                <input
                                  type="number"
                                  value={bannerForm.sortOrder}
                                  onChange={(e) =>
                                    setBannerForm({
                                      ...bannerForm,
                                      sortOrder: Number(e.target.value),
                                    })
                                  }
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                                />
                              </div>
                            </div>

                            {/* Checkbox Bật / Tắt */}
                            <div className="pt-2">
                              <label className="inline-flex items-center gap-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={bannerForm.isActive !== false}
                                  onChange={(e) =>
                                    setBannerForm({
                                      ...bannerForm,
                                      isActive: e.target.checked,
                                    })
                                  }
                                  className="w-4 h-4 rounded text-rose-600 focus:ring-rose-600"
                                />
                                <span className="font-bold text-slate-800 text-xs">
                                  Kích hoạt hiển thị ngay trên Trang Chủ
                                </span>
                              </label>
                            </div>
                          </div>
                        )}

                        {/* TAB 2: THÔNG TIN TOUR GIỚI THIỆU CHI TIẾT KHI KHÁCH CLICK VÀO */}
                        {formTab === "tour" && (
                          <div className="space-y-4">
                            <div className="p-3 bg-blue-50 border border-blue-200 rounded-2xl text-slate-700 text-xs flex items-center gap-2.5">
                              <MapPin className="w-4 h-4 text-rose-600 shrink-0" />
                              <span>
                                Khi người dùng nhấp vào banner này trên trang
                                chủ, hệ thống sẽ mở{" "}
                                <strong>Trang giới thiệu chi tiết tour</strong>{" "}
                                này để người dùng tìm hiểu thông tin và bấm Đặt
                                lịch.
                              </span>
                            </div>

                            {/* Tên tour & Mã tour */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                              <div className="sm:col-span-2">
                                <label className="block font-bold text-slate-700 mb-1">
                                  Tên Tour giới thiệu chi tiết *
                                </label>
                                <input
                                  type="text"
                                  value={bannerForm.tour?.title || ""}
                                  onChange={(e) =>
                                    setBannerForm({
                                      ...bannerForm,
                                      tour: {
                                        ...(bannerForm.tour || {}),
                                        title: e.target.value,
                                      },
                                    })
                                  }
                                  placeholder="Ví dụ: Hà Nội - Ahmedabad: Hành trình huyền bí & Di sản thế giới"
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 font-semibold text-slate-800"
                                />
                              </div>

                              <div>
                                <label className="block font-bold text-slate-700 mb-1">
                                  Mã tour (Tour Code)
                                </label>
                                <input
                                  type="text"
                                  value={bannerForm.tour?.code || ""}
                                  onChange={(e) =>
                                    setBannerForm({
                                      ...bannerForm,
                                      tour: {
                                        ...(bannerForm.tour || {}),
                                        code: e.target.value,
                                      },
                                    })
                                  }
                                  placeholder="NDSGN846"
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 font-mono text-slate-800"
                                />
                              </div>
                            </div>

                            {/* Điểm đến, Thời lượng, Khởi hành, Phương tiện */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                              <div>
                                <label className="block font-bold text-slate-700 mb-1">
                                  Điểm đến
                                </label>
                                <input
                                  type="text"
                                  value={bannerForm.tour?.location || ""}
                                  onChange={(e) =>
                                    setBannerForm({
                                      ...bannerForm,
                                      tour: {
                                        ...(bannerForm.tour || {}),
                                        location: e.target.value,
                                      },
                                    })
                                  }
                                  placeholder="Ấn Độ / Nga / Đà Nẵng"
                                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                                />
                              </div>

                              <div>
                                <label className="block font-bold text-slate-700 mb-1">
                                  Thời gian
                                </label>
                                <input
                                  type="text"
                                  value={bannerForm.tour?.duration || ""}
                                  onChange={(e) =>
                                    setBannerForm({
                                      ...bannerForm,
                                      tour: {
                                        ...(bannerForm.tour || {}),
                                        duration: e.target.value,
                                      },
                                    })
                                  }
                                  placeholder="5 ngày 4 đêm"
                                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                                />
                              </div>

                              <div>
                                <label className="block font-bold text-slate-700 mb-1">
                                  Khởi hành
                                </label>
                                <input
                                  type="text"
                                  value={bannerForm.tour?.departure || ""}
                                  onChange={(e) =>
                                    setBannerForm({
                                      ...bannerForm,
                                      tour: {
                                        ...(bannerForm.tour || {}),
                                        departure: e.target.value,
                                      },
                                    })
                                  }
                                  placeholder="Hà Nội"
                                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                                />
                              </div>

                              <div>
                                <label className="block font-bold text-slate-700 mb-1">
                                  Phương tiện
                                </label>
                                <input
                                  type="text"
                                  value={bannerForm.tour?.transport || ""}
                                  onChange={(e) =>
                                    setBannerForm({
                                      ...bannerForm,
                                      tour: {
                                        ...(bannerForm.tour || {}),
                                        transport: e.target.value,
                                      },
                                    })
                                  }
                                  placeholder="Máy bay & Xe 5 sao"
                                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                                />
                              </div>
                            </div>

                            {/* Mô tả hành trình */}
                            <div>
                              <label className="block font-bold text-slate-700 mb-1">
                                Mô tả hành trình giới thiệu
                              </label>
                              <textarea
                                rows={3}
                                value={bannerForm.tour?.description || ""}
                                onChange={(e) =>
                                  setBannerForm({
                                    ...bannerForm,
                                    tour: {
                                      ...(bannerForm.tour || {}),
                                      description: e.target.value,
                                    },
                                  })
                                }
                                placeholder="Nhập mô tả hành trình, điểm tham quan nổi bật và trải nghiệm văn hoá..."
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800"
                              />
                            </div>

                            {/* Danh sách Highlights (Điểm nhấn) */}
                            <div>
                              <label className="block font-bold text-slate-700 mb-1">
                                Các trải nghiệm nổi bật (Highlights - Phân tách
                                bằng dấu phẩy hoặc xuống dòng)
                              </label>
                              <textarea
                                rows={3}
                                value={
                                  Array.isArray(bannerForm.tour?.highlights)
                                    ? bannerForm.tour.highlights.join("\n")
                                    : bannerForm.tour?.highlights || ""
                                }
                                onChange={(e) => {
                                  const lines = e.target.value
                                    .split("\n")
                                    .filter((l) => l.trim().length > 0);
                                  setBannerForm({
                                    ...bannerForm,
                                    tour: {
                                      ...(bannerForm.tour || {}),
                                      highlights: lines,
                                    },
                                  });
                                }}
                                placeholder="Vé máy bay khứ hồi thẳng&#10;Khách sạn 4-5 sao trung tâm&#10;Tham quan di sản UNESCO&#10;Bảo hiểm du lịch quốc tế 1 tỷ đồng"
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 bg-slate-50 text-slate-800 font-mono text-xs"
                              />
                            </div>

                            {/* Nút xem thử popup tour */}
                            <div className="pt-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewTour({
                                    ...(bannerForm.tour || {}),
                                    title:
                                      bannerForm.tour?.title ||
                                      bannerForm.title,
                                    image: bannerForm.image,
                                    price: bannerForm.price,
                                  })
                                }
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>
                                  Xem thử giao diện Pop-up Giới Thiệu Tour
                                </span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Thanh hành động cố định, luôn nhìn thấy khi cuộn form */}
                      <div className="px-6 py-4 border-t border-slate-100 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                        <div className="min-h-5 text-sm">
                          {formError && (
                            <p
                              role="alert"
                              className="text-rose-600 flex items-center gap-1.5"
                            >
                              <AlertTriangle className="w-4 h-4 shrink-0" />
                              <span>{formError}</span>
                            </p>
                          )}
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={requestCloseForm}
                            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                          >
                            Hủy
                          </button>
                          <button
                            type="submit"
                            disabled={isSavingBanner}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shadow-sm transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
                          >
                            {isSavingBanner ? (
                              <>
                                <RefreshCw className="w-4 h-4 animate-spin" />
                                <span>Đang lưu…</span>
                              </>
                            ) : (
                              <>
                                <Save className="w-4 h-4" />
                                <span>Lưu banner</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Test Tour Quick View Modal right inside Admin */}
              {previewTour && (
                <TourQuickViewModal
                  tour={previewTour}
                  isOpen={Boolean(previewTour)}
                  onClose={() => setPreviewTour(null)}
                  onBookNow={() => {
                    alert(
                      `Khách hàng click "Đặt tour ngay" sẽ mở form đặt chỗ cho tour "${previewTour.title}".`,
                    );
                    setPreviewTour(null);
                  }}
                />
              )}
            </div>
          )}

          <footer className="mt-10 pt-5 border-t border-slate-200 text-xs text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>VietVoyage Admin Portal, phiên bản 1.0.0</span>
            <span>
              {serviceCount > 0
                ? `${serviceCount} microservices đang kết nối`
                : "Chưa có dữ liệu dịch vụ"}
            </span>
          </footer>
        </section>
      </div>
    </div>
  );
}
