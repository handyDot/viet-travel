import React, { useState, useRef, useEffect } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  ChevronDown,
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
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import BrandMark from "./BrandMark";

const CITIES = ["TP. Hồ Chí Minh", "Hà Nội", "Đà Nẵng", "Cần Thơ"];

const NAV_ITEMS = [
  {
    id: "tours",
    label: "Tour",
    longLabel: "Tour du lịch",
    description: "Hành trình trọn gói trong & ngoài nước",
    Icon: Compass,
    path: "TOURS",
  },
  {
    id: "hotels",
    label: "Khách sạn",
    longLabel: "Khách sạn & Resort",
    description: "Lưu trú chọn lọc, giá tốt mỗi đêm",
    Icon: Hotel,
    path: "HOTELS",
  },
  {
    id: "transport",
    label: "Vé máy bay",
    longLabel: "Vé máy bay & Xe",
    description: "Đặt vé nhanh, linh hoạt giờ bay",
    Icon: Plane,
    path: "FLIGHTS",
  },
  {
    id: "combos",
    label: "Combo",
    longLabel: "Combo tiết kiệm",
    description: "Vé + phòng, tiết kiệm tới 25%",
    Icon: Luggage,
    path: "COMBOS",
  },
];

function initialOf(user) {
  return user?.fullName ? user.fullName.trim().charAt(0).toUpperCase() : "U";
}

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
  currentPath = "HOME",
}) {
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [showMobileNav, setShowMobileNav] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const accountMenuRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target)) {
        setShowAccountMenu(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setShowAccountMenu(false);
        setShowMobileNav(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = showMobileNav ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [showMobileNav]);

  const scrollToHomeSection = (selectors) => {
    onNavigateHome && onNavigateHome();
    setTimeout(() => {
      for (const selector of selectors) {
        const el = document.getElementById(selector) || document.querySelector(selector);
        if (el) {
          el.scrollIntoView({ behavior: "smooth" });
          break;
        }
      }
    }, 60);
  };

  const navigateTo = (item) => {
    setShowMobileNav(false);
    if (item.id === "transport") onNavigateFlights && onNavigateFlights();
    else if (item.id === "hotels") onNavigateHotels && onNavigateHotels();
    else if (item.id === "tours") {
      if (onNavigateTours) onNavigateTours();
      else scrollToHomeSection(["tours", "catalog-section"]);
    } else if (item.id === "combos") {
      if (onNavigateCombos) onNavigateCombos();
      else scrollToHomeSection(["combos", '[data-purpose="combos-section"]']);
    }
  };

  const goToDeals = () => {
    setShowMobileNav(false);
    scrollToHomeSection(["flash-sale", '[data-purpose="flash-sale-section"]']);
  };

  const accountLinks = [
    { key: "profile", label: "Thông tin tài khoản", Icon: User },
    { key: "bookings", label: "Đơn hàng & tour đã đặt", Icon: Briefcase },
    { key: "password", label: "Đổi mật khẩu", Icon: Lock },
  ];

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-[background-color,box-shadow,border-color] duration-300 border-b ${
          scrolled
            ? "bg-cream/90 backdrop-blur-md border-slate-200 shadow-[0_8px_24px_-18px_rgba(34,31,27,0.35)]"
            : "bg-cream border-transparent"
        }`}
      >
        {/* Dải thông tin mảnh */}
        <div className="hidden md:block border-b border-slate-200/70">
          <div className="container-page flex h-9 items-center justify-between text-[12px] text-slate-500">
            <div className="flex items-center gap-5">
              <span>Hotline 1800 646 888 · 8:00 – 22:00 mỗi ngày</span>
              <span className="hidden lg:inline">Lữ hành nội địa &amp; quốc tế</span>
            </div>
            <label className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-terracotta-600" aria-hidden="true" />
              <span>Khởi hành từ</span>
              <select
                value={selectedCity || "TP. Hồ Chí Minh"}
                onChange={(e) => onSelectCity && onSelectCity(e.target.value)}
                aria-label="Chọn điểm khởi hành"
                className="cursor-pointer border-none bg-transparent p-0 pr-1 text-[12px] font-semibold text-slate-800 focus:outline-none focus:ring-0"
              >
                {CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="container-page flex h-[72px] items-center gap-3 sm:gap-4 lg:gap-8">
          <button
            type="button"
            onClick={() => setShowMobileNav(true)}
            className="-ml-2 rounded-full p-2 text-slate-800 hover:bg-slate-200/60 lg:hidden"
            aria-label="Mở menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <a
            href="/"
            className="shrink-0"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome && onNavigateHome();
            }}
            aria-label="BambooTravel — Trang chủ"
          >
            <BrandMark />
          </a>

          {/* Điều hướng chính */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Danh mục dịch vụ">
            {NAV_ITEMS.map((item) => {
              const active = currentPath === item.path;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item)}
                  aria-current={active ? "page" : undefined}
                  className={`relative whitespace-nowrap px-3 py-2 text-[14px] font-medium transition-colors ${
                    active ? "text-bamboo-800" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute inset-x-3.5 -bottom-[17px] h-[2px] rounded-full bg-terracotta-600 transition-transform origin-left ${
                      active ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </button>
              );
            })}
            <button
              type="button"
              onClick={goToDeals}
              className="ml-1 inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-2 text-[14px] font-medium text-terracotta-700 hover:text-terracotta-800"
            >
              <Flame className="h-4 w-4" aria-hidden="true" />
              Ưu đãi
            </button>
          </nav>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            {/* Tìm kiếm */}
            <div className="relative hidden md:block lg:hidden xl:block">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchTerm || ""}
                onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
                placeholder="Bạn muốn đi đâu?"
                aria-label="Tìm kiếm tour, điểm đến"
                className="w-44 xl:w-56 rounded-full border border-slate-300/80 bg-white/70 py-2 pl-10 pr-4 text-sm text-slate-800 placeholder-slate-400 transition-all focus:w-64 focus:border-bamboo-700 focus:bg-white focus:outline-none focus:ring-0"
              />
            </div>

            {/* Giỏ hàng */}
            <button
              type="button"
              onClick={onOpenBookings}
              className="relative rounded-full p-2.5 text-slate-700 transition-colors hover:bg-slate-200/60 hover:text-slate-900"
              title="Đơn đặt chỗ của bạn"
              aria-label={`Đơn đặt chỗ${bookingCount > 0 ? ` (${bookingCount} chờ thanh toán)` : ""}`}
            >
              <ShoppingBag className="h-5 w-5" />
              {bookingCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-terracotta-600 px-1 text-[10px] font-bold text-white">
                  {bookingCount}
                </span>
              )}
            </button>

            {/* Tài khoản */}
            {currentUser ? (
              <div className="relative" ref={accountMenuRef}>
                <button
                  type="button"
                  onClick={() => setShowAccountMenu((v) => !v)}
                  aria-expanded={showAccountMenu}
                  aria-haspopup="menu"
                  className={`inline-flex items-center gap-2 rounded-full border py-1 pl-1 pr-2.5 text-sm transition-colors ${
                    showAccountMenu
                      ? "border-slate-900 bg-white"
                      : "border-slate-300/80 bg-white/70 hover:border-slate-500"
                  }`}
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-bamboo-800 font-display text-sm text-cream">
                    {initialOf(currentUser)}
                  </span>
                  <span className="hidden max-w-[120px] truncate font-medium text-slate-800 sm:inline">
                    {currentUser.fullName}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-500 transition-transform ${showAccountMenu ? "rotate-180" : ""}`}
                  />
                </button>

                {showAccountMenu && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-50 mt-3 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
                  >
                    <div className="flex items-center gap-3.5 bg-bamboo-900 p-5 text-cream">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-cream font-display text-xl text-bamboo-900">
                        {initialOf(currentUser)}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-display text-lg leading-tight">
                          {currentUser.fullName || "Khách hàng"}
                        </div>
                        {currentUser.email && (
                          <div className="mt-0.5 truncate text-xs text-cream/70">{currentUser.email}</div>
                        )}
                        <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-eyebrow text-terracotta-300">
                          {currentUser.role === "ADMIN" ? (
                            <>
                              <ShieldCheck className="h-3 w-3" /> Quản trị viên
                            </>
                          ) : (
                            <>
                              <BadgeCheck className="h-3 w-3" /> Thành viên
                            </>
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="p-2">
                      {currentUser.role === "ADMIN" && onNavigateAdmin && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setShowAccountMenu(false);
                            onNavigateAdmin();
                          }}
                          className="mb-1 flex w-full items-center justify-between rounded-xl bg-terracotta-50 px-3 py-2.5 text-sm font-semibold text-terracotta-800 transition-colors hover:bg-terracotta-100"
                        >
                          <span className="flex items-center gap-3">
                            <ShieldCheck className="h-4 w-4" /> Bảng điều khiển Admin
                          </span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      )}
                      {accountLinks.map(({ key, label, Icon }) => (
                        <button
                          key={key}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setShowAccountMenu(false);
                            onOpenAccount && onOpenAccount(key);
                          }}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Icon className="h-4 w-4 text-slate-400" />
                          {label}
                        </button>
                      ))}
                    </div>
                    <div className="border-t border-slate-100 p-2">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setShowAccountMenu(false);
                          onLogout && onLogout();
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-700 transition-colors hover:bg-terracotta-50 hover:text-terracotta-700"
                      >
                        <LogOut className="h-4 w-4 text-slate-400" />
                        Đăng xuất
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth && onOpenAuth("login")}
                className="btn-primary px-4 py-2"
              >
                <User className="h-4 w-4" aria-hidden="true" />
                <span>Đăng nhập</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Menu di động */}
      {showMobileNav && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-slate-950/50" onClick={() => setShowMobileNav(false)} />
          <div className="rise-in absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-cream shadow-2xl">
            <div className="flex h-[72px] items-center justify-between border-b border-slate-200 px-5">
              <BrandMark />
              <button
                type="button"
                onClick={() => setShowMobileNav(false)}
                className="rounded-full p-2 text-slate-700 hover:bg-slate-200/60"
                aria-label="Đóng menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-6">
              <div className="relative mb-6">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchTerm || ""}
                  onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
                  placeholder="Bạn muốn đi đâu?"
                  className="w-full rounded-full border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-bamboo-700 focus:outline-none"
                />
              </div>

              <p className="eyebrow mb-3">Dịch vụ</p>
              <ul className="divide-y divide-slate-200 border-y border-slate-200">
                {NAV_ITEMS.map((item) => {
                  const NavIcon = item.Icon;
                  const active = currentPath === item.path;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => navigateTo(item)}
                        className="flex w-full items-center gap-4 py-4 text-left"
                      >
                        <NavIcon className={`h-5 w-5 ${active ? "text-terracotta-600" : "text-bamboo-700"}`} />
                        <span className="flex-1">
                          <span className="block font-display text-lg text-slate-900">{item.longLabel}</span>
                          <span className="block text-xs text-slate-500">{item.description}</span>
                        </span>
                        <ArrowRight className="h-4 w-4 text-slate-400" />
                      </button>
                    </li>
                  );
                })}
                <li>
                  <button type="button" onClick={goToDeals} className="flex w-full items-center gap-4 py-4 text-left">
                    <Flame className="h-5 w-5 text-terracotta-600" />
                    <span className="flex-1 font-display text-lg text-terracotta-700">Ưu đãi giờ chót</span>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </button>
                </li>
              </ul>

              <p className="eyebrow mb-3 mt-8">Khởi hành từ</p>
              <div className="flex flex-wrap gap-2">
                {CITIES.map((city) => {
                  const active = (selectedCity || "TP. Hồ Chí Minh") === city;
                  return (
                    <button
                      key={city}
                      type="button"
                      onClick={() => onSelectCity && onSelectCity(city)}
                      className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                        active
                          ? "border-bamboo-800 bg-bamboo-800 text-cream"
                          : "border-slate-300 text-slate-700 hover:border-slate-500"
                      }`}
                    >
                      {city}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-slate-200 p-5 text-xs text-slate-500">
              Hotline 1800 646 888 · 8:00 – 22:00
            </div>
          </div>
        </div>
      )}
    </>
  );
}
