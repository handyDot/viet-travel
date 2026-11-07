import React from 'react';

export default function AdminHeader({ onOpenRoleSwitcher, eventCount = 0 }) {
  return (
    <header className="bg-slate-950 border-b border-slate-800 text-white sticky top-0 z-40 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        {/* Brand & Admin Shield */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-600 to-red-500 flex items-center justify-center text-white text-lg font-bold shadow-md shadow-rose-600/30">
            <i className="fa-solid fa-shield-halved"></i>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-black tracking-tight text-white">VietVoyage</span>
              <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40">
                Admin Console
              </span>
            </div>
            <span className="text-xs text-slate-400 font-medium block">
              Trung Tâm Quản Trị & Giám Sát Kiến Trúc SOA Microservices
            </span>
          </div>
        </div>

        {/* Center System Metrics */}
        <div className="hidden lg:flex items-center gap-4 text-xs font-mono">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 rounded-xl border border-slate-800 text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
            <span>5 Microservices: <strong>ONLINE</strong></span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 rounded-xl border border-slate-800 text-amber-300">
            <i className="fa-solid fa-tower-broadcast text-amber-400 animate-pulse"></i>
            <span>Redis Pub/Sub: <strong>{eventCount} events</strong></span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 rounded-xl border border-slate-800 text-sky-300">
            <i className="fa-solid fa-database text-sky-400"></i>
            <span>DBs: 3 Postgres + 2 Mongo</span>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* OpenAPI Contract Swagger Button */}
          <a
            href="http://localhost:5000/api-docs"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-800/80 transition shadow-sm"
            title="Mở tài liệu Swagger / OpenAPI Contract 3.0"
          >
            <i className="fa-solid fa-file-code text-emerald-400"></i>
            <span className="hidden sm:inline">Swagger API</span>
          </a>

          {/* Admin User Badge */}
          <div className="hidden sm:flex flex-col text-right">
            <span className="text-xs font-bold text-white">Trần Quản Trị</span>
            <span className="text-[10px] text-rose-400 font-mono font-bold">SYSTEM ADMIN</span>
          </div>

          {/* Switch Role Button */}
          <button
            onClick={onOpenRoleSwitcher}
            className="flex items-center gap-2 px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
            title="Chuyển sang vai trò Khách hàng hoặc Đối tác"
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

