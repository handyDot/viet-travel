import React, { useState, useEffect } from "react";
import {
  PROVINCES,
  getDistricts,
  findProvince,
  formatAddress,
  parseAddress,
} from "../../data/vietnamLocations";

export default function AccountView({
  currentUser,
  onUpdateUser,
  onLogout,
  onOpenPayment,
  onNavigateHome,
  onNavigateAdmin,
}) {
  const [activeTab, setActiveTab] = useState("profile"); // 'profile' | 'bookings' | 'password'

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
  const [profileMessage, setProfileMessage] = useState(null);
  const [profileError, setProfileError] = useState(null);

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
  const [passwordMessage, setPasswordMessage] = useState(null);
  const [passwordError, setPasswordError] = useState(null);

  // Bookings State
  const [bookings, setBookings] = useState([]);
  const [bookingFilter, setBookingFilter] = useState("ALL"); // 'ALL' | 'CONFIRMED' | 'PENDING_PAYMENT' | 'CANCELLED'
  const [isLoadingBookings, setIsLoadingBookings] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);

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
      if (!currentUser?.email) {
        setBookings([]);
        return;
      }
      const targetEmail = currentUser.email.trim().toLowerCase();
      const res = await fetch(
        `/api/v1/bookings?customerEmail=${encodeURIComponent(targetEmail)}&userId=${encodeURIComponent(currentUser.id || "")}`,
      );
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        const ownOrders = data.data.filter(
          (o) =>
            (o.customerEmail || "").trim().toLowerCase() === targetEmail ||
            (currentUser.id && o.userId === currentUser.id),
        );
        setBookings(ownOrders);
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
  }, [activeTab]);

  // Handle Save Profile
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMessage(null);
    setProfileError(null);
    setIsUpdatingProfile(true);

    try {
      const formattedAddress = formatAddress(district, province);
      const res = await fetch("/api/v1/auth/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: currentUser?.id,
          email: currentUser?.email,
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

      setProfileMessage(
        "✅ Cập nhật thông tin tài khoản thành công và đã đồng bộ vào cơ sở dữ liệu!",
      );
      if (onUpdateUser) {
        onUpdateUser({
          ...currentUser,
          fullName: fullName.trim(),
          phone: phone.trim(),
          province,
          district,
          address: formattedAddress,
          city: province,
        });
      }
      setTimeout(() => setProfileMessage(null), 4000);
    } catch (err) {
      setProfileError(err.message);
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  // Handle Change Password
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordMessage(null);
    setPasswordError(null);

    if (newPassword !== confirmPassword) {
      setPasswordError("Mật khẩu mới và xác nhận mật khẩu không khớp");
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError("Mật khẩu mới phải có ít nhất 6 ký tự");
      return;
    }

    setIsChangingPassword(true);

    try {
      const res = await fetch("/api/v1/auth/change-password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: currentUser?.id,
          email: currentUser?.email,
          currentPassword,
          newPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Đổi mật khẩu thất bại");
      }

      setPasswordMessage(
        "🎉 Đổi mật khẩu thành công! Mật khẩu mới đã được cập nhật vào database.",
      );
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPasswordMessage(null), 4500);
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
          <i className="fa-solid fa-house text-xs"></i>
          <span>Trang chủ</span>
        </button>
        <i className="fa-solid fa-chevron-right text-[10px] text-slate-400"></i>
        <span className="text-slate-800 font-bold">Quản lý tài khoản</span>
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
                {currentUser?.role === "ADMIN" && onNavigateAdmin && (
                  <button
                    type="button"
                    onClick={onNavigateAdmin}
                    className="inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold px-3 py-1 rounded-full text-xs shadow-sm transition-all cursor-pointer"
                    title="Chuyển đến Bảng điều khiển Quản trị viên"
                  >
                    <i className="fa-solid fa-shield-halved text-xs"></i>
                    <span>Đi đến Trang Quản Trị</span>
                  </button>
                )}
              </div>
              <p className="text-xs sm:text-sm text-blue-100/90 mt-1 flex items-center gap-3 flex-wrap">
                <span className="flex items-center gap-1">
                  <i className="fa-regular fa-envelope text-xs text-amber-300"></i>
                  {currentUser?.email}
                </span>
                {currentUser?.phone && (
                  <span className="flex items-center gap-1">
                    <i className="fa-solid fa-phone text-xs text-amber-300"></i>
                    {currentUser.phone}
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Left Sidebar Navigation & Right Content Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ================= LEFT SIDEBAR NAVIGATION (STICKY SIDEBAR) ================= */}
        <aside className="lg:col-span-4 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col lg:sticky lg:top-[152px] z-10 self-start">
          <div>
            <div className="pb-4 mb-4 border-b border-slate-100">
              <span className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider block">
                Bảng điều khiển cá nhân
              </span>
            </div>

            {/* Navigation Tabs */}
            <nav className="space-y-1.5" aria-label="Account Tabs">
              {/* Tab 1: Thông tin tài khoản */}
              <button
                type="button"
                onClick={() => setActiveTab("profile")}
                className={`w-full text-left px-4 py-3.5 rounded-2xl transition-all flex items-center justify-between group ${
                  activeTab === "profile"
                    ? "bg-brand-blue text-white shadow-md font-bold"
                    : "text-slate-700 hover:bg-slate-50 hover:text-brand-blue font-semibold"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                      activeTab === "profile"
                        ? "bg-white/20 text-white"
                        : "bg-blue-50 text-brand-blue group-hover:bg-blue-100"
                    }`}
                  >
                    <i className="fa-regular fa-id-card text-sm"></i>
                  </div>
                  <div>
                    <span className="text-sm block">Thông tin tài khoản</span>
                    <span
                      className={`text-[11px] block font-normal ${activeTab === "profile" ? "text-blue-100" : "text-slate-400"}`}
                    >
                      Họ tên, email, liên hệ cá nhân
                    </span>
                  </div>
                </div>
                <i
                  className={`fa-solid fa-chevron-right text-xs transition-transform ${activeTab === "profile" ? "translate-x-1" : "text-slate-400"}`}
                ></i>
              </button>

              {/* Tab 2: Đơn hàng và tour đã đặt */}
              <button
                type="button"
                onClick={() => setActiveTab("bookings")}
                className={`w-full text-left px-4 py-3.5 rounded-2xl transition-all flex items-center justify-between group ${
                  activeTab === "bookings"
                    ? "bg-brand-blue text-white shadow-md font-bold"
                    : "text-slate-700 hover:bg-slate-50 hover:text-brand-blue font-semibold"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                      activeTab === "bookings"
                        ? "bg-white/20 text-white"
                        : "bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100"
                    }`}
                  >
                    <i className="fa-solid fa-suitcase-rolling text-sm"></i>
                  </div>
                  <div>
                    <span className="text-sm block">
                      Đơn hàng & Tour đã đặt
                    </span>
                    <span
                      className={`text-[11px] block font-normal ${activeTab === "bookings" ? "text-blue-100" : "text-slate-400"}`}
                    >
                      Lịch sử đặt chỗ, vé, hóa đơn
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {bookings.length > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        activeTab === "bookings"
                          ? "bg-white text-brand-blue"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {bookings.length}
                    </span>
                  )}
                  <i
                    className={`fa-solid fa-chevron-right text-xs transition-transform ${activeTab === "bookings" ? "translate-x-1" : "text-slate-400"}`}
                  ></i>
                </div>
              </button>

              {/* Tab 3: Đổi mật khẩu */}
              <button
                type="button"
                onClick={() => setActiveTab("password")}
                className={`w-full text-left px-4 py-3.5 rounded-2xl transition-all flex items-center justify-between group ${
                  activeTab === "password"
                    ? "bg-brand-blue text-white shadow-md font-bold"
                    : "text-slate-700 hover:bg-slate-50 hover:text-brand-blue font-semibold"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                      activeTab === "password"
                        ? "bg-white/20 text-white"
                        : "bg-amber-50 text-amber-600 group-hover:bg-amber-100"
                    }`}
                  >
                    <i className="fa-solid fa-shield-halved text-sm"></i>
                  </div>
                  <div>
                    <span className="text-sm block">Đổi mật khẩu</span>
                    <span
                      className={`text-[11px] block font-normal ${activeTab === "password" ? "text-blue-100" : "text-slate-400"}`}
                    >
                      Bảo mật & mật khẩu đăng nhập
                    </span>
                  </div>
                </div>
                <i
                  className={`fa-solid fa-chevron-right text-xs transition-transform ${activeTab === "password" ? "translate-x-1" : "text-slate-400"}`}
                ></i>
              </button>
            </nav>

            {/* Admin Portal Quick Link for Admins */}
            {currentUser?.role === "ADMIN" && onNavigateAdmin && (
              <div className="mt-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onNavigateAdmin}
                  className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-r from-rose-50 to-red-50 hover:from-rose-100 hover:to-red-100 text-rose-800 border border-rose-200 transition-all font-bold text-xs group cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-rose-600 text-white flex items-center justify-center text-xs shadow-xs">
                      <i className="fa-solid fa-shield-halved"></i>
                    </div>
                    <span className="text-slate-900 font-bold">Bảng Điều Khiển Admin</span>
                  </div>
                  <i className="fa-solid fa-arrow-right text-xs text-rose-500 group-hover:translate-x-1 transition-transform"></i>
                </button>
              </div>
            )}
          </div>

          {/* ================= NÚT ĐĂNG XUẤT TÀI KHOẢN ================= */}
          <div className="pt-3.5 mt-3.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onLogout}
              className="w-full py-3 px-4 rounded-2xl bg-rose-50 hover:bg-rose-100/90 text-rose-700 font-bold text-xs sm:text-sm transition-all border border-rose-200/60 flex items-center justify-center gap-2 group shadow-2xs cursor-pointer"
              title="Đăng xuất khỏi tài khoản này"
            >
              <i className="fa-solid fa-right-from-bracket group-hover:-translate-x-0.5 transition-transform"></i>
              <span>Đăng xuất tài khoản</span>
            </button>
            <p className="text-[11px] text-center text-slate-400 mt-2">
              Phiên đăng nhập an toàn & bảo mật
            </p>
          </div>
        </aside>

        {/* ================= RIGHT MAIN CONTENT AREA ================= */}
        <main className="lg:col-span-8 space-y-6">
          {/* ================= PANEL 1: THÔNG TIN TÀI KHOẢN ================= */}
          {activeTab === "profile" && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between pb-6 mb-6 border-b border-slate-100">
                <div>
                  <h2 className="text-xl font-black text-slate-900 tracking-tight">
                    Thông Tin Tài Khoản
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Chỉnh sửa thông tin cá nhân và dữ liệu liên hệ của bạn trên
                    hệ thống.
                  </p>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-brand-blue flex items-center justify-center">
                  <i className="fa-solid fa-user-pen text-base"></i>
                </div>
              </div>

              {profileMessage && (
                <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in">
                  <i className="fa-solid fa-circle-check text-base text-emerald-600"></i>
                  <span>{profileMessage}</span>
                </div>
              )}

              {profileError && (
                <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in">
                  <i className="fa-solid fa-triangle-exclamation text-base text-rose-600"></i>
                  <span>{profileError}</span>
                </div>
              )}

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
                        <i className="fa-regular fa-user text-xs"></i>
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
                        <i className="fa-solid fa-phone text-xs"></i>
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
                      <i className="fa-regular fa-envelope text-xs"></i>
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
                        <i className="fa-solid fa-location-dot text-xs"></i>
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
                        <i className="fa-solid fa-chevron-down text-xs"></i>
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
                        <i className="fa-solid fa-map-pin text-xs"></i>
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
                        <i className="fa-solid fa-chevron-down text-xs"></i>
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
                        <i className="fa-solid fa-circle-notch animate-spin"></i>
                        <span>Đang lưu thay đổi...</span>
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-floppy-disk"></i>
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
                    Quản lý các tour du lịch, phòng khách sạn và lịch trình đã
                    đặt của bạn.
                  </p>
                </div>

                {/* Filter status buttons */}
                <div className="inline-flex p-1 bg-slate-100 rounded-xl gap-1">
                  <button
                    type="button"
                    onClick={() => setBookingFilter("ALL")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      bookingFilter === "ALL"
                        ? "bg-white text-brand-blue shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Tất cả
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookingFilter("CONFIRMED")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      bookingFilter === "CONFIRMED"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-emerald-700"
                    }`}
                  >
                    Đã xác nhận
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookingFilter("PENDING_PAYMENT")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      bookingFilter === "PENDING_PAYMENT"
                        ? "bg-amber-500 text-slate-950 shadow-xs"
                        : "text-slate-600 hover:text-amber-700"
                    }`}
                  >
                    Chờ thanh toán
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
                  <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-blue-50 text-brand-blue flex items-center justify-center text-xl">
                    <i className="fa-solid fa-suitcase-rolling"></i>
                  </div>
                  <h3 className="text-sm font-bold text-slate-800">
                    Chưa có đơn đặt chỗ nào
                  </h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
                    Bạn chưa có lịch trình hoặc phòng khách sạn nào trong mục
                    này. Hãy khám phá và đặt tour ngay nhé!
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
                      order.status === "CONFIRMED" ||
                      order.status === "SUCCESS";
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
                                ? "✅ Đã xác nhận"
                                : isPending
                                  ? "⏳ Chờ thanh toán"
                                  : "❌ Đã hủy"}
                            </span>
                          </div>

                          <h3 className="text-base font-extrabold text-slate-900">
                            {firstItem
                              ? firstItem.itemName
                              : order.tourTitle || "Dịch vụ du lịch VietVoyage"}
                          </h3>

                          <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap">
                            {firstItem?.checkInDate && (
                              <span className="flex items-center gap-1">
                                <i className="fa-regular fa-calendar-check text-brand-blue"></i>
                                Nhận phòng/Khởi hành:{" "}
                                <strong>{firstItem.checkInDate}</strong>
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <i className="fa-solid fa-user-group text-slate-400"></i>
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
                            <button
                              type="button"
                              onClick={() =>
                                onOpenPayment && onOpenPayment(order)
                              }
                              className="py-2 px-4 bg-brand-yellow hover:bg-amber-500 text-slate-950 font-black text-xs rounded-xl shadow-xs transition flex items-center gap-1.5"
                            >
                              <i className="fa-solid fa-qrcode"></i>
                              <span>Thanh toán VietQR</span>
                            </button>
                          ) : isConfirmed ? (
                            <button
                              type="button"
                              onClick={() => setSelectedTicket(order)}
                              className="py-2 px-4 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs rounded-xl border border-emerald-200 transition flex items-center gap-1.5"
                            >
                              <i className="fa-solid fa-ticket"></i>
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
                    Cập nhật mật khẩu định kỳ để bảo vệ tài khoản và thông tin
                    đặt tour của bạn.
                  </p>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <i className="fa-solid fa-key text-base"></i>
                </div>
              </div>

              {passwordMessage && (
                <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in">
                  <i className="fa-solid fa-circle-check text-base text-emerald-600"></i>
                  <span>{passwordMessage}</span>
                </div>
              )}

              {passwordError && (
                <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in">
                  <i className="fa-solid fa-triangle-exclamation text-base text-rose-600"></i>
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
                      onClick={() =>
                        setShowCurrentPassword(!showCurrentPassword)
                      }
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                    >
                      <i
                        className={`fa-solid ${showCurrentPassword ? "fa-eye-slash" : "fa-eye"}`}
                      ></i>
                    </button>
                  </div>
                </div>

                {/* Mật khẩu mới */}
                <div>
                  <label
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                    htmlFor="new-pw"
                  >
                    Mật khẩu mới (Tối thiểu 6 ký tự){" "}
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
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                    >
                      <i
                        className={`fa-solid ${showNewPassword ? "fa-eye-slash" : "fa-eye"}`}
                      ></i>
                    </button>
                  </div>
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
                        <i className="fa-solid fa-circle-notch animate-spin"></i>
                        <span>Đang cập nhật mật khẩu...</span>
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-shield-halved"></i>
                        <span>Cập nhật mật khẩu mới</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* ================= MODAL VÉ ĐIỆN TỬ (E-TICKET) ================= */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 relative">
            <button
              type="button"
              onClick={() => setSelectedTicket(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center text-xs"
            >
              <i className="fa-solid fa-xmark"></i>
            </button>

            <div className="text-center mb-6">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl mb-2">
                <i className="fa-solid fa-circle-check"></i>
              </div>
              <h3 className="text-lg font-black text-slate-900">
                Vé Điện Tử Xác Nhận
              </h3>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                Mã vé: {selectedTicket.id || selectedTicket.orderCode}
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5 text-xs text-slate-700 mb-6">
              <div className="flex justify-between">
                <span className="text-slate-400">Khách hàng:</span>
                <span className="font-bold">
                  {selectedTicket.customerName || currentUser?.fullName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Dịch vụ:</span>
                <span className="font-bold text-right truncate max-w-[200px]">
                  {selectedTicket.items?.[0]?.itemName ||
                    selectedTicket.tourTitle}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Trạng thái:</span>
                <span className="font-black text-emerald-700">
                  ĐÃ XÁC NHẬN (CONFIRMED)
                </span>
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
              onClick={() => {
                alert("Đã gửi bản in vé điện tử về email của bạn!");
                setSelectedTicket(null);
              }}
              className="w-full py-2.5 bg-brand-blue hover:bg-brand-darkBlue text-white font-bold text-xs rounded-xl shadow-xs transition"
            >
              Tải vé PDF / Gửi về Email
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
