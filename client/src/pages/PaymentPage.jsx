import React, { useEffect, useState, useRef, useCallback } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import QRCode from "qrcode";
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
  RefreshCw,
  Loader2,
} from "lucide-react";
import { DetailPageShell, formatPriceVND } from "../components/layout";

const BIN_TO_BANK_NAME = {
  "970422": "Ngân hàng Quân Đội (MB Bank)",
  "970415": "Ngân hàng Công Thương (VietinBank)",
  "970436": "Ngân hàng Ngoại Thương (Vietcombank)",
  "970418": "Ngân hàng Đầu Tư & Phát Triển (BIDV)",
  "970407": "Ngân hàng Kỹ Thương (Techcombank)",
  "970405": "Ngân hàng Nông Nghiệp (Agribank)",
  "970432": "Ngân hàng Việt Nam Thịnh Vượng (VPBank)",
  "970416": "Ngân hàng Á Châu (ACB)",
  "970423": "Ngân hàng Tiên Phong (TPBank)",
  "970403": "Ngân hàng Sài Gòn Thương Tín (Sacombank)",
  "970441": "Ngân hàng Quốc Tế (VIB)",
  "970448": "Ngân hàng Phương Đông (OCB)",
  "970437": "Ngân hàng Phát Triển TP.HCM (HDBank)",
  "970426": "Ngân hàng Hàng Hải (MSB)",
  "970443": "Ngân hàng Sài Gòn - Hà Nội (SHB)",
};

