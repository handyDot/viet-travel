import React, { useState, useMemo } from "react";

function formatShortDate(iso) {
  if (!iso || typeof iso !== "string") return "";
  const parts = iso.split("-");
  if (parts.length === 3) return `${parts[2]}/${parts[1]}`;
  return iso;
}

export default function AllInclusiveToursSection({
  onSelectTour,
  serverTours = [],
  onViewMoreTours,
}) {
  const [activeTab, setActiveTab] = useState("Tất cả");
  const [activeKeyword, setActiveKeyword] = useState("");

  const categories = [
    "Tất cả",
    "Miền Bắc",
    "Miền Trung",
    "Miền Đông Nam Bộ",
    "Miền Tây Nam Bộ",
    "Tây Nguyên",
    "Biển Đảo",
  ];

  const sourceTours = useMemo(() => {
    const activeServer = (serverTours || []).filter(
      (t) => t.isActive !== false,
    );
    return activeServer.map((t) => ({
      ...t,
      tag: t.tier || t.tag || "Tiêu chuẩn",
      esg:
        typeof t.esg === "number"
          ? `ESG: ${t.esg} | LEI: ${t.lei || 80}`
          : t.esg,
      dates: Array.isArray(t.departureDates)
        ? t.departureDates.slice(0, 4).map(formatShortDate)
        : t.dates || [],
    }));
  }, [serverTours]);

  const formatPrice = (amount) =>
    new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount || 0);

  const filteredTours = useMemo(() => {
    return sourceTours.filter((t) => {
      const matchRegion =
        activeTab === "Tất cả" ||
        (t.region && t.region.toLowerCase() === activeTab.toLowerCase());
      const matchKw =
        !activeKeyword ||
        [t.title, t.location, t.destination, t.region]
          .filter(Boolean)
          .some((v) => v.toLowerCase().includes(activeKeyword.toLowerCase()));
      return matchRegion && matchKw;
    });
  }, [sourceTours, activeTab, activeKeyword]);

  const displayedTours = filteredTours.slice(0, 8);

  if (sourceTours.length === 0) return null;

  return (
    <section
      id="tours"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
      data-purpose="packaged-tours"
    >
      {/* Tiêu đề */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Tour du lịch Việt Nam trọn gói
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Trải nghiệm du lịch chuyên nghiệp, đa dạng hành trình khám phá vẻ
            đẹp Việt Nam từ Bắc vào Nam
          </p>
        </div>
        <button
          type="button"
          onClick={() => onViewMoreTours && onViewMoreTours()}
          className="inline-flex items-center gap-2 text-brand-blue hover:text-brand-darkBlue font-bold text-sm bg-blue-50 px-4 py-2 rounded-full border border-blue-200 hover:border-blue-300 transition cursor-pointer"
        >
          <span>Xem tất cả</span>
          <i className="fa-solid fa-arrow-right text-xs"></i>
        </button>
      </div>

      {/* Bộ lọc vùng miền Việt Nam */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-6 border-b border-slate-200">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setActiveTab(cat);
              setActiveKeyword("");
            }}
            className={`px-4 py-1.5 rounded-full text-xs transition whitespace-nowrap cursor-pointer ${
              activeTab === cat && !activeKeyword
                ? "font-bold bg-slate-900 text-white shadow-xs"
                : "font-semibold bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Lưới hiển thị Tour */}
      {displayedTours.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
          Chưa có tour nào thuộc mục lọc này trong cơ sở dữ liệu.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {displayedTours.map((tour) => (
          <article
            key={tour.id}
            className="bg-white rounded-2xl overflow-hidden border border-slate-200/80 shadow-sm card-hover-shadow flex flex-col justify-between"
          >
            <div>
              <div
                onClick={() => onSelectTour && onSelectTour(tour)}
                className="relative h-48 overflow-hidden bg-slate-100 cursor-pointer"
              >
                <img
                  alt={tour.title}
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                  src={tour.image}
                  loading="lazy"
                />
                <span
                  className={`absolute top-3 left-3 text-white text-[11px] font-bold px-2.5 py-1 rounded-md shadow-xs ${
                    tour.tag === "Giá tốt" || tour.tag === "Cao cấp"
                      ? "bg-amber-500"
                      : "bg-brand-blue"
                  }`}
                >
                  {tour.tag || "Tiết kiệm"}
                </span>

                {tour.esg && (
                  <span className="absolute top-3 right-3 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                    {tour.esg}
                  </span>
                )}

                <span className="absolute bottom-2.5 right-2.5 bg-black/60 text-white text-[11px] font-medium px-2 py-0.5 rounded backdrop-blur-xs flex items-center gap-1">
                  <i className="fa-regular fa-eye text-[10px]"></i> Xem nhanh
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500 mb-2">
                    <span className="flex items-center gap-1">
                      <i className="fa-solid fa-location-dot text-brand-red"></i>{" "}
                      {tour.departure || tour.location}
                    </span>
                    <span className="flex items-center gap-1">
                      <i className="fa-regular fa-clock"></i> {tour.duration}
                    </span>
                  </div>

                  <h3
                    onClick={() => onSelectTour && onSelectTour(tour)}
                    className="font-bold text-slate-900 text-sm line-clamp-2 hover:text-brand-blue cursor-pointer mb-2"
                  >
                    {tour.title}
                  </h3>

                  {/* Ngày khởi hành */}
                  <div className="flex flex-wrap gap-1 mb-3">
                    {tour.dates?.map((d, i) => (
                      <span
                        key={i}
                        className="text-[10px] px-1.5 py-0.5 rounded border bg-slate-100 text-slate-600 border-slate-200"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 pt-3 border-t border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">
                  Giá từ:
                </span>
                <span className="text-base font-extrabold text-brand-blue">
                  {formatPrice(tour.price)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onSelectTour && onSelectTour(tour)}
                className="bg-brand-blue hover:bg-brand-darkBlue text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition cursor-pointer"
              >
                Đặt ngay
              </button>
            </div>
          </article>
        ))}
      </div>
      )}

      {/* Từ khóa tìm kiếm nổi bật tại Việt Nam */}
      <div className="mt-8 pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2 text-xs">
        <span className="font-bold text-slate-500 uppercase tracking-wider text-[11px]">
          Điểm đến nổi bật:
        </span>
        {[
          "HÀ GIANG",
          "HẠ LONG",
          "SA PA",
          "ĐÀ NẴNG",
          "HỘI AN",
          "ĐÀ LẠT",
          "NHA TRANG",
          "PHÚ QUỐC",
          "MIỀN TÂY",
        ].map((kw) => {
          const isSelected = activeKeyword === kw;
          return (
            <button
              key={kw}
              type="button"
              onClick={() => setActiveKeyword(isSelected ? "" : kw)}
              className={`px-3 py-1 rounded-full transition font-medium cursor-pointer ${
                isSelected
                  ? "bg-brand-blue text-white"
                  : "bg-blue-100/70 text-brand-blue hover:bg-blue-200"
              }`}
            >
              {kw}
            </button>
          );
        })}
      </div>
    </section>
  );
}
