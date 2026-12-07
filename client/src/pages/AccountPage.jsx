import React, { useState, useEffect } from "react";
import { useLocation, useParams } from "react-router-dom";
import {
  AlertTriangle,
  Ban,
  CalendarCheck,
  CheckCircle2,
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
  password: "Đổi mật khẩu",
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs text-slate-500 mb-6 font-medium">
        <button
          type="button"
          onClick={onNavigateHome}
          className="hover:text-brand-blue flex items-center gap-1 transition"
        >
          <Home className="w-3.5 h-3.5" />
          <span>Trang chủ</span>
        </button>
        <ChevronRight className="w-3 h-3 text-slate-400" />
        <span className="text-slate-800 font-bold">
          {ACCOUNT_TAB_LABELS[activeTab]}
        </span>
      </nav>

      {/* Page Title & User Summary Banner */}
      <div className="bg-gradient-to-r from-brand-darkBlue via-[#005baa] to-blue-600 rounded-3xl p-6 sm:p-8 text-white shadow-lg mb-8 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-white/10 to-transparent pointer-events-none"></div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-2xl sm:text-3xl font-black text-amber-300 shadow-inner">
              {currentUser?.fullName
                ? currentUser.fullName.charAt(0).toUpperCase()
                : "U"}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight">
                  {currentUser?.fullName || "Khách Hàng"}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-black uppercase tracking-wider shadow-xs">
                  {currentUser?.role === "ADMIN"
                    ? "Quản trị viên"
                    : "Khách hàng"}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-blue-100/90 mt-1 flex items-center gap-3 flex-wrap">
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-amber-300" />
                  {currentUser?.email}
                </span>
                {currentUser?.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-amber-300" />
                    {currentUser.phone}
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Full-width Account Content Area */}
      <div className="space-y-6">
        {/* ================= PANEL 1: THÔNG TIN TÀI KHOẢN ================= */}
        {activeTab === "profile" && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between pb-6 mb-6 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-black text-slate-900 tracking-tight">
                  Thông Tin Tài Khoản
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Chỉnh sửa thông tin cá nhân và dữ liệu liên hệ của bạn trên hệ
                  thống.
                </p>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-blue-50 text-brand-blue flex items-center justify-center">
                <UserPen className="w-5 h-5" />
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Họ và tên */}
                <div>
                  <label
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                    htmlFor="acc-name"
                  >
                    Họ và tên
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                      <User className="w-3.5 h-3.5" />
                    </div>
                    <input
                      id="acc-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:bg-white focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 transition font-medium"
                    />
                  </div>
                </div>

                {/* Số điện thoại */}
                <div>
                  <label
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                    htmlFor="acc-phone"
                  >
                    Số điện thoại liên hệ
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                      <Phone className="w-3.5 h-3.5" />
                    </div>
                    <input
                      id="acc-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="09xx xxx xxx"
                      required
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:bg-white focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 transition font-medium"
                    />
                  </div>
                </div>
              </div>

              {/* Hàng 2: Địa chỉ Email (Định danh tài khoản) */}
              <div>
                <label
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                  htmlFor="acc-email"
                >
                  Địa chỉ Email (Định danh đăng nhập)
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <Mail className="w-3.5 h-3.5" />
                  </div>
                  <input
                    id="acc-email"
                    type="email"
                    value={email}
                    disabled
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-500 cursor-not-allowed font-medium"
                  />
                </div>
              </div>

              {/* Hàng 3: Tỉnh / Thành & Quận / Huyện (Đồng bộ 34 tỉnh thành 2025) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Tỉnh / Thành */}
                <div>
                  <label
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                    htmlFor="acc-province"
                  >
                    Tỉnh / Thành
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-brand-blue">
                      <MapPin className="w-3.5 h-3.5" />
                    </div>
                    <select
                      id="acc-province"
                      value={province}
                      onChange={handleProvinceChange}
                      className={`w-full pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm ${
                        province
                          ? "text-brand-blue font-semibold"
                          : "text-slate-500 font-normal"
                      } focus:bg-white focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 transition cursor-pointer appearance-none`}
                    >
                      <option value="" className="text-slate-400">
                        Chọn Tỉnh / Thành
                      </option>
                      {PROVINCES.map((prov) => (
                        <option
                          key={prov}
                          value={prov}
                          className="text-slate-800 font-normal"
                        >
                          {prov}
                        </option>
                      ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400">
                      <ChevronDown className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </div>

                {/* Quận / Huyện */}
                <div>
                  <label
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                    htmlFor="acc-district"
                  >
                    Quận / Huyện
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                      <MapPinned className="w-3.5 h-3.5" />
                    </div>
                    <select
                      id="acc-district"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className={`w-full pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm ${
                        district
                          ? "text-slate-800 font-medium"
                          : "text-slate-500"
                      } focus:bg-white focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 transition cursor-pointer appearance-none`}
                    >
                      <option value="" className="text-slate-400">
                        Chọn Quận / Huyện
                      </option>
                      {availableDistricts.map((d) => (
                        <option
                          key={d}
                          value={d}
                          className="text-slate-800 font-normal"
                        >
                          {d}
                        </option>
                      ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400">
                      <ChevronDown className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Submit button */}
              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={isUpdatingProfile}
                  className="py-3 px-6 bg-brand-blue hover:bg-brand-darkBlue text-white font-bold text-xs sm:text-sm rounded-xl shadow-sm transition flex items-center gap-2 disabled:opacity-50"
                >
                  {isUpdatingProfile ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang lưu thay đổi...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Lưu thay đổi</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ================= PANEL 2: ĐƠN HÀNG VÀ TOUR ĐÃ ĐẶT ================= */}
        {activeTab === "bookings" && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-black text-slate-900 tracking-tight">
                  Đơn Hàng & Tour Đã Đặt
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Quản lý các tour du lịch, phòng khách sạn và lịch trình đã đặt
                  của bạn.
                </p>
              </div>

              {/* Filter status buttons & Refresh */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="inline-flex p-1 bg-slate-100 rounded-xl gap-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setBookingFilter("ALL")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      bookingFilter === "ALL"
                        ? "bg-white text-brand-blue shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Tất cả ({bookings.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookingFilter("CONFIRMED")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      bookingFilter === "CONFIRMED"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-emerald-700"
                    }`}
                  >
                    Đã xác nhận (
                    {
                      bookings.filter(
                        (b) => b.status === "CONFIRMED" || b.status === "SUCCESS",
                      ).length
                    }
                    )
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookingFilter("PENDING_PAYMENT")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      bookingFilter === "PENDING_PAYMENT"
                        ? "bg-amber-500 text-slate-950 shadow-xs"
                        : "text-slate-600 hover:text-amber-700"
                    }`}
                  >
                    Chờ thanh toán (
                    {
                      bookings.filter(
                        (b) =>
                          b.status === "PENDING_PAYMENT" ||
                          b.status === "INITIATED",
                      ).length
                    }
                    )
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookingFilter("CANCELLED")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      bookingFilter === "CANCELLED"
                        ? "bg-rose-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-rose-700"
                    }`}
                  >
                    Đã hủy (
                    {bookings.filter((b) => b.status === "CANCELLED").length})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={fetchBookings}
                  disabled={isLoadingBookings}
                  title="Làm mới danh sách"
                  className="p-2 rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-brand-blue hover:border-blue-200 transition cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${isLoadingBookings ? "animate-spin" : ""}`}
                  />
                </button>
              </div>
            </div>

            {isLoadingBookings ? (
              <div className="py-20 text-center">
                <div className="inline-block w-8 h-8 border-4 border-brand-blue border-t-transparent rounded-full animate-spin mb-3"></div>
                <p className="text-xs text-slate-400 font-semibold">
                  Đang tải danh sách đơn hàng...
                </p>
              </div>
            ) : filteredBookings.length === 0 ? (
              <div className="py-16 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-blue-50 text-brand-blue flex items-center justify-center">
                  <Luggage className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-800">
                  Chưa có đơn đặt chỗ nào
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
                  Bạn chưa có lịch trình hoặc phòng khách sạn nào trong mục này.
                  Hãy khám phá và đặt tour ngay nhé!
                </p>
                <button
                  type="button"
                  onClick={onNavigateHome}
                  className="py-2 px-5 bg-brand-blue hover:bg-brand-darkBlue text-white font-bold text-xs rounded-xl shadow-xs transition"
                >
                  Khám phá tour & khách sạn
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredBookings.map((order) => {
                  const firstItem = order.items && order.items[0];
                  const isConfirmed =
                    order.status === "CONFIRMED" || order.status === "SUCCESS";
                  const isPending =
                    order.status === "PENDING_PAYMENT" ||
                    order.status === "INITIATED";

                  return (
                    <div
                      key={order.id}
                      className="p-5 rounded-2xl border border-slate-200/80 hover:border-blue-300 transition-all shadow-2xs hover:shadow-md bg-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-mono text-xs font-black text-brand-blue bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200/60">
                            {order.id || order.orderCode}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            Ngày đặt:{" "}
                            {order.createdAt
                              ? new Date(order.createdAt).toLocaleDateString(
                                  "vi-VN",
                                )
                              : "Mới đây"}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                              isConfirmed
                                ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                                : isPending
                                  ? "bg-amber-100 text-amber-800 border border-amber-200 animate-pulse"
                                  : "bg-rose-100 text-rose-800 border border-rose-200"
                            }`}
                          >
                            {isConfirmed
                              ? "Đã xác nhận"
                              : isPending
                                ? "Chờ thanh toán"
                                : "Đã hủy"}
                          </span>
                        </div>

                        <h3 className="text-base font-extrabold text-slate-900">
                          {firstItem
                            ? firstItem.itemName
                            : order.tourTitle || "Dịch vụ du lịch BambooTravel"}
                        </h3>

                        <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap">
                          {firstItem?.checkInDate && (
                            <span className="flex items-center gap-1">
                              <CalendarCheck className="w-3.5 h-3.5 text-brand-blue" />
                              Nhận phòng/Khởi hành:{" "}
                              <strong>{firstItem.checkInDate}</strong>
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-slate-400" />
                            Số lượng: {firstItem?.quantity || 1}
                          </span>
                        </div>
                      </div>

                      <div className="sm:text-right flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                        <div>
                          <span className="text-[10px] text-slate-400 block sm:text-right">
                            Tổng tiền thanh toán
                          </span>
                          <span className="text-base font-black text-brand-blue">
                            {formatVND(order.totalAmount || order.totalPrice)}
                          </span>
                        </div>

                        {isPending ? (
                          <div className="flex items-center gap-2 flex-wrap justify-end">
                            <button
                              type="button"
                              onClick={() =>
                                onOpenPayment && onOpenPayment(order)
                              }
                              className="py-2 px-4 bg-brand-yellow hover:bg-amber-500 text-slate-950 font-black text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              <span>Thanh toán ngay</span>
                            </button>
                            <button
                              type="button"
                              disabled={cancellingId === order.id}
                              onClick={() => setConfirmCancelOrder(order)}
                              className="py-2 px-3.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl border border-rose-200 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>
                                {cancellingId === order.id
                                  ? "Đang hủy..."
                                  : "Hủy đơn"}
                              </span>
                            </button>
                          </div>
                        ) : isConfirmed ? (
                          <button
                            type="button"
                            onClick={() => setSelectedTicket(order)}
                            className="py-2 px-4 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs rounded-xl border border-emerald-200 transition flex items-center gap-1.5 cursor-pointer"
                          >
                            <Ticket className="w-3.5 h-3.5" />
                            <span>Xem vé điện tử</span>
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================= PANEL 3: ĐỔI MẬT KHẨU ================= */}
        {activeTab === "password" && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between pb-6 mb-6 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-black text-slate-900 tracking-tight">
                  Đổi Mật Khẩu
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Cập nhật mật khẩu định kỳ để bảo vệ tài khoản và thông tin đặt
                  tour của bạn.
                </p>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <KeyRound className="w-5 h-5" />
              </div>
            </div>

            {passwordError && (
              <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{passwordError}</span>
              </div>
            )}

            <form
              onSubmit={handleChangePassword}
              className="space-y-4 max-w-lg"
            >
              {/* Mật khẩu hiện tại */}
              <div>
                <label
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                  htmlFor="current-pw"
                >
                  Mật khẩu hiện tại
                </label>
                <div className="relative">
                  <input
                    id="current-pw"
                    type={showCurrentPassword ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                    placeholder="Nhập mật khẩu bạn đang dùng"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:bg-white focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showCurrentPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Mật khẩu mới */}
              <div>
                <label
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                  htmlFor="new-pw"
                >
                  Mật khẩu mới (Từ 6 ký tự: chữ hoa, thường, số & ký tự đặc
                  biệt){" "}
                </label>
                <div className="relative">
                  <input
                    id="new-pw"
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    placeholder="Nhập mật khẩu mới"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:bg-white focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showNewPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                <PasswordStrengthBar
                  password={newPassword}
                  strength={newPasswordStrength}
                />
              </div>

              {/* Xác nhận mật khẩu mới */}
              <div>
                <label
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                  htmlFor="confirm-pw"
                >
                  Xác nhận lại mật khẩu mới{" "}
                </label>
                <input
                  id="confirm-pw"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  placeholder="Nhập lại chính xác mật khẩu mới"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:bg-white focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 transition"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isChangingPassword}
                  className="py-3 px-6 bg-brand-blue hover:bg-brand-darkBlue text-white font-bold text-xs sm:text-sm rounded-xl shadow-sm transition flex items-center gap-2 disabled:opacity-50"
                >
                  {isChangingPassword ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang cập nhật mật khẩu...</span>
                    </>
                  ) : (
                    <>
                      <Shield className="w-4 h-4" />
                      <span>Cập nhật mật khẩu mới</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* ================= MODAL VÉ ĐIỆN TỬ (E-TICKET) ================= */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 relative">
            <button
              type="button"
              disabled={isSendingTicket}
              onClick={() => setSelectedTicket(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center cursor-pointer disabled:opacity-50"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center mb-6">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black text-slate-900">
                Vé Điện Tử Xác Nhận
              </h3>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                Mã vé: {selectedTicket.id || selectedTicket.orderCode}
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5 text-xs text-slate-700 mb-6">
              <div className="flex justify-between gap-3">
                <span className="text-slate-400 shrink-0">Khách hàng:</span>
                <span className="font-bold text-right">
                  {selectedTicket.customerName || currentUser?.fullName}
                </span>
              </div>
              {selectedTicket.customerPhone && (
                <div className="flex justify-between gap-3">
                  <span className="text-slate-400 shrink-0">Số điện thoại:</span>
                  <span className="font-semibold text-right">
                    {selectedTicket.customerPhone}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <span className="text-slate-400 shrink-0">Dịch vụ:</span>
                <span className="font-bold text-right">
                  {Array.isArray(selectedTicket.items) &&
                  selectedTicket.items.length > 0
                    ? selectedTicket.items
                        .map(
                          (item) =>
                            `${item.itemName || "Dịch vụ du lịch"} (x${item.quantity || 1})`,
                        )
                        .join(", ")
                    : selectedTicket.tourTitle}
                </span>
              </div>
              {(selectedTicket.items?.[0]?.checkInDate ||
                selectedTicket.bookingDate) && (
                <div className="flex justify-between gap-3">
                  <span className="text-slate-400 shrink-0">
                    Ngày khởi hành / nhận phòng:
                  </span>
                  <span className="font-semibold text-right">
                    {String(
                      selectedTicket.items?.[0]?.checkInDate ||
                        selectedTicket.bookingDate,
                    ).split("T")[0]}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <span className="text-slate-400 shrink-0">Email nhận vé:</span>
                <span className="font-semibold text-right truncate max-w-[220px]">
                  {selectedTicket.customerEmail ||
                    currentUser?.email ||
                    "Chưa có email"}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-400 shrink-0">Trạng thái:</span>
                <span className="font-black text-emerald-700">Đã xác nhận</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200">
                <span className="text-slate-400">Tổng thanh toán:</span>
                <span className="font-black text-brand-blue text-sm">
                  {formatVND(
                    selectedTicket.totalAmount || selectedTicket.totalPrice,
                  )}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={isSendingTicket}
              onClick={() => handleSendETicket(selectedTicket)}
              className="w-full py-2.5 bg-brand-blue hover:bg-brand-darkBlue text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSendingTicket ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang gửi vé về email...</span>
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4" />
                  <span>Gửi vé về Email</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ================= MODAL XÁC NHẬN HỦY ĐƠN ================= */}
      {confirmCancelOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-start gap-3.5 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Xác nhận hủy đơn hàng {confirmCancelOrder.id}
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Phòng và vé giữ chỗ thuộc đơn hàng này sẽ được giải phóng ngay
                  sau khi xác nhận. Bạn có chắc chắn muốn hủy không?
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={Boolean(cancellingId)}
                onClick={() => setConfirmCancelOrder(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition cursor-pointer disabled:opacity-50"
              >
                Giữ lại đơn
              </button>
              <button
                type="button"
                disabled={cancellingId === confirmCancelOrder.id}
                onClick={() => handleCancelOrder(confirmCancelOrder.id)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {cancellingId === confirmCancelOrder.id ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang hủy đơn...</span>
                  </>
                ) : (
                  <span>Xác nhận hủy đơn</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
