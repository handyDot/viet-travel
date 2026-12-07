import React, { useEffect, useRef, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import {
  MapPin,
  Star,
  BedDouble,
  Users,
  Check,
  Building2,
  ShieldCheck,
  MessageSquareQuote,
} from "lucide-react";
import {
  DetailPageShell,
  useCatalogDetail,
  formatPriceVND,
} from "../components/layout";

const TYPE_LABELS = {
  hotel: "Khách sạn",
  resort: "Khu nghỉ dưỡng (Resort)",
  villa: "Biệt thự nghỉ dưỡng",
  apartment: "Căn hộ dịch vụ",
};

export default function HotelDetailPage({ onBookHotel }) {
  const { id } = useParams();
  const location = useLocation();
  const roomsSectionRef = useRef(null);

  const { item: hotel, loading, error } = useCatalogDetail(
    `/api/v1/catalog/hotels/${encodeURIComponent(id)}`,
    location.state?.previewData || null,
  );

  const [selectedImage, setSelectedImage] = useState("");

  useEffect(() => {
    if (!hotel) return;
    const primary =
      hotel.image || (Array.isArray(hotel.images) && hotel.images[0]) || "";
    setSelectedImage(primary);
  }, [hotel]);

  const galleryImages = hotel
    ? Array.from(
        new Set(
          [
            hotel.image,
            ...(Array.isArray(hotel.images) ? hotel.images : []),
          ].filter(Boolean),
        ),
      )
    : [];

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

  const handleBookRoom = (room) => {
    if (!hotel || !onBookHotel) return;
    const roomPrice = Number(room?.price || hotel.pricePerNight) || 0;
    onBookHotel({
      id: hotel.id,
      title: room?.name ? `${hotel.name} - ${room.name}` : hotel.name,
      location: hotel.city || hotel.destination || "Việt Nam",
      duration: "1 đêm",
      price: roomPrice,
      pricePerNight: roomPrice,
      nights: 1,
      roomName: room?.name || "Phòng Tiêu chuẩn",
      rating: hotel.stars,
      availableSeats: hotel.availableRooms || 10,
      image: selectedImage || hotel.image || "",
      transport: "Tự túc phương tiện",
    });
  };

  return (
    <DetailPageShell
      loading={loading}
      error={error}
      backFallback="/hotels"
      notFoundTitle="Không tìm thấy cơ sở lưu trú"
      breadcrumbs={[
        { label: "Khách sạn & Resort", to: "/hotels" },
        { label: hotel?.name || `Khách sạn #${id}` },
      ]}
    >
      {hotel && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 items-start">
          {/* Cột trái */}
          <div className="lg:col-span-2 space-y-6">
            {/* Gallery ảnh */}
            <div className="bg-white rounded-3xl overflow-hidden border border-slate-200/80 shadow-sm">
              <div className="relative aspect-[16/9] bg-slate-900 overflow-hidden">
                {selectedImage ? (
                  <img
                    src={selectedImage}
                    alt={hotel.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400">
                    <Building2 className="w-12 h-12 opacity-40" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />

                <div className="absolute top-4 left-4 flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/95 text-slate-900 shadow-sm">
                    {TYPE_LABELS[hotel.type] || "Khách sạn"}
                  </span>
                  {hotel.featured && (
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-400 text-slate-950 shadow-sm">
                      Nổi bật
                    </span>
                  )}
                </div>

                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="inline-flex items-center gap-1 text-amber-300 text-xs font-bold">
                      {Array.from({ length: hotel.stars || 4 }).map((_, i) => (
                        <Star
                          key={i}
                          className="w-3.5 h-3.5 fill-amber-400 text-amber-400"
                        />
                      ))}
                      <span className="ml-1 text-white/90">
                        {hotel.stars || 4} sao
                      </span>
                    </span>
                  </div>
                  <h1 className="text-xl sm:text-3xl font-black leading-snug drop-shadow-md">
                    {hotel.name}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-200 flex items-center gap-1.5 mt-1">
                    <MapPin className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{hotel.address || hotel.city}</span>
                  </p>
                </div>
              </div>

              {galleryImages.length > 1 && (
                <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center gap-2.5 overflow-x-auto">
                  {galleryImages.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedImage(imgUrl)}
                      className={`w-20 h-14 rounded-xl overflow-hidden border-2 transition cursor-pointer shrink-0 ${
                        selectedImage === imgUrl
                          ? "border-brand-blue shadow-sm"
                          : "border-transparent opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${hotel.name} ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Mô tả & Tiện ích */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 space-y-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <span className="px-2.5 py-1 rounded-xl bg-brand-blue text-white font-black text-sm">
                    {hotel.rating || 8.8} / 10
                  </span>
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      {hotel.ratingText || "Rất tốt"}
                    </div>
                    <div className="text-xs text-slate-500">
                      {hotel.reviewsCount || 200}+ đánh giá xác thực
                    </div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                  Còn {hotel.availableRooms ?? 10} phòng trống
                </span>
              </div>

              <div>
                <h2 className="text-base font-extrabold text-slate-900 mb-2">
                  Tổng quan chỗ nghỉ
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {hotel.description ||
                    `Cơ sở lưu trú tiện nghi, vị trí thuận lợi tại ${hotel.city || "Việt Nam"}, phù hợp cho kỳ nghỉ dưỡng gia đình và công tác.`}
                </p>
              </div>

              {Array.isArray(hotel.amenities) && hotel.amenities.length > 0 && (
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 mb-3">
                    Tiện ích nổi bật
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {hotel.amenities.map((amenity, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs text-slate-700 font-medium"
                      >
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{amenity}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Danh sách hạng phòng */}
            <div
              ref={roomsSectionRef}
              className="bg-white rounded-3xl border border-slate-200/80 p-6 space-y-4 shadow-xs"
            >
              <h2 className="text-lg font-extrabold text-slate-900">
                Chọn hạng phòng phù hợp
              </h2>
              <div className="space-y-3">
                {roomsList.map((room) => (
                  <div
                    key={room.id || room.name}
                    className="border border-slate-200 rounded-2xl p-4 hover:border-brand-blue transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50"
                  >
                    <div className="space-y-1.5">
                      <h3 className="font-bold text-slate-900 text-base">
                        {room.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <BedDouble className="w-3.5 h-3.5 text-slate-400" />
                          {room.bed || "1 giường đôi lớn"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-slate-400" />
                          {room.capacity || "2 người lớn"}
                        </span>
                      </div>
                      <span className="inline-block text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md font-semibold">
                        ✓ Miễn phí hủy phòng trước 24h
                      </span>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                      <div className="text-left sm:text-right">
                        <span className="text-lg font-black text-rose-600">
                          {formatPriceVND(room.price || hotel.pricePerNight)}
                        </span>
                        <span className="text-xs text-slate-400 block">
                          / đêm (đã gồm thuế)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleBookRoom(room)}
                        className="px-5 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-darkBlue text-white text-xs font-bold shadow-sm transition cursor-pointer"
                      >
                        Đặt phòng này
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Đánh giá khách hàng */}
            {Array.isArray(hotel.reviews) && hotel.reviews.length > 0 && (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-6 space-y-4 shadow-xs">
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <MessageSquareQuote className="w-4 h-4 text-brand-blue" />
                  <span>Nhận xét từ khách đã lưu trú</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {hotel.reviews.map((rev, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-900">
                          {rev.userName || "Khách hàng"}
                        </span>
                        <span className="font-bold text-amber-600">
                          ★ {rev.rating || 5}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {rev.comment}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Cột phải */}
          <aside className="lg:sticky lg:top-24 bg-white rounded-3xl border border-slate-200 shadow-lg p-6 space-y-5">
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Giá mỗi đêm chỉ từ
              </span>
              <div className="text-3xl font-black text-brand-blue mt-1">
                {formatPriceVND(hotel.pricePerNight)}
              </div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 space-y-2 text-xs text-slate-600 border border-slate-100">
              <div className="flex justify-between gap-2">
                <span>Thành phố / Điểm đến:</span>
                <span className="font-bold text-slate-900">{hotel.city}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Hạng sao:</span>
                <span className="font-bold text-amber-600">
                  {hotel.stars || 4} sao
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Phòng trống hiện có:</span>
                <span className="font-bold text-emerald-700">
                  {hotel.availableRooms ?? 10} phòng
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleBookRoom(roomsList[0])}
              className="w-full py-3.5 px-5 rounded-2xl bg-brand-red hover:bg-brand-redDark text-white font-bold text-sm shadow-lg shadow-rose-500/25 transition cursor-pointer"
            >
              Đặt phòng ngay
            </button>

            <button
              type="button"
              onClick={() =>
                roomsSectionRef.current?.scrollIntoView({ behavior: "smooth" })
              }
              className="w-full py-2.5 px-4 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition cursor-pointer"
            >
              Xem tất cả hạng phòng ({roomsList.length})
            </button>

            <div className="pt-3 border-t border-slate-100 flex items-start gap-2 text-[11px] text-slate-500 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Đảm bảo giá tốt nhất, không phụ thu ẩn và thanh toán trực tuyến nhanh chóng.
              </span>
            </div>
          </aside>
        </div>
      )}
    </DetailPageShell>
  );
}
