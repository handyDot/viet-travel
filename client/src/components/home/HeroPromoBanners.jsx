import React from 'react';

export default function HeroPromoBanners({ onSelectTour }) {
  const promoTour1 = {
    id: 101,
    title: "Hà Nội - Ahmedabad: Hành trình huyền bí & Di sản thế giới",
    location: "Ấn Độ",
    category: "Châu Á",
    price: 22990000,
    originalPrice: 26990000,
    duration: "5 ngày 4 đêm",
    rating: 4.9,
    reviewsCount: 86,
    availableSeats: 6,
    image: "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=800&q=80",
    description: "Khám phá cung đường vàng Ấn Độ với đền đài nguy nga, thành phố di sản thế giới Ahmedabad và trải nghiệm văn hoá độc đáo.",
    highlights: ["Vé máy bay khứ hồi thẳng", "Khách sạn 4-5 sao", "Tham quan di sản UNESCO", "Bảo hiểm 1 tỷ đồng"]
  };

  const promoTour2 = {
    id: 102,
    title: "Mùa Đông Cổ Tích Nước Nga: Matxcơva - Saint Petersburg",
    location: "Nga",
    category: "Châu Âu",
    price: 68990000,
    originalPrice: 75000000,
    duration: "8 ngày 7 đêm",
    rating: 5.0,
    reviewsCount: 112,
    availableSeats: 4,
    image: "https://images.unsplash.com/photo-1513622470522-26c3c8a854bc?auto=format&fit=crop&w=800&q=80",
    description: "Hành trình cổ tích tuyết trắng qua Quảng Trường Đỏ, Điện Kremlin và Cung điện Mùa Đông Hermitage lộng lẫy.",
    highlights: ["Miễn visa du lịch", "Thưởng thức vũ kịch Ba-lê", "Khách sạn trung tâm 5 sao", "Trải nghiệm tàu cao tốc Sapsan"]
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4" data-purpose="hero-promotions">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
        {/* Banner 1: Ahmedabad Ấn Độ */}
        <div
          onClick={() => onSelectTour && onSelectTour(promoTour1)}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-700 via-amber-600 to-yellow-600 text-white shadow-md group cursor-pointer min-h-[200px] sm:min-h-[220px] flex flex-col justify-between p-6 transition-all hover:shadow-xl"
        >
          <div className="absolute -right-10 -bottom-10 opacity-20 pointer-events-none transform group-hover:scale-105 transition-transform duration-500">
            <i className="fa-solid fa-plane text-[180px]"></i>
          </div>
          <div className="relative z-10">
            <div className="inline-flex items-center gap-1.5 bg-yellow-400/90 text-amber-950 font-bold px-3 py-1 rounded-full text-xs uppercase tracking-wider mb-3">
              <i className="fa-solid fa-plane-departure text-xs"></i> Khám phá cung đường vàng
            </div>
            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight drop-shadow-sm leading-tight">
              Hà Nội - Ahmedabad
            </h2>
            <p className="text-xs sm:text-sm text-yellow-100 font-medium mt-1">Hành trình huyền bí & di sản thế giới</p>
          </div>
          <div className="relative z-10 flex items-end justify-between mt-4">
            <div>
              <div className="text-[11px] text-amber-200 uppercase font-semibold">Giá trọn gói chỉ từ</div>
              <div className="text-2xl sm:text-3xl font-extrabold text-yellow-300">
                22.99 <span className="text-base font-bold text-white">triệu</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-4 py-2 rounded-full shadow-md flex items-center gap-1.5 group-hover:px-5 transition-all">
                Đặt ngay <i className="fa-solid fa-arrow-right text-[10px]"></i>
              </span>
            </div>
          </div>
          <div className="absolute top-3 right-4 text-[11px] text-yellow-200/90 font-medium flex items-center gap-1">
            <i className="fa-solid fa-phone-volume text-xs"></i> 1800 646 888
          </div>
        </div>

        {/* Banner 2: Mùa đông nước Nga */}
        <div
          onClick={() => onSelectTour && onSelectTour(promoTour2)}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-sky-800 via-blue-700 to-cyan-700 text-white shadow-md group cursor-pointer min-h-[200px] sm:min-h-[220px] flex flex-col justify-between p-6 transition-all hover:shadow-xl"
        >
          <div className="absolute -right-8 -bottom-10 opacity-20 pointer-events-none transform group-hover:scale-105 transition-transform duration-500">
            <i className="fa-solid fa-snowflake text-[180px]"></i>
          </div>
          <div className="relative z-10">
            <div className="inline-flex items-center gap-1.5 bg-cyan-400 text-slate-900 font-bold px-3 py-1 rounded-full text-xs uppercase tracking-wider mb-3">
              <i className="fa-solid fa-passport text-xs"></i> Miễn Visa Đến 30 Ngày
            </div>
            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight drop-shadow-sm leading-tight">
              Mùa Đông Cổ Tích Nước Nga
            </h2>
            <p className="text-xs sm:text-sm text-cyan-100 font-medium mt-1">Matxcơva - Saint Petersburg lộng lẫy</p>
          </div>
          <div className="relative z-10 flex items-end justify-between mt-4">
            <div>
              <div className="text-[11px] text-cyan-200 uppercase font-semibold">Chỉ từ</div>
              <div className="text-2xl sm:text-3xl font-extrabold text-cyan-300">
                68.99 <span className="text-base font-bold text-white">triệu</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-bold px-4 py-2 rounded-full shadow-md flex items-center gap-1.5 group-hover:px-5 transition-all">
                Nhận quà tặng <i className="fa-solid fa-gift text-[11px]"></i>
              </span>
            </div>
          </div>
          <div className="absolute top-3 right-4 text-[11px] text-cyan-200/90 font-medium flex items-center gap-1">
            <i className="fa-solid fa-phone-volume text-xs"></i> 1800 646 888
          </div>
        </div>
      </div>
    </section>
  );
}

