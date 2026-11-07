import React, { useState } from 'react';

export default function AllInclusiveToursSection({ onSelectTour, serverTours = [] }) {
  const [activeTab, setActiveTab] = useState('Tất cả');

  const defaultTours = [
    {
      id: 201,
      title: '"Đông Bắc - Hà Giang - Cao Bằng - Bắc Kạn" - Nho Quế - Thác Bản Giốc',
      location: 'Cần Thơ',
      region: 'Miền Bắc',
      duration: '6N5Đ',
      price: 11990000,
      originalPrice: 13500000,
      availableSeats: 8,
      image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800',
      tag: 'Tiết kiệm',
      dates: ['10/11', '08/12', '19/01', 'MỞ MÙA XUÂN'],
      description: 'Hành trình chinh phục cung đường đèo Mã Pí Lèng, đi thuyền ngọc bích trên sông Nho Quế và chiêm ngưỡng thác Bản Giốc hùng vĩ.'
    },
    {
      id: 202,
      title: 'Côn Đảo: Côn Đảo Oai Hùng - Đầm Trầu - Bãi Nhát Mũi Cá Mập',
      location: 'TP. Hồ Chí Minh',
      region: 'Miền Đông Nam Bộ',
      duration: '3N2Đ',
      price: 8190000,
      originalPrice: 9500000,
      availableSeats: 5,
      image: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800',
      tag: 'Tiết kiệm',
      esg: 'ESG: 72 | LEI: 64',
      dates: ['11/11', '15/11', '18/11', '22/11'],
      description: 'Khám phá thiên đường biển hoang sơ, viếng mộ anh hùng Võ Thị Sáu và tắm biển Bãi Nhát tuyệt đẹp.'
    },
    {
      id: 203,
      title: 'Ai Cập: Cairo - Ốc Đảo Bahariya - Luxor - Hurghada - Sông Nile',
      location: 'Hà Nội',
      region: 'Châu Phi',
      duration: '9N8Đ',
      price: 63900000,
      originalPrice: 69000000,
      availableSeats: 4,
      image: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=800',
      tag: 'Tiết kiệm',
      esg: 'ESG: 85 | LEI: 86',
      dates: ['13/11', '28/11', '25/12', '11/01'],
      description: 'Chiêm ngưỡng Kim Tự Tháp Giza vĩ đại, du thuyền trên dòng sông Nile huyền thoại và thám hiểm sa mạc trắng.'
    },
    {
      id: 204,
      title: 'Canada: Vancouver - Victoria - Whistler - White Rock',
      location: 'TP. Hồ Chí Minh',
      region: 'Châu Mỹ',
      duration: '7N6Đ',
      price: 79900000,
      originalPrice: 85000000,
      availableSeats: 6,
      image: 'https://images.unsplash.com/photo-1519832979-6fa011b87665?w=800',
      tag: 'Giá tốt',
      esg: 'ESG: 80 | LEI: 78',
      dates: ['14/11', '19/12', '04/02', '07/02'],
      description: 'Thưởng ngoạn lá phong đỏ rực mùa thu, thành phố cảng Vancouver thơ mộng và làng trượt tuyết Whistler đẳng cấp.'
    }
  ];

  const categories = [
    'Tất cả',
    'Miền Bắc',
    'Miền Trung',
    'Miền Đông Nam Bộ',
    'Miền Tây Nam Bộ',
    'Châu Á',
    'Châu Âu',
    'Châu Mỹ',
    'Châu Úc',
    'Châu Phi'
  ];

  const formatPrice = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const filteredTours = defaultTours.filter(t => {
    if (activeTab === 'Tất cả') return true;
    return t.region === activeTab;
  });

  return (
    <section id="tours" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-purpose="packaged-tours">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Tour trọn gói VietVoyage
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Trải nghiệm du lịch chuyên nghiệp, đa dạng các loại tour trong nước và nước ngoài
          </p>
        </div>
        <a
          href="#tours"
          className="inline-flex items-center gap-2 text-brand-blue hover:text-brand-darkBlue font-bold text-sm bg-blue-50 px-4 py-2 rounded-full border border-blue-200 hover:border-blue-300 transition"
        >
          <span>Xem thêm</span>
          <i className="fa-solid fa-arrow-right text-xs"></i>
        </a>
      </div>

      {/* Category Tabs Filter */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-6 border-b border-slate-200">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveTab(cat)}
            className={`px-4 py-1.5 rounded-full text-xs transition whitespace-nowrap ${
              activeTab === cat
                ? 'font-bold bg-slate-900 text-white shadow-xs'
                : 'font-semibold bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Tours Grid (4 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {(filteredTours.length > 0 ? filteredTours : defaultTours).map((tour) => (
          <article
            key={tour.id}
            className="bg-white rounded-2xl overflow-hidden border border-slate-200/80 shadow-sm card-hover-shadow flex flex-col justify-between"
          >
            <div>
              <div className="relative h-48 overflow-hidden bg-slate-100">
                <img
                  alt={tour.title}
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                  src={tour.image}
                  loading="lazy"
                />
                <span className={`absolute top-3 left-3 text-white text-[11px] font-bold px-2.5 py-1 rounded-md shadow-xs ${
                  tour.tag === 'Giá tốt' ? 'bg-amber-500' : 'bg-brand-blue'
                }`}>
                  {tour.tag || 'Tiết kiệm'}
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
                      <i className="fa-solid fa-location-dot text-brand-red"></i> {tour.location}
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

                  {/* Departure Dates Badges */}
                  <div className="flex flex-wrap gap-1 mb-3">
                    {tour.dates?.map((d, i) => (
                      <span
                        key={i}
                        className={`text-[10px] px-1.5 py-0.5 rounded border ${
                          d.includes('MÙA')
                            ? 'bg-blue-50 text-brand-blue font-bold border-blue-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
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
                <span className="text-[10px] text-slate-400 block font-medium">Giá từ:</span>
                <span className="text-base font-extrabold text-brand-blue">
                  {formatPrice(tour.price)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onSelectTour && onSelectTour(tour)}
                className="bg-brand-blue hover:bg-brand-darkBlue text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition"
              >
                Đặt ngay
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Keyword Tags Section */}
      <div className="mt-8 pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2 text-xs">
        <span className="font-bold text-slate-500 uppercase tracking-wider text-[11px]">Tìm kiếm nổi bật:</span>
        {['HÀ GIANG', 'ĐÀ NẴNG', 'TÂY NINH', 'PHÚ QUỐC', 'THÁI LAN', 'PHÁP', 'MỸ', 'NEW ZEALAND', 'AI CẬP'].map((kw) => (
          <a
            key={kw}
            href="#tours"
            className="px-3 py-1 rounded-full bg-blue-100/70 text-brand-blue hover:bg-blue-200 transition font-medium"
          >
            {kw}
          </a>
        ))}
      </div>
    </section>
  );
}

