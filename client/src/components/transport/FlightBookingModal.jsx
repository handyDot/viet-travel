import React, { useState, useEffect } from 'react';
import { Plane, PlaneLanding, PlaneTakeoff, QrCode, X } from 'lucide-react';

export default function FlightBookingModal({
  isOpen,
  onClose,
  bookingData,
  currentUser,
  onProceedPayment
}) {
  if (!isOpen || !bookingData) return null;

  const { outbound, inbound, tripType, passengers, totalPrice } = bookingData;
  const adultsCount = passengers?.adults || 1;
  const childrenCount = passengers?.children || 0;
  const infantsCount = passengers?.infants || 0;
  const totalPax = adultsCount + childrenCount + infantsCount;

  // Passenger form inputs synced with currentUser
  const [contactName, setContactName] = useState(currentUser?.fullName || '');
  const [contactEmail, setContactEmail] = useState(currentUser?.email || '');
  const [contactPhone, setContactPhone] = useState(currentUser?.phone || '');
  const [selectedSeatPreference, setSelectedSeatPreference] = useState('WINDOW'); // 'WINDOW' | 'AISLE'
  const [extraBaggage, setExtraBaggage] = useState(0); // 0 | 20kg (250k) | 30kg (380k)

  useEffect(() => {
    setContactName(currentUser?.fullName || '');
    setContactEmail(currentUser?.email || '');
    setContactPhone(currentUser?.phone || '');
  }, [currentUser]);

  const baggageFee = extraBaggage === 20 ? 250000 : extraBaggage === 30 ? 380000 : 0;
  const grandTotal = totalPrice + baggageFee;

  const formatPrice = (val) => {
    return new Intl.NumberFormat('vi-VN').format(val) + 'đ';
  };

  const handleConfirmBooking = (e) => {
    e.preventDefault();
    if (onProceedPayment) {
      onProceedPayment({
        id: `FLIGHT-ORD-${Date.now().toString().slice(-6)}`,
        orderType: 'FLIGHT',
        customerName: contactName,
        customerEmail: contactEmail,
        customerPhone: contactPhone,
        totalAmount: grandTotal,
        tripType,
        outbound,
        inbound,
        seatPreference: selectedSeatPreference,
        extraBaggage
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200 my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#005baa] flex items-center justify-center">
              <Plane className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">Xác nhận đặt vé máy bay</h2>
              <p className="text-xs text-slate-500">
                {tripType === 'roundtrip' ? 'Vé khứ hồi' : 'Vé một chiều'} • {totalPax} hành khách
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirmBooking} className="mt-5 space-y-5">
          {/* Flight Summary Cards */}
          <div className="space-y-3">
            {/* Outbound */}
            {outbound && (
              <div className="bg-blue-50/60 border border-blue-100 rounded-2xl p-4 text-xs">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-[#005baa] flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                    <PlaneTakeoff className="w-3.5 h-3.5" /> Chiều đi ({outbound.departureAirport} → {outbound.arrivalAirport})
                  </span>
                  <span className="font-semibold text-slate-700">{outbound.airline} • {outbound.flightNumber}</span>
                </div>
                <div className="flex items-center justify-between text-slate-800">
                  <div>
                    <span className="text-lg font-black block">{outbound.departureTime}</span>
                    <span className="text-slate-500 text-[11px]">{outbound.departureCity} ({outbound.departureAirport})</span>
                  </div>
                  <div className="text-center px-4">
                    <span className="text-[10px] text-slate-400 block">{outbound.duration}</span>
                    <div className="w-20 h-[1.5px] bg-slate-300 my-1 relative">
                      <Plane className="w-3 h-3 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[#005baa] bg-blue-50" />
                    </div>
                    <span className="text-[10px] text-emerald-600 font-semibold block">Bay thẳng</span>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-black block">{outbound.arrivalTime}</span>
                    <span className="text-slate-500 text-[11px]">{outbound.arrivalCity} ({outbound.arrivalAirport})</span>
                  </div>
                </div>
              </div>
            )}

            {/* Inbound (If roundtrip) */}
            {inbound && (
              <div className="bg-indigo-50/60 border border-indigo-100 rounded-2xl p-4 text-xs">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-indigo-700 flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                    <PlaneLanding className="w-3.5 h-3.5" /> Chiều về ({inbound.departureAirport} → {inbound.arrivalAirport})
                  </span>
                  <span className="font-semibold text-slate-700">{inbound.airline} • {inbound.flightNumber}</span>
                </div>
                <div className="flex items-center justify-between text-slate-800">
                  <div>
                    <span className="text-lg font-black block">{inbound.departureTime}</span>
                    <span className="text-slate-500 text-[11px]">{inbound.departureCity} ({inbound.departureAirport})</span>
                  </div>
                  <div className="text-center px-4">
                    <span className="text-[10px] text-slate-400 block">{inbound.duration}</span>
                    <div className="w-20 h-[1.5px] bg-slate-300 my-1 relative">
                      <Plane className="w-3 h-3 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-indigo-600 bg-indigo-50" />
                    </div>
                    <span className="text-[10px] text-emerald-600 font-semibold block">Bay thẳng</span>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-black block">{inbound.arrivalTime}</span>
                    <span className="text-slate-500 text-[11px]">{inbound.arrivalCity} ({inbound.arrivalAirport})</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Passenger Contact Information */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/70 space-y-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-600">
              Thông tin liên hệ & Đặt chỗ
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Họ và tên người đặt *</label>
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="w-full text-xs font-semibold bg-white border border-slate-200 rounded-xl px-3 py-2.5 focus:ring-[#005baa] focus:border-[#005baa]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Email nhận vé điện tử *</label>
                <input
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="w-full text-xs font-semibold bg-white border border-slate-200 rounded-xl px-3 py-2.5 focus:ring-[#005baa] focus:border-[#005baa]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Số điện thoại *</label>
                <input
                  type="tel"
                  required
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full text-xs font-semibold bg-white border border-slate-200 rounded-xl px-3 py-2.5 focus:ring-[#005baa] focus:border-[#005baa]"
                />
              </div>
            </div>
          </div>

          {/* Extra Addons (Baggage & Seat Selection) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {/* Baggage */}
            <div className="border border-slate-200 rounded-2xl p-3.5 bg-white">
              <label className="block font-bold text-slate-700 mb-1">Mua thêm hành lý ký gửi</label>
              <select
                value={extraBaggage}
                onChange={(e) => setExtraBaggage(Number(e.target.value))}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2 font-medium"
              >
                <option value={0}>Không mua thêm (Đã có 7kg xách tay)</option>
                <option value={20}>+20kg ký gửi (+250,000đ)</option>
                <option value={30}>+30kg ký gửi (+380,000đ)</option>
              </select>
            </div>

            {/* Seat Preference */}
            <div className="border border-slate-200 rounded-2xl p-3.5 bg-white">
              <label className="block font-bold text-slate-700 mb-1">Ưu tiên vị trí ngồi</label>
              <select
                value={selectedSeatPreference}
                onChange={(e) => setSelectedSeatPreference(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2 font-medium"
              >
                <option value="WINDOW">Cửa sổ (Window Seat)</option>
                <option value="AISLE">Lối đi (Aisle Seat)</option>
                <option value="RANDOM">Hệ thống tự sắp xếp ngẫu nhiên (Miễn phí)</option>
              </select>
            </div>
          </div>

          {/* Price Breakdown & CTA */}
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <span className="text-xs text-slate-500 block">Tổng thanh toán ({totalPax} hành khách):</span>
              <span className="text-2xl font-black text-red-600 block">{formatPrice(grandTotal)}</span>
              <span className="text-[11px] text-emerald-600 font-semibold block">✓ Đã bao gồm toàn bộ thuế, phí sân bay & VAT</span>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 sm:flex-none px-5 py-3 rounded-full border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition"
              >
                Quay lại
              </button>
              <button
                type="submit"
                className="flex-1 sm:flex-none px-7 py-3 rounded-full bg-[#005baa] hover:bg-[#004280] active:scale-95 text-white font-bold text-xs shadow-lg shadow-blue-500/20 transition flex items-center justify-center gap-2"
              >
                <QrCode className="w-4 h-4" />
                <span>Thanh toán VietQR ngay</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

