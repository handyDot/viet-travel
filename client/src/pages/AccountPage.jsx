import React, { useState, useEffect } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  AlertTriangle,
  CalendarCheck,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Home,
  KeyRound,
  Loader2,
  Luggage,
  Mail,
  MapPin,
  MapPinned,
  Phone,
  QrCode,
  RefreshCw,
  Save,
  Shield,
  Ticket,
  Trash2,
  User,
  UserPen,
  Users,
  X,
} from "lucide-react";
import {
  PROVINCES,
  getDistricts,
  findProvince,
  formatAddress,
  parseAddress,
} from "../data/vietnamLocations";
import {
  PasswordStrengthBar,
  calcPasswordStrength,
  getPasswordValidationError,
} from "../components/auth";

const ACCOUNT_TAB_LABELS = {
  profile: "Thông tin tài khoản",
  bookings: "Đơn hàng & Tour đã đặt",
  itineraries: "Lịch trình",
  password: "Đổi mật khẩu",
};

const ITINERARY_TIER_LABELS = {
  economy: "Tiết kiệm",
  medium: "Trung bình",
  luxury: "Cao cấp",
};

export default function AccountPage({
  currentUser,
  onUpdateUser,
  onShowToast,
  onOpenPayment,
  onOrderUpdated,
  onNavigateHome,
}) {
  const { tab: urlTab } = useParams();
  const location = useLocation();
  const activeTab = ACCOUNT_TAB_LABELS[urlTab] ? urlTab : "profile";

  // Profile Form State
  const [fullName, setFullName] = useState(currentUser?.fullName || "");
  const [phone, setPhone] = useState(currentUser?.phone || "");
  const [email] = useState(currentUser?.email || "");

  // Khởi tạo Tỉnh/Thành và Quận/Huyện từ currentUser
  const parseUserLocation = (user) => {
    if (!user) return { province: "", district: "" };
    if (user.province) {
      const match = findProvince(user.province);
      return {
        province: match ? match.tentinhmoi : user.province,
        district: user.district || "",
      };
    }
    const parsed = parseAddress(user.address || user.city || "");
    const match = findProvince(parsed.province);
    return {
      province: match ? match.tentinhmoi : parsed.province || "",
      district: parsed.district || "",
    };
  };

  const initialLoc = parseUserLocation(currentUser);
  const [province, setProvince] = useState(initialLoc.province);
  const [district, setDistrict] = useState(initialLoc.district);
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  const handleProvinceChange = (e) => {
    const newProv = e.target.value;
    setProvince(newProv);
    setDistrict("");
  };

  const availableDistricts = getDistricts(province);

  // Password Form State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState(null);

  // Bookings State
  const [bookings, setBookings] = useState([]);
  const [bookingFilter, setBookingFilter] = useState("ALL"); // 'ALL' | 'CONFIRMED' | 'PENDING_PAYMENT' | 'CANCELLED'
  const [isLoadingBookings, setIsLoadingBookings] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [isSendingTicket, setIsSendingTicket] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const [confirmCancelOrder, setConfirmCancelOrder] = useState(null);

  // Saved AI Itineraries State
  const [itineraries, setItineraries] = useState([]);
  const [isLoadingItineraries, setIsLoadingItineraries] = useState(false);
  const [expandedItineraryId, setExpandedItineraryId] = useState(null);
  const [deletingItineraryId, setDeletingItineraryId] = useState(null);

  // Sync profile when currentUser changes
  useEffect(() => {
    if (currentUser) {
      setFullName(currentUser.fullName || "");
      setPhone(currentUser.phone || "");
      const loc = parseUserLocation(currentUser);
      setProvince(loc.province);
      setDistrict(loc.district);
    }
  }, [currentUser]);

  // Fetch bookings from Booking Service
  const fetchBookings = async () => {
    setIsLoadingBookings(true);
    try {
      if (!currentUser?.email && !currentUser?.id) {
        setBookings([]);
        onOrderUpdated?.([]);
        return;
      }
      const targetEmail = (currentUser?.email || "").trim().toLowerCase();
      const targetId = currentUser?.id
        ? String(currentUser.id).trim().toLowerCase()
        : "";
      const res = await fetch(
        `/api/v1/bookings?customerEmail=${encodeURIComponent(targetEmail)}&userId=${encodeURIComponent(currentUser?.id || "")}`,
      );
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        const ownOrders = data.data.filter((o) => {
          const matchesEmail =
            Boolean(targetEmail) &&
            (o.customerEmail || "").trim().toLowerCase() === targetEmail;
          const matchesUserId =
            Boolean(targetId) &&
            Boolean(o.userId) &&
            String(o.userId).trim().toLowerCase() === targetId;
          return matchesEmail || matchesUserId;
        });
        setBookings(ownOrders);
        onOrderUpdated?.(ownOrders);
      }
    } catch {
      // Fallback
    } finally {
      setIsLoadingBookings(false);
    }
  };

  useEffect(() => {
    if (activeTab === "bookings") {
      fetchBookings();
    }
  }, [activeTab, currentUser, location.key]);

  const fetchItineraries = async () => {
    if (!currentUser?.id) {
      setItineraries([]);
      return;
    }
    setIsLoadingItineraries(true);
    try {
      const res = await fetch(
        `/api/v1/itineraries?userId=${encodeURIComponent(currentUser.id)}`,
      );
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setItineraries(json.data);
      }
    } catch {
      // Fallback
    } finally {
      setIsLoadingItineraries(false);
    }
  };

  useEffect(() => {
    if (activeTab === "itineraries") {
      fetchItineraries();
    }
  }, [activeTab, currentUser, location.key]);

  const handleDeleteItinerary = async (itineraryId) => {
    setDeletingItineraryId(itineraryId);
    try {
      const res = await fetch(
        `/api/v1/itineraries/${encodeURIComponent(itineraryId)}`,
        { method: "DELETE" },
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Không thể xóa lịch trình lúc này.");
      }
      setItineraries((prev) => prev.filter((item) => item.id !== itineraryId));
      if (expandedItineraryId === itineraryId) {
        setExpandedItineraryId(null);
      }
      onShowToast?.("Đã xóa lịch trình đã lưu.", "success");
    } catch (err) {
      onShowToast?.(err.message || "Không thể xóa lịch trình.", "error");
    } finally {
      setDeletingItineraryId(null);
    }
  };

  const handleCancelOrder = async (orderId) => {
    setCancellingId(orderId);
    try {
      const token = localStorage.getItem("bambootravel_token") || "";
      const headers = { "Content-Type": "application/json" };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch(`/api/v1/bookings/${orderId}/cancel`, {
        method: "POST",
        headers,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Không thể hủy đơn hàng lúc này.");
      }
      setConfirmCancelOrder(null);
      await fetchBookings();
      onShowToast?.(`Đã hủy đơn hàng ${orderId}.`, "success");
    } catch (err) {
      onShowToast?.(err.message || "Không thể hủy đơn hàng.", "error");
    } finally {
      setCancellingId(null);
    }
  };

  const handleSendETicket = async (order) => {
    const orderId = order?.id || order?.orderCode;
    if (!orderId) return;

    const targetEmail =
      (order.customerEmail || "").trim().toLowerCase() ||
      currentUser?.email ||
      "";

    setIsSendingTicket(true);
    try {
      const token = localStorage.getItem("bambootravel_token") || "";
      const headers = { "Content-Type": "application/json" };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch(
        `/api/v1/bookings/${encodeURIComponent(orderId)}/send-ticket`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({ email: targetEmail }),
        },
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Không thể gửi vé điện tử lúc này.");
      }

      onShowToast?.(
        data.message || `Đã gửi vé điện tử đến địa chỉ ${targetEmail}.`,
        "success",
      );
      setSelectedTicket(null);
    } catch (err) {
      onShowToast?.(err.message || "Không thể gửi vé điện tử.", "error");
    } finally {
      setIsSendingTicket(false);
    }
  };

  // Handle Save Profile
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setIsUpdatingProfile(true);

    try {
      const token = localStorage.getItem("bambootravel_token") || "";
      if (!token) {
        throw new Error(
          "Phiên đăng nhập chưa được xác thực. Vui lòng đăng nhập lại để cập nhật thông tin.",
        );
      }

      const formattedAddress = formatAddress(district, province);
      const res = await fetch("/api/v1/auth/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          province,
          district,
          address: formattedAddress,
          city: province,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Cập nhật thông tin thất bại");
      }

      if (onUpdateUser) {
        onUpdateUser({
          ...currentUser,
          ...(data.user || {}),
          fullName: fullName.trim(),
          phone: phone.trim(),
          province,
          district,
          address: formattedAddress,
          city: province,
        });
      } else {
        onShowToast?.("Cập nhật thông tin tài khoản thành công.", "success");
      }
    } catch (err) {
      onShowToast?.(err.message || "Cập nhật thông tin thất bại.", "error");
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  // Handle Change Password
  const newPasswordStrength = calcPasswordStrength(newPassword);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError(null);

    const passwordValidationErr = getPasswordValidationError(
      newPasswordStrength,
      "Mật khẩu mới",
    );
    if (passwordValidationErr) {
      setPasswordError(passwordValidationErr);
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Mật khẩu mới và xác nhận mật khẩu không khớp");
      return;
    }

    setIsChangingPassword(true);

    try {
      const token = localStorage.getItem("bambootravel_token") || "";
      if (!token) {
        throw new Error(
          "Phiên đăng nhập chưa được xác thực. Vui lòng đăng nhập lại để đổi mật khẩu.",
        );
      }

      const res = await fetch("/api/v1/auth/change-password", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Đổi mật khẩu thất bại");
      }

      onShowToast?.("Đổi mật khẩu thành công.", "success");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPasswordError(err.message);
    } finally {
      setIsChangingPassword(false);
    }
  };

  const formatVND = (num) =>
    new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(num || 0);

  // Filtered Bookings
  const filteredBookings = bookings.filter((b) => {
    if (bookingFilter === "ALL") return true;
    if (bookingFilter === "CONFIRMED") {
      return b.status === "CONFIRMED" || b.status === "SUCCESS";
    }
    if (bookingFilter === "PENDING_PAYMENT") {
      return b.status === "PENDING_PAYMENT" || b.status === "INITIATED";
    }
    return b.status === bookingFilter;
  });

  const countConfirmed = bookings.filter((b) => b.status === "CONFIRMED" || b.status === "SUCCESS").length;
  const countPending = bookings.filter((b) => b.status === "PENDING_PAYMENT" || b.status === "INITIATED").length;
  const countCancelled = bookings.filter((b) => b.status === "CANCELLED").length;

  const NAV = [
    { id: "profile", label: "Thông tin cá nhân", Icon: UserPen },
    { id: "bookings", label: "Đơn đặt chỗ", Icon: Luggage },
    { id: "itineraries", label: "Lịch trình", Icon: MapPinned },
    { id: "password", label: "Đổi mật khẩu", Icon: KeyRound },
  ];

  const FILTERS = [
    { id: "ALL", label: "Tất cả", count: bookings.length },
    { id: "PENDING_PAYMENT", label: "Chờ thanh toán", count: countPending },
    { id: "CONFIRMED", label: "Đã xác nhận", count: countConfirmed },
    { id: "CANCELLED", label: "Đã huỷ", count: countCancelled },
  ];

  const inputBase =
    "w-full rounded-xl border border-slate-300 bg-white py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-bamboo-700 focus:outline-none focus:ring-1 focus:ring-bamboo-700";
  const labelClass = "mb-1.5 block text-xs text-slate-600";

  const formatDay = (value) => {
    const m = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? `${m[3]}/${m[2]}/${m[1]}` : value;
  };

  // Tên gọi: từ cuối của họ tên (bỏ phần trong ngoặc như "(Admin)")
  const givenName =
    (currentUser?.fullName || "").replace(/\(.*?\)/g, "").trim().split(/\s+/).pop() || "bạn";
  const initial = currentUser?.fullName ? currentUser.fullName.trim().charAt(0).toUpperCase() : "U";

  return (
    <div className="container-page py-8 sm:py-10">
      <nav className="mb-8 flex items-center gap-1.5 text-[13px] text-slate-500" aria-label="Điều hướng phân cấp">
        <button type="button" onClick={onNavigateHome} className="inline-flex items-center gap-1 transition-colors hover:text-slate-900">
          <Home className="h-3.5 w-3.5" />
          Trang chủ
        </button>
        <ChevronRight className="h-3 w-3 text-slate-400" />
        <span className="text-slate-800">{ACCOUNT_TAB_LABELS[activeTab]}</span>
      </nav>

      {/* Đầu trang */}
      <header className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-center">
        <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-bamboo-800 font-display text-4xl text-cream">
          {initial}
        </span>
        <div className="min-w-0">
          <p className="eyebrow mb-2">{currentUser?.role === "ADMIN" ? "Quản trị viên" : "Thành viên BambooTravel"}</p>
          <h1 className="font-display text-4xl leading-tight text-slate-900 sm:text-5xl">
            Xin chào, <em className="italic text-bamboo-700">{givenName}</em>
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{currentUser?.email}</span>
            </span>
            {currentUser?.phone && (
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" />
                {currentUser.phone}
              </span>
            )}
          </p>
        </div>
      </header>

      <div className="grid items-start gap-10 lg:grid-cols-12">
        {/* Menu tài khoản */}
        <aside className="lg:sticky lg:top-32 lg:col-span-3">
          <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Mục tài khoản">
            {NAV.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <Link
                  key={id}
                  to={`/account/${id}`}
                  aria-current={active ? "page" : undefined}
                  className={`flex shrink-0 items-center gap-3 rounded-full px-4 py-2.5 text-sm transition-colors lg:rounded-2xl ${
                    active
                      ? "bg-bamboo-800 text-cream"
                      : "border border-slate-300 bg-white text-slate-700 hover:border-bamboo-700 lg:border-transparent lg:bg-transparent lg:hover:bg-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                  {id === "bookings" && countPending > 0 && (
                    <span className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-medium ${active ? "bg-terracotta-600 text-cream" : "bg-terracotta-50 text-terracotta-700"}`}>
                      {countPending}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0 lg:col-span-9">
          {/* ===== Thông tin cá nhân ===== */}
          {activeTab === "profile" && (
            <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
              <h2 className="font-display text-3xl text-slate-900">Thông tin cá nhân</h2>
              <p className="mt-1 text-sm text-slate-500">Thông tin này được dùng để điền sẵn khi bạn đặt chỗ.</p>

              <form onSubmit={handleSaveProfile} className="mt-8 space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="block" htmlFor="acc-name">
                    <span className={labelClass}>Họ và tên</span>
                    <span className="relative block">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input id="acc-name" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} required autoComplete="name" className={`${inputBase} pl-10 pr-4`} />
                    </span>
                  </label>
                  <label className="block" htmlFor="acc-phone">
                    <span className={labelClass}>Số điện thoại</span>
                    <span className="relative block">
                      <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input id="acc-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09xx xxx xxx" required autoComplete="tel" className={`${inputBase} pl-10 pr-4`} />
                    </span>
                  </label>
                </div>

                <label className="block" htmlFor="acc-email">
                  <span className={labelClass}>Email đăng nhập (không thể thay đổi)</span>
                  <span className="relative block">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input id="acc-email" type="email" value={email} disabled className={`${inputBase} cursor-not-allowed bg-slate-100 pl-10 pr-4 text-slate-500`} />
                  </span>
                </label>

                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="block" htmlFor="acc-province">
                    <span className={labelClass}>Tỉnh / Thành</span>
                    <span className="relative block">
                      <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-terracotta-600" />
                      <select id="acc-province" value={province} onChange={handleProvinceChange} className={`${inputBase} cursor-pointer appearance-none pl-10 pr-9 ${province ? "" : "text-slate-500"}`}>
                        <option value="">Chọn Tỉnh / Thành</option>
                        {PROVINCES.map((prov) => (
                          <option key={prov} value={prov}>{prov}</option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    </span>
                  </label>
                  <label className="block" htmlFor="acc-district">
                    <span className={labelClass}>Quận / Huyện</span>
                    <span className="relative block">
                      <MapPinned className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <select id="acc-district" value={district} onChange={(e) => setDistrict(e.target.value)} disabled={!province} className={`${inputBase} cursor-pointer appearance-none pl-10 pr-9 disabled:cursor-not-allowed disabled:bg-slate-100 ${district ? "" : "text-slate-500"}`}>
                        <option value="">{province ? "Chọn Quận / Huyện" : "Chọn Tỉnh / Thành trước"}</option>
                        {availableDistricts.map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    </span>
                  </label>
                </div>

                <div className="flex justify-end border-t border-slate-200 pt-6">
                  <button type="submit" disabled={isUpdatingProfile} className="btn-primary px-6 py-3">
                    {isUpdatingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    {isUpdatingProfile ? "Đang lưu…" : "Lưu thay đổi"}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* ===== Đơn đặt chỗ ===== */}
          {activeTab === "bookings" && (
            <section>
              <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="font-display text-3xl text-slate-900">Đơn đặt chỗ</h2>
                  <p className="mt-1 text-sm text-slate-500">Tour, khách sạn, combo và vé bạn đã đặt.</p>
                </div>
                <button
                  type="button"
                  onClick={fetchBookings}
                  disabled={isLoadingBookings}
                  className="inline-flex items-center gap-2 self-start rounded-full border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 transition-colors hover:border-bamboo-700 hover:text-bamboo-800 disabled:opacity-50 sm:self-auto"
                >
                  <RefreshCw className={`h-4 w-4 ${isLoadingBookings ? "animate-spin" : ""}`} />
                  Làm mới
                </button>
              </div>

              <div className="mb-6 flex gap-6 overflow-x-auto border-b border-slate-200 text-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist">
                {FILTERS.map((f) => {
                  const active = bookingFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setBookingFilter(f.id)}
                      className={`-mb-px shrink-0 whitespace-nowrap border-b-2 pb-3 transition-colors ${
                        active ? "border-terracotta-600 font-medium text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {f.label} <span className="text-slate-400">{f.count}</span>
                    </button>
                  );
                })}
              </div>

              {isLoadingBookings ? (
                <div className="space-y-4">
                  {[1, 2].map((n) => (
                    <div key={n} className="h-36 animate-pulse rounded-3xl border border-slate-200 bg-white" />
                  ))}
                </div>
              ) : filteredBookings.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white/60 px-6 py-16 text-center">
                  <Luggage className="mx-auto mb-4 h-10 w-10 text-slate-300" />
                  <p className="font-display text-2xl text-slate-900">Chưa có đơn nào ở đây</p>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">Hãy khám phá các hành trình và nơi nghỉ đang chờ bạn.</p>
                  <button type="button" onClick={onNavigateHome} className="btn-primary mt-6">
                    Khám phá ngay
                  </button>
                </div>
              ) : (
                <ul className="space-y-4">
                  {filteredBookings.map((order) => {
                    const firstItem = order.items && order.items[0];
                    const isConfirmed = order.status === "CONFIRMED" || order.status === "SUCCESS";
                    const isPending = order.status === "PENDING_PAYMENT" || order.status === "INITIATED";
                    const status = isConfirmed
                      ? { label: "Đã xác nhận", cls: "bg-bamboo-50 text-bamboo-800" }
                      : isPending
                        ? { label: "Chờ thanh toán", cls: "bg-terracotta-50 text-terracotta-700" }
                        : { label: "Đã huỷ", cls: "bg-slate-100 text-slate-500" };

                    return (
                      <li key={order.id} className={`rounded-3xl border bg-white transition-shadow hover:shadow-lg ${isPending ? "border-terracotta-200" : "border-slate-200"}`}>
                        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                          <div className="min-w-0 flex-1">
                            <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                              <span className={`rounded-full px-2.5 py-1 font-medium ${status.cls}`}>{status.label}</span>
                              <span className="font-mono text-slate-500">{order.id || order.orderCode}</span>
                              <span className="text-slate-400">
                                Đặt ngày {order.createdAt ? new Date(order.createdAt).toLocaleDateString("vi-VN") : "gần đây"}
                              </span>
                            </div>
                            <h3 className={`font-display text-xl leading-snug ${isConfirmed || isPending ? "text-slate-900" : "text-slate-500"}`}>
                              {firstItem ? firstItem.itemName : order.tourTitle || "Dịch vụ BambooTravel"}
                            </h3>
                            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
                              {firstItem?.checkInDate && (
                                <span className="inline-flex items-center gap-1.5">
                                  <CalendarCheck className="h-4 w-4" />
                                  {formatDay(firstItem.checkInDate)}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1.5">
                                <Users className="h-4 w-4" />
                                {firstItem?.itemType === "HOTEL"
                                  ? `${firstItem?.quantity || 1} phòng${firstItem?.metadata?.nights ? ` · ${firstItem.metadata.nights} đêm` : ""}`
                                  : firstItem?.itemType === "FLIGHT"
                                    ? `${firstItem?.metadata?.totalPassengers || firstItem?.quantity || 1} hành khách${firstItem?.metadata?.flightNumber ? ` · ${firstItem.metadata.flightNumber}` : ""}`
                                    : `${firstItem?.quantity || 1} khách`}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-end justify-between gap-4 border-t border-slate-200 pt-4 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                            <span className="font-display text-2xl text-slate-900">{formatVND(order.totalAmount || order.totalPrice)}</span>
                            {isPending ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={cancellingId === order.id}
                                  onClick={() => setConfirmCancelOrder(order)}
                                  className="rounded-full px-3 py-2 text-sm text-slate-500 transition-colors hover:text-terracotta-700 disabled:opacity-50"
                                >
                                  {cancellingId === order.id ? "Đang huỷ…" : "Huỷ đơn"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onOpenPayment && onOpenPayment(order)}
                                  className="inline-flex items-center gap-2 rounded-full bg-terracotta-600 px-4 py-2 text-sm font-medium text-cream transition-colors hover:bg-terracotta-700"
                                >
                                  <QrCode className="h-4 w-4" />
                                  Thanh toán
                                </button>
                              </div>
                            ) : isConfirmed ? (
                              <button
                                type="button"
                                onClick={() => setSelectedTicket(order)}
                                className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:border-bamboo-700 hover:text-bamboo-800"
                              >
                                <Ticket className="h-4 w-4" />
                                Vé điện tử
                              </button>
                            ) : null}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}

          {/* ===== Lịch trình AI đã lưu (tối giản) ===== */}
          {activeTab === "itineraries" && (
            <section>
              <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="font-display text-3xl text-slate-900">Lịch trình</h2>
                  <p className="mt-1 text-sm text-slate-500">Các lịch trình bạn đã lưu từ Trợ lý Du lịch.</p>
                </div>
                <button
                  type="button"
                  onClick={fetchItineraries}
                  disabled={isLoadingItineraries}
                  className="inline-flex items-center gap-2 self-start rounded-full border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 transition-colors hover:border-bamboo-700 hover:text-bamboo-800 disabled:opacity-50 sm:self-auto"
                >
                  <RefreshCw className={`h-4 w-4 ${isLoadingItineraries ? "animate-spin" : ""}`} />
                  Làm mới
                </button>
              </div>

              {isLoadingItineraries ? (
                <div className="space-y-4">
                  {[1, 2].map((n) => (
                    <div key={n} className="h-28 animate-pulse rounded-3xl border border-slate-200 bg-white" />
                  ))}
                </div>
              ) : itineraries.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white/60 px-6 py-16 text-center">
                  <MapPinned className="mx-auto mb-4 h-10 w-10 text-slate-300" />
                  <p className="font-display text-2xl text-slate-900">Chưa có lịch trình nào</p>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
                    Mở Trợ lý AI ở góc phải màn hình, chọn điểm đến rồi bấm Lưu lịch trình để xem lại tại đây.
                  </p>
                </div>
              ) : (
                <ul className="space-y-4">
                  {itineraries.map((item) => {
                    const isExpanded = expandedItineraryId === item.id;
                    const tierLabel = ITINERARY_TIER_LABELS[item.budgetCategory] || "";
                    const budgetTotal = Number(item.estimatedCost || item.userBudget || 0);

                    return (
                      <li key={item.id} className="rounded-3xl border border-slate-200 bg-white transition-shadow hover:shadow-md">
                        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                          <div className="min-w-0 flex-1">
                            <div className="mb-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                              {tierLabel && (
                                <span className="rounded-full bg-bamboo-50 px-2.5 py-0.5 font-medium text-bamboo-800">
                                  {tierLabel}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 text-slate-600">
                                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                                {item.destinationCity} · {item.durationDays || item.days?.length || 1} ngày
                              </span>
                              {item.createdAt && (
                                <span className="text-slate-400">
                                  Lưu ngày {new Date(item.createdAt).toLocaleDateString("vi-VN")}
                                </span>
                              )}
                            </div>

                            <h3 className="font-display text-xl leading-snug text-slate-900">
                              {item.title || `Lịch trình ${item.destinationCity}`}
                            </h3>
                          </div>

                          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 sm:justify-end sm:border-0 sm:pt-0">
                            {budgetTotal > 0 && (
                              <span className="font-display text-xl text-slate-900 tabular-nums">
                                {formatVND(budgetTotal)}
                              </span>
                            )}
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setExpandedItineraryId(isExpanded ? null : item.id)}
                                className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-bamboo-700 hover:text-bamboo-800"
                              >
                                <span>{isExpanded ? "Thu gọn" : "Chi tiết"}</span>
                                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                              </button>
                              <button
                                type="button"
                                disabled={deletingItineraryId === item.id}
                                onClick={() => handleDeleteItinerary(item.id)}
                                aria-label="Xóa lịch trình"
                                title="Xóa lịch trình"
                                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-terracotta-50 hover:text-terracotta-700 disabled:opacity-40"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-4 sm:px-6">
                            {item.budgetBreakdown && (
                              <div className="mb-4 flex flex-wrap gap-2 text-xs text-slate-600">
                                <span className="rounded-lg bg-white px-2.5 py-1 border border-slate-200/80">
                                  Di chuyển: <strong className="text-slate-900">{formatVND(item.budgetBreakdown.transportVnd)}</strong>
                                </span>
                                <span className="rounded-lg bg-white px-2.5 py-1 border border-slate-200/80">
                                  Lưu trú: <strong className="text-slate-900">{formatVND(item.budgetBreakdown.accommodationVnd)}</strong>
                                </span>
                                <span className="rounded-lg bg-white px-2.5 py-1 border border-slate-200/80">
                                  Ăn uống: <strong className="text-slate-900">{formatVND(item.budgetBreakdown.foodVnd)}</strong>
                                </span>
                                <span className="rounded-lg bg-white px-2.5 py-1 border border-slate-200/80">
                                  Tham quan: <strong className="text-slate-900">{formatVND(item.budgetBreakdown.activityVnd)}</strong>
                                </span>
                              </div>
                            )}

                            {Array.isArray(item.days) && item.days.length > 0 ? (
                              <div className="space-y-3">
                                {item.days.map((day) => (
                                  <div key={day.dayNumber} className="rounded-2xl border border-slate-200/80 bg-white p-3.5">
                                    <p className="text-xs font-semibold text-bamboo-800">
                                      {day.theme || `Ngày ${day.dayNumber}`}
                                    </p>
                                    <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                                      {(day.activities || []).map((act, idx) => (
                                        <li key={idx} className="flex gap-2 leading-relaxed">
                                          <span className="shrink-0 font-medium text-slate-800">
                                            {act.timeSlot || act.period}:
                                          </span>
                                          <span>{act.name || act.activity}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-xs text-slate-500">Chưa có lịch trình chi tiết từng ngày.</p>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}

          {/* ===== Đổi mật khẩu ===== */}
          {activeTab === "password" && (
            <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
              <h2 className="font-display text-3xl text-slate-900">Đổi mật khẩu</h2>
              <p className="mt-1 text-sm text-slate-500">Mật khẩu mới cần ít nhất 6 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.</p>

              {passwordError && (
                <div className="mt-6 flex items-center gap-3 rounded-2xl border border-terracotta-200 bg-terracotta-50 p-4 text-sm text-terracotta-800" role="alert">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{passwordError}</span>
                </div>
              )}

              <form onSubmit={handleChangePassword} className="mt-8 max-w-md space-y-5">
                <label className="block" htmlFor="current-pw">
                  <span className={labelClass}>Mật khẩu hiện tại</span>
                  <span className="relative block">
                    <input id="current-pw" type={showCurrentPassword ? "text" : "password"} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required autoComplete="current-password" className={`${inputBase} pl-4 pr-11`} />
                    <button type="button" onClick={() => setShowCurrentPassword(!showCurrentPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700" aria-label={showCurrentPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}>
                      {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </span>
                </label>

                <div>
                  <label className="block" htmlFor="new-pw">
                    <span className={labelClass}>Mật khẩu mới</span>
                    <span className="relative block">
                      <input id="new-pw" type={showNewPassword ? "text" : "password"} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required autoComplete="new-password" className={`${inputBase} pl-4 pr-11`} />
                      <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700" aria-label={showNewPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}>
                        {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </span>
                  </label>
                  <PasswordStrengthBar password={newPassword} strength={newPasswordStrength} />
                </div>

                <label className="block" htmlFor="confirm-pw">
                  <span className={labelClass}>Nhập lại mật khẩu mới</span>
                  <input id="confirm-pw" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required autoComplete="new-password" className={`${inputBase} px-4`} />
                </label>

                <div className="pt-2">
                  <button type="submit" disabled={isChangingPassword} className="btn-primary px-6 py-3">
                    {isChangingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shield className="h-4 w-4" />}
                    {isChangingPassword ? "Đang cập nhật…" : "Cập nhật mật khẩu"}
                  </button>
                </div>
              </form>
            </section>
          )}
        </div>
      </div>

      {/* ===== Vé điện tử ===== */}
      {selectedTicket && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-ink/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Vé điện tử"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSendingTicket) setSelectedTicket(null);
          }}
        >
          <div className="rise-in relative w-full max-w-md overflow-hidden rounded-3xl bg-cream shadow-2xl">
            <button
              type="button"
              disabled={isSendingTicket}
              onClick={() => setSelectedTicket(null)}
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-cream transition-colors hover:bg-white/20 disabled:opacity-50"
              aria-label="Đóng"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="grain relative bg-bamboo-900 px-6 pb-8 pt-7 text-cream">
              <p className="text-[11px] font-semibold uppercase tracking-eyebrow text-cream/60">Vé điện tử · Đã xác nhận</p>
              <h3 className="mt-2 pr-10 font-display text-2xl leading-snug">
                {Array.isArray(selectedTicket.items) && selectedTicket.items.length > 0
                  ? selectedTicket.items.map((item) => item.itemName || "Dịch vụ du lịch").join(", ")
                  : selectedTicket.tourTitle}
              </h3>
              <p className="mt-2 font-mono text-xs text-cream/60">{selectedTicket.id || selectedTicket.orderCode}</p>
            </div>
            {/* Đường răng cưa của vé */}
            <div className="relative h-0 border-t-2 border-dashed border-slate-300">
              <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-brand-ink/60" />
              <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-brand-ink/60" />
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 px-6 py-6 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Khách hàng</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{selectedTicket.customerName || currentUser?.fullName}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Số khách</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{selectedTicket.items?.[0]?.quantity || 1}</dd>
              </div>
              {(selectedTicket.items?.[0]?.checkInDate || selectedTicket.bookingDate) && (
                <div>
                  <dt className="text-xs text-slate-500">Ngày đi / nhận phòng</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {formatDay(String(selectedTicket.items?.[0]?.checkInDate || selectedTicket.bookingDate).split("T")[0])}
                  </dd>
                </div>
              )}
              {selectedTicket.customerPhone && (
                <div>
                  <dt className="text-xs text-slate-500">Điện thoại</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">{selectedTicket.customerPhone}</dd>
                </div>
              )}
              <div className="col-span-2">
                <dt className="text-xs text-slate-500">Email nhận vé</dt>
                <dd className="mt-0.5 truncate font-medium text-slate-900">{selectedTicket.customerEmail || currentUser?.email || "Chưa có email"}</dd>
              </div>
              <div className="col-span-2 flex items-baseline justify-between border-t border-slate-200 pt-4">
                <dt className="text-slate-600">Tổng thanh toán</dt>
                <dd className="font-display text-2xl text-slate-900">{formatVND(selectedTicket.totalAmount || selectedTicket.totalPrice)}</dd>
              </div>
            </dl>
            <div className="px-6 pb-6">
              <button type="button" disabled={isSendingTicket} onClick={() => handleSendETicket(selectedTicket)} className="btn-primary w-full py-3">
                {isSendingTicket ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                {isSendingTicket ? "Đang gửi…" : "Gửi vé về email"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== Xác nhận huỷ đơn ===== */}
      {confirmCancelOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-ink/60 p-4 backdrop-blur-sm" role="alertdialog" aria-modal="true" aria-labelledby="cancel-title">
          <div className="rise-in w-full max-w-md rounded-3xl bg-cream p-6 shadow-2xl sm:p-7">
            <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-terracotta-50 text-terracotta-600">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <h3 id="cancel-title" className="font-display text-2xl text-slate-900">Huỷ đơn {confirmCancelOrder.id}?</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              Chỗ và vé giữ cho đơn này sẽ được giải phóng ngay. Thao tác này không thể hoàn tác.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2">
              <button type="button" disabled={Boolean(cancellingId)} onClick={() => setConfirmCancelOrder(null)} className="rounded-full px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:text-slate-900 disabled:opacity-50">
                Giữ lại đơn
              </button>
              <button
                type="button"
                disabled={cancellingId === confirmCancelOrder.id}
                onClick={() => handleCancelOrder(confirmCancelOrder.id)}
                className="inline-flex items-center gap-2 rounded-full bg-terracotta-600 px-5 py-2.5 text-sm font-medium text-cream transition-colors hover:bg-terracotta-700 disabled:opacity-50"
              >
                {cancellingId === confirmCancelOrder.id && <Loader2 className="h-4 w-4 animate-spin" />}
                {cancellingId === confirmCancelOrder.id ? "Đang huỷ…" : "Huỷ đơn"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
