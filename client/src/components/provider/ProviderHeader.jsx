import React from 'react';

export default function ProviderHeader({ onOpenRoleSwitcher, hotelCount = 0, restaurantCount = 0 }) {
  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        {/* Brand & Partner Emblem */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white text-lg font-bold shadow-md shadow-indigo-600/30">
            <i className="fa-solid fa-hotel"></i>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-black tracking-tight text-white">VietVoyage</span>
              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                Partner Portal
              </span>
            </div>
            <span className="text-xs text-slate-400 font-medium block">
              Kênh Dành Cho Đối Tác & Nhà Cung Cấp Dịch Vụ
            </span>
          </div>
        </div>

        {/* Center Quick Stats */}
        <div className="hidden md:flex items-center gap-6 text-xs text-slate-300">
          <div className="flex items-center gap-2 bg-slate-800/80 px-3.5 py-1.5 rounded-xl border border-slate-700/60">
            <i className="fa-solid fa-building text-indigo-400"></i>
            <span>Cơ sở quản lý: <strong>{hotelCount} khách sạn</strong>, <strong>{restaurantCount} nhà hàng</strong></span>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <i className="fa-solid fa-database text-emerald-400"></i>
            <span>Catalog DB (MongoDB)</span>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* OpenAPI Contract link */}
          <a
            href="http://localhost:5000/api-docs"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-950/80 hover:bg-indigo-900 text-indigo-300 border border-indigo-800/60 transition"
            title="Xem Swagger API Contract của Catalog Service"
          >
            <i className="fa-solid fa-file-code text-indigo-400"></i>
            <span>Catalog API</span>
          </a>

          {/* User Badge */}
          <div className="hidden sm:flex flex-col text-right">
            <span className="text-xs font-bold text-white">Lê Văn Đối Tác</span>
            <span className="text-[10px] text-indigo-300 font-mono">PROVIDER (Marriott Danang)</span>
          </div>

          {/* Switch Role Button */}
          <button
            onClick={onOpenRoleSwitcher}
            className="flex items-center gap-2 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
            title="Chuyển sang vai trò Khách hàng hoặc Admin"
          >
            <i className="fa-solid fa-arrows-rotate text-xs"></i>
            <span className="hidden sm:inline">Đổi vai trò</span>
            <span className="sm:hidden">Đổi vai</span>
          </button>
        </div>
      </div>
    </header>
  );
}

