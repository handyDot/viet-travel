import { BambooGlyph } from "../layout/BrandMark";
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
  Plane,
  Home,
  FileCode,
  ExternalLink,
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
      { id: "flights", label: "Vé máy bay", icon: Plane },
      { id: "combos", label: "Combo tiết kiệm", icon: Package },
      { id: "banners", label: "Banner trang chủ", icon: Sparkles },
    ],
  },
  {
    id: "system",
    label: "Giám sát hệ thống",
    items: [
      { id: "topology", label: "Trạng thái dịch vụ", icon: Database },
      { id: "events", label: "Nhật ký hệ thống", icon: Radio },
    ],
  },
];

export default function AdminSidebar({
  activeTab,
  onTabChange,
  counts = {},
  fetchError = false,
  serviceCount = 0,
  onNavigateHome,
  eventCount = 0,
}) {
  return (
    <aside className="w-full lg:w-64 xl:w-72 shrink-0 lg:sticky lg:top-4">
      <div className="grain bg-bamboo-900 text-cream rounded-2xl shadow-lg flex flex-col lg:max-h-[calc(100vh-2rem)] overflow-hidden">
        {/* 1. Brand Logo (Cố định trên cùng) */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-cream/10 shrink-0">
          <div
            onClick={onNavigateHome}
            className="flex items-center gap-2.5 cursor-pointer group select-none"
            title="Quay lại giao diện BambooTravel"
          >
            <BambooGlyph className="w-9 h-9 shrink-0" tone="light" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display text-lg leading-none text-cream whitespace-nowrap">
                  Bamboo<span className="italic">Travel</span>
                </span>
                <span className="text-[9px] uppercase font-semibold tracking-eyebrow px-1.5 py-0.5 rounded-full bg-terracotta-600 text-white">
                  Admin
                </span>
              </div>
              <p className="mt-1 text-[11px] text-cream/55 truncate">
                Bảng điều khiển quản trị
              </p>
            </div>
          </div>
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
                <div className="w-[1px] h-6 bg-cream/15 mx-1 lg:hidden shrink-0 self-center" />
              )}
              <p className="hidden lg:block px-2.5 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-eyebrow text-cream/40 select-none">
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
                    className={`shrink-0 lg:w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-[13px] font-medium text-left transition-colors cursor-pointer ${
                      active
                        ? "bg-cream text-bamboo-900 font-semibold"
                        : "text-cream/75 hover:bg-cream/10 hover:text-cream"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? "text-terracotta-600" : "text-cream/45"
                      }`}
                    />
                    <span className="flex-1 whitespace-nowrap">
                      {item.label}
                    </span>
                    {count != null && (
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full font-semibold tabular-nums ${
                          active
                            ? "bg-bamboo-100 text-bamboo-800"
                            : "bg-cream/10 text-cream/60"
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
          <div className="flex lg:flex-col gap-1 lg:space-y-0.5 shrink-0 lg:pt-2 lg:border-t lg:border-cream/10">
            <p className="hidden lg:block px-2.5 pt-1 pb-1 text-[10px] font-semibold uppercase tracking-eyebrow text-cream/40 select-none">
              Lối tắt & Tài liệu
            </p>

            <button
              type="button"
              onClick={onNavigateHome}
              className="shrink-0 lg:w-full flex items-center gap-2.5 px-2.5 py-1 rounded-xl text-[13px] font-medium text-cream/75 hover:bg-cream/10 hover:text-cream transition-colors cursor-pointer"
            >
              <Home className="w-4 h-4 shrink-0 text-terracotta-300" />
              <span className="flex-1 text-left whitespace-nowrap">
                Về Trang Chủ
              </span>
            </button>

            <a
              href="http://localhost:5000/api-docs"
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 lg:w-full flex items-center gap-2.5 px-2.5 py-1 rounded-xl text-[13px] font-medium text-cream/75 hover:bg-cream/10 hover:text-cream transition-colors"
            >
              <FileCode className="w-4 h-4 shrink-0 text-bamboo-300" />
              <span className="flex-1 whitespace-nowrap">Tài liệu kết nối hệ thống</span>
              <ExternalLink className="hidden lg:inline w-3.5 h-3.5 shrink-0 text-cream/40" />
            </a>
          </div>
        </nav>

        {/* 3. Đáy Sidebar cố định: Trạng thái + Nút Đổi vai trò */}
        <div className="hidden lg:block p-3 border-t border-cream/10 bg-black/10 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2 text-xs text-cream/60 px-0.5">
            <span className="flex items-center gap-1.5 min-w-0">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  fetchError
                    ? "bg-amber-500 animate-pulse"
                    : "bg-bamboo-300 animate-pulse"
                }`}
              />
              <span className="font-medium text-cream/85 truncate">
                {fetchError
                  ? "Thiếu dữ liệu"
                  : `${serviceCount} dịch vụ online`}
              </span>
            </span>

            {eventCount > 0 && (
              <span className="text-[10px] font-mono font-semibold text-amber-200 bg-amber-500/20 px-1.5 py-0.5 rounded shrink-0">
                Sự kiện: {eventCount}
              </span>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
