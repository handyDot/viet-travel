import React, { useEffect, useState, useMemo } from 'react';
import {
  X,
  Calendar,
  User,
  Phone,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
  CreditCard,
  Ban,
  ShoppingBag,
  Database
} from 'lucide-react';

export default function MyBookingsModal({
  isOpen,
  onClose,
  currentUser,
  onOpenPayment,
  onOrderUpdated
}) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'CONFIRMED' | 'PENDING_PAYMENT' | 'CANCELLED'
  const [cancellingId, setCancellingId] = useState(null);

  const fetchBookings = async () => {
    setLoading(true);
    setError(null);
    try {
      // Mỗi khách hàng chỉ thấy giỏ hàng của riêng mình; chưa đăng nhập -> giỏ trống
      if (!currentUser?.email) {
        setBookings([]);
        return;
      }
      const targetEmail = currentUser.email.trim().toLowerCase();
      const res = await fetch(
        `/api/v1/bookings?customerEmail=${encodeURIComponent(targetEmail)}&userId=${encodeURIComponent(currentUser.id || '')}`
      );
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        // Lọc cô lập tuyệt đối theo email hoặc userId của khách hàng hiện tại
        const ownOrders = data.data.filter(
          (o) =>
            (o.customerEmail || '').trim().toLowerCase() === targetEmail ||
            (currentUser.id && o.userId === currentUser.id)
        );
        setBookings(ownOrders);
      } else {
        throw new Error(data.message || 'Không thể tải danh sách đơn đặt chỗ từ CSDL');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchBookings();
    }
  }, [isOpen, currentUser]);

  // Hủy đơn hàng trực tiếp vào CSDL PostgreSQL booking_db
  const handleCancelOrder = async (orderId) => {
    if (!window.confirm(`Bạn có chắc chắn muốn hủy đơn hàng ${orderId}? Khóa phòng/vé trên hệ thống sẽ được giải phóng ngay lập tức.`)) {
      return;
    }

    setCancellingId(orderId);
    try {
      const res = await fetch(`/api/v1/bookings/${orderId}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (data.success) {
        await fetchBookings();
        if (onOrderUpdated) onOrderUpdated();
      } else {
        alert(data.message || 'Không thể hủy đơn hàng');
      }
    } catch (err) {
      alert(`Lỗi kết nối: ${err.message}`);
    } finally {
      setCancellingId(null);
    }
  };

  const formatPrice = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);
  };

  // Lọc theo trạng thái
  const filteredBookings = useMemo(() => {
    if (statusFilter === 'ALL') return bookings;
    return bookings.filter(b => b.status === statusFilter);
  }, [bookings, statusFilter]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#005baa]/10 text-[#005baa] flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-slate-900">Giỏ Hàng & Đơn Đặt Chỗ</h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  <Database className="w-3 h-3 text-blue-600" />
                  PostgreSQL booking_db
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Dữ liệu đơn hàng thời gian thực lưu trữ tại CSDL PostgreSQL, hỗ trợ thanh toán VietQR & khóa phòng phân tán Redis
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchBookings}
              disabled={loading}
              className="p-2 text-slate-500 hover:text-blue-600 rounded-xl hover:bg-white transition-colors"
              title="Tải lại từ CSDL"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-800 rounded-xl hover:bg-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="px-6 pt-4 pb-2 bg-white border-b border-slate-100 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: 'ALL', label: 'Tất cả', count: bookings.length },
            { id: 'CONFIRMED', label: 'Đã xác nhận', count: bookings.filter(b => b.status === 'CONFIRMED').length },
            { id: 'PENDING_PAYMENT', label: 'Chờ thanh toán', count: bookings.filter(b => b.status === 'PENDING_PAYMENT').length },
            { id: 'CANCELLED', label: 'Đã hủy', count: bookings.filter(b => b.status === 'CANCELLED').length },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-[#005baa] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                statusFilter === tab.id ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-6 max-h-[65vh] overflow-y-auto space-y-4">
          {loading && bookings.length === 0 ? (
            <div className="py-16 text-center text-slate-500">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto text-blue-600 mb-3" />
              <p className="text-sm font-semibold">Đang truy vấn đơn hàng từ PostgreSQL booking_db...</p>
            </div>
          ) : error ? (
            <div className="p-4 bg-rose-50 text-rose-700 text-sm rounded-2xl border border-rose-200 flex items-center gap-2">
              <XCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          ) : filteredBookings.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <ShoppingBag className="w-12 h-12 mx-auto text-slate-300 mb-3 stroke-1" />
              <p className="text-base font-bold text-slate-700">Chưa có đơn đặt tour/phòng nào.</p>
              <p className="text-xs text-slate-400 mt-1">Hãy khám phá các hành trình và bấm "Đặt ngay" để lưu vào cơ sở dữ liệu!</p>
            </div>
          ) : (
            filteredBookings.map((item) => {
              const firstItem = item.items?.[0] || {};
              const title = firstItem.itemName || item.tourTitle || item.notes || 'Dịch vụ du lịch VietVoyage';
              const dateDisplay = firstItem.checkInDate
                ? String(firstItem.checkInDate).split('T')[0]
                : (item.bookingDate || (item.createdAt ? new Date(item.createdAt).toLocaleDateString('vi-VN') : '2026-11-20'));
              const guestsCount = firstItem.quantity || item.guests || 1;
              const price = item.totalAmount || item.totalPrice || (firstItem.subtotal || 0);

              return (
                <div
                  key={item.id}
                  className="p-5 rounded-2xl border border-slate-200/90 bg-white hover:border-blue-400 hover:shadow-md transition-all space-y-3 group"
                >
                  {/* Top Bar: Code, Title, Status */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-100">
                          {item.id}
                        </span>
                        {item.items?.length > 1 && (
                          <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                            +{item.items.length - 1} dịch vụ đi kèm
                          </span>
                        )}
                        <span className="text-[11px] text-slate-400">
                          {item.createdAt ? new Date(item.createdAt).toLocaleString('vi-VN') : ''}
                        </span>
                      </div>
                      <h4 className="text-base font-bold text-slate-900 mt-1.5 group-hover:text-blue-600 transition-colors">
                        {title}
                      </h4>
                    </div>

                    {/* Status Badge */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {item.status === 'CONFIRMED' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Đã xác nhận
                        </span>
                      )}
                      {item.status === 'PENDING_PAYMENT' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                          <Clock className="w-3.5 h-3.5 animate-pulse" />
                          Chờ thanh toán (VietQR)
                        </span>
                      )}
                      {item.status === 'CANCELLED' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-500">
                          <XCircle className="w-3.5 h-3.5" />
                          Đã hủy
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Customer & Booking Details */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600 bg-slate-50/60 p-3 rounded-xl border border-slate-100">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <span className="truncate">
                        Khách hàng: <strong className="text-slate-800">{item.customerName}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <span>
                        SĐT: <strong className="text-slate-800">{item.customerPhone}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <span>
                        Ngày đi: <strong className="text-slate-800">{dateDisplay}</strong>
                      </span>
                    </div>
                  </div>

                  {/* Bottom Bar: Passengers, Price, Action Buttons */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                    <div className="flex items-center gap-4 text-xs">
                      <span className="text-slate-500 font-medium">
                        Số lượng: <strong className="text-slate-800">{guestsCount} hành khách / phòng</strong>
                      </span>
                      <div className="flex items-center gap-1">
                        <span className="text-slate-400">Tổng tiền:</span>
                        <span className="text-lg font-black text-[#005baa]">
                          {formatPrice(price)}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 justify-end">
                      {item.status === 'PENDING_PAYMENT' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              if (onOpenPayment) onOpenPayment(item);
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#005baa] hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all hover:scale-105"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>Thanh toán VietQR</span>
                          </button>
                          <button
                            type="button"
                            disabled={cancellingId === item.id}
                            onClick={() => handleCancelOrder(item.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl border border-rose-200 transition-colors disabled:opacity-50"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>{cancellingId === item.id ? 'Đang hủy...' : 'Hủy đơn'}</span>
                          </button>
                        </>
                      )}

                      {item.status === 'CONFIRMED' && (
                        <div className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Đã thanh toán đủ qua VietQR/Napas</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <div className="text-xs text-slate-500">
            Hiển thị <strong>{filteredBookings.length}</strong> / <strong>{bookings.length}</strong> đơn hàng từ CSDL
          </div>
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
