import React, { useEffect, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import {
  MapPin,
  Clock,
  Plane,
  Bus,
  Hotel,
  Star,
  Check,
  ShieldCheck,
  Award,
  BedDouble,
} from "lucide-react";
import {
  DetailPageShell,
  useCatalogDetail,
  formatPriceVND,
} from "../components/layout";

export default function ComboDetailPage({ onBookCombo }) {
  const { id } = useParams();
  const location = useLocation();
  const { item: combo, loading, error } = useCatalogDetail(
    `/api/v1/catalog/combos/${encodeURIComponent(id)}`,
    location.state?.previewData || null,
  );

  const [selectedImage, setSelectedImage] = useState("");

  useEffect(() => {
    if (!combo) return;
    const primary =
      combo.image || (Array.isArray(combo.images) && combo.images[0]) || "";
    setSelectedImage(primary);
  }, [combo]);

  const galleryImages = combo
    ? Array.from(
        new Set(
          [
            combo.image,
            ...(Array.isArray(combo.images) ? combo.images : []),
          ].filter(Boolean),
        ),
      )
    : [];

  const hasDiscount =
    combo &&
    Number(combo.originalPrice) > 0 &&
    Number(combo.originalPrice) > Number(combo.price);
  const savings = hasDiscount
    ? Number(combo.originalPrice) - Number(combo.price)
    : Number(combo?.savings) || 0;
  const discountPct =
    hasDiscount
      ? Math.round((savings / Number(combo.originalPrice)) * 100)
      : Number(combo?.discountPercent) || 0;

  return (
    <DetailPageShell
      loading={loading}
      error={error}
      backFallback="/combos"
      notFoundTitle="Không tìm thấy gói combo"
      breadcrumbs={[
        { label: "Combo tiết kiệm", to: "/combos" },
        { label: combo?.title || `Combo #${id}` },
      ]}
    >
      {combo && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 items-start">
          {/* Cột trái */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-3xl overflow-hidden border border-slate-200/80 shadow-sm">
              <div className="relative aspect-[16/9] bg-slate-900 overflow-hidden">
                {selectedImage ? (
                  <img
                    src={selectedImage}
                    alt={combo.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                    Chưa có ảnh gói combo
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />

                <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2">
                  {discountPct > 0 && (
                    <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-rose-600 text-white shadow-md">
                      -{discountPct}% Tiết kiệm {formatPriceVND(savings)}
                    </span>
                  )}
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/95 text-slate-800 shadow-sm inline-flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>Resort / KS {combo.hotelStars || 5} sao</span>
                  </span>
                </div>

                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5 mb-1">
                    <Award className="w-3.5 h-3.5" />
                    <span>
                      Mã: {combo.code || `CB-${combo.id}`} • {combo.comboType || "Combo Tiết Kiệm"}
                    </span>
                  </div>
                  <h1 className="text-xl sm:text-3xl font-black leading-snug drop-shadow-md">
                    {combo.title}
                  </h1>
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
                        alt={`${combo.title} ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Thông tin combo */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                <div className="text-xs text-slate-400 font-medium flex items-center gap-1.5 mb-1">
                  <Clock className="w-3.5 h-3.5 text-brand-blue" />
                  <span>Thời lượng</span>
                </div>
                <div className="font-bold text-slate-900 text-sm">
                  {combo.duration || "3 ngày 2 đêm"}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                <div className="text-xs text-slate-400 font-medium flex items-center gap-1.5 mb-1">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" />
                  <span>Hành trình</span>
                </div>
                <div className="font-bold text-slate-900 text-sm">
                  {combo.departure || "TP.HCM"} → {combo.destination || combo.location}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                <div className="text-xs text-slate-400 font-medium flex items-center gap-1.5 mb-1">
                  {combo.vehicle === "Máy bay" ? (
                    <Plane className="w-3.5 h-3.5 text-sky-600" />
                  ) : (
                    <Bus className="w-3.5 h-3.5 text-emerald-600" />
                  )}
                  <span>Phương tiện</span>
                </div>
                <div className="font-bold text-slate-900 text-sm">
                  {combo.vehicle || "Máy bay"}
                  {combo.airline ? ` (${combo.airline})` : ""}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                <div className="text-xs text-slate-400 font-medium flex items-center gap-1.5 mb-1">
                  <BedDouble className="w-3.5 h-3.5 text-amber-600" />
                  <span>Hạng phòng</span>
                </div>
                <div className="font-bold text-slate-900 text-sm">
                  {combo.roomType || "Deluxe Tiêu chuẩn"}
                </div>
              </div>
            </div>

            {/* Lưu trú & Quyền lợi */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 space-y-5 shadow-xs">
              {combo.hotel && (
                <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-brand-blue flex items-center justify-center shrink-0">
                    <Hotel className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 block">
                      Cơ sở lưu trú đi kèm
                    </span>
                    <span className="font-extrabold text-slate-900 text-base">
                      {combo.hotel} ({combo.hotelStars || 5} sao)
                    </span>
                  </div>
                </div>
              )}

              <div>
                <h2 className="text-base font-extrabold text-slate-900 mb-3">
                  Quyền lợi bao gồm trong gói Combo
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(Array.isArray(combo.inclusions) && combo.inclusions.length > 0
                    ? combo.inclusions
                    : [
                        "Vé máy bay hoặc xe đưa đón khứ hồi trọn gói",
                        "Đêm nghỉ dưỡng tại khách sạn / resort tiêu chuẩn cao",
                        "Buffet sáng mỗi ngày cho toàn bộ khách",
                        "Hỗ trợ thay đổi lịch trình linh hoạt",
                      ]
                  ).map((inc, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs sm:text-sm text-slate-700"
                    >
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{inc}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-amber-50/70 border border-amber-100 rounded-2xl p-4 text-xs text-amber-900 space-y-1.5">
                <div className="font-bold text-amber-800">
                  Điều kiện áp dụng & Lưu ý
                </div>
                <ul className="list-disc pl-4 space-y-1 text-amber-800/90">
                  <li>Giá combo áp dụng khi đặt từ 2 khách trở lên (nghỉ phòng đôi).</li>
                  <li>Đã bao gồm thuế VAT và phí phục vụ khách sạn.</li>
                  <li>Thanh toán trực tuyến an toàn bằng mã QR ngân hàng.</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Cột phải */}
          <aside className="lg:sticky lg:top-24 bg-white rounded-3xl border border-slate-200 shadow-lg p-6 space-y-5">
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Giá Combo trọn gói / khách
              </span>
              {hasDiscount && (
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-sm text-slate-400 line-through">
                    {formatPriceVND(combo.originalPrice)}
                  </span>
                  <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">
                    Tiết kiệm {formatPriceVND(savings)}
                  </span>
                </div>
              )}
              <div className="text-3xl font-black text-brand-blue mt-1">
                {formatPriceVND(combo.price)}
              </div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 space-y-2 text-xs text-slate-600 border border-slate-100">
              <div className="flex justify-between gap-2">
                <span>Mã Combo:</span>
                <span className="font-mono font-bold text-slate-900">
                  {combo.code || `CB-${combo.id}`}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Điểm đi - đến:</span>
                <span className="font-semibold text-slate-900">
                  {combo.departure} → {combo.destination || combo.location}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Hiệu lực áp dụng:</span>
                <span className="font-semibold text-slate-900">
                  {combo.validDates || "Khởi hành hàng ngày"}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onBookCombo &&
                onBookCombo({
                  id: combo.id,
                  title: combo.title,
                  location: combo.destination || combo.location,
                  duration: combo.duration,
                  price: combo.price,
                  rating: combo.hotelStars || 5,
                  availableSeats: combo.availableSeats || 16,
                  image: selectedImage || combo.image,
                  transport: combo.vehicle,
                })
              }
              className="w-full py-3.5 px-5 rounded-2xl bg-brand-red hover:bg-brand-redDark text-white font-bold text-sm shadow-lg shadow-rose-500/25 transition cursor-pointer"
            >
              Đặt combo ngay
            </button>

            <div className="pt-3 border-t border-slate-100 flex items-start gap-2 text-[11px] text-slate-500 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Giữ chỗ máy bay & khách sạn đồng bộ qua hệ thống Booking & Catalog.
              </span>
            </div>
          </aside>
        </div>
      )}
    </DetailPageShell>
  );
}
