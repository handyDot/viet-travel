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
import { CheckoutSteps, DetailPageShell, formatPriceVND } from "../components/layout";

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
            color: { dark: "#16201a", light: "#ffffff" },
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
        // 1. Luôn kiểm tra trạng thái đơn thực tế từ Booking Service
        // (nhận cập nhật ngay khi gọi /payments/process, Webhook hoặc Admin xác nhận)
        const orderRes = await fetch(
          `/api/v1/bookings/${encodeURIComponent(orderId)}`,
        );
        if (orderRes.ok) {
          const orderJson = await orderRes.json();
          const latestStatus = orderJson?.data?.status;
          if (latestStatus === "CONFIRMED" || latestStatus === "SUCCESS") {
            setOrder(orderJson.data);
            notifyPaymentSuccess(orderId);
            return;
          }
          if (latestStatus === "CANCELLED") {
            setOrder(orderJson.data);
            return;
          }
        }

        // 2. Nếu có cấu hình PayOS hoặc người dùng bấm kiểm tra thủ công -> xác minh qua Payment Service
        const orderCodeParam =
          searchParams.get("orderCode") || payosData?.orderCode || "";
        if (!silent || payosData?.payosConfigured || orderCodeParam) {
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
            return;
          }
          if (
            data.payosStatus === "CANCELLED" ||
            data.payosStatus === "EXPIRED"
          ) {
            setOrder((prev) => ({ ...(prev || { id: orderId }), status: "CANCELLED" }));
            return;
          }
        }

        if (!silent) {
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
    [orderId, payosData?.orderCode, payosData?.payosConfigured, searchParams, notifyPaymentSuccess],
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

  // Tự động polling mỗi 2.5 giây + kiểm tra ngay khi quay lại tab trình duyệt
  const orderStatus = order?.status;
  useEffect(() => {
    if (
      !orderId ||
      !orderStatus ||
      orderStatus === "CONFIRMED" ||
      orderStatus === "SUCCESS" ||
      orderStatus === "CANCELLED"
    ) {
      return undefined;
    }

    const intervalId = setInterval(() => {
      checkPayosStatus({ silent: true });
    }, 2500);

    const handleVisibilityOrFocus = () => {
      if (!document.hidden) {
        checkPayosStatus({ silent: true });
      }
    };
    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [orderId, orderStatus, checkPayosStatus]);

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

  const serviceName = order?.tourTitle || order?.items?.[0]?.itemName || "Dịch vụ BambooTravel";
  const bookingDateText = (() => {
    const m = String(order?.bookingDate || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? `${m[3]}/${m[2]}/${m[1]}` : order?.bookingDate;
  })();

  const CopyValue = ({ value, field, mono = true }) => (
    <button
      type="button"
      onClick={() => copyToClipboard(value, field)}
      className="group inline-flex max-w-full items-center gap-2 rounded-lg px-2 py-1 text-right transition-colors hover:bg-bamboo-50"
      aria-label={`Sao chép ${value}`}
    >
      <span className={`truncate ${mono ? "font-mono" : ""} font-medium text-slate-900`}>{value}</span>
      {copiedField === field ? (
        <Check className="h-3.5 w-3.5 shrink-0 text-bamboo-700" />
      ) : (
        <Copy className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-bamboo-700" />
      )}
    </button>
  );

  return (
    <DetailPageShell
      loading={loadingOrder}
      error={!order ? error : ""}
      backFallback="/"
      notFoundTitle="Không tìm thấy đơn thanh toán"
      breadcrumbs={[{ label: "Thanh toán" }, { label: orderId }]}
    >
      {order && (
        <>
          {isConfirmed ? (
            <div className="rise-in mx-auto max-w-2xl text-center">
              <CheckoutSteps current={3} className="mb-10 justify-center" />
              <span className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-bamboo-800 text-cream">
                <CheckCircle2 className="h-8 w-8" />
              </span>
              <p className="eyebrow mb-3">Thanh toán thành công</p>
              <h1 className="font-display text-4xl leading-tight text-slate-900 sm:text-5xl">
                Chúc bạn một <em className="italic text-bamboo-700">hành trình đẹp</em>
              </h1>
              <p className="mt-4 text-sm text-slate-500">
                Đơn <span className="font-mono text-slate-900">{order.id}</span> đã được xác nhận. Vé điện tử sẽ được gửi
                qua email của bạn.
              </p>

              <dl className="mx-auto mt-8 max-w-md divide-y divide-slate-200 rounded-3xl border border-slate-200 bg-white px-6 text-left text-sm">
                <div className="flex justify-between gap-4 py-3.5">
                  <dt className="text-slate-500">Dịch vụ</dt>
                  <dd className="text-right font-medium text-slate-900">{serviceName}</dd>
                </div>
                <div className="flex justify-between gap-4 py-3.5">
                  <dt className="text-slate-500">Khách hàng</dt>
                  <dd className="text-slate-900">{order.customerName}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3.5">
                  <dt className="text-slate-500">Đã thanh toán</dt>
                  <dd className="font-display text-2xl text-slate-900">{formatPriceVND(displayAmount)}</dd>
                </div>
              </dl>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link to="/" className="btn-ghost">
                  Về trang chủ
                </Link>
                <Link to="/account/bookings" className="btn-primary">
                  Xem đơn của tôi
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ) : isCancelled ? (
            <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-10 text-center">
              <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <XCircle className="h-7 w-7" />
              </span>
              <h1 className="font-display text-3xl text-slate-900">Đơn đã bị huỷ</h1>
              <p className="mt-3 text-sm text-slate-500">
                Đơn <span className="font-mono text-slate-900">{order.id}</span> không còn hiệu lực thanh toán.
              </p>
              <Link to="/" className="btn-primary mt-7">
                Về trang chủ
              </Link>
            </div>
          ) : (
            <>
              <header className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                <div>
                  <p className="eyebrow mb-3">Bước 2 · Thanh toán</p>
                  <h1 className="font-display text-4xl leading-[1.05] text-slate-900 sm:text-5xl">
                    Quét mã <em className="italic text-bamboo-700">để thanh toán</em>
                  </h1>
                </div>
                <CheckoutSteps current={2} />
              </header>

              <div className="grid items-start gap-10 lg:grid-cols-12">
                {/* Cột trái: QR */}
                <section className="space-y-6 lg:col-span-7">
                  {error && (
                    <div className="flex items-center gap-3 rounded-2xl border border-terracotta-200 bg-terracotta-50 p-4 text-sm text-terracotta-800" role="alert">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}
                  {infoNotice && (
                    <div className="flex items-center gap-3 rounded-2xl border border-slate-300 bg-white p-4 text-sm text-slate-700" role="status">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-bamboo-700" />
                      <span>{infoNotice}</span>
                    </div>
                  )}

                  <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
                    <div className="grid gap-8 p-6 sm:grid-cols-[auto,1fr] sm:items-center sm:p-8">
                      <div className="mx-auto rounded-2xl border border-slate-200 bg-white p-3">
                        {loadingPayos ? (
                          <div className="flex h-56 w-56 flex-col items-center justify-center gap-2 rounded-xl bg-cream text-xs text-slate-500">
                            <Loader2 className="h-6 w-6 animate-spin text-bamboo-700" />
                            Đang tạo mã QR…
                          </div>
                        ) : qrImageUrl ? (
                          <img src={qrImageUrl} alt="Mã QR thanh toán" className="h-56 w-56 rounded-xl object-contain" />
                        ) : (
                          <div className="flex h-56 w-56 flex-col items-center justify-center rounded-xl bg-cream p-4 text-center text-xs text-slate-500">
                            <QrCode className="mb-2 h-10 w-10 text-slate-300" />
                            Chưa thể tạo mã QR
                          </div>
                        )}
                      </div>

                      <ol className="space-y-4 text-sm text-slate-600">
                        {[
                          "Mở ứng dụng ngân hàng hoặc ví điện tử bất kỳ.",
                          "Chọn quét mã QR và quét mã bên cạnh.",
                          "Kiểm tra số tiền, nội dung rồi xác nhận chuyển khoản.",
                        ].map((text, i) => (
                          <li key={text} className="flex gap-3">
                            <span className="font-display text-lg leading-6 text-terracotta-600">0{i + 1}</span>
                            <span className="leading-6">{text}</span>
                          </li>
                        ))}
                        <li className="flex items-center gap-2 border-t border-slate-200 pt-4 text-xs text-slate-500">
                          {payosData?.payosConfigured ? (
                            <>
                              <span className="relative flex h-2 w-2">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-bamboo-500 opacity-60 motion-reduce:hidden" />
                                <span className="relative inline-flex h-2 w-2 rounded-full bg-bamboo-600" />
                              </span>
                              Đang chờ giao dịch — trang sẽ tự cập nhật khi nhận được tiền.
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="h-3.5 w-3.5 text-bamboo-700" />
                              Hệ thống xác nhận tự động sau khi chuyển khoản.
                            </>
                          )}
                        </li>
                      </ol>
                    </div>

                    {payosData && (
                      <dl className="divide-y divide-slate-200 border-t border-slate-200 bg-cream/50 px-6 text-sm sm:px-8">
                        <div className="flex items-center justify-between gap-4 py-3">
                          <dt className="text-slate-500">Ngân hàng</dt>
                          <dd className="text-right font-medium text-slate-900">{bankDisplayName}</dd>
                        </div>
                        {payosData.accountName && (
                          <div className="flex items-center justify-between gap-4 py-3">
                            <dt className="text-slate-500">Chủ tài khoản</dt>
                            <dd className="text-right font-medium text-slate-900">{payosData.accountName}</dd>
                          </div>
                        )}
                        {payosData.accountNumber && (
                          <div className="flex items-center justify-between gap-4 py-2">
                            <dt className="text-slate-500">Số tài khoản</dt>
                            <dd className="min-w-0">
                              <CopyValue value={payosData.accountNumber} field="account" />
                            </dd>
                          </div>
                        )}
                        <div className="flex items-center justify-between gap-4 py-3">
                          <dt className="text-slate-500">Số tiền</dt>
                          <dd className="font-display text-xl text-slate-900">{formatPriceVND(displayAmount)}</dd>
                        </div>
                        {payosData.description && (
                          <div className="flex items-center justify-between gap-4 py-2">
                            <dt className="text-slate-500">Nội dung</dt>
                            <dd className="min-w-0">
                              <CopyValue value={payosData.description} field="memo" />
                            </dd>
                          </div>
                        )}
                      </dl>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={verifyingPayos}
                    onClick={() => checkPayosStatus({ silent: false })}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-slate-300 bg-white py-3 text-sm font-medium text-slate-800 transition-colors hover:border-bamboo-700 hover:text-bamboo-800 disabled:opacity-60"
                  >
                    <RefreshCw className={`h-4 w-4 ${verifyingPayos ? "animate-spin" : ""}`} />
                    {verifyingPayos ? "Đang kiểm tra…" : "Tôi đã chuyển khoản — kiểm tra ngay"}
                  </button>
                </section>

                {/* Cột phải: Đơn hàng */}
                <aside className="lg:sticky lg:top-32 lg:col-span-5">
                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-lg sm:p-7">
                    <div className="flex items-start justify-between gap-3">
                      <p className="eyebrow">Đơn hàng</p>
                      <span className="rounded-full bg-terracotta-50 px-2.5 py-1 text-[11px] font-medium text-terracotta-700">
                        Chờ thanh toán
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-xl leading-snug text-slate-900">{serviceName}</h2>
                    <p className="mt-1 font-mono text-xs text-slate-500">{order.id}</p>

                    <dl className="mt-6 space-y-3 border-t border-slate-200 pt-5 text-sm">
                      {order.customerName && (
                        <div className="flex items-center justify-between gap-3">
                          <dt className="inline-flex items-center gap-2 text-slate-500">
                            <User className="h-4 w-4" />
                            Khách hàng
                          </dt>
                          <dd className="text-right text-slate-900">{order.customerName}</dd>
                        </div>
                      )}
                      {order.bookingDate && (
                        <div className="flex items-center justify-between gap-3">
                          <dt className="inline-flex items-center gap-2 text-slate-500">
                            <Calendar className="h-4 w-4" />
                            Ngày đi
                          </dt>
                          <dd className="text-slate-900">{bookingDateText}</dd>
                        </div>
                      )}
                      {order.guests && (
                        <div className="flex items-center justify-between gap-3">
                          <dt className="text-slate-500">Số khách</dt>
                          <dd className="text-slate-900">{order.guests}</dd>
                        </div>
                      )}
                      <div className="flex items-baseline justify-between gap-3 border-t border-slate-200 pt-4">
                        <dt className="font-medium text-slate-900">Tổng thanh toán</dt>
                        <dd className="font-display text-3xl text-slate-900">{formatPriceVND(displayAmount)}</dd>
                      </div>
                    </dl>

                    <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-slate-500">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-bamboo-700" />
                      Thanh toán qua cổng PayOS. Chúng tôi không lưu thông tin tài khoản ngân hàng của bạn.
                    </p>
                  </div>
                </aside>
              </div>
            </>
          )}
        </>
      )}
    </DetailPageShell>
  );
}
