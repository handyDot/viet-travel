import React from "react";
import {
  AlertCircle,
  Award,
  Check,
  CheckCircle2,
  Hotel,
  PlaneTakeoff,
  Star,
  X,
} from "lucide-react";

export default function ComboQuickViewModal({ combo, isOpen, onClose, onBookNow }) {
  if (!isOpen || !combo) return null;

  const formatPrice = (val) => {
    return new Intl.NumberFormat("vi-VN").format(val) + "₫";
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-100 flex flex-col max-h-[90vh]">
        {/* Header Modal với ảnh resort / khách sạn */}
        <div className="relative h-60 bg-slate-100 overflow-hidden flex-shrink-0">
          <img
            src={combo.image || (combo.images && combo.images[0]) || "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80"}
            alt={combo.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/85 via-slate-900/30 to-transparent"></div>

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Badges on image */}
          <div className="absolute top-4 left-4 flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-600 text-white shadow-md">
              -{combo.discountPercent || 30}% Tiết kiệm {formatPrice(combo.savings || 1500000)}
            </span>
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-white/95 text-slate-800 shadow-sm flex items-center gap-1">
              <Hotel className="w-3.5 h-3.5 text-amber-500" />
              {combo.hotelStars || 5} Sao
            </span>
          </div>

          <div className="absolute bottom-4 left-4 right-4 text-white">
            <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5 mb-1">
              <Award className="w-3.5 h-3.5 shrink-0" />
              Mã: {combo.code || "CB-501"} • Khởi hành từ {combo.departure || "TP. Hồ Chí Minh"}
            </div>
            <h3 className="text-lg sm:text-xl font-bold leading-snug drop-shadow-md">
              {combo.title}
            </h3>
          </div>
        </div>

        {/* Nội dung chi tiết */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 text-slate-700 text-sm">
          {/* 4 khối thông tin dịch vụ */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div>
              <div className="text-xs text-slate-400 font-medium">Thời gian</div>
              <div className="font-bold text-slate-800">{combo.duration || "3 ngày 2 đêm"}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400 font-medium">Phương tiện</div>
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <PlaneTakeoff className="w-3.5 h-3.5 text-blue-600" />
                <span>{combo.vehicle || "Máy bay"}</span>
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400 font-medium">Hạng phòng</div>
              <div className="font-bold text-slate-800 truncate" title={combo.roomType}>
                {combo.roomType || "Phòng Deluxe"}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400 font-medium">Đánh giá</div>
              <div className="font-bold text-amber-600 flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                {combo.rating || 4.9} ({combo.reviewsCount || 150}+)
              </div>
            </div>
          </div>

          {/* Dịch vụ & Quyền lợi bao gồm */}
          {combo.pricingBreakdown?.pricingMode === "DYNAMIC_DB" && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs space-y-1.5">
              <div className="font-bold text-slate-800">
                Chi tiết liên kết trong gói ({combo.pricingBreakdown.nights} đêm · {combo.pricingBreakdown.guestsPerRoom} khách/phòng)
              </div>
              <div className="flex flex-wrap justify-between gap-2 text-slate-600">
                <span>• Khách sạn: {combo.hotel} ({combo.roomType})</span>
                <span className="font-semibold text-slate-800">
                  {formatPrice(combo.pricingBreakdown.hotelPricePerGuest)}/khách
                </span>
              </div>
              <div className="flex flex-wrap justify-between gap-2 text-slate-600">
                <span>
                  • Vé máy bay:{" "}
                  {combo.flightDetails?.outboundFlight
                    ? `${combo.flightDetails.outboundFlight.flightNumber}${
                        combo.flightDetails.returnFlight
                          ? ` & ${combo.flightDetails.returnFlight.flightNumber}`
                          : ""
                      } khứ hồi`
                    : "Khứ hồi"}
                </span>
                <span className="font-semibold text-slate-800">
                  {formatPrice(combo.pricingBreakdown.transportPricePerGuest)}/khách
                </span>
              </div>
            </div>
          )}

          <div>
            <h4 className="font-bold text-slate-900 mb-2.5 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              Dịch vụ bao gồm trong gói Combo
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {combo.inclusions && combo.inclusions.length > 0 ? (
                combo.inclusions.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs text-slate-700"
                  >
                    <Check className="w-3.5 h-3.5 text-emerald-500 mt-0.5 flex-shrink-0" />
                    <span>{item}</span>
                  </div>
                ))
              ) : (
                <>
                  <div className="flex items-start gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs text-slate-700">
                    <Check className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" />
                    <span>Vé máy bay khứ hồi trọn gói</span>
                  </div>
                  <div className="flex items-start gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs text-slate-700">
                    <Check className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" />
                    <span>Đêm nghỉ tại khách sạn / resort 4-5 sao</span>
                  </div>
                  <div className="flex items-start gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs text-slate-700">
                    <Check className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" />
                    <span>Buffet sáng mỗi ngày cho toàn bộ khách</span>
                  </div>
                  <div className="flex items-start gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs text-slate-700">
                    <Check className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" />
                    <span>Xe đón tiễn sân bay theo lịch trình</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Lưu ý & Điều kiện áp dụng */}
          <div className="bg-amber-50/70 border border-amber-100 p-3.5 rounded-2xl text-xs text-amber-900 space-y-1">
            <div className="font-bold flex items-center gap-1.5 text-amber-800">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              Chính sách & Điều kiện áp dụng:
            </div>
            <p className="leading-relaxed text-[11px] text-amber-800/90">
              • Giá áp dụng khi đặt từ 2 khách trở lên (nghỉ chung phòng đôi).<br />
              • Giá đã bao gồm thuế VAT và phí phục vụ.<br />
              • Hỗ trợ đổi tên hành khách miễn phí trước 48h so với giờ khởi hành.<br />
              • Áp dụng thanh toán tức thì qua mã QR ngân hàng bảo mật 100%.
            </p>
          </div>
        </div>

        {/* Footer Modal với giá và nút Đặt combo */}
        <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 line-through">
                {formatPrice(combo.originalPrice || combo.price * 1.35)}
              </span>
              <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">
                Tiết kiệm {formatPrice(combo.savings || 1200000)}
              </span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-blue-600">
              {formatPrice(combo.price)} <span className="text-xs font-medium text-slate-500">/ khách</span>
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
                onBookNow && onBookNow(combo);
              }}
              className="px-6 py-2.5 rounded-full bg-brand-primary hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-lg shadow-blue-500/30 transition-all hover:scale-[1.02]"
            >
              Đặt combo ngay
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

