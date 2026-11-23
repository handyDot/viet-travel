import React from "react";
import {
  ShieldCheck,
  Database,
  Radio,
  ShoppingBag,
  Users,
  CreditCard,
  Sparkles,
  Compass,
  MapPin,
  Building2,
  Package,
  Home,
  FileCode,
  ExternalLink,
  ArrowLeftRight,
} from "lucide-react";

export const NAV_GROUPS = [
  {
    id: "operations",
    label: "Vận hành",
    items: [
      { id: "orders", label: "Đơn hàng", icon: ShoppingBag },
      { id: "transactions", label: "Giao dịch", icon: CreditCard },
      { id: "users", label: "Người dùng", icon: Users },
    ],
  },
  {
    id: "catalog",
    label: "Danh mục & Nội dung",
    items: [
      { id: "tours", label: "Tour du lịch", icon: Compass },
      { id: "destinations", label: "Điểm đến", icon: MapPin },
      { id: "hotels", label: "Khách sạn & Resort", icon: Building2 },
      { id: "combos", label: "Combo tiết kiệm", icon: Package },
      { id: "banners", label: "Banner trang chủ", icon: Sparkles },
    ],
  },
  {
    id: "system",
    label: "Giám sát hệ thống",
    items: [
      { id: "topology", label: "Kiến trúc dịch vụ", icon: Database },
      { id: "events", label: "Sự kiện Redis", icon: Radio },
    ],
  },
];

export default function AdminSidebar({
  activeTab,
  onTabChange,
  counts = {},
  fetchError = false,
  serviceCount = 0,
  onOpenRoleSwitcher,
  onNavigateHome,
  eventCount = 0,
}) {
  return (
    <aside className="w-full lg:w-64 xl:w-72 shrink-0 lg:sticky lg:top-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:max-h-[calc(100vh-2rem)] overflow-hidden">
        {/* 1. Brand Logo (Cố định trên cùng) */}
        <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-100 shrink-0">
          <div
            onClick={onNavigateHome}
            className="flex items-center gap-2.5 cursor-pointer group select-none"
            title="Quay lại giao diện VietVoyage"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-rose-600 to-red-500 flex items-center justify-center text-white font-bold shadow-sm shadow-rose-600/25 group-hover:scale-105 transition-transform shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-black text-slate-900 text-sm tracking-tight group-hover:text-rose-600 transition-colors whitespace-nowrap">
                  VietVoyage
                </span>
                <span className="text-[9px] uppercase font-extrabold tracking-wider px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200">
                  Admin
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium truncate">
                Bảng điều khiển quản trị
              </p>
            </div>
          </div>

          {onOpenRoleSwitcher && (
            <button
              type="button"
              onClick={onOpenRoleSwitcher}
              className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold transition cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Đổi vai trò</span>
            </button>
          )}
        </div>

        {/* 2. Navigation Groups (Đã nén khoảng cách dọc & ẩn thanh cuộn thô) */}
        <nav
          aria-label="Điều hướng quản trị"
          className="flex lg:flex-col gap-1 lg:gap-2 overflow-x-auto lg:overflow-x-hidden lg:overflow-y-auto p-2 flex-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {NAV_GROUPS.map((group, gIdx) => (
            <div
              key={group.id}
              className="flex lg:block items-center lg:items-stretch gap-1 lg:space-y-0.5 shrink-0"
            >
              {gIdx > 0 && (
                <div className="w-[1px] h-6 bg-slate-200 mx-1 lg:hidden shrink-0 self-center" />
              )}
              <p className="hidden lg:block px-2.5 pt-0.5 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 select-none">
                {group.label}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                const count = counts?.[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTabChange(item.id)}
                    aria-current={active ? "page" : undefined}
                    className={`shrink-0 lg:w-full flex items-center gap-2.5 px-2.5 py-1 rounded-xl text-[13px] font-medium text-left transition-colors cursor-pointer ${
                      active
                        ? "bg-rose-50 text-rose-700 font-semibold"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? "text-rose-600" : "text-slate-400"
                      }`}
                    />
                    <span className="flex-1 whitespace-nowrap">
                      {item.label}
                    </span>
                    {count != null && (
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full font-semibold tabular-nums ${
                          active
                            ? "bg-rose-100 text-rose-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}

          {/* Nhóm Lối tắt & Tài liệu */}
          <div className="flex lg:flex-col gap-1 lg:space-y-0.5 shrink-0 lg:pt-1.5 lg:border-t lg:border-slate-100">
            <p className="hidden lg:block px-2.5 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 select-none">
              Lối tắt & Tài liệu
            </p>

            <button
              type="button"
              onClick={onNavigateHome}
              className="shrink-0 lg:w-full flex items-center gap-2.5 px-2.5 py-1 rounded-xl text-[13px] font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <Home className="w-4 h-4 shrink-0 text-amber-500" />
              <span className="flex-1 text-left whitespace-nowrap">
                Về Trang Chủ
              </span>
            </button>

            <a
              href="http://localhost:5000/api-docs"
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 lg:w-full flex items-center gap-2.5 px-2.5 py-1 rounded-xl text-[13px] font-medium text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
            >
              <FileCode className="w-4 h-4 shrink-0 text-emerald-600" />
              <span className="flex-1 whitespace-nowrap">Swagger API Docs</span>
              <ExternalLink className="hidden lg:inline w-3.5 h-3.5 shrink-0 text-slate-400" />
            </a>
          </div>
        </nav>

        {/* 3. Đáy Sidebar cố định: Trạng thái + Nút Đổi vai trò */}
        <div className="hidden lg:block p-2.5 border-t border-slate-100 bg-slate-50/60 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 px-0.5">
            <span className="flex items-center gap-1.5 min-w-0">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  fetchError
                    ? "bg-amber-500 animate-pulse"
                    : "bg-emerald-500 animate-pulse"
                }`}
              />
              <span className="font-medium text-slate-700 truncate">
                {fetchError
                  ? "Thiếu dữ liệu"
                  : `${serviceCount} dịch vụ online`}
              </span>
            </span>

            {eventCount > 0 && (
              <span className="text-[10px] font-mono font-semibold text-amber-700 bg-amber-100/80 px-1.5 py-0.5 rounded shrink-0">
                Redis: {eventCount}
              </span>
            )}
          </div>

          {onOpenRoleSwitcher && (
            <button
              type="button"
              onClick={onOpenRoleSwitcher}
              className="w-full flex items-center justify-center gap-2 px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
              title="Chuyển sang vai trò Khách hàng"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Đổi vai trò</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
