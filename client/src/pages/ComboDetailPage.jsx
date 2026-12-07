import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { ArrowRight, BedDouble, Bus, Check, Clock, Hotel, MapPin, Plane, Star } from "lucide-react";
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
  "Vé máy bay hoặc xe đưa đón khứ hồi trọn gói",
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
  const { item: combo, loading, error } = useCatalogDetail(
    `/api/v1/catalog/combos/${encodeURIComponent(id)}`,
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
  const isFlight = combo?.vehicle !== "Xe";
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
      price: combo.price,
      rating: combo.hotelStars || 5,
      availableSeats: combo.availableSeats || 16,
      image: selectedImage || combo.image,
      transport: combo.vehicle,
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
                  Icon={isFlight ? Plane : Bus}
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
                { label: "Hiệu lực", value: combo.validDates || "Khởi hành hằng ngày" },
              ]}
              ctaLabel="Đặt combo ngay"
              onCta={handleBook}
              note="Giữ chỗ vé và phòng đồng bộ, thanh toán trực tuyến an toàn."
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
