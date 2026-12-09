import React, { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Luggage,
  Mail,
  Phone,
  Plane,
  PlaneLanding,
  PlaneTakeoff,
  ShieldCheck,
  User,
} from "lucide-react";
import {
  CheckoutSteps,
  DetailPageShell,
  formatPriceVND,
} from "../components/layout";

const BAGGAGE_OPTIONS = [
  { kg: 0, label: "Không mua thêm", desc: "Chỉ dùng hành lý đi kèm theo vé", fee: 0 },
  { kg: 20, label: "+20kg ký gửi", desc: "Phù hợp hành trình ngắn ngày", fee: 250000 },
  { kg: 30, label: "+30kg ký gửi", desc: "Thoải mái hành lý & quà tặng", fee: 380000 },
];

const SEAT_OPTIONS = [
  { id: "WINDOW", label: "Cửa sổ" },
  { id: "AISLE", label: "Lối đi" },
  { id: "RANDOM", label: "Ngẫu nhiên" },
];

const PENDING_STORAGE_KEY = "bambootravel_pending_flight_booking";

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

function formatShortDate(isoStr) {
  const m = String(isoStr || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

function LegSummaryCard({ flight, label, Icon, dateStr }) {
  if (!flight) return null;
  const formattedDate = formatShortDate(dateStr || flight.departDate);
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-[0.14em] text-terracotta-700">
          <Icon className="h-3.5 w-3.5" />
          {label}
          {formattedDate ? ` · ${formattedDate}` : ""}
        </span>
        <span className="text-slate-600">
          {flight.airline} · <span className="font-mono font-medium">{flight.flightNumber}</span> ·{" "}
          {flight.cabinClass}
        </span>
      </div>
      <div className="flex items-center gap-4">
        <div>
          <p className="font-display text-2xl leading-none text-slate-900 tabular-nums sm:text-3xl">
            {flight.departureTime}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {flight.departureCity} ({flight.departureAirport})
          </p>
        </div>
        <div className="flex flex-1 flex-col items-center text-[11px] text-slate-500">
          <span>{flight.duration}</span>
          <span className="my-1 flex w-full items-center gap-1">
            <span className="h-px flex-1 bg-slate-300" />
            <Plane className="h-3.5 w-3.5 text-terracotta-600" />
            <span className="h-px flex-1 bg-slate-300" />
          </span>
          <span>{flight.isDirect === false ? "Nối chuyến" : "Bay thẳng"}</span>
        </div>
        <div className="text-right">
          <p className="font-display text-2xl leading-none text-slate-900 tabular-nums sm:text-3xl">
            {flight.arrivalTime}
            {flight.isNextDay && (
              <sup className="ml-0.5 font-sans text-[10px] text-terracotta-600">+1</sup>
            )}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {flight.arrivalCity} ({flight.arrivalAirport})
          </p>
        </div>
      </div>
      {flight.baggage && (
        <p className="mt-3 flex items-center gap-1.5 border-t border-dashed border-slate-200 pt-2.5 text-xs text-slate-500">
          <Luggage className="h-3.5 w-3.5 text-bamboo-700" />
          Hành lý đi kèm: <span className="font-medium text-slate-700">{flight.baggage}</span>
        </p>
      )}
    </div>
  );
}

async function fetchFlightLeg(id, departDate, passengers) {
  const qs = new URLSearchParams();
  if (departDate) qs.set("departDate", departDate);
  qs.set("adults", String(passengers?.adults ?? 1));
  qs.set("children", String(passengers?.children ?? 0));
  qs.set("infants", String(passengers?.infants ?? 0));

  const res = await fetch(
    `/api/v1/catalog/flights/${encodeURIComponent(id)}?${qs.toString()}`,
  );
  const json = await res.json();
  if (!res.ok || !json?.success || !json?.data) {
    throw new Error(json?.message || "Không tìm thấy chuyến bay đã chọn.");
  }
  return json.data;
}

export default function FlightBookingPage({
  currentUser,
  onBookingCreated,
  onRequireAuth,
}) {
  const { id: paramFlightId } = useParams();
  const [urlParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const stateBooking = location.state?.bookingData || null;

  const [bookingData, setBookingData] = useState(() => {
    if (stateBooking?.outbound) return stateBooking;
    if (!paramFlightId && typeof window !== "undefined") {
      try {
        const cached = sessionStorage.getItem(PENDING_STORAGE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          const urlOutboundId = urlParams.get("outboundId");
          const urlInboundId = urlParams.get("inboundId") || "";
          const urlDepart = urlParams.get("departDate") || "";
          const urlReturn = urlParams.get("returnDate") || "";
          const urlAdults = urlParams.get("adults");
          const urlChildren = urlParams.get("children");
          const urlInfants = urlParams.get("infants");
          const paxMatches =
            (!urlAdults || Number(urlAdults) === (parsed.passengers?.adults ?? 1)) &&
            (!urlChildren || Number(urlChildren) === (parsed.passengers?.children ?? 0)) &&
            (!urlInfants || Number(urlInfants) === (parsed.passengers?.infants ?? 0));
          if (
            parsed?.outbound?.id &&
            (!urlOutboundId || parsed.outbound.id === urlOutboundId) &&
            (!urlInboundId || parsed.inbound?.id === urlInboundId) &&
            (!urlDepart || parsed.departDate === urlDepart) &&
            (!urlReturn || parsed.returnDate === urlReturn) &&
            paxMatches
          ) {
            return parsed;
          }
        }
      } catch {}
    }
    return null;
  });

  const outboundId = paramFlightId || urlParams.get("outboundId") || stateBooking?.outbound?.id || "";
  const inboundId = urlParams.get("inboundId") || stateBooking?.inbound?.id || "";

  const [loading, setLoading] = useState(!bookingData && Boolean(outboundId));
  const [loadError, setLoadError] = useState("");

  const [contactName, setContactName] = useState(currentUser?.fullName || "");
  const [contactEmail, setContactEmail] = useState(currentUser?.email || "");
  const [contactPhone, setContactPhone] = useState(currentUser?.phone || "");
  const [selectedSeatPreference, setSelectedSeatPreference] = useState("WINDOW");
  const [extraBaggage, setExtraBaggage] = useState(0);
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  useEffect(() => {
    setContactName((prev) => prev || currentUser?.fullName || "");
    setContactEmail((prev) => prev || currentUser?.email || "");
    setContactPhone((prev) => prev || currentUser?.phone || "");
  }, [currentUser]);

  // Đồng bộ bookingData từ state hoặc khôi phục lại từ API khi user F5 / mở link trực tiếp
  useEffect(() => {
    if (stateBooking?.outbound) {
      setBookingData(stateBooking);
      setLoading(false);
      setLoadError("");
      try {
        sessionStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify(stateBooking));
      } catch {}
      return undefined;
    }

    if (bookingData?.outbound) {
      setLoading(false);
      return undefined;
    }

    if (!outboundId) {
      setLoading(false);
      setLoadError("Chưa có thông tin chuyến bay để đặt vé. Vui lòng tìm kiếm lại.");
      return undefined;
    }

    const departDate =
      urlParams.get("departDate") ||
      new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0];
    const returnDate =
      urlParams.get("returnDate") ||
      new Date(Date.now() + 9 * 86400000).toISOString().split("T")[0];
    const tripType =
      urlParams.get("tripType") || (inboundId ? "roundtrip" : "oneway");
    const passengers = {
      adults: Math.max(1, Number(urlParams.get("adults")) || 2),
      children: Math.max(0, Number(urlParams.get("children")) || 0),
      infants: Math.max(0, Number(urlParams.get("infants")) || 0),
    };
    const totalPax = passengers.adults + passengers.children + passengers.infants;

    let active = true;
    setLoading(true);
    setLoadError("");

    Promise.all([
      fetchFlightLeg(outboundId, departDate, passengers),
      tripType === "roundtrip" && inboundId
        ? fetchFlightLeg(inboundId, returnDate, passengers)
        : Promise.resolve(null),
    ])
      .then(([outbound, inbound]) => {
        if (!active) return;
        const outboundTotal = Number(
          outbound.estimatedGroupTotal ?? outbound.price * totalPax,
        );
        const inboundTotal = inbound
          ? Number(inbound.estimatedGroupTotal ?? inbound.price * totalPax)
          : 0;
        const hydrated = {
          tripType: inbound ? "roundtrip" : "oneway",
          departDate,
          returnDate: inbound ? returnDate : "",
          outbound,
          inbound,
          passengers,
          outboundTotal,
          inboundTotal,
          totalPrice: outboundTotal + inboundTotal,
        };
        setBookingData(hydrated);
        try {
          sessionStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify(hydrated));
        } catch {}
      })
      .catch((err) => {
        if (active) {
          setLoadError(err.message || "Không thể tải thông tin chuyến bay.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [stateBooking, outboundId, inboundId, urlParams]);

  const authToken = (() => {
    try {
      return localStorage.getItem("bambootravel_token") || "";
    } catch {
      return "";
    }
  })();
  const isAuthenticated = Boolean(currentUser && authToken);

  const outbound = bookingData?.outbound;
  const inbound = bookingData?.inbound;
  const tripType = bookingData?.tripType || (inbound ? "roundtrip" : "oneway");
  const passengers = bookingData?.passengers || { adults: 1, children: 0, infants: 0 };
  const adults = passengers.adults ?? 1;
  const children = passengers.children ?? 0;
  const infants = passengers.infants ?? 0;
  const totalPax = adults + children + infants;

  const departDate = bookingData?.departDate || urlParams.get("departDate") || outbound?.departDate || "";
  const returnDate = bookingData?.returnDate || urlParams.get("returnDate") || inbound?.departDate || "";

  const outboundTotal = Number(
    bookingData?.outboundTotal ??
      outbound?.estimatedGroupTotal ??
      (outbound?.price || 0) * totalPax,
  );
  const inboundTotal = inbound
    ? Number(
        bookingData?.inboundTotal ??
          inbound?.estimatedGroupTotal ??
          (inbound?.price || 0) * totalPax,
      )
    : 0;
  const baggageFee = BAGGAGE_OPTIONS.find((o) => o.kg === extraBaggage)?.fee || 0;
  const grandTotal = outboundTotal + inboundTotal + baggageFee;

  const searchBackPath = (() => {
    if (!outbound) return "/flights";
    const qs = new URLSearchParams();
    qs.set("tripType", tripType);
    qs.set("origin", `${outbound.departureCity} (${outbound.departureAirport})`);
    qs.set("destination", `${outbound.arrivalCity} (${outbound.arrivalAirport})`);
    if (departDate) qs.set("departDate", departDate);
    if (returnDate && tripType === "roundtrip") qs.set("returnDate", returnDate);
    qs.set("adults", String(adults));
    qs.set("children", String(children));
    qs.set("infants", String(infants));
    return `/flights/search?${qs.toString()}`;
  })();

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!outbound || submitting) return;

    const token = (() => {
      try {
        return localStorage.getItem("bambootravel_token") || "";
      } catch {
        return "";
      }
    })();

    if (!currentUser || !token) {
      setSubmitError("Vui lòng đăng nhập để đặt vé máy bay.");
      onRequireAuth?.();
      return;
    }

    setSubmitError("");
    setSubmitting(true);

    try {
      const orderId = `FLIGHT-ORD-${Date.now().toString().slice(-6)}`;
      const hasInbound = tripType === "roundtrip" && Boolean(inbound);
      const outboundItemAmount = hasInbound ? outboundTotal + baggageFee : grandTotal;
      const departDateIso = departDate || new Date().toISOString().split("T")[0];
      const returnDateIso = returnDate || departDateIso;

      const items = [
        {
          itemType: "FLIGHT",
          itemId: outbound.id || `flt_out_${Date.now()}`,
          itemName: hasInbound
            ? `Vé khứ hồi ${outbound.airline || "BambooTravel"} ${outbound.flightNumber || ""} (${outbound.departureAirport} → ${outbound.arrivalAirport}) & ${inbound.flightNumber || ""}`.trim()
            : `Vé máy bay ${outbound.airline || "BambooTravel"} ${outbound.flightNumber || ""} (${outbound.departureAirport} → ${outbound.arrivalAirport})`.trim(),
          unitPrice: outboundItemAmount,
          quantity: 1,
          subtotal: outboundItemAmount,
          checkInDate: departDateIso,
          metadata: {
            leg: "outbound",
            tripType,
            airline: outbound.airline,
            flightNumber: outbound.flightNumber,
            departureAirport: outbound.departureAirport,
            arrivalAirport: outbound.arrivalAirport,
            departureTime: outbound.departureTime,
            arrivalTime: outbound.arrivalTime,
            duration: outbound.duration,
            cabinClass: outbound.cabinClass,
            totalPassengers: totalPax,
            passengers,
            seatPreference: selectedSeatPreference,
            extraBaggage,
            baggageFee,
          },
        },
      ];

      if (hasInbound) {
        const inboundItemAmount = Math.max(0, grandTotal - outboundItemAmount);
        items.push({
          itemType: "FLIGHT",
          itemId: inbound.id || `flt_in_${Date.now()}`,
          itemName: `Chiều về ${inbound.airline || "BambooTravel"} ${inbound.flightNumber || ""} (${inbound.departureAirport} → ${inbound.arrivalAirport})`.trim(),
          unitPrice: inboundItemAmount,
          quantity: 1,
          subtotal: inboundItemAmount,
          checkInDate: returnDateIso,
          metadata: {
            leg: "inbound",
            tripType,
            airline: inbound.airline,
            flightNumber: inbound.flightNumber,
            departureAirport: inbound.departureAirport,
            arrivalAirport: inbound.arrivalAirport,
            departureTime: inbound.departureTime,
            arrivalTime: inbound.arrivalTime,
            duration: inbound.duration,
            cabinClass: inbound.cabinClass,
            totalPassengers: totalPax,
            passengers,
          },
        });
      }

      const res = await fetch("/api/v1/bookings/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderId,
          customerName: contactName.trim() || currentUser.fullName,
          customerPhone: contactPhone.trim() || currentUser.phone,
          customerEmail: contactEmail.trim() || currentUser.email,
          notes: notes.trim(),
          totalAmount: grandTotal,
          items,
        }),
      });

      const json = await res.json();
      if (res.status === 401) {
        onRequireAuth?.();
        throw new Error(
          json.message || "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
        );
      }
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.message || "Đặt vé không thành công.");
      }

      try {
        sessionStorage.removeItem(PENDING_STORAGE_KEY);
      } catch {}

      onBookingCreated?.(json.data);
      navigate(`/payment/${encodeURIComponent(json.data.id)}`, {
        state: { order: json.data },
      });
    } catch (err) {
      setSubmitError(err?.message || "Không thể kết nối máy chủ đặt vé lúc này.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DetailPageShell
      loading={loading}
      error={loadError}
      backFallback="/flights"
      notFoundTitle="Chưa có thông tin vé máy bay"
      breadcrumbs={[
        { label: "Vé máy bay", to: "/flights" },
        ...(outbound ? [{ label: "Kết quả chuyến bay", to: searchBackPath }] : []),
        { label: "Xác nhận đặt vé" },
      ]}
    >
      {!isAuthenticated ? (
        <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center sm:p-10">
          <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-bamboo-50 text-bamboo-700">
            <User className="h-6 w-6" />
          </span>
          <h1 className="font-display text-3xl text-slate-900">Đăng nhập để đặt vé máy bay</h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-slate-500">
            Đăng nhập giúp bạn nhận mã đặt chỗ, vé điện tử qua email và theo dõi hành trình thuận tiện.
          </p>
          <div className="mt-7 flex items-center justify-center gap-3">
            <Link to={searchBackPath} className="btn-ghost">
              Quay lại chọn chuyến
            </Link>
            <button type="button" onClick={() => onRequireAuth?.()} className="btn-primary">
              Đăng nhập
            </button>
          </div>
        </div>
      ) : (
        outbound && (
          <form onSubmit={handleConfirmBooking}>
            <header className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="eyebrow mb-3">
                  Bước 1 · {tripType === "roundtrip" ? "Vé khứ hồi" : "Vé một chiều"} · {totalPax} hành khách
                </p>
                <h1 className="font-display text-4xl leading-[1.05] text-slate-900 sm:text-5xl">
                  Xác nhận <em className="italic text-bamboo-700">đặt vé máy bay</em>
                </h1>
              </div>
              <CheckoutSteps current={1} />
            </header>

            <div className="grid items-start gap-10 lg:grid-cols-12">
              {/* Cột trái */}
              <div className="space-y-8 lg:col-span-7 xl:col-span-8">
                {submitError && (
                  <div
                    className="flex items-center gap-3 rounded-2xl border border-terracotta-200 bg-terracotta-50 p-4 text-sm text-terracotta-800"
                    role="alert"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                {/* Hành trình đã chọn */}
                <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-2xl text-slate-900">Hành trình đã chọn</h2>
                    <Link
                      to={searchBackPath}
                      className="text-xs font-medium text-bamboo-700 underline-offset-4 hover:underline"
                    >
                      Đổi chuyến bay khác
                    </Link>
                  </div>
                  <div className="space-y-4">
                    <LegSummaryCard
                      flight={outbound}
                      label="Chiều đi"
                      Icon={PlaneTakeoff}
                      dateStr={departDate}
                    />
                    {inbound && (
                      <LegSummaryCard
                        flight={inbound}
                        label="Chiều về"
                        Icon={PlaneLanding}
                        dateStr={returnDate}
                      />
                    )}
                  </div>
                </section>

                {/* Thông tin liên hệ */}
                <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
                  <h2 className="font-display text-2xl text-slate-900">Thông tin liên hệ</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Mã đặt chỗ (PNR) và vé điện tử sẽ được gửi qua email và số điện thoại này.
                  </p>
                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <Field label="Họ và tên người đặt" Icon={User}>
                        <input
                          type="text"
                          required
                          autoComplete="name"
                          placeholder="Nguyễn Văn A"
                          value={contactName}
                          onChange={(e) => setContactName(e.target.value)}
                          className={inputClass}
                        />
                      </Field>
                    </div>
                    <Field label="Số điện thoại" Icon={Phone}>
                      <input
                        type="tel"
                        required
                        autoComplete="tel"
                        placeholder="0912 345 678"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        className={inputClass}
                      />
                    </Field>
                    <Field label="Email nhận vé điện tử" Icon={Mail}>
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="ban@email.com"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        className={inputClass}
                      />
                    </Field>
                  </div>
                </section>

                {/* Hành lý & Chỗ ngồi */}
                <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
                  <h2 className="font-display text-2xl text-slate-900">Tiện ích chuyến bay</h2>
                  <div className="mt-6 grid gap-8 md:grid-cols-2">
                    <fieldset>
                      <legend className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                        Hành lý ký gửi mua thêm
                      </legend>
                      <div className="space-y-2.5">
                        {BAGGAGE_OPTIONS.map((opt) => {
                          const active = extraBaggage === opt.kg;
                          return (
                            <label
                              key={opt.kg}
                              className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm transition-colors ${
                                active
                                  ? "border-bamboo-800 bg-bamboo-50/40 ring-1 ring-bamboo-800"
                                  : "border-slate-300 bg-white hover:border-bamboo-700"
                              }`}
                            >
                              <span className="flex items-start gap-2.5">
                                <input
                                  type="radio"
                                  name="extraBaggage"
                                  checked={active}
                                  onChange={() => setExtraBaggage(opt.kg)}
                                  className="mt-1 h-4 w-4 accent-bamboo-800"
                                />
                                <span>
                                  <span className="block font-medium text-slate-900">{opt.label}</span>
                                  <span className="block text-xs text-slate-500">{opt.desc}</span>
                                </span>
                              </span>
                              <span className="shrink-0 text-xs font-medium text-slate-700">
                                {opt.fee ? `+${formatPriceVND(opt.fee)}` : "Miễn phí"}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>

                    <div className="space-y-6">
                      <fieldset>
                        <legend className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                          Ưu tiên chỗ ngồi
                        </legend>
                        <div className="flex flex-wrap gap-2">
                          {SEAT_OPTIONS.map((opt) => {
                            const active = selectedSeatPreference === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setSelectedSeatPreference(opt.id)}
                                aria-pressed={active}
                                className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                                  active
                                    ? "border-bamboo-800 bg-bamboo-800 text-cream"
                                    : "border-slate-300 bg-white text-slate-700 hover:border-bamboo-700"
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </fieldset>

                      <label className="block">
                        <span className="mb-1.5 block text-xs text-slate-600">
                          Ghi chú đặc biệt (không bắt buộc)
                        </span>
                        <textarea
                          rows="3"
                          placeholder="Hỗ trợ xe lăn, suất ăn đặc biệt..."
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          className="w-full resize-none rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-bamboo-700 focus:outline-none focus:ring-1 focus:ring-bamboo-700"
                        />
                      </label>
                    </div>
                  </div>
                </section>
              </div>

              {/* Cột phải: Tóm tắt đơn */}
              <aside className="lg:sticky lg:top-32 lg:col-span-5 xl:col-span-4">
                <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
                  <div className="border-b border-slate-200 bg-cream/60 px-6 py-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                      Tóm tắt đặt vé
                    </p>
                    <h2 className="mt-1 font-display text-2xl text-slate-900">
                      {outbound.departureCity} {inbound ? "⇄" : "→"} {outbound.arrivalCity}
                    </h2>
                    <p className="mt-1 text-xs text-slate-600">
                      {adults} người lớn
                      {children > 0 ? `, ${children} trẻ em` : ""}
                      {infants > 0 ? `, ${infants} em bé` : ""}
                    </p>
                  </div>

                  <div className="p-6">
                    <dl className="space-y-3 text-sm">
                      <div className="flex justify-between gap-3 text-slate-600">
                        <dt>
                          Chiều đi ({outbound.flightNumber})
                          {departDate ? (
                            <span className="block text-xs text-slate-400">
                              {formatShortDate(departDate)} · {outbound.departureTime}
                            </span>
                          ) : null}
                        </dt>
                        <dd className="tabular-nums font-medium text-slate-900">
                          {formatPriceVND(outboundTotal)}
                        </dd>
                      </div>

                      {inbound && (
                        <div className="flex justify-between gap-3 text-slate-600">
                          <dt>
                            Chiều về ({inbound.flightNumber})
                            {returnDate ? (
                              <span className="block text-xs text-slate-400">
                                {formatShortDate(returnDate)} · {inbound.departureTime}
                              </span>
                            ) : null}
                          </dt>
                          <dd className="tabular-nums font-medium text-slate-900">
                            {formatPriceVND(inboundTotal)}
                          </dd>
                        </div>
                      )}

                      <div className="flex justify-between gap-3 text-slate-600">
                        <dt>
                          Hành lý ký gửi ({extraBaggage > 0 ? `+${extraBaggage}kg` : "Tiêu chuẩn"})
                        </dt>
                        <dd className="tabular-nums text-slate-900">
                          {baggageFee > 0 ? formatPriceVND(baggageFee) : "Miễn phí"}
                        </dd>
                      </div>

                      <div className="flex items-baseline justify-between border-t border-slate-200 pt-4">
                        <div>
                          <dt className="font-medium text-slate-900">Tổng thanh toán</dt>
                          <span className="text-[11px] text-bamboo-700">
                            Đã gồm thuế, phí sân bay & VAT
                          </span>
                        </div>
                        <dd className="font-display text-3xl text-slate-900">
                          {formatPriceVND(grandTotal)}
                        </dd>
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

                    <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-slate-500">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-bamboo-700" />
                      Bước tiếp theo là thanh toán bằng mã QR PayOS. Vé của bạn được giữ chỗ tạm thời trong 15 phút.
                    </p>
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
