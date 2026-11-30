import React from "react";
import {
  Award,
  CalendarCheck,
  Check,
  Info,
  Sparkles,
  Star,
  X,
} from "lucide-react";

export default function TourQuickViewModal({ tour, isOpen, onClose, onBookNow }) {
  if (!isOpen || !tour) return null;

  const formatPrice = (val) => {
    return new Intl.NumberFormat("vi-VN").format(val) + "₫";
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-100 flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="relative h-56 bg-slate-100 overflow-hidden flex-shrink-0">
          <img
            src={tour.image || (tour.images && tour.images[0]) || "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80"}
            alt={tour.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent"></div>
          
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Badges on image */}
          <div className="absolute top-4 left-4 flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#842cd4] text-white shadow-sm">
              {tour.tier || "Tiêu chuẩn"}
            </span>
            {(tour.esg || tour.lei) && (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/90 text-emerald-700 shadow-sm">
                ESG: {tour.esg || 80} | LEI: {tour.lei || 75}
              </span>
            )}
          </div>

          <div className="absolute bottom-4 left-4 right-4 text-white">
            <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5 mb-1">
              <Award className="w-3.5 h-3.5 shrink-0" />
              Mã: {tour.code || "NDSGN846"} • Khởi hành từ {tour.departure || "TP. Hồ Chí Minh"}
            </div>
            <h3 className="text-lg sm:text-xl font-bold leading-snug drop-shadow-md">
              {tour.title}
            </h3>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 text-slate-700 text-sm">
          {/* Key Attributes */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div>
              <div className="text-xs text-slate-400 font-medium">Thời gian</div>
              <div className="font-bold text-slate-800">{tour.duration || "4 ngày 3 đêm"}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400 font-medium">Phương tiện</div>
              <div className="font-bold text-slate-800">{tour.transport || "Xe du lịch"}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400 font-medium">Đánh giá</div>
              <div className="font-bold text-amber-600 flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                {tour.rating || 4.9} ({tour.reviewsCount || 100}+)
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400 font-medium">Chỗ còn nhận</div>
              <div className="font-bold text-emerald-600">Còn {tour.availableSeats || 15} chỗ</div>
            </div>
          </div>

          {/* Description */}
          <div>
            <h4 className="font-bold text-slate-900 mb-1.5 flex items-center gap-2">
              <Info className="w-4 h-4 text-blue-600 shrink-0" />
              Mô tả hành trình
            </h4>
            <p className="text-slate-600 leading-relaxed text-xs sm:text-sm">
              {tour.description || "Khám phá các điểm đến danh thắng tuyệt đẹp cùng dịch vụ tiêu chuẩn, hướng dẫn viên nhiệt tình, khách sạn sạch sẽ tiện nghi và ẩm thực bản địa phong phú."}
            </p>
          </div>

          {/* Highlights */}
          {tour.highlights && tour.highlights.length > 0 && (
            <div>
              <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                Trải nghiệm nổi bật
              </h4>
              <ul className="space-y-1.5">
                {tour.highlights.map((h, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700">
                    <Check className="w-3.5 h-3.5 text-emerald-500 mt-1 flex-shrink-0" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Ngày khởi hành */}
          {tour.departureDates && tour.departureDates.length > 0 && (
            <div>
              <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-red-500 shrink-0" />
                Lịch khởi hành sắp tới
              </h4>
              <div className="flex flex-wrap gap-2">
                {tour.departureDates.map((d, i) => {
                  const parts = d.split("-");
                  const display = parts.length === 3 ? `${parts[2]}/${parts[1]}` : d;
                  return (
                    <span
                      key={i}
                      className="px-3 py-1 bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-semibold"
                    >
                      {display}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-400 font-medium">Giá trọn gói từ</div>
            <div className="text-xl sm:text-2xl font-black text-blue-600">
              {formatPrice(tour.price)}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-full border border-slate-300 text-slate-700 text-xs sm:text-sm font-semibold hover:bg-slate-100 transition-colors"
            >
              Đóng
            </button>
            <button
              onClick={() => {
                onClose();
                onBookNow && onBookNow(tour);
              }}
              className="px-6 py-2.5 rounded-full bg-[#0055d4] hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-lg shadow-blue-500/30 transition-all hover:scale-[1.02]"
            >
              Đặt tour ngay
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

