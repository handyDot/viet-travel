import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams, Link } from "react-router-dom";
import {
  Calendar,
  User,
  Phone,
  Mail,
  Check,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  MapPin,
  Clock,
  CreditCard,
} from "lucide-react";
import { DetailPageShell, formatPriceVND } from "../components/layout";

const CATALOG_FETCHERS = {
  tour: (id) => `/api/v1/catalog/tours/${encodeURIComponent(id)}`,
  hotel: (id) => `/api/v1/catalog/hotels/${encodeURIComponent(id)}`,
  combo: (id) => `/api/v1/catalog/combos/${encodeURIComponent(id)}`,
};

function normalizeCatalogItem(raw, type) {
  if (!raw) return null;
  if (type === "hotel") {
    return {
      id: raw.id,
      bookingType: "hotel",
      title: raw.roomName ? `${raw.name} - ${raw.roomName}` : `Kỳ nghỉ tại ${raw.name}`,
      category: "Khách sạn & Resort",
      location: raw.city || raw.destination || "Việt Nam",
      duration: raw.duration || "1 đêm",
      price: Number(raw.pricePerNight ?? raw.price) || 0,
      availableSeats: raw.availableRooms ?? raw.availableSeats ?? 10,
      image: raw.image || (Array.isArray(raw.images) && raw.images[0]) || "",
      highlights: Array.isArray(raw.amenities) ? raw.amenities.slice(0, 4) : [],
      selectedDepartureDate: raw.selectedDepartureDate,
    };
  }
  return {
    ...raw,
    bookingType: raw.bookingType || type || "tour",
    location: raw.location || raw.destination || "Việt Nam",
    duration: raw.duration || "3 ngày 2 đêm",
    price: Number(raw.price) || 0,
    availableSeats: raw.availableSeats ?? 15,
    image: raw.image || (Array.isArray(raw.images) && raw.images[0]) || "",
    category:
      raw.category ||
      (type === "combo" ? raw.comboType || "Combo Tiết Kiệm" : "Tour du lịch"),
    highlights: Array.isArray(raw.highlights)
      ? raw.highlights
      : Array.isArray(raw.inclusions)
        ? raw.inclusions
        : [],
  };
}

