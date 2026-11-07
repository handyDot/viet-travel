import React, { useState } from 'react';
import { X, Sparkles, MapPin, Calendar, Clock, DollarSign, Bed, Utensils, CheckCircle, ArrowRight } from 'lucide-react';

export default function ItineraryGeneratorModal({ isOpen, onClose, onBookItinerary }) {
  const [city, setCity] = useState('Đà Nẵng');
  const [days, setDays] = useState(3);
  const [budget, setBudget] = useState('medium');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleGenerate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/v1/itineraries/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destinationCity: city,
          durationDays: Number(days),
          budgetCategory: budget,
          userId: 'usr_consumer_001'
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Không thể sinh lịch trình');
      setResult(data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-teal-700 via-teal-600 to-emerald-600 p-6 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-yellow-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-black">Sinh Lịch Trình Tự Động (Itinerary Service)</h3>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-white/20">
                  HTTP/REST Sync Call
                </span>
              </div>
              <p className="text-xs text-teal-100 mt-0.5">
                Itinerary Service tự động truy vấn Catalog Service (MongoDB) để lấy khách sạn & ẩm thực phù hợp
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Form Controls */}
        <div className="p-6 bg-slate-50 border-b border-slate-200">
          <form onSubmit={handleGenerate} className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Điểm Đến Du Lịch</label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-teal-500"
              >
                <option value="Đà Nẵng">Đà Nẵng - Hội An</option>
                <option value="Hạ Long">Vịnh Hạ Long</option>
                <option value="Sa Pa">Sa Pa - Fansipan</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Số Ngày Đi</label>
              <select
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-teal-500"
              >
                <option value={2}>2 Ngày 1 Đêm</option>
                <option value={3}>3 Ngày 2 Đêm</option>
                <option value={4}>4 Ngày 3 Đêm</option>
                <option value={5}>5 Ngày 4 Đêm</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Mức Ngân Sách</label>
              <select
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-teal-500"
              >
                <option value="economy">Tiết kiệm (Dưới 3tr)</option>
                <option value="medium">Tiêu chuẩn (3tr - 6tr)</option>
                <option value="luxury">Sang trọng (Resort 5 sao)</option>
              </select>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-teal-600/20 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>{loading ? 'Đang phân tích...' : 'Tạo Lịch Trình'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Content Body */}
        <div className="p-6 max-h-[60vh] overflow-y-auto">
          {error && (
            <div className="p-4 bg-rose-50 text-rose-700 text-sm rounded-2xl mb-4">
              {error}
            </div>
          )}

          {!result && !loading && (
            <div className="py-16 text-center text-slate-400">
              <Calendar className="w-12 h-12 mx-auto text-slate-300 mb-3" />
              <p className="font-bold text-slate-600">Chọn điểm đến và số ngày rồi bấm "Tạo Lịch Trình"</p>
              <p className="text-xs text-slate-400 mt-1">
                Itinerary Service sẽ tính toán lộ trình từng giờ, tích hợp khách sạn & ẩm thực từ Catalog DB
              </p>
            </div>
          )}

          {loading && (
            <div className="py-20 text-center">
              <div className="w-10 h-10 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
              <p className="font-bold text-slate-700 text-sm">Itinerary Service đang gọi Catalog Service qua HTTP/REST...</p>
              <p className="text-xs text-slate-400 mt-1">Đang truy vấn MongoDB: Khách sạn, Nhà hàng & Điểm đến</p>
            </div>
          )}

          {result && (
            <div className="space-y-6">
              {/* Overview Bar */}
              <div className="bg-teal-50 border border-teal-100 p-5 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h4 className="text-lg font-black text-teal-900">{result.title}</h4>
                  <div className="flex items-center gap-4 text-xs text-teal-700 mt-1 font-semibold">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {result.destinationCity}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {result.durationDays} ngày
                    </span>
                    {result.hotelRecommendation && (
                      <span className="flex items-center gap-1 text-slate-700">
                        <Bed className="w-3.5 h-3.5 text-teal-600" />
                        Gợi ý: <strong>{result.hotelRecommendation.name}</strong>
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-right flex items-center sm:flex-col gap-2 sm:gap-0">
                  <span className="text-xs text-slate-500">Ước tính chi phí trọn gói:</span>
                  <span className="text-2xl font-black text-teal-600">
                    {formatPrice(result.estimatedCost)}
                  </span>
                </div>
              </div>

              {/* Day-by-Day Timeline */}
              <div className="space-y-4">
                {result.days.map((day) => (
                  <div key={day.dayNumber} className="border border-slate-200 rounded-2xl p-5 bg-white shadow-sm">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-xl bg-teal-600 text-white font-extrabold flex items-center justify-center text-sm">
                          N{day.dayNumber}
                        </span>
                        <h5 className="font-extrabold text-slate-900 text-sm sm:text-base">{day.theme}</h5>
                      </div>
                      <span className="text-xs text-slate-400 font-medium">{day.activities.length} hoạt động</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {day.activities.map((act, idx) => (
                        <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-mono font-bold text-teal-700 bg-teal-100/60 px-2 py-0.5 rounded">
                                {act.timeSlot}
                              </span>
                              <span className="text-slate-400 font-semibold uppercase text-[10px]">
                                {act.activityType}
                              </span>
                            </div>
                            <p className="font-bold text-slate-800 mt-1">{act.name}</p>
                            {act.notes && <p className="text-slate-500 text-[11px] mt-0.5">{act.notes}</p>}
                          </div>
                          <div className="pt-2 border-t border-slate-200/60 mt-2 flex justify-between items-center text-slate-500">
                            <span>Chi phí:</span>
                            <span className="font-bold text-slate-800">
                              {act.cost > 0 ? formatPrice(act.cost) : 'Miễn phí'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Action Button: Book this itinerary */}
              <div className="pt-4 flex justify-end">
                <button
                  onClick={() => {
                    if (onBookItinerary) {
                      onBookItinerary({
                        title: result.title,
                        city: result.destinationCity,
                        price: result.estimatedCost,
                        days: result.durationDays
                      });
                    }
                    onClose();
                  }}
                  className="px-6 py-3.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-extrabold text-sm rounded-2xl shadow-lg shadow-teal-600/30 flex items-center gap-2 hover:scale-[1.02] transition-all"
                >
                  <span>Đặt Trọn Gói Lịch Trình Này (Booking Service)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

