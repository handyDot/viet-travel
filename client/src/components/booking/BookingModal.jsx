import React, { useState, useEffect } from 'react';
import { X, CheckCircle, Calendar, Users, Phone, Mail, User, Check, AlertCircle, Sparkles } from 'lucide-react';

export default function BookingModal({ tour, currentUser, onClose, onBookingSuccess }) {
  const [formData, setFormData] = useState({
    customerName: currentUser?.fullName || '',
    customerPhone: currentUser?.phone || '',
    customerEmail: currentUser?.email || '',
    bookingDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    guests: 2,
    notes: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successData, setSuccessData] = useState(null);

  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      customerName: currentUser?.fullName || '',
      customerPhone: currentUser?.phone || '',
      customerEmail: currentUser?.email || ''
    }));
  }, [currentUser]);

  if (!tour) return null;

  const formatPrice = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const totalPrice = tour.price * formData.guests;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'guests' ? Math.max(1, Math.min(tour.availableSeats, Number(value))) : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          tourId: tour.id,
          tourTitle: tour.title,
          price: tour.price,
          userId: currentUser?.id,
          ...formData
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Đặt tour không thành công');
      }

      setSuccessData(result.data);
      if (onBookingSuccess) {
        onBookingSuccess(result.data);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-slate-900/50 hover:bg-slate-900 text-white flex items-center justify-center transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {successData ? (
          /* Success Screen */
          <div className="p-8 sm:p-10 text-center">
            <div className="w-16 h-16 bg-teal-100 text-teal-600 rounded-full flex items-center justify-center mx-auto mb-5">
              <CheckCircle className="w-10 h-10" />
            </div>
            <h3 className="text-2xl font-black text-slate-900 mb-2">Đặt Tour Thành Công!</h3>
            <p className="text-slate-600 text-sm max-w-md mx-auto mb-6">
              Mã đơn: <span className="font-bold text-teal-600">{successData.id}</span>. Nhân viên tư vấn của Việt Nam Travel sẽ liên hệ xác nhận trong vòng 15 phút.
            </p>

            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 text-left text-sm space-y-2 mb-6">
              <div className="flex justify-between">
                <span className="text-slate-500">Tour:</span>
                <span className="font-semibold text-slate-800 text-right">{tour.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Khách hàng:</span>
                <span className="font-semibold text-slate-800">{formData.customerName} ({formData.customerPhone})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Ngày khởi hành:</span>
                <span className="font-semibold text-slate-800">{formData.bookingDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Số lượng:</span>
                <span className="font-semibold text-slate-800">{formData.guests} khách</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base">
                <span className="font-bold text-slate-800">Tổng thanh toán:</span>
                <span className="font-extrabold text-teal-600">{formatPrice(successData.totalPrice)}</span>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-full py-3.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-2xl transition-colors shadow-md shadow-teal-600/30"
            >
              Hoàn tất & Đóng
            </button>
          </div>
        ) : (
          /* Tour Details & Booking Form */
          <div>
            {/* Header with image */}
            <div className="relative h-48 sm:h-56 bg-slate-900">
              <img
                src={tour.image}
                alt={tour.title}
                className="w-full h-full object-cover opacity-75"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent" />
              <div className="absolute bottom-4 left-6 right-16 text-white">
                <span className="inline-block px-2.5 py-0.5 bg-teal-500 text-white text-xs font-bold rounded-full mb-2">
                  {tour.category}
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold line-clamp-1">{tour.title}</h2>
                <p className="text-xs sm:text-sm text-teal-200 font-medium mt-1">
                  {tour.location} • {tour.duration} • Còn {tour.availableSeats} chỗ
                </p>
              </div>
            </div>

            {/* Highlights */}
            {tour.highlights && tour.highlights.length > 0 && (
              <div className="bg-teal-50/50 p-4 sm:px-6 border-b border-teal-100">
                <div className="flex items-center gap-2 text-xs font-bold text-teal-800 uppercase tracking-wider mb-2">
                  <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                  <span>Điểm nhấn hành trình</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-medium text-slate-700">
                  {tour.highlights.map((h, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs sm:text-sm flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Full name */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Họ và tên khách hàng *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      name="customerName"
                      required
                      placeholder="Nguyễn Văn A"
                      value={formData.customerName}
                      onChange={handleChange}
                      className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-teal-500 focus:bg-white transition-all"
                    />
                  </div>
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Số điện thoại liên hệ *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="tel"
                      name="customerPhone"
                      required
                      placeholder="0912 345 678"
                      value={formData.customerPhone}
                      onChange={handleChange}
                      className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-teal-500 focus:bg-white transition-all"
                    />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Email nhận vé & hóa đơn *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="email"
                      name="customerEmail"
                      required
                      placeholder="example@gmail.com"
                      value={formData.customerEmail}
                      onChange={handleChange}
                      className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-teal-500 focus:bg-white transition-all"
                    />
                  </div>
                </div>

                {/* Departure date */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Ngày khởi hành mong muốn *
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="date"
                      name="bookingDate"
                      required
                      value={formData.bookingDate}
                      onChange={handleChange}
                      className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-teal-500 focus:bg-white transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Guest count & Price calculation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center pt-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Số lượng khách (tối đa {tour.availableSeats} chỗ)
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFormData(p => ({ ...p, guests: Math.max(1, p.guests - 1) }))}
                      className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 transition-colors"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      name="guests"
                      min="1"
                      max={tour.availableSeats}
                      value={formData.guests}
                      onChange={handleChange}
                      className="w-20 text-center py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:outline-none focus:border-teal-500"
                    />
                    <button
                      type="button"
                      onClick={() => setFormData(p => ({ ...p, guests: Math.min(tour.availableSeats, p.guests + 1) }))}
                      className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 transition-colors"
                    >
                      +
                    </button>
                    <span className="text-xs text-slate-500 font-medium ml-1">khách</span>
                  </div>
                </div>

                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-right">
                  <span className="text-xs text-slate-500 block">Tổng tiền dự kiến</span>
                  <span className="text-xl sm:text-2xl font-black text-teal-600">
                    {formatPrice(totalPrice)}
                  </span>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Ghi chú hoặc yêu cầu đặc biệt (tuỳ chọn)
                </label>
                <textarea
                  name="notes"
                  rows="2"
                  placeholder="Yêu cầu phòng đơn, ăn chay, đón tại điểm hẹn..."
                  value={formData.notes}
                  onChange={handleChange}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-teal-500 focus:bg-white transition-all resize-none"
                ></textarea>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-extrabold text-sm sm:text-base rounded-2xl shadow-lg shadow-teal-600/30 hover:shadow-teal-600/40 transition-all disabled:opacity-60"
              >
                {loading ? 'Đang gửi yêu cầu đặt tour...' : `Xác Nhận Đặt Tour • ${formatPrice(totalPrice)}`}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

