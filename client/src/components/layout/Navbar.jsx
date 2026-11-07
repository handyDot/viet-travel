import React from 'react';
import { Compass, PhoneCall, BookmarkCheck } from 'lucide-react';

export default function Navbar({ onOpenBookings, bookingCount = 0 }) {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-sm transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand Logo */}
        <a href="#" className="flex items-center gap-3 group">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-teal-600 to-emerald-400 flex items-center justify-center text-white shadow-md shadow-teal-500/20 group-hover:scale-105 transition-transform">
            <Compass className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <span className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-teal-700 via-teal-600 to-emerald-500 bg-clip-text text-transparent">
              Việt Nam Travel
            </span>
            <span className="block text-xs font-semibold text-slate-400 tracking-wider uppercase">
              Du lịch & Khám phá
            </span>
          </div>
        </a>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600">
          <a href="#tours" className="hover:text-teal-600 transition-colors">Tour Du Lịch</a>
          <a href="#about" className="hover:text-teal-600 transition-colors">Về Chúng Tôi</a>
          <a href="#benefits" className="hover:text-teal-600 transition-colors">Ưu Đãi Đặc Quyền</a>
          <a href="#contact" className="hover:text-teal-600 transition-colors">Liên Hệ</a>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            onClick={onOpenBookings}
            className="relative flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:text-teal-700 bg-slate-100 hover:bg-teal-50 rounded-xl transition-all"
            title="Xem danh sách tour đã đặt"
          >
            <BookmarkCheck className="w-4 h-4 text-teal-600" />
            <span className="hidden sm:inline">Tour đã đặt</span>
            {bookingCount > 0 && (
              <span className="w-5 h-5 flex items-center justify-center rounded-full bg-teal-600 text-white text-xs font-bold">
                {bookingCount}
              </span>
            )}
          </button>

          <a
            href="tel:19006868"
            className="flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 rounded-xl shadow-md shadow-teal-600/20 hover:shadow-teal-600/30 transition-all hover:-translate-y-0.5"
          >
            <PhoneCall className="w-4 h-4" />
            <span className="hidden sm:inline">1900 6868</span>
            <span className="sm:hidden">Gọi</span>
          </a>
        </div>
      </div>
    </header>
  );
}