export default function PaymentPage({ onPaymentDone }) {
  const { orderId } = useParams();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const stateOrder = location.state?.order || null;

  const [order, setOrder] = useState(stateOrder);
  const [payosData, setPayosData] = useState(null);
  const [qrImageUrl, setQrImageUrl] = useState("");
  const [loadingOrder, setLoadingOrder] = useState(!stateOrder);
  const [loadingPayos, setLoadingPayos] = useState(false);
  const [verifyingPayos, setVerifyingPayos] = useState(false);
  const [copiedField, setCopiedField] = useState("");
  const [error, setError] = useState("");
  const [infoNotice, setInfoNotice] = useState("");

  const paidNotifiedRef = useRef(false);

  const notifyPaymentSuccess = useCallback(
    (confirmedOrderId) => {
      if (paidNotifiedRef.current) return;
      paidNotifiedRef.current = true;
      setOrder((prev) => ({ ...(prev || { id: confirmedOrderId }), status: "CONFIRMED" }));
      setInfoNotice("");
      if (onPaymentDone) onPaymentDone(confirmedOrderId);
    },
    [onPaymentDone],
  );

  // Tải thông tin đơn hàng & tự động tạo QR PayOS hiển thị ngay trong giao diện
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (!orderId) return undefined;

    paidNotifiedRef.current = false;
    let isMounted = true;
    if (!stateOrder) setLoadingOrder(true);
    setError("");
    setInfoNotice("");

    const initPayosForOrder = async (targetOrder) => {
      if (!isMounted || !targetOrder) return;
      if (targetOrder.status === "CONFIRMED") {
        paidNotifiedRef.current = true;
        return;
      }
      if (targetOrder.status === "CANCELLED") return;

      setLoadingPayos(true);
      try {
        const payAmount =
          Number(targetOrder.totalAmount ?? targetOrder.totalPrice) || 0;
        const res = await fetch("/api/v1/payments/payos/create-link", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId,
            amount: payAmount,
            description: `Thanh toan ${orderId}`,
            buyerName: targetOrder.customerName,
            buyerEmail: targetOrder.customerEmail,
            buyerPhone: targetOrder.customerPhone,
            items: targetOrder.items,
            returnUrl: `${window.location.origin}/payment/${encodeURIComponent(orderId)}?payos=return`,
            cancelUrl: `${window.location.origin}/payment/${encodeURIComponent(orderId)}?payos=cancel`,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.message || "Không thể khởi tạo mã QR PayOS");
        }
        if (!isMounted) return;

        if (json.alreadyPaid || json.data?.status === "PAID") {
          notifyPaymentSuccess(orderId);
          return;
        }

        setPayosData({
          ...json.data,
          payosConfigured: json.payosConfigured,
        });

        if (json.data?.qrCode) {
          const dataUrl = await QRCode.toDataURL(json.data.qrCode, {
            width: 280,
            margin: 2,
            color: { dark: "#0f172a", light: "#ffffff" },
          });
          if (isMounted) setQrImageUrl(dataUrl);
        } else if (!json.payosConfigured) {
          setInfoNotice(
            "Cổng thanh toán trực tuyến hiện chưa sẵn sàng. Vui lòng thử lại sau hoặc liên hệ bộ phận hỗ trợ.",
          );
        }
      } catch (err) {
        if (isMounted) setError(err.message);
      } finally {
        if (isMounted) setLoadingPayos(false);
      }
    };

    fetch(`/api/v1/bookings/${encodeURIComponent(orderId)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok || !json.success || !json.data) {
          throw new Error(json.message || "Không tìm thấy đơn hàng");
        }
        return json.data;
      })
      .then((fetchedOrder) => {
        if (!isMounted) return;
        setOrder(fetchedOrder);
        initPayosForOrder(fetchedOrder);
      })
      .catch((err) => {
        if (!isMounted) return;
        if (stateOrder) {
          initPayosForOrder(stateOrder);
        } else {
          setError(err.message || "Không thể tải thông tin thanh toán");
        }
      })
      .finally(() => {
        if (isMounted) setLoadingOrder(false);
      });

    return () => {
      isMounted = false;
    };
  }, [orderId]);

  const checkPayosStatus = useCallback(
    async ({ silent = true } = {}) => {
      if (!orderId || paidNotifiedRef.current) return;
      if (!silent) {
        setVerifyingPayos(true);
        setError("");
      }
      try {
        const orderCodeParam =
          searchParams.get("orderCode") || payosData?.orderCode || "";
        const qs = orderCodeParam
          ? `?orderCode=${encodeURIComponent(orderCodeParam)}`
          : "";
        const res = await fetch(
          `/api/v1/payments/payos/verify/${encodeURIComponent(orderId)}${qs}`,
        );
        const data = await res.json();
        if (!res.ok || !data.success) {
          if (!silent) {
            throw new Error(data.message || "Không thể kiểm tra trạng thái PayOS");
          }
          return;
        }

        if (data.paid) {
          notifyPaymentSuccess(orderId);
        } else if (
          data.payosStatus === "CANCELLED" ||
          data.payosStatus === "EXPIRED"
        ) {
          setOrder((prev) => ({ ...(prev || { id: orderId }), status: "CANCELLED" }));
        } else if (!silent) {
          setInfoNotice(
            "Hệ thống chưa nhận được giao dịch chuyển khoản. Nếu bạn vừa chuyển xong, vui lòng đợi vài giây...",
          );
        }
      } catch (err) {
        if (!silent) setError(err.message);
      } finally {
        if (!silent) setVerifyingPayos(false);
      }
    },
    [orderId, payosData?.orderCode, searchParams, notifyPaymentSuccess],
  );

  // Tự động kiểm tra khi PayOS redirect về (nếu user có mở checkoutUrl)
  useEffect(() => {
    const payosReturn = searchParams.get("payos");
    const payosStatusQuery = searchParams.get("status");
    if (
      orderId &&
      (payosReturn === "return" ||
        payosReturn === "cancel" ||
        payosStatusQuery === "PAID" ||
        payosStatusQuery === "CANCELLED")
    ) {
      checkPayosStatus({ silent: false });
    }
  }, [orderId, searchParams, checkPayosStatus]);

  // Tự động polling mỗi 3 giây khi đang hiển thị QR PayOS để nhận thông báo thành công ngay trên web
  useEffect(() => {
    if (
      !orderId ||
      !order ||
      order.status === "CONFIRMED" ||
      order.status === "CANCELLED" ||
      !payosData?.payosConfigured
    ) {
      return undefined;
    }

    const intervalId = setInterval(() => {
      checkPayosStatus({ silent: true });
    }, 3000);

    return () => clearInterval(intervalId);
  }, [orderId, order, payosData?.payosConfigured, checkPayosStatus]);

  const copyToClipboard = (text, fieldKey) => {
    if (!text) return;
    navigator.clipboard.writeText(String(text));
    setCopiedField(fieldKey);
    setTimeout(() => setCopiedField(""), 2000);
  };

  const displayAmount = Number(
    payosData?.amount ?? order?.totalAmount ?? order?.totalPrice ?? 0,
  );
  const bankDisplayName =
    BIN_TO_BANK_NAME[String(payosData?.bin || "")] ||
    (payosData?.bin ? `Ngân hàng (BIN ${payosData.bin})` : "Ngân hàng thụ hưởng PayOS");
  const isConfirmed = order?.status === "CONFIRMED";
  const isCancelled = order?.status === "CANCELLED";

  return (
    <DetailPageShell
      loading={loadingOrder}
      error={!order ? error : ""}
      backFallback="/"
      notFoundTitle="Không tìm thấy đơn thanh toán"
      breadcrumbs={[{ label: "Thanh toán trực tuyến" }, { label: orderId }]}
    >
      {order && (
        <div className="max-w-4xl mx-auto">
          {isConfirmed ? (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-lg p-8 sm:p-10 text-center space-y-6 animate-in fade-in zoom-in-95 duration-200">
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
                  đã được thanh toán và xác nhận thành công.
                </p>
              </div>

              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/80 text-left text-sm space-y-2.5 max-w-lg mx-auto">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Dịch vụ:</span>
                  <span className="font-bold text-slate-900 text-right">
                    {order.tourTitle ||
                      order.items?.[0]?.itemName ||
                      "Dịch vụ BambooTravel"}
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
                    Đã xác nhận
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
                  to="/account/bookings"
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
              {/* Cột trái: Mã QR PayOS hiển thị trực tiếp ngay trên trang web */}
              <div className="lg:col-span-3 bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden">
                <div className="bg-slate-900 p-5 text-white flex items-center justify-between gap-3 border-b border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center border border-teal-500/30">
                      <QrCode className="w-5 h-5" />
                    </div>
                    <div>
                      <h1 className="text-base font-extrabold">
                        Thanh Toán Chuyển Khoản QR
                      </h1>
                      <p className="text-xs text-slate-400 font-mono">
                        Mã đơn hàng: {order.id}
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold">
                    Xác nhận tự động
                  </span>
                </div>

                <div className="p-6 space-y-5">
                  {error && (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  {infoNotice && (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 shrink-0 text-amber-600" />
                      <span>{infoNotice}</span>
                    </div>
                  )}

                  {/* Khu vực mã QR PayOS */}
                  <div className="text-center">
                    <div className="inline-block p-3 bg-white border-2 border-slate-200 rounded-2xl shadow-sm">
                      {loadingPayos ? (
                        <div className="w-64 h-64 flex flex-col items-center justify-center bg-slate-50 rounded-xl text-xs text-slate-500 gap-2">
                          <Loader2 className="w-6 h-6 animate-spin text-[#005baa]" />
                          <span>Đang tạo mã QR thanh toán...</span>
                        </div>
                      ) : qrImageUrl ? (
                        <img
                          src={qrImageUrl}
                          alt="Mã QR Thanh Toán"
                          className="w-64 h-64 object-contain rounded-xl"
                        />
                      ) : (
                        <div className="w-64 h-64 flex flex-col items-center justify-center bg-slate-50 rounded-xl text-xs text-slate-400 p-4 text-center">
                          <QrCode className="w-10 h-10 mb-2 text-slate-300" />
                          <span>Chưa thể tạo mã QR thanh toán</span>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-2.5">
                      Mở ứng dụng ngân hàng bất kỳ và quét mã QR trên màn hình — hệ thống sẽ tự động xác nhận ngay khi chuyển khoản hoàn tất.
                    </p>
                  </div>

                  {/* Thông tin chuyển khoản chi tiết từ PayOS */}
                  {payosData && (
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2.5 text-xs">
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-500">Ngân hàng:</span>
                        <span className="font-bold text-slate-800 text-right">
                          {bankDisplayName}
                        </span>
                      </div>
                      {payosData.accountName && (
                        <div className="flex justify-between items-center gap-2">
                          <span className="text-slate-500">Chủ tài khoản:</span>
                          <span className="font-bold text-slate-800 text-right">
                            {payosData.accountName}
                          </span>
                        </div>
                      )}
                      {payosData.accountNumber && (
                        <div className="flex justify-between items-center gap-2">
                          <span className="text-slate-500">Số tài khoản:</span>
                          <button
                            type="button"
                            onClick={() =>
                              copyToClipboard(payosData.accountNumber, "account")
                            }
                            className="flex items-center gap-1.5 font-mono font-bold text-[#005baa] hover:text-blue-900 cursor-pointer"
                          >
                            <span>{payosData.accountNumber}</span>
                            {copiedField === "account" ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      )}
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-500">Số tiền:</span>
                        <span className="font-black text-teal-600 text-base">
                          {formatPriceVND(displayAmount)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-500">Nội dung CK:</span>
                        <button
                          type="button"
                          onClick={() =>
                            copyToClipboard(payosData.description, "memo")
                          }
                          className="flex items-center gap-1.5 font-mono font-bold text-slate-800 bg-white px-2.5 py-1 rounded border border-slate-200 cursor-pointer"
                        >
                          <span>{payosData.description}</span>
                          {copiedField === "memo" ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-slate-400" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Trạng thái tự động kiểm tra + nút kiểm tra ngay */}
                  <div className="space-y-2.5">
                    {payosData?.payosConfigured && (
                      <div className="flex items-center justify-center gap-2 text-xs text-[#005baa] font-semibold bg-sky-50 border border-sky-200/70 py-2.5 px-4 rounded-xl">
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        <span>Đang tự động kiểm tra giao dịch mỗi 3 giây...</span>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={verifyingPayos}
                      onClick={() => checkPayosStatus({ silent: false })}
                      className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#005baa] to-[#003d73] hover:from-[#004a8c] hover:to-[#002f59] text-white font-bold text-xs sm:text-sm shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-4 h-4 ${verifyingPayos ? "animate-spin" : ""}`}
                      />
                      <span>
                        {verifyingPayos
                          ? "Đang kiểm tra trạng thái thanh toán..."
                          : "Kiểm tra trạng thái thanh toán ngay"}
                      </span>
                    </button>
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
                        "Dịch vụ BambooTravel"}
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
