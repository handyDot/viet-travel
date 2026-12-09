import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { BedDouble, Building2, Check, DoorOpen, MapPin, Star, Users } from "lucide-react";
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

const TYPE_LABELS = {
  hotel: "Khách sạn",
  resort: "Khu nghỉ dưỡng",
  villa: "Biệt thự nghỉ dưỡng",
  apartment: "Căn hộ dịch vụ",
};

function Stars({ count = 4, className = "h-3.5 w-3.5" }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${count} sao`}>
      {Array.from({ length: count }).map((_, i) => (
        <Star key={i} className={`${className} fill-brand-gold text-brand-gold`} aria-hidden="true" />
      ))}
    </span>
  );
}

export default function HotelDetailPage({ onBookHotel }) {
  const { id } = useParams();
  const location = useLocation();
  const roomsSectionRef = useRef(null);

  const { item: hotel, loading, error } = useCatalogDetail(
    `/api/v1/catalog/hotels/${encodeURIComponent(id)}`,
    location.state?.previewData || null,
  );

  const [selectedImage, setSelectedImage] = useState("");

  const galleryImages = useMemo(
    () =>
      hotel
        ? Array.from(new Set([hotel.image, ...(Array.isArray(hotel.images) ? hotel.images : [])].filter(Boolean)))
        : [],
    [hotel],
  );

  useEffect(() => {
    if (hotel) setSelectedImage(galleryImages[0] || "");
  }, [hotel, galleryImages]);

  const roomsList =
    hotel && Array.isArray(hotel.roomsAvailable) && hotel.roomsAvailable.length > 0
      ? hotel.roomsAvailable
      : hotel
        ? [
            {
              id: `${hotel.id}_std`,
              name: "Phòng Tiêu chuẩn",
              bed: "1 giường đôi",
              capacity: "2 người lớn",
              price: hotel.pricePerNight,
            },
          ]
        : [];

  const stayParams = location.state?.stayParams || null;
  const initialNights = Math.max(1, Number(stayParams?.nights) || 1);
  const initialRooms = Math.max(1, Number(stayParams?.rooms) || 1);
  const initialGuests = Math.max(
    1,
    Number(stayParams?.guests?.adults ?? 2) + Number(stayParams?.guests?.children ?? 0),
  );

  const handleBookRoom = (room) => {
    if (!hotel || !onBookHotel) return;
    const roomPrice = Number(room?.price || hotel.pricePerNight) || 0;
    onBookHotel({
      id: hotel.id,
      bookingType: "hotel",
      roomId: room?.id || `${hotel.id}_std`,
      title: room?.name ? `${hotel.name} - ${room.name}` : hotel.name,
      location: hotel.city || hotel.destination || "Việt Nam",
      duration: `${initialNights} đêm`,
      price: roomPrice,
      pricePerNight: roomPrice,
      nights: initialNights,
      rooms: initialRooms,
      guestsCount: initialGuests,
      roomName: room?.name || "Phòng Tiêu chuẩn",
      rating: hotel.stars,
      availableSeats: hotel.availableRooms || 10,
      image: selectedImage || hotel.image || "",
      transport: "Tự túc phương tiện",
      checkInDate: stayParams?.checkIn || "",
      checkOutDate: stayParams?.checkOut || "",
    });
  };

  const stars = hotel?.stars || 4;
  const roomsLeft = hotel?.availableRooms ?? 10;
  const scrollToRooms = () => roomsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <DetailPageShell
      loading={loading}
      error={error}
      backFallback="/hotels"
      notFoundTitle="Không tìm thấy cơ sở lưu trú"
      breadcrumbs={[{ label: "Khách sạn & Resort", to: "/hotels" }, { label: hotel?.name || `Khách sạn #${id}` }]}
    >
      {hotel && (
        <article className="pb-24 lg:pb-0">
          <header className="max-w-4xl">
            <p className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold uppercase tracking-eyebrow text-terracotta-600">
              <span>{TYPE_LABELS[hotel.type] || "Khách sạn"}</span>
              <span className="h-px w-6 bg-slate-300" />
              <Stars count={stars} className="h-3 w-3" />
            </p>
            <h1 className="font-display text-3xl leading-[1.08] text-slate-900 sm:text-4xl lg:text-[3.25rem]">
              {hotel.name}
            </h1>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
              {hotel.rating && (
                <span className="inline-flex items-center gap-2">
                  <span className="rounded-md bg-bamboo-800 px-1.5 py-0.5 text-xs font-semibold text-cream">
                    {hotel.rating}
                  </span>
                  <strong className="font-semibold text-slate-900">{hotel.ratingText || "Rất tốt"}</strong>
                  {hotel.reviewsCount ? <span>({hotel.reviewsCount} đánh giá)</span> : null}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
                {hotel.address || hotel.city}
              </span>
            </div>
          </header>

          <div className="mt-8">
            <DetailGallery
              images={galleryImages}
              selected={selectedImage}
              onSelect={setSelectedImage}
              alt={hotel.name}
              badges={
                hotel.featured ? (
                  <span className="rounded-full bg-cream/95 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-800">
                    Được yêu thích
                  </span>
                ) : null
              }
            />
          </div>

          <div className="mt-12 grid items-start gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="space-y-14 lg:col-span-7 xl:col-span-8">
              <dl className={FACT_ROW_CLASS}>
                <DetailFact Icon={MapPin} label="Thành phố" value={hotel.city || "Việt Nam"} />
                <DetailFact Icon={Building2} label="Loại hình" value={TYPE_LABELS[hotel.type] || "Khách sạn"} />
                <DetailFact Icon={Star} label="Hạng sao" value={`${stars} sao`} />
                <DetailFact
                  Icon={DoorOpen}
                  label="Phòng trống"
                  value={`${roomsLeft} phòng`}
                  accent={roomsLeft <= 3 ? "text-terracotta-600" : "text-bamboo-700"}
                />
              </dl>

              <section>
                <p className="eyebrow mb-3">Tổng quan</p>
                <p className="font-display text-xl leading-relaxed text-slate-800 sm:text-2xl sm:leading-relaxed">
                  {hotel.description ||
                    `Cơ sở lưu trú tiện nghi, vị trí thuận lợi tại ${hotel.city || "Việt Nam"}, phù hợp cho kỳ nghỉ gia đình và công tác.`}
                </p>
              </section>

              {Array.isArray(hotel.amenities) && hotel.amenities.length > 0 && (
                <section>
                  <p className="eyebrow mb-3">Tiện ích</p>
                  <h2 className="font-display text-3xl text-slate-900">Mọi thứ cho một kỳ nghỉ trọn vẹn</h2>
                  <ul className="mt-6 grid gap-x-8 sm:grid-cols-2">
                    {hotel.amenities.map((amenity, idx) => (
                      <li
                        key={idx}
                        className="flex items-center gap-3 border-b border-slate-200 py-3.5 text-[15px] text-slate-700"
                      >
                        <Check className="h-4 w-4 shrink-0 text-bamboo-700" />
                        {amenity}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section ref={roomsSectionRef} className="scroll-mt-36">
                <p className="eyebrow mb-3">Hạng phòng</p>
                <h2 className="font-display text-3xl text-slate-900">Chọn phòng phù hợp</h2>
                <ul className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
                  {roomsList.map((room) => (
                    <li
                      key={room.id || room.name}
                      className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <h3 className="font-display text-xl text-slate-900">{room.name}</h3>
                        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-slate-600">
                          <span className="inline-flex items-center gap-1.5">
                            <BedDouble className="h-4 w-4 text-slate-400" />
                            {room.bed || "1 giường đôi lớn"}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="h-4 w-4 text-slate-400" />
                            {room.capacity || "2 người lớn"}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-bamboo-700">
                            <Check className="h-4 w-4" />
                            Huỷ miễn phí trước 24h
                          </span>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center justify-between gap-5 sm:justify-end">
                        <div className="sm:text-right">
                          <p className="font-display text-2xl text-slate-900">
                            {formatPriceVND(room.price || hotel.pricePerNight)}
                          </p>
                          <p className="text-[11px] text-slate-500">mỗi đêm, đã gồm thuế</p>
                        </div>
                        <button type="button" onClick={() => handleBookRoom(room)} className="btn-primary">
                          Đặt phòng
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              {Array.isArray(hotel.reviews) && hotel.reviews.length > 0 && (
                <section>
                  <p className="eyebrow mb-3">Khách nói gì</p>
                  <h2 className="font-display text-3xl text-slate-900">Nhận xét từ khách đã lưu trú</h2>
                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    {hotel.reviews.map((rev, i) => (
                      <figure key={i} className="rounded-2xl border border-slate-200 bg-white p-6">
                        <blockquote className="font-display text-lg leading-relaxed text-slate-800">
                          “{rev.comment}”
                        </blockquote>
                        <figcaption className="mt-4 flex items-center justify-between text-sm">
                          <span className="font-semibold text-slate-900">{rev.userName || "Khách hàng"}</span>
                          <span className="inline-flex items-center gap-1 text-slate-600">
                            <Star className="h-3.5 w-3.5 fill-brand-gold text-brand-gold" />
                            {rev.rating || 5}
                          </span>
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                </section>
              )}
            </div>

            <BookingAside
              priceLabel="Giá mỗi đêm từ"
              priceText={formatPriceVND(hotel.pricePerNight)}
              rows={[
                { label: "Thành phố", value: hotel.city || "Việt Nam" },
                { label: "Hạng sao", value: `${stars} sao` },
                { label: "Hạng phòng", value: `${roomsList.length} lựa chọn` },
                {
                  label: "Phòng trống",
                  value: `${roomsLeft} phòng`,
                  accent: roomsLeft <= 3 ? "text-terracotta-600" : "text-bamboo-700",
                },
              ]}
              ctaLabel="Đặt phòng ngay"
              onCta={() => handleBookRoom(roomsList[0])}
              secondaryAction={
                roomsList.length > 1 ? (
                  <button
                    type="button"
                    onClick={scrollToRooms}
                    className="mt-3 w-full text-center text-sm font-medium text-slate-700 underline-offset-4 hover:underline"
                  >
                    Xem tất cả {roomsList.length} hạng phòng
                  </button>
                ) : null
              }
              note="Giá tốt nhất, không phụ thu ẩn, thanh toán trực tuyến nhanh chóng."
            />
          </div>

          <MobileBookBar
            caption="Giá mỗi đêm từ"
            priceText={formatPriceVND(hotel.pricePerNight)}
            ctaLabel="Chọn phòng"
            onCta={scrollToRooms}
          />
        </article>
      )}
    </DetailPageShell>
  );
}
