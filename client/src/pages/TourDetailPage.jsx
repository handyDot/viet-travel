import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import {
  Bus,
  CalendarDays,
  Clock,
  MapPin,
  Plane,
  Star,
  Users,
} from "lucide-react";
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

const WEEKDAYS = ["CN", "Th 2", "Th 3", "Th 4", "Th 5", "Th 6", "Th 7"];

function parseIso(iso) {
  if (!iso || typeof iso !== "string") return null;
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return null;
  return { y, m, d, weekday: WEEKDAYS[new Date(y, m - 1, d).getDay()] };
}

function formatShortDate(iso) {
  const p = parseIso(iso);
  return p
    ? `${String(p.d).padStart(2, "0")}/${String(p.m).padStart(2, "0")}/${p.y}`
    : iso || "";
}

export default function TourDetailPage({ onBookTour }) {
  const { id } = useParams();
  const location = useLocation();
  const {
    item: tour,
    loading,
    error,
  } = useCatalogDetail(
    `/api/v1/catalog/tours/${encodeURIComponent(id)}`,
    location.state?.previewData || null,
  );

  const [selectedImage, setSelectedImage] = useState("");
  const [selectedDate, setSelectedDate] = useState("");

  const galleryImages = useMemo(
    () =>
      tour
        ? Array.from(
            new Set(
              [
                tour.image,
                ...(Array.isArray(tour.images) ? tour.images : []),
              ].filter(Boolean),
            ),
          )
        : [],
    [tour],
  );

  useEffect(() => {
    if (!tour) return;
    setSelectedImage(galleryImages[0] || "");
    setSelectedDate(
      Array.isArray(tour.departureDates) && tour.departureDates.length > 0
        ? tour.departureDates[0]
        : "",
    );
  }, [tour, galleryImages]);

  const hasDiscount =
    tour &&
    Number(tour.originalPrice) > 0 &&
    Number(tour.originalPrice) > Number(tour.price);
  const discountPct = hasDiscount
    ? Math.round((1 - Number(tour.price) / Number(tour.originalPrice)) * 100)
    : 0;
  const isFlight = String(tour?.transport || "")
    .toLowerCase()
    .includes("bay");
  const seats = tour?.availableSeats ?? 15;

  const handleBook = () =>
    onBookTour &&
    onBookTour({ ...tour, selectedDepartureDate: selectedDate || undefined });

  return (
    <DetailPageShell
      loading={loading}
      error={error}
      backFallback="/tours"
      notFoundTitle="Không tìm thấy tour du lịch"
      breadcrumbs={[
        { label: "Tour du lịch", to: "/tours" },
        { label: tour?.title || `Tour #${id}` },
      ]}
    >
      {tour && (
        <article className="pb-24 lg:pb-0">
          {/* Tiêu đề */}
          <header className="max-w-4xl">
            <p className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold uppercase tracking-eyebrow text-terracotta-600">
              {tour.region && <span>{tour.region}</span>}
              {tour.region && <span className="h-px w-6 bg-slate-300" />}
              <span className="font-mono normal-case tracking-normal text-slate-500">
                {tour.code || `TOUR-${tour.id}`}
              </span>
            </p>
            <h1 className="font-display text-3xl leading-[1.08] text-slate-900 sm:text-4xl lg:text-[3.25rem]">
              {tour.title}
            </h1>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
              {tour.rating && (
                <span className="inline-flex items-center gap-1.5">
                  <Star
                    className="h-4 w-4 fill-brand-gold text-brand-gold"
                    aria-hidden="true"
                  />
                  <strong className="font-semibold text-slate-900">
                    {tour.rating}
                  </strong>
                  {tour.reviewsCount ? (
                    <span>({tour.reviewsCount} đánh giá)</span>
                  ) : null}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
                {tour.destination || tour.location || "Việt Nam"}
              </span>
              {tour.category && (
                <span className="rounded-full border border-slate-300 px-3 py-0.5 text-xs">
                  {tour.category}
                </span>
              )}
            </div>
          </header>

          {/* Bộ ảnh */}
          <div className="mt-8">
            <DetailGallery
              images={galleryImages}
              selected={selectedImage}
              onSelect={setSelectedImage}
              alt={tour.title}
              badges={
                <>
                  {tour.tier && (
                    <span className="rounded-full bg-cream/95 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-800">
                      {tour.tier}
                    </span>
                  )}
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
            {/* Nội dung chính */}
            <div className="space-y-14 lg:col-span-7 xl:col-span-8">
              <dl className={FACT_ROW_CLASS}>
                <DetailFact
                  Icon={Clock}
                  label="Thời lượng"
                  value={tour.duration || "Liên hệ"}
                />
                <DetailFact
                  Icon={MapPin}
                  label="Khởi hành"
                  value={tour.departure || "TP. Hồ Chí Minh"}
                />
                <DetailFact
                  Icon={isFlight ? Plane : Bus}
                  label="Phương tiện"
                  value={tour.transport || "Xe du lịch"}
                />
                <DetailFact
                  Icon={Users}
                  label="Chỗ còn"
                  value={`${seats} chỗ`}
                  accent={
                    seats <= 5 ? "text-terracotta-600" : "text-bamboo-700"
                  }
                />
              </dl>

              <section>
                <p className="eyebrow mb-3">Giới thiệu</p>
                <p className="font-display text-xl leading-relaxed text-slate-800 sm:text-2xl sm:leading-relaxed">
                  {tour.description ||
                    "Hành trình khám phá những danh thắng nổi tiếng Việt Nam với lịch trình tối ưu, dịch vụ chuẩn mực và trải nghiệm văn hoá, ẩm thực bản địa đặc sắc."}
                </p>
              </section>

              {Array.isArray(tour.highlights) && tour.highlights.length > 0 && (
                <section>
                  <p className="eyebrow mb-3">Điểm nhấn hành trình</p>
                  <h2 className="font-display text-3xl text-slate-900">
                    Những khoảnh khắc đáng nhớ
                  </h2>
                  <ol className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
                    {tour.highlights.map((h, i) => (
                      <li key={i} className="flex items-baseline gap-5 py-5">
                        <span className="w-8 shrink-0 font-display text-lg italic text-terracotta-600">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="text-[15px] leading-relaxed text-slate-700">
                          {h}
                        </span>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              {Array.isArray(tour.departureDates) &&
                tour.departureDates.length > 0 && (
                  <section>
                    <p className="eyebrow mb-3">Lịch khởi hành</p>
                    <h2 className="font-display text-3xl text-slate-900">
                      Chọn ngày bạn muốn đi
                    </h2>
                    <div className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                      {tour.departureDates.map((d) => {
                        const p = parseIso(d);
                        const active = selectedDate === d;
                        return (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setSelectedDate(d)}
                            aria-pressed={active}
                            className={`rounded-2xl border px-3 py-3 text-center transition-colors ${
                              active
                                ? "border-bamboo-800 bg-bamboo-800 text-cream"
                                : "border-slate-300 bg-white text-slate-800 hover:border-bamboo-700"
                            }`}
                          >
                            <span
                              className={`block text-[11px] ${active ? "text-cream/70" : "text-slate-500"}`}
                            >
                              {p ? p.weekday : ""}
                            </span>
                            <span className="block font-display text-2xl leading-tight">
                              {p ? String(p.d).padStart(2, "0") : d}
                            </span>
                            <span
                              className={`block text-[11px] ${active ? "text-cream/70" : "text-slate-500"}`}
                            >
                              {p ? `tháng ${p.m}` : ""}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}
            </div>

            {/* Thẻ đặt tour */}
            <BookingAside
              priceLabel="Giá trọn gói / khách"
              priceText={formatPriceVND(tour.price)}
              originalPriceText={
                hasDiscount ? formatPriceVND(tour.originalPrice) : undefined
              }
              savingsText={
                hasDiscount
                  ? `Tiết kiệm ${formatPriceVND(Number(tour.originalPrice) - Number(tour.price))} mỗi khách`
                  : undefined
              }
              rows={[
                {
                  label: "Ngày đi",
                  Icon: CalendarDays,
                  value: selectedDate
                    ? formatShortDate(selectedDate)
                    : "Liên hệ",
                },
                {
                  label: "Khởi hành từ",
                  value: tour.departure || "TP. Hồ Chí Minh",
                },
                {
                  label: "Mã chương trình",
                  value: tour.code || `TOUR-${tour.id}`,
                  mono: true,
                },
                {
                  label: "Chỗ còn nhận",
                  value: `${seats} chỗ`,
                  accent:
                    seats <= 5 ? "text-terracotta-600" : "text-bamboo-700",
                },
              ]}
              ctaLabel={`Đặt tour`}
              onCta={handleBook}
            />
          </div>

          <MobileBookBar
            caption={
              selectedDate
                ? `Khởi hành ${formatShortDate(selectedDate)}`
                : "Giá trọn gói"
            }
            priceText={formatPriceVND(tour.price)}
            ctaLabel="Đặt tour"
            onCta={handleBook}
          />
        </article>
      )}
    </DetailPageShell>
  );
}
