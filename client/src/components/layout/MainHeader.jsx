import React from "react";

export default function MainHeader({
  searchTerm,
  onSearchChange,
  bookingCount = 0,
  onOpenBookings,
  onOpenAiAssistant,
  selectedCity,
  onSelectCity,
  onOpenRoleSwitcher,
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
  const menuItems = [
    {
      id: "tours",
      label: "Tour du lịch",
      icon: "fa-compass",
      href: "#tours",
    },
    {
      id: "hotels",
      label: "Khách sạn & Resort",
      icon: "fa-hotel",
      href: "#hotels",
    },
    {
      id: "transport",
      label: "Vé máy bay & Xe",
      icon: "fa-plane",
      href: "#transport",
    },
    {
      id: "combos",
      label: "Combo Tiết kiệm",
      icon: "fa-suitcase-rolling",
      href: "#combos",
    },
  ];

  // Xử lý click chuyển tab và cuộn trang mượt mà
  const handleItemClick = (e, item) => {
    e.preventDefault();
    if (item.id === "transport") {
      onNavigateFlights && onNavigateFlights();
    } else if (item.id === "hotels") {
      onNavigateHotels && onNavigateHotels();
    } else if (item.id === "tours") {
      if (onNavigateTours) {
        onNavigateTours();
      } else {
        onNavigateHome && onNavigateHome();
        setTimeout(() => {
          const el =
            document.getElementById("tours") ||
            document.getElementById("catalog-section");
          if (el) el.scrollIntoView({ behavior: "smooth" });
        }, 50);
      }
    } else if (item.id === "combos") {
      if (onNavigateCombos) {
        onNavigateCombos();
      } else {
        onNavigateHome && onNavigateHome();
        setTimeout(() => {
          const el =
            document.getElementById("combos") ||
            document.querySelector('[data-purpose="combos-section"]');
          if (el) el.scrollIntoView({ behavior: "smooth" });
        }, 50);
      }
    }
  };

  const handlePromoClick = (e) => {
    e.preventDefault();
    onNavigateHome && onNavigateHome();
    setTimeout(() => {
      const el =
        document.getElementById("flash-sale") ||
        document.querySelector('[data-purpose="flash-sale-section"]');
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }, 50);
  };

  return (
    <header className="bg-white sticky top-0 z-40 shadow-sm">
      {/* Top Utility Bar */}
      <div className="border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <a
            className="flex-shrink-0 flex items-center gap-2 cursor-pointer group"
            href="#"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome && onNavigateHome();
            }}
          >
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-brand-blue flex items-center justify-center text-white font-black text-xl shadow-md group-hover:scale-105 transition-transform">
                V
              </div>
              <div>
                <span className="text-2xl font-black text-brand-blue tracking-tight block leading-none">
                  VietVoyage
                </span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  travel.com.vn
                </span>
              </div>
            </div>
          </a>

          {/* Search Bar */}
          <div className="flex-1 max-w-xl mx-4 hidden md:block">
            <div className="relative group">
              <input
                type="text"
                value={searchTerm || ""}
                onChange={(e) =>
                  onSearchChange && onSearchChange(e.target.value)
                }
                placeholder="Tìm kiếm tour, điểm đến, khách sạn..."
                className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-full text-sm focus:outline-none focus:border-brand-blue focus:ring-1 focus:ring-brand-blue focus:bg-white transition-all text-slate-700 placeholder-slate-400"
              />
              <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm group-focus-within:text-brand-blue transition-colors"></i>
            </div>
          </div>

          {/* Right Utilities */}
          <div className="flex items-center gap-4 text-sm">
            {/* Vùng Cài đặt chung: Chỉ còn Vị trí */}
            <div className="items-center gap-1.5 cursor-pointer text-slate-700 hover:text-brand-blue font-medium hidden sm:flex transition-colors">
              <i className="fa-solid fa-location-dot text-brand-red text-sm"></i>
              <select
                value={selectedCity || "TP. Hồ Chí Minh"}
                onChange={(e) => onSelectCity && onSelectCity(e.target.value)}
                className="bg-transparent border-none p-0 text-sm font-semibold cursor-pointer focus:ring-0 text-slate-700 hover:text-brand-blue transition-colors"
              >
                <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                <option value="Hà Nội">Hà Nội</option>
                <option value="Đà Nẵng">Đà Nẵng</option>
                <option value="Cần Thơ">Cần Thơ</option>
              </select>
            </div>

            {/* Đường phân cách */}
            <div className="hidden sm:block h-6 w-px bg-slate-200 mx-1"></div>

            {/* Vùng Cá nhân hóa: Giỏ hàng, Tài khoản, Vai trò */}
            <div className="flex items-center gap-3">
              {/* Cart Icon */}
              <button
                type="button"
                onClick={onOpenBookings}
                className="relative p-2 text-slate-600 hover:text-brand-blue transition-colors"
                title="Xem danh sách tour đã đặt"
              >
                <i className="fa-solid fa-cart-shopping text-lg"></i>

                {bookingCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-brand-red text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {bookingCount}
                  </span>
                )}
              </button>

              {/* Customer Account / Auth */}
              {currentUser ? (
                <div className="flex items-center gap-2">
                  {currentUser.role === "ADMIN" && (
                    <button
                      type="button"
                      onClick={() => onNavigateAdmin && onNavigateAdmin()}
                      className="inline-flex items-center gap-1.5 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white font-bold px-3 py-1.5 rounded-full text-xs shadow-sm transition-all"
                      title="Chuyển sang Trang Quản Trị Hệ Thống (Admin Console)"
                    >
                      <i className="fa-solid fa-shield-halved text-xs"></i>
                      <span className="hidden sm:inline">Trang Admin</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenAccount && onOpenAccount()}
                    className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 font-semibold px-2 pr-3 py-1.5 rounded-full text-sm shadow-sm transition border border-slate-200 group"
                    title="Quản lý tài khoản cá nhân & Đơn hàng"
                  >
                    <div className="w-7 h-7 rounded-full bg-brand-blue/10 text-brand-blue flex items-center justify-center text-xs font-bold group-hover:bg-brand-blue group-hover:text-white transition-colors">
                      {currentUser.fullName
                        ? currentUser.fullName.charAt(0).toUpperCase()
                        : "U"}
                    </div>
                    <span className="hidden sm:inline font-semibold capitalize">
                      {currentUser.fullName.toLowerCase()}
                    </span>
                    <i className="fa-solid fa-chevron-right text-[10px] text-slate-400 group-hover:translate-x-0.5 transition-transform"></i>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenAuth && onOpenAuth("login")}
                    className="inline-flex items-center gap-1.5 bg-brand-blue hover:bg-brand-darkBlue text-white font-semibold px-4 py-2 rounded-full text-sm shadow-sm transition-colors"
                  >
                    <i className="fa-regular fa-user text-xs"></i>
                    <span>Đăng nhập</span>
                  </button>
                </div>
              )}

              {/* Quick Role Switcher Button - Ghost Button */}
              {/* <button
                type="button"
                onClick={onOpenRoleSwitcher}
                className="inline-flex items-center gap-1.5 bg-transparent hover:bg-blue-50 text-brand-blue font-semibold px-3 py-2 rounded-full text-sm transition-colors"
                title="Chuyển đổi sang vai trò Nhà Cung Cấp hoặc Quản Trị Viên"
              >
                <i className="fa-solid fa-arrows-rotate text-xs"></i>
                <span className="hidden lg:inline">Đổi vai trò</span>
              </button> */}
            </div>
          </div>
        </div>
      </div>

      {/* Main Navigation Menu */}
      <nav className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-stretch justify-between gap-4 h-14 overflow-x-auto overflow-y-hidden no-scrollbar">
            {/* Cụm Danh mục Dịch vụ Chính (Bên trái) */}
            <ul className="flex items-stretch gap-5 lg:gap-8 text-[15px] flex-shrink-0">
              {menuItems.map((item) => {
                const isActive =
                  currentPath === item.href ||
                  (currentPath === "FLIGHTS" && item.id === "transport") ||
                  (currentPath === "HOTELS" && item.id === "hotels") ||
                  (currentPath === "TOURS" && item.id === "tours") ||
                  (currentPath === "COMBOS" && item.id === "combos");

                return (
                  <li key={item.id} className="relative flex">
                    <a
                      href={item.href}
                      onClick={(e) => handleItemClick(e, item)}
                      className={`group flex items-center gap-2 px-1 whitespace-nowrap transition-colors cursor-pointer select-none ${
                        isActive
                          ? "text-[#005baa] font-bold"
                          : "text-slate-600 font-semibold hover:text-[#005baa]"
                      }`}
                    >
                      {/* Ô icon cố định để mọi icon thẳng hàng */}
                      <span className="inline-flex w-5 h-5 items-center justify-center shrink-0">
                        <i
                          className={`fa-solid ${item.icon} text-[15px] transition-colors ${
                            isActive
                              ? "text-[#005baa]"
                              : "text-slate-400 group-hover:text-[#005baa]"
                          }`}
                        ></i>
                      </span>
                      <span className="leading-none">{item.label}</span>
                      {isActive && (
                        <span className="absolute bottom-0 left-3 right-3 h-[3px] bg-[#005baa] rounded-t-full" />
                      )}
                    </a>

                    {/* Gạch chân active, khớp đáy thanh
                    {isActive && (
                      <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#005baa] rounded-t-full"></div>
                    )} */}
                  </li>
                );
              })}
            </ul>

            {/* Cụm Tiện ích & Nút hành động (Bên phải) */}
            <div className="flex items-center gap-2.5 flex-shrink-0">
              {/* Nút Khuyến mãi Hot */}
              <a
                href="#flash-sale"
                onClick={handlePromoClick}
                className="inline-flex items-center gap-2 h-9 px-3.5 rounded-full text-[13px] leading-none font-bold text-rose-600 bg-rose-50 hover:bg-rose-100/80 border border-rose-200 transition-all whitespace-nowrap cursor-pointer select-none"
              >
                <i className="fa-solid fa-fire text-rose-500 text-[13px] animate-pulse"></i>
                <span>Khuyến mãi Hot</span>
                <span className="hidden sm:inline-flex items-center px-1.5 py-[3px] rounded-full text-[10px] font-extrabold bg-rose-600 text-white uppercase tracking-wider leading-none">
                  HOT
                </span>
              </a>

              {/* Nút AI Trợ lý du lịch */}
              <button
                type="button"
                onClick={onOpenAiAssistant}
                className="group inline-flex items-center gap-2 h-9 px-3.5 rounded-full text-[13px] leading-none font-bold text-slate-700 bg-gradient-to-r from-amber-50/90 via-sky-50/90 to-indigo-50/90 hover:from-amber-100/70 hover:to-indigo-100/70 border border-amber-200/90 hover:border-blue-300 transition-all whitespace-nowrap cursor-pointer select-none"
              >
                <i className="fa-solid fa-wand-magic-sparkles text-amber-500 group-hover:rotate-12 transition-transform text-[13px]"></i>
                <span>AI Trợ lý du lịch</span>

                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
              </button>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
