import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, BedDouble, Check, Clock, Hotel, MapPin, Plane, Star } from "lucide-react";
import {
  BookingAside,
  DetailFact,
  DetailGallery,
  DetailPageShell,
  FACT_ROW_CLASS,
  MobileBookBar,
  formatPriceVND,
  useCatalogDetail,
} from "../components/layout";

const DEFAULT_INCLUSIONS = [
  "Vé máy bay khứ hồi trọn gói",
  "Đêm nghỉ dưỡng tại khách sạn / resort tiêu chuẩn cao",
  "Buffet sáng mỗi ngày cho toàn bộ khách",
  "Hỗ trợ thay đổi lịch trình linh hoạt",
];

const CONDITIONS = [
  "Giá combo áp dụng khi đặt từ 2 khách trở lên (nghỉ phòng đôi).",
  "Đã bao gồm thuế VAT và phí phục vụ khách sạn.",
  "Thanh toán trực tuyến an toàn bằng mã QR ngân hàng.",
];

export default function ComboDetailPage({ onBookCombo }) {
  const { id } = useParams();
  const location = useLocation();
  const [urlParams] = useSearchParams();
  const departDate = urlParams.get("departDate") || "";
  const detailEndpoint = departDate
    ? `/api/v1/catalog/combos/${encodeURIComponent(id)}?departDate=${encodeURIComponent(departDate)}`
    : `/api/v1/catalog/combos/${encodeURIComponent(id)}`;
  const { item: combo, loading, error } = useCatalogDetail(
    detailEndpoint,
    location.state?.previewData || null,
  );

  const [selectedImage, setSelectedImage] = useState("");

  const galleryImages = useMemo(
    () =>
      combo
        ? Array.from(new Set([combo.image, ...(Array.isArray(combo.images) ? combo.images : [])].filter(Boolean)))
        : [],
    [combo],
  );

  useEffect(() => {
    if (combo) setSelectedImage(galleryImages[0] || "");
  }, [combo, galleryImages]);

  const hasDiscount = combo && Number(combo.originalPrice) > 0 && Number(combo.originalPrice) > Number(combo.price);
  const savings = hasDiscount ? Number(combo.originalPrice) - Number(combo.price) : Number(combo?.savings) || 0;
  const discountPct = hasDiscount
    ? Math.round((savings / Number(combo.originalPrice)) * 100)
    : Number(combo?.discountPercent) || 0;
  const destination = combo?.destination || combo?.location;
  const inclusions =
    Array.isArray(combo?.inclusions) && combo.inclusions.length > 0 ? combo.inclusions : DEFAULT_INCLUSIONS;

  const handleBook = () =>
    onBookCombo &&
    onBookCombo({
      id: combo.id,
      title: combo.title,
      location: destination,
      duration: combo.duration,
      nights: combo.nights,
      price: combo.price,
      originalPrice: combo.originalPrice,
      rating: combo.hotelStars || 5,
      availableSeats: combo.availableSeats || 16,
      image: selectedImage || combo.image,
      transport: combo.vehicle,
      selectedDepartureDate: departDate || combo.departDate || "",
      returnDate: combo.returnDate || "",
      hotelId: combo.hotelId || null,
      roomId: combo.roomId || null,
      hotel: combo.hotel || "",
      roomType: combo.roomType || "",
      outboundFlightId: combo.outboundFlightId || null,
      returnFlightId: combo.returnFlightId || null,
      pricingBreakdown: combo.pricingBreakdown || null,
    });

  return (
    <DetailPageShell
      loading={loading}
      error={error}
      backFallback="/combos"
      notFoundTitle="Không tìm thấy gói combo"
      breadcrumbs={[{ label: "Combo tiết kiệm", to: "/combos" }, { label: combo?.title || `Combo #${id}` }]}
    >
      {combo && (
        <article className="pb-24 lg:pb-0">
          <header className="max-w-4xl">
            <p className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold uppercase tracking-eyebrow text-terracotta-600">
              <span>{combo.comboType || "Combo tiết kiệm"}</span>
              <span className="h-px w-6 bg-slate-300" />
              <span className="font-mono normal-case tracking-normal text-slate-500">
                {combo.code || `CB-${combo.id}`}
              </span>
            </p>
            <h1 className="font-display text-3xl leading-[1.08] text-slate-900 sm:text-4xl lg:text-[3.25rem]">
              {combo.title}
            </h1>
            <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-slate-600">
              <span className="font-medium text-slate-900">{combo.departure || "TP. Hồ Chí Minh"}</span>
              <ArrowRight className="h-4 w-4 text-terracotta-600" aria-hidden="true" />
              <span className="font-medium text-slate-900">{destination}</span>
              {combo.duration && (
                <>
                  <span className="h-1 w-1 rounded-full bg-slate-300" />
                  <span>{combo.duration}</span>
                </>
              )}
            </p>
          </header>

          <div className="mt-8">
            <DetailGallery
              images={galleryImages}
              selected={selectedImage}
              onSelect={setSelectedImage}
              alt={combo.title}
              badges={
                <>
                  <span className="inline-flex items-center gap-1 rounded-full bg-cream/95 px-3 py-1 text-[11px] font-semibold text-slate-800">
                    <Star className="h-3 w-3 fill-brand-gold text-brand-gold" />
                    {combo.hotelStars || 5} sao
                  </span>
                  {discountPct > 0 && (
                    <span className="rounded-full bg-terracotta-600 px-3 py-1 text-[11px] font-semibold text-white">
                      −{discountPct}%
                    </span>
                  )}
                </>
              }
            />
          </div>

          <div className="mt-12 grid items-start gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="space-y-14 lg:col-span-7 xl:col-span-8">
              <dl className={FACT_ROW_CLASS}>
                <DetailFact Icon={Clock} label="Thời lượng" value={combo.duration || "Liên hệ"} />
                <DetailFact Icon={MapPin} label="Điểm đến" value={destination || "Việt Nam"} />
                <DetailFact
                  Icon={Plane}
                  label="Phương tiện"
                  value={`${combo.vehicle || "Máy bay"}${combo.airline ? ` · ${combo.airline}` : ""}`}
                />
                <DetailFact Icon={BedDouble} label="Hạng phòng" value={combo.roomType || "Deluxe"} />
              </dl>

              {combo.hotel && (
                <section className="flex items-center gap-5 rounded-3xl bg-bamboo-900 p-6 text-cream sm:p-8">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-cream/20">
                    <Hotel className="h-6 w-6 text-terracotta-300" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-eyebrow text-cream/55">Nơi bạn sẽ nghỉ</p>
                    <p className="mt-1 font-display text-2xl leading-snug">{combo.hotel}</p>
                    <p className="mt-1 inline-flex items-center gap-1 text-sm text-cream/70">
                      {Array.from({ length: combo.hotelStars || 5 }).map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5 fill-brand-gold text-brand-gold" />
                      ))}
                      <span className="ml-1">{combo.roomType || "Phòng Deluxe"}</span>
                    </p>
                  </div>
                </section>
              )}

              {combo.pricingBreakdown?.pricingMode === "DYNAMIC_DB" && (
                <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
                  <p className="eyebrow mb-2">Chi tiết dịch vụ liên kết</p>
                  <h2 className="font-display text-2xl text-slate-900">Cấu phần phòng &amp; vận chuyển trong gói</h2>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200 bg-cream p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                        Lưu trú khách sạn ({combo.pricingBreakdown.nights} đêm)
                      </p>
                      <p className="mt-1 font-medium text-slate-900">{combo.hotel}</p>
                      <p className="mt-0.5 text-xs text-slate-600">{combo.roomType}</p>
                      {combo.pricingBreakdown.hotelPricePerGuest > 0 && (
                        <p className="mt-2 text-xs text-bamboo-800">
                          Giá lẻ: {formatPriceVND(combo.pricingBreakdown.roomPricePerNight)}/đêm →{" "}
                          <span className="font-semibold">
                            {formatPriceVND(combo.pricingBreakdown.hotelPricePerGuest)}/khách
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-cream p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                        Vé máy bay khứ hồi
                      </p>
                      {combo.flightDetails?.outboundFlight ? (
                        <div className="mt-1 space-y-1 text-xs text-slate-700">
                          <p className="font-medium text-slate-900">
                            Đi: {combo.flightDetails.outboundFlight.flightNumber} ({combo.flightDetails.outboundFlight.departureAirport} → {combo.flightDetails.outboundFlight.arrivalAirport}) · {combo.flightDetails.outboundFlight.departureTime}
                          </p>
                          {combo.flightDetails.returnFlight && (
                            <p className="font-medium text-slate-900">
                              Về: {combo.flightDetails.returnFlight.flightNumber} ({combo.flightDetails.returnFlight.departureAirport} → {combo.flightDetails.returnFlight.arrivalAirport}) · {combo.flightDetails.returnFlight.departureTime}
                            </p>
                          )}
                          <p className="pt-1 text-bamboo-800">
                            Giá vé lẻ khứ hồi:{" "}
                            <span className="font-semibold">
                              {formatPriceVND(combo.pricingBreakdown.transportPricePerGuest)}/khách
                            </span>
                          </p>
                        </div>
                      ) : (
                        <p className="mt-1 text-xs text-slate-700">
                          {combo.departure || "TP.HCM"} ↔ {destination} · Giá vé lẻ{" "}
                          <span className="font-semibold text-bamboo-800">
                            {formatPriceVND(combo.pricingBreakdown.transportPricePerGuest)}/khách
                          </span>
                        </p>
                      )}
                    </div>
                  </div>
                </section>
              )}

              <section>
                <p className="eyebrow mb-3">Trọn gói bao gồm</p>
                <h2 className="font-display text-3xl text-slate-900">Bạn chỉ cần xếp hành lý</h2>
                <ol className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
                  {inclusions.map((inc, i) => (
                    <li key={i} className="flex items-baseline gap-5 py-5">
                      <span className="w-8 shrink-0 font-display text-lg italic text-terracotta-600">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="text-[15px] leading-relaxed text-slate-700">{inc}</span>
                    </li>
                  ))}
                </ol>
              </section>

              <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
                <p className="eyebrow mb-3">Điều kiện áp dụng</p>
                <ul className="space-y-3">
                  {CONDITIONS.map((c) => (
                    <li key={c} className="flex items-start gap-3 text-[15px] text-slate-700">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-bamboo-700" />
                      {c}
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <BookingAside
              priceLabel="Giá combo / khách"
              priceText={formatPriceVND(combo.price)}
              originalPriceText={hasDiscount ? formatPriceVND(combo.originalPrice) : undefined}
              savingsText={savings > 0 ? `Tiết kiệm ${formatPriceVND(savings)} so với đặt lẻ` : undefined}
              rows={[
                { label: "Mã combo", value: combo.code || `CB-${combo.id}`, mono: true },
                { label: "Hành trình", value: `${combo.departure || "TP.HCM"} → ${destination || ""}` },
                ...((departDate || combo.departDate)
                  ? [{ label: "Ngày dự kiến", value: departDate || combo.departDate }]
                  : []),
                { label: "Hiệu lực", value: combo.validDates || "Khởi hành hằng ngày" },
              ]}
              ctaLabel="Đặt combo ngay"
              onCta={handleBook}
            />
          </div>

          <MobileBookBar
            caption="Giá combo / khách"
            priceText={formatPriceVND(combo.price)}
            ctaLabel="Đặt combo"
            onCta={handleBook}
          />
        </article>
      )}
    </DetailPageShell>
  );
}
