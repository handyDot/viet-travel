import React from 'react';
import { Search, MapPin, Calendar, Sparkles, Filter } from 'lucide-react';

export default function Hero({
  searchTerm,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  categories = [],
  sortBy,
  onSortChange,
  onSearchSubmit
}) {
  return (
    <section className="relative overflow-hidden pt-8 pb-16 lg:pt-16 lg:pb-24">
      {/* Background decoration */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-teal-50/70 via-emerald-50/40 to-slate-50"></div>
      <div className="absolute -top-40 right-10 -z-10 w-96 h-96 bg-teal-200/40 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute top-20 left-10 -z-10 w-80 h-80 bg-emerald-200/30 rounded-full blur-3xl pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-100/80 border border-teal-200 text-teal-800 text-xs sm:text-sm font-semibold mb-6 shadow-sm">
            <Sparkles className="w-4 h-4 text-teal-600" />
            <span>Ưu đãi mùa hè 2026 - Giảm tới 30% tất cả tour</span>
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-[1.15] mb-6">
            Khám phá vẻ đẹp <br />
            <span className="bg-gradient-to-r from-teal-600 via-emerald-500 to-teal-700 bg-clip-text text-transparent">
              bất tận của Việt Nam
            </span>
          </h1>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
            Đặt vé và tour du lịch trọn gói nhanh chóng, an toàn với hàng ngàn hành trình hấp dẫn từ vịnh biển ngọc ngà đến núi cao hùng vĩ.
          </p>
        </div>

        {/* Search & Filter Bar */}
        <div className="max-w-4xl mx-auto bg-white p-3 sm:p-5 rounded-3xl shadow-xl shadow-slate-200/70 border border-slate-100">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (onSearchSubmit) onSearchSubmit();
            }}
            className="grid grid-cols-1 md:grid-cols-12 gap-3"
          >
            {/* Search Input */}
            <div className="md:col-span-5 relative flex items-center">
              <div className="absolute left-4 text-slate-400">
                <Search className="w-5 h-5 text-teal-600" />
              </div>
              <input
                type="text"
                placeholder="Bạn muốn đi đâu? (Hạ Long, Đà Nẵng, Sa Pa...)"
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-slate-800 text-sm font-medium rounded-2xl border border-transparent focus:border-teal-500 focus:outline-none transition-all"
              />
            </div>

            {/* Category Dropdown */}
            <div className="md:col-span-3 relative flex items-center">
              <div className="absolute left-4 text-slate-400 pointer-events-none">
                <MapPin className="w-4 h-4 text-teal-600" />
              </div>
              <select
                value={selectedCategory}
                onChange={(e) => onCategoryChange(e.target.value)}
                aria-label="Chọn danh mục tour"
                className="w-full pl-10 pr-4 py-3 bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-slate-800 text-sm font-medium rounded-2xl border border-transparent focus:border-teal-500 focus:outline-none appearance-none cursor-pointer transition-all"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort Dropdown */}
            <div className="md:col-span-2 relative flex items-center">
              <div className="absolute left-3 text-slate-400 pointer-events-none">
                <Filter className="w-4 h-4 text-teal-600" />
              </div>
              <select
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value)}
                aria-label="Sắp xếp kết quả"
                className="w-full pl-9 pr-3 py-3 bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-slate-800 text-sm font-medium rounded-2xl border border-transparent focus:border-teal-500 focus:outline-none appearance-none cursor-pointer transition-all"
              >
                <option value="featured">Nổi bật</option>
                <option value="price-asc">Giá tăng dần</option>
                <option value="price-desc">Giá giảm dần</option>
                <option value="rating">Đánh giá cao</option>
              </select>
            </div>

            {/* Submit Button */}
            <div className="md:col-span-2">
              <button
                type="submit"
                className="w-full h-full min-h-[46px] flex items-center justify-center gap-2 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-bold text-sm rounded-2xl shadow-md shadow-teal-600/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Search className="w-4 h-4" />
                <span>Tìm kiếm</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}

