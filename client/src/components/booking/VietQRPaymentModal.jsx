import React, { useState, useEffect } from 'react';
import { X, QrCode, CheckCircle2, AlertCircle, Copy, Check, ArrowRight, ShieldCheck } from 'lucide-react';

export default function VietQRPaymentModal({ order, isOpen, onClose, onPaymentDone }) {
  const [qrData, setQrData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen && order) {
      setIsSuccess(order.status === 'CONFIRMED');
      setLoading(true);
      fetch(`/api/v1/payments/intent/${order.id}`)
        .then(res => res.json())
        .then(res => {
          if (res.success) {
            setQrData(res.data);
          }
        })
        .catch(err => setError(err.message))
        .finally(() => setLoading(false));
    }
  }, [isOpen, order]);

  if (!isOpen || !order) return null;

  const handleSimulatePayment = async () => {
    setProcessing(true);
    setError(null);
    try {
      const response = await fetch('/api/v1/payments/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          paymentMethod: 'VIETQR'
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Thanh toán thất bại');

      setIsSuccess(true);
      if (onPaymentDone) {
        onPaymentDone(order.id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatPrice = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-slate-900 p-5 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center border border-teal-500/30">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold">Cổng Thanh Toán VietQR (Payment Service)</h3>
              <p className="text-xs text-slate-400 font-mono">Đơn hàng: {order.id}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition-colors text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {isSuccess ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto animate-bounce">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <div>
                <h4 className="text-2xl font-black text-slate-900">Thanh Toán Thành Công!</h4>
                <p className="text-xs text-slate-500 mt-1">
                  Payment Service đã phát tán sự kiện <span className="font-mono font-bold text-teal-600">PAYMENT_SUCCESS</span> qua Redis Pub/Sub.
                </p>
                <p className="text-xs text-emerald-700 font-bold mt-1">
                  Booking Service đã tự động chuyển trạng thái đơn hàng sang: <span className="bg-emerald-100 px-2 py-0.5 rounded">CONFIRMED</span>
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Mã đơn hàng:</span>
                  <span className="font-bold font-mono text-slate-800">{order.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Số tiền đã trả:</span>
                  <span className="font-extrabold text-teal-600">{formatPrice(order.totalAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Kênh thanh toán:</span>
                  <span className="font-semibold text-slate-800">VietQR Napas 24/7</span>
                </div>
              </div>

              <button
                onClick={onClose}
                className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-teal-600/20"
              >
                Đóng & Xem Vé
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* VietQR Image */}
              <div className="text-center">
                <div className="inline-block p-3 bg-white border-2 border-slate-200 rounded-2xl shadow-sm">
                  {loading || !qrData ? (
                    <div className="w-56 h-56 flex items-center justify-center bg-slate-100 rounded-xl animate-pulse text-xs text-slate-400">
                      Đang tạo mã VietQR...
                    </div>
                  ) : (
                    <img
                      src={qrData.qrUrl}
                      alt="VietQR Napas 247"
                      className="w-56 h-56 object-contain rounded-xl"
                    />
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-2">
                  Mở ứng dụng Ngân hàng (MB, Vietcombank, Techcombank, Momo...) để quét mã
                </p>
              </div>

              {/* Bank Transfer Details */}
              {qrData && (
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Ngân hàng:</span>
                    <span className="font-bold text-slate-800">{qrData.bankName}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Số tài khoản:</span>
                    <button
                      onClick={() => copyToClipboard(qrData.accountNo)}
                      className="flex items-center gap-1 font-mono font-bold text-teal-700 hover:text-teal-900"
                    >
                      <span>{qrData.accountNo}</span>
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Số tiền:</span>
                    <span className="font-black text-teal-600 text-sm">{formatPrice(qrData.amount)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Nội dung chuyển:</span>
                    <span className="font-mono font-bold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
                      {qrData.memo}
                    </span>
                  </div>
                </div>
              )}

              {/* Simulation Trigger Button */}
              <div className="pt-2">
                <button
                  type="button"
                  disabled={processing}
                  onClick={handleSimulatePayment}
                  className="w-full py-3.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-black text-sm rounded-2xl shadow-lg shadow-teal-600/30 transition-all flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{processing ? 'Đang xác nhận với ngân hàng...' : 'Mô Phỏng Chuyển Khoản Thành Công (Webhook)'}</span>
                </button>
                <p className="text-[11px] text-center text-slate-400 mt-2">
                  * Nút này mô phỏng luồng Webhook của Ngân hàng gọi vào Payment Service và kích hoạt Asynchronous Event Bus.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

