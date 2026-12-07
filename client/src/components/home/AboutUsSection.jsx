import React from 'react';

export default function AboutUsSection() {
  return (
    <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10" data-purpose="about-vietravel">
      <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-100 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Content */}
          <div className="lg:col-span-7">
            <span className="text-brand-blue font-extrabold text-sm uppercase tracking-wider block mb-1">
              VỀ CHÚNG TÔI
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-4">
              Nâng tầm giá trị cuộc sống
            </h2>
            <p className="text-slate-600 text-sm leading-relaxed mb-8">
              BambooTravel là một trong những công ty du lịch hàng đầu Việt Nam, tiên phong kiến tạo những hành trình trọn vẹn, an toàn và giàu trải nghiệm. Với phương châm "Nâng tầm giá trị cuộc sống", chúng tôi không chỉ mang đến các chuyến đi, mà còn đem lại cơ hội khám phá, kết nối và lan tỏa những giá trị tốt đẹp cho khách hàng, cộng đồng và xã hội.
            </p>

            {/* Key Metrics */}
            <div className="grid grid-cols-3 gap-4 border-t border-slate-100 pt-6">
              <div>
                <div className="text-3xl sm:text-4xl font-black text-slate-900">30+</div>
                <div className="text-xs text-slate-500 font-medium mt-1">Năm kinh nghiệm</div>
              </div>
              <div>
                <div className="text-3xl sm:text-4xl font-black text-slate-900">10M+</div>
                <div className="text-xs text-slate-500 font-medium mt-1">Lượt khách hàng</div>
              </div>
              <div>
                <div className="text-3xl sm:text-4xl font-black text-slate-900">40+</div>
                <div className="text-xs text-slate-500 font-medium mt-1">Chi nhánh & VP</div>
              </div>
            </div>
          </div>

          {/* Emblem & Brand Logo Visual */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-gradient-to-tr from-brand-blue via-sky-600 to-blue-400 p-1 flex items-center justify-center shadow-lg">
              <div className="w-full h-full bg-white rounded-full flex items-center justify-center">
                <span className="text-7xl sm:text-8xl font-black tracking-tighter text-brand-blue">
                  B
                </span>
              </div>
            </div>
            <div className="text-center mt-4">
              <span className="text-2xl font-black tracking-wider text-brand-blue block">
                BambooTravel
              </span>
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                HÀNH TRÌNH VIỆT - GIÁ TRỊ VIỆT
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

