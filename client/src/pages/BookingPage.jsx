import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams, Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Mail,
  MapPin,
  Minus,
  Phone,
  Plus,
  User,
} from "lucide-react";
import { CheckoutSteps, DetailPageShell, formatPriceVND } from "../components/layout";

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-bamboo-700 focus:outline-none focus:ring-1 focus:ring-bamboo-700";

function Field({ label, Icon, children }) {
  return (
  <label className="block">
    <span className="mb-1.5 block text-xs text-slate-600">{label}</span>
    <span className="relative block">
      <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      {children}
    </span>
  </label>
);
}


const CATALOG_FETCHERS = {
  tour: (id) => `/api/v1/catalog/tours/${encodeURIComponent(id)}`,
  hotel: (id) => `/api/v1/catalog/hotels/${encodeURIComponent(id)}`,
  combo: (id) => `/api/v1/catalog/combos/${encodeURIComponent(id)}`,
};

function addDaysToIso(iso, days = 1) {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  const base = m
    ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
    : new Date();
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().split("T")[0];
}

function calcNightsBetween(checkInIso, checkOutIso) {
  const m1 = String(checkInIso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  const m2 = String(checkOutIso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m1 || !m2) return 1;
  const t1 = Date.UTC(Number(m1[1]), Number(m1[2]) - 1, Number(m1[3]));
  const t2 = Date.UTC(Number(m2[1]), Number(m2[2]) - 1, Number(m2[3]));
  const diff = Math.round((t2 - t1) / 86400000);
  return diff > 0 ? diff : 1;
}

function normalizeCatalogItem(raw, type) {
  if (!raw) return null;
  if (type === "hotel") {
    const perNight = Number(raw.pricePerNight ?? raw.price) || 0;
    const roomsCount = Math.max(1, Number(raw.rooms) || 1);
    const nightsCount = Math.max(1, Number(raw.nights) || 1);
    return {
      id: raw.id,
      bookingType: "hotel",
      roomId: raw.roomId || "",
      roomName: raw.roomName || "",
      title:
        raw.title ||
        (raw.roomName
          ? `${raw.name} - ${raw.roomName}`
          : `Kỳ nghỉ tại ${raw.name}`),
      category: "Khách sạn & Resort",
      location: raw.city || raw.destination || raw.location || "Việt Nam",
      duration: `${nightsCount} đêm`,
      price: perNight,
      pricePerNight: perNight,
      nights: nightsCount,
      rooms: roomsCount,
      guestsCount: Math.max(1, Number(raw.guestsCount) || 2),
      availableSeats: raw.availableRooms ?? raw.availableSeats ?? 10,
      image: raw.image || (Array.isArray(raw.images) && raw.images[0]) || "",
      highlights: Array.isArray(raw.amenities) ? raw.amenities.slice(0, 4) : [],
      selectedDepartureDate: raw.selectedDepartureDate,
      checkInDate: raw.checkInDate || "",
      checkOutDate: raw.checkOutDate || "",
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
  const [urlParams] = useSearchParams();

  const urlDepartDate = urlParams.get("departDate") || "";
  const stateItem = location.state?.bookingItem || null;
  const resolvedType = type || stateItem?.bookingType || "tour";

  const [item, setItem] = useState(() =>
    stateItem ? normalizeCatalogItem(stateItem, resolvedType) : null,
  );
  const [loadingItem, setLoadingItem] = useState(!stateItem && Boolean(type && id));
  const [loadError, setLoadError] = useState("");
  const lastFetchedComboKeyRef = useRef("");

  const defaultStartDate =
    urlDepartDate ||
    stateItem?.selectedDepartureDate ||
    stateItem?.departDate ||
    stateItem?.checkInDate ||
    new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0];
    stateItem?.checkInDate ||
    new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0];
  const defaultEndDate =
    stateItem?.checkOutDate && stateItem.checkOutDate > defaultStartDate
      ? stateItem.checkOutDate
      : addDaysToIso(defaultStartDate, stateItem?.nights || 1);

  const [formData, setFormData] = useState({
    customerName: currentUser?.fullName || "",
    customerPhone: currentUser?.phone || "",
    customerEmail: currentUser?.email || "",
    bookingDate: defaultStartDate,
    checkOutDate: defaultEndDate,
    rooms: Math.max(1, Number(stateItem?.rooms) || 1),
    guests: Math.max(1, Number(stateItem?.guestsCount) || 2),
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
      const normalized = normalizeCatalogItem(stateItem, resolvedType);
      setItem(normalized);
      const nextCheckIn =
        stateItem.selectedDepartureDate ||
        stateItem.checkInDate ||
        new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0];
      const nextCheckOut =
        stateItem.checkOutDate && stateItem.checkOutDate > nextCheckIn
          ? stateItem.checkOutDate
          : addDaysToIso(nextCheckIn, normalized?.nights || 1);
      setFormData((prev) => ({
        ...prev,
        bookingDate: nextCheckIn,
        checkOutDate: nextCheckOut,
        rooms: Math.max(1, Number(stateItem.rooms) || 1),
        guests: Math.max(1, Number(stateItem.guestsCount) || prev.guests || 2),
      }));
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

    const fetchUrl =
      type === "combo" && defaultStartDate
        ? `${endpointBuilder(id)}?departDate=${encodeURIComponent(defaultStartDate)}`
        : endpointBuilder(id);

    fetch(fetchUrl)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok || !json.success || !json.data) {
          throw new Error(json.message || "Không tìm thấy thông tin sản phẩm");
        }
        if (isMounted) {
          const normalized = normalizeCatalogItem(json.data, type);
          setItem(normalized);
          if (type === "combo") {
            lastFetchedComboKeyRef.current = `${id}:${defaultStartDate}`;
          }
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
  }, [type, id, stateItem, resolvedType, defaultStartDate]);

  useEffect(() => {
    if (resolvedType !== "combo" || !id || !formData.bookingDate) return undefined;
    const key = `${id}:${formData.bookingDate}`;
    if (lastFetchedComboKeyRef.current === key) return undefined;
    if (
      stateItem &&
      (stateItem.selectedDepartureDate || stateItem.departDate || urlDepartDate) === formData.bookingDate &&
      lastFetchedComboKeyRef.current === ""
    ) {
      lastFetchedComboKeyRef.current = key;
      return undefined;
    }

    let isMounted = true;
    fetch(`/api/v1/catalog/combos/${encodeURIComponent(id)}?departDate=${encodeURIComponent(formData.bookingDate)}`)
      .then((res) => res.json())
      .then((json) => {
        if (isMounted && json.success && json.data) {
          lastFetchedComboKeyRef.current = key;
          setItem((prev) => ({
            ...normalizeCatalogItem(json.data, "combo"),
            selectedDepartureDate: formData.bookingDate,
            image: prev?.image || json.data.image,
          }));
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [resolvedType, id, formData.bookingDate, stateItem, urlDepartDate]);

  const isHotel = resolvedType === "hotel";
  const maxGuests = item?.availableSeats || 20;
  const unitPrice = Number(
    isHotel ? (item?.pricePerNight ?? item?.price) : item?.price,
  ) || 0;
  const resolvedCheckOutDate =
    formData.checkOutDate && formData.checkOutDate > formData.bookingDate
      ? formData.checkOutDate
      : addDaysToIso(formData.bookingDate, item?.nights || 1);
  const stayNights = isHotel
    ? calcNightsBetween(formData.bookingDate, resolvedCheckOutDate)
    : 1;
  const roomsCount = isHotel
    ? Math.max(1, Math.min(maxGuests, Number(formData.rooms) || 1))
    : 1;
  const totalPrice = isHotel
    ? unitPrice * roomsCount * stayNights
    : unitPrice * formData.guests;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      if (name === "bookingDate") {
        const shouldShiftOut = !prev.checkOutDate || value >= prev.checkOutDate;
        return {
          ...prev,
          bookingDate: value,
          checkOutDate: shouldShiftOut
            ? addDaysToIso(value, item?.nights || 1)
            : prev.checkOutDate,
        };
      }
      if (name === "checkOutDate") {
        return {
          ...prev,
          checkOutDate:
            value > prev.bookingDate
              ? value
              : addDaysToIso(prev.bookingDate, 1),
        };
      }
      if (name === "rooms") {
        return {
          ...prev,
          rooms: Math.max(1, Math.min(maxGuests, Number(value) || 1)),
        };
      }
      if (name === "guests") {
        const guestCap = isHotel ? Math.max(20, roomsCount * 6) : maxGuests;
        return {
          ...prev,
          guests: Math.max(1, Math.min(guestCap, Number(value) || 1)),
        };
      }
      return { ...prev, [name]: value };
    });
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
      const checkoutUnitPrice = isHotel ? unitPrice * stayNights : unitPrice;
      const checkoutQuantity = isHotel ? roomsCount : formData.guests;
      const checkoutItemId = isHotel
        ? item.roomId
          ? `${item.id || "hotel_default"}_${item.roomId}`
          : String(item.id || "hotel_default")
        : String(item.id || `${normalizedItemType.toLowerCase()}_default`);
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
              itemId: checkoutItemId,
              itemName: item.title,
              unitPrice: checkoutUnitPrice,
              quantity: checkoutQuantity,
              subtotal: checkoutUnitPrice * checkoutQuantity,
              checkInDate: formData.bookingDate,
              metadata: isHotel
                ? {
                    location: item.location,
                    duration: `${stayNights} đêm`,
                    nights: stayNights,
                    rooms: roomsCount,
                    guests: formData.guests,
                    checkInDate: formData.bookingDate,
                    checkOutDate: resolvedCheckOutDate,
                    roomName: item.roomName || undefined,
                  }
                : resolvedType === "combo"
                  ? {
                      location: item.location,
                      duration: item.duration,
                      nights: item.nights || item.pricingBreakdown?.nights,
                      departDate: formData.bookingDate,
                      returnDate: item.returnDate || item.pricingBreakdown?.returnDate,
                      hotelId: item.hotelId || item.pricingBreakdown?.hotelId,
                      hotelName: item.hotel || item.pricingBreakdown?.hotelName,
                      roomType: item.roomType,
                      outboundFlightNumber: item.pricingBreakdown?.outboundFlightNumber,
                      returnFlightNumber: item.pricingBreakdown?.returnFlightNumber,
                      pricingBreakdown: item.pricingBreakdown || undefined,
                    }
                  : {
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
          ? formData.bookingDate
            ? `/combos/${id}?departDate=${encodeURIComponent(formData.bookingDate)}`
            : `/combos/${id}`
          : `/tours/${id}`
      : "/";


  const formatDateDisplay = (iso) => {
    const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
  };

  return (
    <DetailPageShell
      loading={loadingItem}
      error={loadError}
      backFallback={detailBackPath}
      notFoundTitle="Chưa có thông tin dịch vụ để đặt"
      breadcrumbs={[
        ...(item && id && type ? [{ label: item.title, to: detailBackPath }] : []),
        { label: "Đặt chỗ" },
      ]}
    >
      {!isAuthenticated ? (
        <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center sm:p-10">
          <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-bamboo-50 text-bamboo-700">
            <User className="h-6 w-6" />
          </span>
          <h1 className="font-display text-3xl text-slate-900">Đăng nhập để đặt chỗ</h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-slate-500">
            Đăng nhập giúp bạn theo dõi đơn, nhận vé điện tử và quản lý lịch trình ở một nơi.
          </p>
          <div className="mt-7 flex items-center justify-center gap-3">
            <Link to={detailBackPath} className="btn-ghost">
              Quay lại
            </Link>
            <button type="button" onClick={() => onRequireAuth?.()} className="btn-primary">
              Đăng nhập
            </button>
          </div>
        </div>
      ) : (
        item && (
          <form onSubmit={handleSubmit}>
            <header className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="eyebrow mb-3">Bước 1 · Thông tin khách</p>
                <h1 className="font-display text-4xl leading-[1.05] text-slate-900 sm:text-5xl">
                  Hoàn tất <em className="italic text-bamboo-700">đặt chỗ</em>
                </h1>
              </div>
              <CheckoutSteps current={1} />
            </header>

            <div className="grid items-start gap-10 lg:grid-cols-12">
              {/* Cột trái */}
              <div className="space-y-8 lg:col-span-7 xl:col-span-8">
                {submitError && (
                  <div className="flex items-center gap-3 rounded-2xl border border-terracotta-200 bg-terracotta-50 p-4 text-sm text-terracotta-800" role="alert">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
                  <h2 className="font-display text-2xl text-slate-900">Thông tin liên hệ</h2>
                  <p className="mt-1 text-sm text-slate-500">Vé điện tử và xác nhận sẽ được gửi qua email và số điện thoại này.</p>

                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <Field label="Họ và tên" Icon={User}>
                        <input
                          type="text"
                          name="customerName"
                          required
                          autoComplete="name"
                          placeholder="Nguyễn Văn A"
                          value={formData.customerName}
                          onChange={handleChange}
                          className={inputClass}
                        />
                      </Field>
                    </div>
                    <Field label="Số điện thoại" Icon={Phone}>
                      <input
                        type="tel"
                        name="customerPhone"
                        required
                        autoComplete="tel"
                        placeholder="0912 345 678"
                        value={formData.customerPhone}
                        onChange={handleChange}
                        className={inputClass}
                      />
                    </Field>
                    <Field label="Email nhận vé & hoá đơn" Icon={Mail}>
                      <input
                        type="email"
                        name="customerEmail"
                        required
                        autoComplete="email"
                        placeholder="ban@email.com"
                        value={formData.customerEmail}
                        onChange={handleChange}
                        className={inputClass}
                      />
                    </Field>
                  </div>
                </section>

                <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
                  <h2 className="font-display text-2xl text-slate-900">
                    {isHotel ? "Thông tin nhận & trả phòng" : "Chi tiết chuyến đi"}
                  </h2>
                  <div className="mt-6 grid gap-6 sm:grid-cols-2">
                    <Field
                      label={isHotel ? "Ngày nhận phòng" : "Ngày khởi hành / nhận dịch vụ"}
                      Icon={Calendar}
                    >
                      <input
                        type="date"
                        name="bookingDate"
                        required
                        value={formData.bookingDate}
                        onChange={handleChange}
                        className={inputClass}
                      />
                    </Field>

                    {isHotel && (
                      <Field label="Ngày trả phòng" Icon={Calendar}>
                        <input
                          type="date"
                          name="checkOutDate"
                          required
                          min={addDaysToIso(formData.bookingDate, 1)}
                          value={resolvedCheckOutDate}
                          onChange={handleChange}
                          className={inputClass}
                        />
                      </Field>
                    )}

                    {isHotel && (
                      <div>
                        <span className="mb-1.5 block text-xs text-slate-600">
                          Số phòng (còn {maxGuests} phòng)
                        </span>
                        <div className="inline-flex items-center rounded-full border border-slate-300 bg-white p-1">
                          <button
                            type="button"
                            onClick={() =>
                              setFormData((p) => ({
                                ...p,
                                rooms: Math.max(1, (Number(p.rooms) || 1) - 1),
                              }))
                            }
                            disabled={roomsCount <= 1}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-40"
                            aria-label="Bớt một phòng"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <input
                            type="number"
                            name="rooms"
                            min="1"
                            max={maxGuests}
                            value={roomsCount}
                            onChange={handleChange}
                            aria-label="Số phòng"
                            className="w-14 border-0 bg-transparent text-center font-display text-xl text-slate-900 focus:outline-none focus:ring-0 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setFormData((p) => ({
                                ...p,
                                rooms: Math.min(maxGuests, (Number(p.rooms) || 1) + 1),
                              }))
                            }
                            disabled={roomsCount >= maxGuests}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-40"
                            aria-label="Thêm một phòng"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    )}

                    <div>
                      <span className="mb-1.5 block text-xs text-slate-600">
                        {isHotel ? "Số khách lưu trú" : `Số khách (tối đa ${maxGuests})`}
                      </span>
                      <div className="inline-flex items-center rounded-full border border-slate-300 bg-white p-1">
                        <button
                          type="button"
                          onClick={() => setFormData((p) => ({ ...p, guests: Math.max(1, p.guests - 1) }))}
                          disabled={formData.guests <= 1}
                          className="flex h-9 w-9 items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-40"
                          aria-label="Bớt một khách"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <input
                          type="number"
                          name="guests"
                          min="1"
                          max={isHotel ? Math.max(20, roomsCount * 6) : maxGuests}
                          value={formData.guests}
                          onChange={handleChange}
                          aria-label="Số khách"
                          className="w-14 border-0 bg-transparent text-center font-display text-xl text-slate-900 focus:outline-none focus:ring-0 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setFormData((p) => ({
                              ...p,
                              guests: Math.min(
                                isHotel ? Math.max(20, roomsCount * 6) : maxGuests,
                                p.guests + 1,
                              ),
                            }))
                          }
                          disabled={
                            formData.guests >= (isHotel ? Math.max(20, roomsCount * 6) : maxGuests)
                          }
                          className="flex h-9 w-9 items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-40"
                          aria-label="Thêm một khách"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <label className="block sm:col-span-2">
                      <span className="mb-1.5 block text-xs text-slate-600">Ghi chú hoặc yêu cầu đặc biệt (không bắt buộc)</span>
                      <textarea
                        name="notes"
                        rows="3"
                        placeholder="Phòng đôi, ăn chay, đón tại điểm hẹn…"
                        value={formData.notes}
                        onChange={handleChange}
                        className="w-full resize-none rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-bamboo-700 focus:outline-none focus:ring-1 focus:ring-bamboo-700"
                      />
                    </label>
                  </div>
                </section>
              </div>

              {/* Cột phải: tóm tắt đơn */}
              <aside className="lg:sticky lg:top-32 lg:col-span-5 xl:col-span-4">
                <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
                  <div className="relative aspect-[16/9] bg-slate-200">
                    {item.image && <img src={item.image} alt={item.title} className="h-full w-full object-cover" />}
                    <span className="absolute left-4 top-4 rounded-full bg-cream/95 px-3 py-1 text-xs font-medium text-slate-800 backdrop-blur">
                      {item.category}
                    </span>
                  </div>
                  <div className="p-6">
                    <h2 className="font-display text-xl leading-snug text-slate-900">{item.title}</h2>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-terracotta-600" />
                        {item.location}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {isHotel ? `${stayNights} đêm · ${roomsCount} phòng` : item.duration}
                      </span>
                    </div>

                    {Array.isArray(item.highlights) && item.highlights.length > 0 && (
                      <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
                        {item.highlights.slice(0, 3).map((h) => (
                          <li key={h} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-bamboo-700" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <dl className="mt-6 space-y-2.5 border-t border-slate-200 pt-5 text-sm">
                      <div className="flex justify-between text-slate-600">
                        <dt>{isHotel ? "Giá mỗi đêm" : "Đơn giá"}</dt>
                        <dd className="tabular-nums text-slate-900">{formatPriceVND(unitPrice)}</dd>
                      </div>
                      {isHotel ? (
                        <>
                          <div className="flex justify-between text-slate-600">
                            <dt>Số phòng</dt>
                            <dd className="text-slate-900">× {roomsCount} phòng</dd>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <dt>Số đêm</dt>
                            <dd className="text-slate-900">× {stayNights} đêm</dd>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <dt>Nhận – Trả phòng</dt>
                            <dd className="text-slate-900">
                              {formatDateDisplay(formData.bookingDate)} → {formatDateDisplay(resolvedCheckOutDate)}
                            </dd>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex justify-between text-slate-600">
                            <dt>Số khách</dt>
                            <dd className="text-slate-900">× {formData.guests}</dd>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <dt>Ngày</dt>
                            <dd className="text-slate-900">{formatDateDisplay(formData.bookingDate)}</dd>
                          </div>
                        </>
                      )}
                      <div className="flex items-baseline justify-between border-t border-slate-200 pt-4">
                        <dt className="font-medium text-slate-900">Tổng cộng</dt>
                        <dd className="font-display text-3xl text-slate-900">{formatPriceVND(totalPrice)}</dd>
                      </div>
                    </dl>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="mt-6 flex w-full items-center justify-between rounded-full bg-bamboo-800 py-2.5 pl-6 pr-2.5 text-sm font-medium text-cream transition-colors hover:bg-bamboo-900 disabled:cursor-wait disabled:opacity-70"
                    >
                      {submitting ? "Đang tạo đơn…" : "Tiếp tục thanh toán"}
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-terracotta-600">
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </button>
                  </div>
                </div>
              </aside>
            </div>
          </form>
        )
      )}
    </DetailPageShell>
  );
}
