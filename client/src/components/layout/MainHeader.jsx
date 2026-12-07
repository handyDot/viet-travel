import React, { useState, useRef, useEffect } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Compass,
  Flame,
  Hotel,
  Lock,
  LogOut,
  Luggage,
  MapPin,
  Menu,
  Plane,
  Search,
  ShieldCheck,
  ShoppingCart,
  User,
} from "lucide-react";

const CITIES = ["TP. Hồ Chí Minh", "Hà Nội", "Đà Nẵng", "Cần Thơ"];

export default function MainHeader({
  searchTerm,
  onSearchChange,
  bookingCount = 0,
  onOpenBookings,
  selectedCity,
  onSelectCity,
  currentUser,
  onOpenAuth,
  onLogout,
  onNavigateHome,
  onOpenAccount,
  onNavigateFlights,
  onNavigateHotels,
  onNavigateTours,
  onNavigateCombos,
  onNavigateAdmin,
  currentPath = "#catalog-section",
}) {
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [showServiceMenu, setShowServiceMenu] = useState(false);
  const accountMenuRef = useRef(null);
  const serviceMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target)
      ) {
        setShowAccountMenu(false);
      }
      if (
        serviceMenuRef.current &&
        !serviceMenuRef.current.contains(event.target)
      ) {
        setShowServiceMenu(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setShowAccountMenu(false);
        setShowServiceMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const menuItems = [
    {
      id: "tours",
      label: "Tour du lịch",
      description: "Tour trọn gói trong & ngoài nước",
      Icon: Compass,
      href: "#tours",
    },
    {
      id: "hotels",
      label: "Khách sạn & Resort",
      description: "Lưu trú cao cấp, giá ưu đãi",
      Icon: Hotel,
      href: "#hotels",
    },
    {
      id: "transport",
      label: "Vé máy bay & Xe",
      description: "Đặt vé nhanh, linh hoạt giờ bay",
      Icon: Plane,
      href: "#transport",
    },
    {
      id: "combos",
      label: "Combo Tiết kiệm",
      description: "Trọn gói vé + phòng tiết kiệm tới 25%",
      Icon: Luggage,
      href: "#combos",
    },
  ];

  const isItemActive = (item) =>
    currentPath === item.href ||
    (currentPath === "FLIGHTS" && item.id === "transport") ||
    (currentPath === "HOTELS" && item.id === "hotels") ||
    (currentPath === "TOURS" && item.id === "tours") ||
    (currentPath === "COMBOS" && item.id === "combos");

  const scrollToHomeSection = (selectors) => {
    onNavigateHome && onNavigateHome();
    setTimeout(() => {
      for (const selector of selectors) {
        const el =
          document.getElementById(selector) || document.querySelector(selector);
        if (el) {
          el.scrollIntoView({ behavior: "smooth" });
          break;
        }
      }
    }, 50);
  };

  // Xử lý click điều hướng từ dropdown MENU
  const handleItemClick = (e, item) => {
    e.preventDefault();
    setShowServiceMenu(false);
    if (item.id === "transport") {
      onNavigateFlights && onNavigateFlights();
    } else if (item.id === "hotels") {
      onNavigateHotels && onNavigateHotels();
    } else if (item.id === "tours") {
      if (onNavigateTours) {
        onNavigateTours();
      } else {
        scrollToHomeSection(["tours", "catalog-section"]);
      }
    } else if (item.id === "combos") {
      if (onNavigateCombos) {
        onNavigateCombos();
      } else {
        scrollToHomeSection(["combos", '[data-purpose="combos-section"]']);
      }
    }
  };

  const handlePromoClick = (e) => {
    e.preventDefault();
    setShowServiceMenu(false);
    scrollToHomeSection(["flash-sale", '[data-purpose="flash-sale-section"]']);
  };

  const toggleServiceMenu = () => {
    setShowAccountMenu(false);
    setShowServiceMenu((prev) => !prev);
  };

  const toggleAccountMenu = () => {
    setShowServiceMenu(false);
    setShowAccountMenu((prev) => !prev);
  };

  return (
    <header className="bg-white/95 backdrop-blur-md sticky top-0 z-40 border-b border-slate-200/80 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-3 sm:gap-5">
        {/* Cụm Trái: Brand Logo + Thanh tìm kiếm gọn */}
        <div className="flex items-center gap-4 lg:gap-6 flex-1 min-w-0">
          <a
            className="flex-shrink-0 flex items-center gap-2.5 cursor-pointer group"
            href="#"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome && onNavigateHome();
            }}
          >
            <div className="w-10 h-10 rounded-xl bg-brand-blue flex items-center justify-center text-white font-black text-xl shadow-md group-hover:scale-105 transition-transform">
              B
            </div>
            <div>
              <span className="text-xl sm:text-2xl font-black text-brand-blue tracking-tight block leading-none">
                BambooTravel
              </span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                travel.com.vn
              </span>
            </div>
          </a>

          {/* Search Bar gọn cạnh Logo (mẫu travel.com.vn) */}
          <div className="hidden md:block flex-1 max-w-xs lg:max-w-sm">
            <div className="relative group">
              <input
                type="text"
                value={searchTerm || ""}
                onChange={(e) =>
                  onSearchChange && onSearchChange(e.target.value)
                }
                placeholder="Tìm kiếm tour, điểm đến..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-full text-sm focus:outline-none focus:border-brand-blue focus:ring-1 focus:ring-brand-blue focus:bg-white transition-all text-slate-700 placeholder-slate-400"
              />
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-brand-blue transition-colors" />
            </div>
          </div>
        </div>

        {/* Cụm Phải: Địa điểm + Dropdown MENU + Tài khoản + Giỏ hàng */}
        <div className="flex items-center gap-2 sm:gap-3.5 flex-shrink-0 text-sm">
          {/* Chọn địa điểm giữ gọn cạnh MENU */}
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-full hover:bg-slate-50 text-slate-700 hover:text-brand-blue font-medium transition-colors">
            <MapPin className="w-4 h-4 text-brand-red shrink-0" />
            <select
              value={selectedCity || "TP. Hồ Chí Minh"}
              onChange={(e) => onSelectCity && onSelectCity(e.target.value)}
              aria-label="Chọn điểm khởi hành"
              className="bg-transparent border-none p-0 text-sm font-semibold cursor-pointer focus:ring-0 focus:outline-none text-slate-700 hover:text-brand-blue transition-colors"
            >
              {CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          {/* Dropdown MENU danh mục & Khuyến mãi Hot */}
          <div className="relative" ref={serviceMenuRef}>
            <button
              type="button"
              onClick={toggleServiceMenu}
              aria-expanded={showServiceMenu}
              aria-haspopup="menu"
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-bold tracking-wide transition-colors cursor-pointer select-none ${
                showServiceMenu
                  ? "bg-blue-50 text-brand-blue"
                  : "text-slate-800 hover:bg-slate-50 hover:text-brand-blue"
              }`}
            >
              <Menu className="w-4 h-4 sm:hidden" />
              <span className="hidden sm:inline">MENU</span>
              {showServiceMenu ? (
                <ChevronUp className="w-4 h-4 text-brand-blue shrink-0 hidden sm:inline" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500 shrink-0 hidden sm:inline" />
              )}
            </button>

            {showServiceMenu && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-3 w-72 bg-white rounded-2xl shadow-2xl border border-slate-200/80 z-50 p-2 animate-in fade-in zoom-in-95 duration-150"
              >
                {/* Mũi tên chỉ lên nút MENU */}
                <span
                  aria-hidden="true"
                  className="hidden sm:block absolute -top-2 right-6 w-3.5 h-3.5 bg-white border-l border-t border-slate-200/80 rotate-45"
                />

                <div className="px-3 pt-1.5 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Danh mục dịch vụ
                </div>

                <div className="space-y-0.5">
                  {menuItems.map((item) => {
                    const active = isItemActive(item);
                    const NavIcon = item.Icon;
                    return (
                      <a
                        key={item.id}
                        href={item.href}
                        role="menuitem"
                        onClick={(e) => handleItemClick(e, item)}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition cursor-pointer ${
                          active
                            ? "bg-blue-50 text-brand-blue"
                            : "text-slate-700 hover:bg-slate-50 hover:text-brand-blue"
                        }`}
                      >
                        <span
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            active
                              ? "bg-brand-blue text-white"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          <NavIcon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-sm leading-tight ${
                              active ? "font-bold" : "font-semibold"
                            }`}
                          >
                            {item.label}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate mt-0.5">
                            {item.description}
                          </div>
                        </div>
                      </a>
                    );
                  })}
                </div>

                {/* Khuyến mãi Hot bên trong dropdown MENU */}
                <div className="mt-2 pt-2 border-t border-slate-100">
                  <a
                    href="#flash-sale"
                    role="menuitem"
                    onClick={handlePromoClick}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-rose-50/80 hover:bg-rose-100/80 text-rose-600 transition cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 font-bold text-sm">
                      <span className="w-8 h-8 rounded-lg bg-rose-100 flex items-center justify-center shrink-0">
                        <Flame className="w-4 h-4 text-rose-500 animate-pulse" />
                      </span>
                      <span>Khuyến mãi Hot</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-600 text-white uppercase tracking-wider leading-none">
                      HOT
                    </span>
                  </a>
                </div>

                {/* Chọn điểm khởi hành trên màn hình nhỏ (< lg) */}
                <div className="mt-2 pt-2 border-t border-slate-100 lg:hidden px-3 pb-1 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                    <MapPin className="w-3.5 h-3.5 text-brand-red" />
                    Khởi hành:
                  </span>
                  <select
                    value={selectedCity || "TP. Hồ Chí Minh"}
                    onChange={(e) =>
                      onSelectCity && onSelectCity(e.target.value)
                    }
                    className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700 focus:outline-none focus:border-brand-blue"
                  >
                    {CITIES.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          <div className="hidden sm:block h-5 w-px bg-slate-200" />

          {/* Tài khoản / Đăng nhập */}
          {currentUser ? (
            <div className="relative" ref={accountMenuRef}>
              <button
                type="button"
                onClick={toggleAccountMenu}
                aria-expanded={showAccountMenu}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-full text-sm transition border cursor-pointer ${
                  showAccountMenu
                    ? "bg-blue-50/90 border-blue-200 text-slate-900 shadow-sm"
                    : "bg-blue-50/60 hover:bg-blue-50 border-blue-100 text-slate-800"
                }`}
                title="Tài khoản & Cài đặt"
              >
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-brand-blue text-white flex items-center justify-center text-xs sm:text-sm font-bold shrink-0">
                  {currentUser.fullName
                    ? currentUser.fullName.charAt(0).toUpperCase()
                    : "U"}
                </div>
                <span className="hidden sm:inline font-semibold max-w-[140px] lg:max-w-[175px] truncate">
                  {currentUser.fullName}
                </span>
                {showAccountMenu ? (
                  <ChevronUp className="w-4 h-4 text-slate-500 shrink-0 hidden sm:inline" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-500 shrink-0 hidden sm:inline" />
                )}
              </button>

              {showAccountMenu && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-3 w-72 sm:w-80 bg-white rounded-2xl shadow-2xl border border-slate-200/80 z-50 animate-in fade-in zoom-in-95 duration-150"
                >
                  {/* Mũi tên chỉ lên pill user */}
                  <span
                    aria-hidden="true"
                    className="absolute -top-2 right-6 w-3.5 h-3.5 bg-white border-l border-t border-slate-200/80 rotate-45"
                  />

                  {/* Phần thông tin User / Admin */}
                  <div className="p-4 flex items-center gap-3.5 border-b border-slate-100">
                    <div className="w-12 h-12 rounded-full bg-brand-blue text-white flex items-center justify-center text-lg font-bold shrink-0 shadow-sm">
                      {currentUser.fullName
                        ? currentUser.fullName.charAt(0).toUpperCase()
                        : "U"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-extrabold text-slate-900 text-sm sm:text-base leading-tight truncate">
                        {currentUser.fullName || "Khách Hàng"}
                      </div>
                      {currentUser.email && (
                        <div className="text-xs text-slate-500 mt-0.5 truncate">
                          {currentUser.email}
                        </div>
                      )}
                      <span className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-blue-100/80 text-brand-blue">
                        {currentUser.role === "ADMIN" ? (
                          <>
                            <ShieldCheck className="w-3 h-3" />
                            <span>Quản trị viên</span>
                          </>
                        ) : (
                          <>
                            <BadgeCheck className="w-3 h-3" />
                            <span>Khách hàng</span>
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Nhóm điều hướng chính */}
                  <div className="p-2 space-y-0.5">
                    {currentUser.role === "ADMIN" && onNavigateAdmin && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setShowAccountMenu(false);
                          onNavigateAdmin();
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 mb-1 rounded-xl bg-rose-50 hover:bg-rose-100/80 text-rose-700 font-bold text-sm transition cursor-pointer"
                      >
                        <span className="flex items-center gap-3">
                          <ShieldCheck className="w-4 h-4 text-rose-600 shrink-0" />
                          <span>Bảng điều khiển Admin</span>
                        </span>
                        <ArrowRight className="w-4 h-4 text-rose-600 shrink-0" />
                      </button>
                    )}

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowAccountMenu(false);
                        onOpenAccount && onOpenAccount("profile");
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-blue transition cursor-pointer"
                    >
                      <User className="w-4 h-4 text-slate-500 shrink-0" />
                      <span>Thông tin tài khoản</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowAccountMenu(false);
                        onOpenAccount && onOpenAccount("bookings");
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-blue transition cursor-pointer"
                    >
                      <Briefcase className="w-4 h-4 text-slate-500 shrink-0" />
                      <span>Đơn hàng & Tour đã đặt</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowAccountMenu(false);
                        onOpenAccount && onOpenAccount("password");
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-blue transition cursor-pointer"
                    >
                      <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                      <span>Đổi mật khẩu</span>
                    </button>
                  </div>

                  {/* Đăng xuất */}
                  <div className="p-2 border-t border-slate-100">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowAccountMenu(false);
                        onLogout && onLogout();
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700 transition cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 text-slate-500 shrink-0" />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth && onOpenAuth("login")}
              className="inline-flex items-center gap-1.5 bg-brand-blue hover:bg-brand-darkBlue text-white font-semibold px-4 py-2 rounded-full text-sm shadow-sm transition-colors cursor-pointer"
            >
              <User className="w-3.5 h-3.5" />
              <span>Đăng nhập</span>
            </button>
          )}

          {/* Giỏ hàng */}
          <button
            type="button"
            onClick={onOpenBookings}
            className="relative p-2 rounded-full text-slate-600 hover:text-brand-blue hover:bg-slate-50 transition-colors cursor-pointer"
            title="Xem danh sách tour đã đặt"
            aria-label="Giỏ hàng và đơn đặt chỗ"
          >
            <ShoppingCart className="w-5 h-5" />
            {bookingCount > 0 && (
              <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-brand-red text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {bookingCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
