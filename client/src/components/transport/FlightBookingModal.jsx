import React, { useState, useEffect } from 'react';
import { AlertCircle, ArrowRight, Plane, PlaneLanding, PlaneTakeoff, X } from 'lucide-react';

const BAGGAGE_OPTIONS = [
  { kg: 0, label: 'Không mua thêm', fee: 0 },
  { kg: 20, label: '+20kg ký gửi', fee: 250000 },
  { kg: 30, label: '+30kg ký gửi', fee: 380000 },
];

const SEAT_OPTIONS = [
  { id: 'WINDOW', label: 'Cửa sổ' },
  { id: 'AISLE', label: 'Lối đi' },
  { id: 'RANDOM', label: 'Ngẫu nhiên' },
];

const formatPrice = (val) => new Intl.NumberFormat('vi-VN').format(val) + 'đ';

const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-bamboo-700 focus:outline-none focus:ring-1 focus:ring-bamboo-700';

function formatShortDate(isoStr) {
  const m = String(isoStr || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

function LegCard({ flight, label, Icon, dateStr = '' }) {
  const formattedDate = formatShortDate(dateStr || flight.departDate);
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-[0.14em] text-terracotta-700">
          <Icon className="h-3.5 w-3.5" />
          {label}
          {formattedDate ? ` · ${formattedDate}` : ''}
        </span>
        <span className="text-slate-500">
          {flight.airline} · <span className="font-mono">{flight.flightNumber}</span>
        </span>
      </div>
      <div className="flex items-center gap-4">
        <div>
          <p className="font-display text-2xl leading-none text-slate-900">{flight.departureTime}</p>
          <p className="mt-1 text-xs text-slate-500">
            {flight.departureCity} ({flight.departureAirport})
          </p>
        </div>
        <div className="flex flex-1 flex-col items-center text-[11px] text-slate-500">
          <span>{flight.duration}</span>
          <span className="my-1 flex w-full items-center gap-1">
            <span className="h-px flex-1 bg-slate-300" />
            <Plane className="h-3 w-3 text-terracotta-600" />
            <span className="h-px flex-1 bg-slate-300" />
          </span>
          <span>{flight.isDirect === false ? 'Nối chuyến' : 'Bay thẳng'}</span>
        </div>
        <div className="text-right">
          <p className="font-display text-2xl leading-none text-slate-900">
            {flight.arrivalTime}
            {flight.isNextDay && <sup className="ml-0.5 text-[10px] font-sans text-terracotta-600">+1</sup>}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {flight.arrivalCity} ({flight.arrivalAirport})
          </p>
        </div>
      </div>
    </div>
  );
}

export default function FlightBookingModal({ isOpen, onClose, bookingData, currentUser, onProceedPayment }) {
  // Thông tin liên hệ, đồng bộ với tài khoản đang đăng nhập
  const [contactName, setContactName] = useState(currentUser?.fullName || '');
  const [contactEmail, setContactEmail] = useState(currentUser?.email || '');
  const [contactPhone, setContactPhone] = useState(currentUser?.phone || '');
  const [selectedSeatPreference, setSelectedSeatPreference] = useState('WINDOW'); // 'WINDOW' | 'AISLE' | 'RANDOM'
  const [extraBaggage, setExtraBaggage] = useState(0); // 0 | 20 | 30
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    setContactName(currentUser?.fullName || '');
    setContactEmail(currentUser?.email || '');
    setContactPhone(currentUser?.phone || '');
  }, [currentUser]);

  useEffect(() => {
    if (isOpen) {
      setSubmitError('');
      setSubmitting(false);
    }
  }, [isOpen, bookingData]);

  if (!isOpen || !bookingData) return null;

  const {
    outbound,
    inbound,
    tripType,
    passengers,
    departDate,
    returnDate,
    outboundTotal,
    inboundTotal,
    totalPrice,
  } = bookingData;
  const adults = passengers?.adults ?? 1;
  const children = passengers?.children ?? 0;
  const infants = passengers?.infants ?? 0;
  const totalPax = adults + children + infants;
  const baggageFee = BAGGAGE_OPTIONS.find((o) => o.kg === extraBaggage)?.fee || 0;
  const grandTotal = (Number(totalPrice) || 0) + baggageFee;

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!onProceedPayment || submitting) return;
    setSubmitError('');
    setSubmitting(true);
    try {
      await onProceedPayment({
        id: `FLIGHT-ORD-${Date.now().toString().slice(-6)}`,
        orderType: 'FLIGHT',
        customerName: contactName.trim(),
        customerEmail: contactEmail.trim(),
        customerPhone: contactPhone.trim(),
        departDate: departDate || outbound?.departDate || '',
        returnDate: returnDate || inbound?.departDate || '',
        passengers: { adults, children, infants },
        outboundTotal: Number(outboundTotal ?? outbound?.estimatedGroupTotal ?? outbound?.price ?? 0),
        inboundTotal: inbound ? Number(inboundTotal ?? inbound?.estimatedGroupTotal ?? inbound?.price ?? 0) : 0,
        baggageFee,
        totalAmount: grandTotal,
        tripType,
        outbound,
        inbound,
        seatPreference: selectedSeatPreference,
        extraBaggage,
      });
    } catch (err) {
      setSubmitError(err?.message || 'Đặt vé không thành công. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-brand-ink/60 p-4 backdrop-blur-sm sm:items-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="flight-booking-title"
    >
      <div className="rise-in my-8 w-full max-w-2xl overflow-hidden rounded-3xl bg-cream shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-6 py-5 sm:px-8">
          <div>
            <p className="eyebrow mb-1">
              {tripType === 'roundtrip' ? 'Vé khứ hồi' : 'Vé một chiều'} · {totalPax} hành khách
            </p>
            <h2 id="flight-booking-title" className="font-display text-2xl text-slate-900">
              Xác nhận đặt vé
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleConfirmBooking} className="space-y-6 px-6 py-6 sm:px-8">
          <div className="space-y-3">
            {outbound && <LegCard flight={outbound} label="Chiều đi" Icon={PlaneTakeoff} dateStr={departDate} />}
            {inbound && <LegCard flight={inbound} label="Chiều về" Icon={PlaneLanding} dateStr={returnDate} />}
          </div>

          <fieldset>
            <legend className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Thông tin liên hệ
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs text-slate-600">Họ và tên người đặt</span>
                <input
                  type="text"
                  required
                  autoComplete="name"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-slate-600">Email nhận vé điện tử</span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-slate-600">Số điện thoại</span>
                <input
                  type="tel"
                  required
                  autoComplete="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className={inputClass}
                />
              </label>
            </div>
          </fieldset>

          <div className="grid gap-6 sm:grid-cols-2">
            <fieldset>
              <legend className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Hành lý ký gửi
              </legend>
              <div className="space-y-2">
                {BAGGAGE_OPTIONS.map((opt) => {
                  const active = extraBaggage === opt.kg;
                  return (
                    <label
                      key={opt.kg}
                      className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                        active ? 'border-bamboo-800 bg-white ring-1 ring-bamboo-800' : 'border-slate-300 bg-white hover:border-bamboo-700'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name="extraBaggage"
                          checked={active}
                          onChange={() => setExtraBaggage(opt.kg)}
                          className="h-4 w-4 accent-bamboo-800"
                        />
                        {opt.label}
                      </span>
                      <span className="text-xs text-slate-500">{opt.fee ? `+${formatPrice(opt.fee)}` : 'Miễn phí'}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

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
                        active ? 'border-bamboo-800 bg-bamboo-800 text-cream' : 'border-slate-300 bg-white text-slate-700 hover:border-bamboo-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>

          {submitError && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-terracotta-200 bg-terracotta-50 px-4 py-3 text-sm text-terracotta-800" role="alert">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="flex flex-col gap-4 border-t border-slate-200 pt-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="block text-xs text-slate-500">Tổng thanh toán · {totalPax} khách</span>
              <span className="block font-display text-3xl text-slate-900">{formatPrice(grandTotal)}</span>
              <span className="block text-xs text-bamboo-700">Đã gồm thuế, phí sân bay và VAT</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="rounded-full px-5 py-3 text-sm font-medium text-slate-700 transition-colors hover:text-slate-900 disabled:opacity-50"
              >
                Quay lại
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-bamboo-800 py-2.5 pl-6 pr-2.5 text-sm font-medium text-cream transition-colors hover:bg-bamboo-900 disabled:opacity-60 sm:flex-none"
              >
                {submitting ? 'Đang tạo đơn...' : 'Thanh toán'}
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-terracotta-600">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
