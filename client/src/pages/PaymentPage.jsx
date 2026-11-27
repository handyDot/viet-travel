import React, { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  QrCode,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  ShieldCheck,
  XCircle,
  Calendar,
  User,
  ArrowRight,
} from "lucide-react";
import { DetailPageShell, formatPriceVND } from "../components/layout";

export default function PaymentPage({ onPaymentDone }) {
  const { orderId } = useParams();
  const location = useLocation();
  const stateOrder = location.state?.order || null;

  const [order, setOrder] = useState(stateOrder);
  const [qrData, setQrData] = useState(null);
  const [loadingOrder, setLoadingOrder] = useState(!stateOrder);
  const [loadingQr, setLoadingQr] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (!orderId) return undefined;

    let isMounted = true;
    if (!stateOrder) setLoadingOrder(true);
    setLoadingQr(true);
    setError("");

    fetch(`/api/v1/bookings/${encodeURIComponent(orderId)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok || !json.success || !json.data) {
          throw new Error(json.message || "Không tìm thấy đơn hàng");
        }
        return json.data;
      })
      .then((fetchedOrder) => {
        if (!isMounted) return null;
        setOrder(fetchedOrder);
        const amount =
          Number(fetchedOrder.totalAmount ?? fetchedOrder.totalPrice) || 0;
        return fetch(
          `/api/v1/payments/intent/${encodeURIComponent(orderId)}?amount=${amount}`,
        ).then((r) => r.json());
      })
      .then((qrRes) => {
        if (isMounted && qrRes?.success) {
          setQrData(qrRes.data);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        if (stateOrder) {
          const fallbackAmount =
            Number(stateOrder.totalAmount ?? stateOrder.totalPrice) || 0;
          fetch(
            `/api/v1/payments/intent/${encodeURIComponent(orderId)}?amount=${fallbackAmount}`,
          )
            .then((r) => r.json())
            .then((qrRes) => {
              if (isMounted && qrRes?.success) setQrData(qrRes.data);
            })
            .catch(() => {});
        } else {
          setError(err.message || "Không thể tải thông tin thanh toán");
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoadingOrder(false);
          setLoadingQr(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [orderId]);

  const handleSimulatePayment = async () => {
    if (!orderId) return;
    setProcessing(true);
    setError("");
    try {
      const payAmount =
        Number(order?.totalAmount ?? order?.totalPrice ?? qrData?.amount) || 0;
      const response = await fetch("/api/v1/payments/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          paymentMethod: "VIETQR",
          amount: payAmount,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Thanh toán thất bại");
      }

      setOrder((prev) => ({ ...(prev || { id: orderId }), status: "CONFIRMED" }));
      if (onPaymentDone) {
        onPaymentDone(orderId);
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

  const displayAmount = Number(
    order?.totalAmount ?? order?.totalPrice ?? qrData?.amount ?? 0,
  );
  const isConfirmed = order?.status === "CONFIRMED";
  const isCancelled = order?.status === "CANCELLED";

  return (
    <DetailPageShell
      loading={loadingOrder}
      error={!order ? error : ""}
      backFallback="/"
      notFoundTitle="Không tìm thấy đơn thanh toán"
      breadcrumbs={[
        { label: "Thanh toán VietQR" },
        { label: orderId },
      ]}
    >
      {order && (
        <div className="max-w-4xl mx-auto">
          {isConfirmed ? (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-lg p-8 sm:p-10 text-center space-y-6">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
                  Thanh Toán Thành Công!
                </h1>
                <p className="text-sm text-slate-500 mt-2">
                  Đơn hàng{" "}
                  <span className="font-mono font-bold text-slate-900">
                    {order.id}
                  </span>{" "}
                  đã được xác nhận qua sự kiện{" "}
                  <span className="font-mono font-bold text-teal-600">
                    PAYMENT_SUCCESS
                  </span>{" "}
                  trên Redis Event Bus.
                </p>
              </div>

              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/80 text-left text-sm space-y-2.5 max-w-lg mx-auto">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Dịch vụ:</span>
                  <span className="font-bold text-slate-900 text-right">
                    {order.tourTitle ||
                      order.items?.[0]?.itemName ||
                      "Dịch vụ VietVoyage"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Khách hàng:</span>
                  <span className="font-semibold text-slate-800">
                    {order.customerName}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Trạng thái đơn:</span>
                  <span className="font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full text-xs">
                    CONFIRMED
                  </span>
                </div>
                <div className="flex justify-between gap-2 pt-2 border-t border-slate-200">
                  <span className="font-bold text-slate-800">Số tiền đã trả:</span>
                  <span className="text-lg font-black text-teal-600">
                    {formatPriceVND(displayAmount)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  to="/"
                  className="px-6 py-3 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-bold transition"
                >
                  Về trang chủ
                </Link>
                <Link
                  to="/account"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-brand-blue hover:bg-brand-darkBlue text-white text-sm font-bold shadow-md transition"
                >
                  <span>Xem đơn hàng của tôi</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ) : isCancelled ? (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-lg p-10 text-center space-y-5 max-w-xl mx-auto">
              <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                <XCircle className="w-10 h-10" />
              </div>
              <h1 className="text-2xl font-black text-slate-900">
                Đơn hàng đã bị hủy
              </h1>
              <p className="text-sm text-slate-500">
                Đơn hàng <span className="font-mono font-bold">{order.id}</span>{" "}
                không còn hiệu lực thanh toán.
              </p>
              <Link
                to="/"
                className="inline-block px-6 py-3 rounded-2xl bg-brand-blue text-white font-bold text-sm"
              >
                Về trang chủ
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-7 items-start">
              {/* Cột trái: Mã VietQR & nút xác nhận */}
              <div className="lg:col-span-3 bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden">
                <div className="bg-slate-900 p-5 text-white flex items-center gap-3 border-b border-slate-800">
                  <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center border border-teal-500/30">
                    <QrCode className="w-5 h-5" />
                  </div>
                  <div>
                    <h1 className="text-base font-extrabold">
                      Cổng Thanh Toán VietQR (Payment Service)
                    </h1>
                    <p className="text-xs text-slate-400 font-mono">
                      Mã đơn hàng: {order.id}
                    </p>
                  </div>
                </div>

                <div className="p-6 space-y-5">
                  {error && (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="text-center">
                    <div className="inline-block p-3 bg-white border-2 border-slate-200 rounded-2xl shadow-sm">
                      {loadingQr || !qrData ? (
                        <div className="w-60 h-60 flex items-center justify-center bg-slate-100 rounded-xl animate-pulse text-xs text-slate-400">
                          Đang tạo mã VietQR...
                        </div>
                      ) : (
                        <img
                          src={qrData.qrUrl}
                          alt="VietQR Napas 247"
                          className="w-60 h-60 object-contain rounded-xl"
                        />
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-2.5">
                      Mở ứng dụng Ngân hàng (MB, Vietcombank, Techcombank, Momo...) để quét mã
                    </p>
                  </div>

                  {qrData && (
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2.5 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Ngân hàng:</span>
                        <span className="font-bold text-slate-800">
                          {qrData.bankName}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Số tài khoản:</span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(qrData.accountNo)}
                          className="flex items-center gap-1 font-mono font-bold text-teal-700 hover:text-teal-900 cursor-pointer"
                        >
                          <span>{qrData.accountNo}</span>
                          {copied ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Số tiền:</span>
                        <span className="font-black text-teal-600 text-base">
                          {formatPriceVND(displayAmount)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Nội dung chuyển:</span>
                        <span className="font-mono font-bold text-slate-800 bg-white px-2.5 py-1 rounded border border-slate-200">
                          {qrData.memo}
                        </span>
                      </div>
                    </div>
                  )}

                  <div>
                    <button
                      type="button"
                      disabled={processing}
                      onClick={handleSimulatePayment}
                      className="w-full py-3.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-black text-sm rounded-2xl shadow-lg shadow-teal-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>
                        {processing
                          ? "Đang xác nhận với ngân hàng..."
                          : "Mô Phỏng Chuyển Khoản Thành Công (Webhook)"}
                      </span>
                    </button>
                    <p className="text-[11px] text-center text-slate-400 mt-2">
                      * Mô phỏng Webhook ngân hàng gọi Payment Service và kích hoạt Event Bus.
                    </p>
                  </div>
                </div>
              </div>

              {/* Cột phải: Thông tin đơn hàng */}
              <aside className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
                <h2 className="text-base font-extrabold text-slate-900">
                  Chi tiết đơn hàng
                </h2>

                <div className="space-y-3 text-xs text-slate-600">
                  <div>
                    <span className="text-slate-400 block mb-0.5">Dịch vụ đã đặt</span>
                    <span className="font-bold text-slate-900 text-sm leading-snug block">
                      {order.tourTitle ||
                        order.items?.[0]?.itemName ||
                        "Dịch vụ VietVoyage"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <User className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>
                      Khách hàng: <strong className="text-slate-900">{order.customerName}</strong>
                    </span>
                  </div>

                  {order.bookingDate && (
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>
                        Ngày đi: <strong className="text-slate-900">{order.bookingDate}</strong>
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between items-center pt-3 border-t border-slate-100">
                    <span className="font-bold text-slate-700">Trạng thái:</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[11px]">
                      Chờ thanh toán
                    </span>
                  </div>

                  <div className="flex justify-between items-baseline pt-2 border-t border-slate-100">
                    <span className="font-bold text-slate-800">Tổng thanh toán:</span>
                    <span className="text-xl font-black text-brand-blue">
                      {formatPriceVND(displayAmount)}
                    </span>
                  </div>
                </div>
              </aside>
            </div>
          )}
        </div>
      )}
    </DetailPageShell>
  );
}