export default function BookingPage({
  currentUser,
  onBookingCreated,
  onRequireAuth,
}) {
  const { type, id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const stateItem = location.state?.bookingItem || null;
  const resolvedType = type || stateItem?.bookingType || "tour";

  const [item, setItem] = useState(() =>
    stateItem ? normalizeCatalogItem(stateItem, resolvedType) : null,
  );
  const [loadingItem, setLoadingItem] = useState(!stateItem && Boolean(type && id));
  const [loadError, setLoadError] = useState("");

  const [formData, setFormData] = useState({
    customerName: currentUser?.fullName || "",
    customerPhone: currentUser?.phone || "",
    customerEmail: currentUser?.email || "",
    bookingDate:
      stateItem?.selectedDepartureDate ||
      stateItem?.checkInDate ||
      new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0],
    guests: 2,
    notes: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [type, id]);

  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      customerName: prev.customerName || currentUser?.fullName || "",
      customerPhone: prev.customerPhone || currentUser?.phone || "",
      customerEmail: prev.customerEmail || currentUser?.email || "",
    }));
  }, [currentUser]);

  useEffect(() => {
    if (stateItem) {
      setItem(normalizeCatalogItem(stateItem, resolvedType));
      setLoadingItem(false);
      setLoadError("");
      return undefined;
    }

    const endpointBuilder = type && id ? CATALOG_FETCHERS[type] : null;
    if (!endpointBuilder) {
      setLoadingItem(false);
      setLoadError("Không có thông tin dịch vụ để đặt chỗ. Vui lòng chọn lại sản phẩm.");
      return undefined;
    }

    let isMounted = true;
    setLoadingItem(true);
    setLoadError("");

    fetch(endpointBuilder(id))
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok || !json.success || !json.data) {
          throw new Error(json.message || "Không tìm thấy thông tin sản phẩm");
        }
        if (isMounted) {
          const normalized = normalizeCatalogItem(json.data, type);
          setItem(normalized);
          if (
            Array.isArray(json.data.departureDates) &&
            json.data.departureDates.length > 0
          ) {
            setFormData((prev) => ({
              ...prev,
              bookingDate: json.data.departureDates[0],
            }));
          }
        }
      })
      .catch((err) => {
        if (isMounted) {
          setLoadError(err.message || "Không thể tải dữ liệu đặt chỗ");
        }
      })
      .finally(() => {
        if (isMounted) setLoadingItem(false);
      });

    return () => {
      isMounted = false;
    };
  }, [type, id, stateItem, resolvedType]);

  const maxGuests = item?.availableSeats || 20;
  const totalPrice = (Number(item?.price) || 0) * formData.guests;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        name === "guests"
          ? Math.max(1, Math.min(maxGuests, Number(value) || 1))
          : value,
    }));
  };

  const authToken = (() => {
    try {
      return localStorage.getItem("bambootravel_token") || "";
    } catch {
      return "";
    }
  })();
  const isAuthenticated = Boolean(currentUser && authToken);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!item) return;

    const token = (() => {
      try {
        return localStorage.getItem("bambootravel_token") || "";
      } catch {
        return "";
      }
    })();

    if (!currentUser || !token) {
      setSubmitError("Vui lòng đăng nhập để hoàn tất đặt chỗ.");
      onRequireAuth?.();
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const normalizedItemType = String(resolvedType || "tour").toUpperCase();
      const unitPrice = Number(item.price) || 0;
      const response = await fetch("/api/v1/bookings/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customerName: formData.customerName,
          customerEmail: formData.customerEmail,
          customerPhone: formData.customerPhone,
          notes: formData.notes,
          items: [
            {
              itemType: normalizedItemType,
              itemId: String(item.id || `${normalizedItemType.toLowerCase()}_default`),
              itemName: item.title,
              unitPrice,
              quantity: formData.guests,
              subtotal: unitPrice * formData.guests,
              checkInDate: formData.bookingDate,
              metadata: {
                location: item.location,
                duration: item.duration,
              },
            },
          ],
        }),
      });

      const result = await response.json();
      if (response.status === 401) {
        onRequireAuth?.();
        throw new Error(
          result.message || "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
        );
      }
      if (!response.ok || !result.success || !result.data) {
        throw new Error(result.message || "Đặt chỗ không thành công");
      }

      if (onBookingCreated) {
        onBookingCreated(result.data);
      }

      navigate(`/payment/${encodeURIComponent(result.data.id)}`, {
        state: {
          order: {
            ...result.data,
            tourTitle: item.title,
            totalAmount: result.data.totalPrice || result.data.totalAmount || totalPrice,
            customerName: formData.customerName,
            bookingDate: formData.bookingDate,
            guests: formData.guests,
          },
        },
      });
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const detailBackPath =
    type && id
      ? type === "hotel"
        ? `/hotels/${id}`
        : type === "combo"
          ? `/combos/${id}`
          : `/tours/${id}`
      : "/";

  return (
    <DetailPageShell
      loading={loadingItem}
      error={loadError}
      backFallback={detailBackPath}
      notFoundTitle="Chưa có thông tin dịch vụ để đặt"
      breadcrumbs={[
        ...(item && id && type
          ? [{ label: item.title, to: detailBackPath }]
          : []),
        { label: "Đặt chỗ & Thông tin khách hàng" },
      ]}
    >
      {!isAuthenticated ? (
        <div className="max-w-lg mx-auto bg-white rounded-3xl border border-slate-200/80 shadow-sm p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 text-brand-blue flex items-center justify-center">
            <User className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-black text-slate-900">
            Vui lòng đăng nhập để đặt chỗ
          </h2>
          <p className="text-sm text-slate-500 leading-relaxed">
            Bạn cần đăng nhập tài khoản trước khi điền thông tin liên hệ và tạo đơn đặt dịch vụ để theo dõi vé điện tử.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <Link
              to={detailBackPath}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition"
            >
              Quay lại
            </Link>
            <button
              type="button"
              onClick={() => onRequireAuth?.()}
              className="px-6 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-darkBlue text-white font-bold text-xs shadow-sm transition cursor-pointer"
            >
              Đăng nhập ngay
            </button>
          </div>
        </div>
      ) : (
        item && (
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 lg:grid-cols-3 gap-7 items-start"
        >
          {/* Cột trái: Thông tin khách & dịch vụ */}
          <div className="lg:col-span-2 space-y-6">
            {/* Banner dịch vụ đã chọn */}
            <div className="bg-white rounded-3xl overflow-hidden border border-slate-200/80 shadow-sm flex flex-col sm:flex-row">
              <div className="sm:w-56 h-44 sm:h-auto bg-slate-900 shrink-0 relative">
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                    Chưa có ảnh
                  </div>
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <span className="inline-block px-2.5 py-0.5 bg-teal-50 text-teal-700 border border-teal-200 text-[11px] font-bold rounded-full mb-2">
                    {item.category}
                  </span>
                  <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
                    {item.title}
                  </h1>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-2">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-rose-500" />
                      {item.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-brand-blue" />
                      {item.duration}
                    </span>
                    <span className="font-semibold text-emerald-700">
                      Còn {maxGuests} chỗ
                    </span>
                  </div>
                </div>

                {id && type && (
                  <div>
                    <Link
                      to={detailBackPath}
                      className="text-xs font-bold text-brand-blue hover:underline"
                    >
                      ← Xem lại chi tiết dịch vụ
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {Array.isArray(item.highlights) && item.highlights.length > 0 && (
              <div className="bg-teal-50/60 border border-teal-100 rounded-3xl p-5">
                <div className="flex items-center gap-2 text-xs font-bold text-teal-800 uppercase tracking-wider mb-3">
                  <Sparkles className="w-4 h-4 text-teal-600" />
                  <span>Quyền lợi & Điểm nhấn</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-medium text-slate-700">
                  {item.highlights.map((h, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Form điền thông tin liên hệ */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 sm:p-7 space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Thông tin liên hệ & Hành khách
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Vé điện tử và xác nhận giữ chỗ sẽ được gửi qua email & số điện thoại của bạn.
                </p>
              </div>

              {submitError && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs sm:text-sm flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                      placeholder="Nhập họ và tên của bạn"
                      value={formData.customerName}
                      onChange={handleChange}
                      className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-blue focus:bg-white transition-all"
                    />
                  </div>
                </div>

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
                      className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-blue focus:bg-white transition-all"
                    />
                  </div>
                </div>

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
                      className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-blue focus:bg-white transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Ngày khởi hành / nhận dịch vụ *
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="date"
                      name="bookingDate"
                      required
                      value={formData.bookingDate}
                      onChange={handleChange}
                      className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-blue focus:bg-white transition-all"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Số lượng khách / phòng (tối đa {maxGuests} chỗ)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((p) => ({
                        ...p,
                        guests: Math.max(1, p.guests - 1),
                      }))
                    }
                    className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 transition-colors cursor-pointer"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    name="guests"
                    min="1"
                    max={maxGuests}
                    value={formData.guests}
                    onChange={handleChange}
                    className="w-20 text-center py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:outline-none focus:border-brand-blue"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((p) => ({
                        ...p,
                        guests: Math.min(maxGuests, p.guests + 1),
                      }))
                    }
                    className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 transition-colors cursor-pointer"
                  >
                    +
                  </button>
                  <span className="text-xs text-slate-500 font-medium ml-1">
                    khách
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Ghi chú hoặc yêu cầu đặc biệt (tuỳ chọn)
                </label>
                <textarea
                  name="notes"
                  rows="3"
                  placeholder="Yêu cầu phòng đôi, ăn chay, đón tại điểm hẹn..."
                  value={formData.notes}
                  onChange={handleChange}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-blue focus:bg-white transition-all resize-none"
                />
              </div>
            </div>
          </div>

          {/* Cột phải: Tóm tắt đơn hàng & nút Tiếp tục thanh toán */}
          <aside className="lg:sticky lg:top-24 bg-white rounded-3xl border border-slate-200 shadow-lg p-6 space-y-5">
            <h2 className="text-base font-extrabold text-slate-900">
              Tóm tắt đơn đặt chỗ
            </h2>

            <div className="bg-slate-50 rounded-2xl p-4 space-y-2.5 text-xs text-slate-600 border border-slate-100">
              <div className="flex justify-between gap-2">
                <span>Đơn giá:</span>
                <span className="font-bold text-slate-900">
                  {formatPriceVND(item.price)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Số lượng:</span>
                <span className="font-bold text-slate-900">
                  {formData.guests} khách
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Ngày dự kiến:</span>
                <span className="font-semibold text-slate-900">
                  {formData.bookingDate}
                </span>
              </div>
              <div className="pt-2.5 border-t border-slate-200 flex justify-between items-baseline">
                <span className="font-bold text-slate-800 text-sm">
                  Tổng thanh toán:
                </span>
                <span className="text-2xl font-black text-brand-blue">
                  {formatPriceVND(totalPrice)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-extrabold text-sm rounded-2xl shadow-lg shadow-teal-600/25 transition-all disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
            >
              <CreditCard className="w-4 h-4" />
              <span>
                {submitting
                  ? "Đang tạo đơn hàng..."
                  : "Xác nhận & Chuyển thanh toán"}
              </span>
            </button>

            <div className="pt-3 border-t border-slate-100 flex items-start gap-2 text-[11px] text-slate-500 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Bước tiếp theo sẽ chuyển bạn sang trang thanh toán trực tuyến bằng mã QR an toàn (chỗ đặt của bạn được giữ tự động trong 15 phút).
              </span>
            </div>
          </aside>
        </form>
        )
      )}
    </DetailPageShell>
  );
}
