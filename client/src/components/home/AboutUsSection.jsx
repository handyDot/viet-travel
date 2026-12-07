import React from "react";
import { Compass, HeartHandshake, ShieldCheck } from "lucide-react";

const STATS = [
  { value: "30+", label: "Năm kinh nghiệm" },
  { value: "10M+", label: "Lượt khách đã phục vụ" },
  { value: "40+", label: "Chi nhánh & văn phòng" },
];

const PILLARS = [
  {
    Icon: Compass,
    title: "Hành trình thiết kế riêng",
    text: "Lịch trình được khảo sát thực địa, nhịp đi vừa phải để kịp ngắm, kịp nếm, kịp nghỉ.",
  },
  {
    Icon: ShieldCheck,
    title: "An tâm từ lúc đặt chỗ",
    text: "Giá minh bạch, thanh toán an toàn, hỗ trợ đổi lịch và hotline trực mỗi ngày.",
  },
  {
    Icon: HeartHandshake,
    title: "Du lịch có trách nhiệm",
    text: "Ưu tiên đối tác địa phương, tôn trọng văn hoá và môi trường nơi mình đặt chân tới.",
  },
];

export default function AboutUsSection() {
  return (
    <section id="about" className="border-t border-slate-200" data-purpose="about-vietravel">
      <div className="container-page grid gap-14 py-20 lg:grid-cols-12 lg:gap-16 lg:py-28">
        <div className="lg:col-span-5">
          <p className="mb-3 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-eyebrow text-terracotta-600">
            <span className="font-display text-sm normal-case tracking-normal">04</span>
            <span className="h-px w-8 bg-slate-300" />
            Về chúng tôi
          </p>
          <h2 className="font-display text-4xl leading-[1.05] text-slate-900 lg:text-[3.25rem]">
            Nâng tầm <em className="italic text-bamboo-700">giá trị</em> cuộc sống
          </h2>
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-slate-600">
            BambooTravel kiến tạo những hành trình trọn vẹn, an toàn và giàu trải nghiệm. Chúng tôi không chỉ mang
            đến các chuyến đi, mà còn cơ hội khám phá, kết nối và lan toả những giá trị tốt đẹp cho khách hàng,
            cộng đồng và xã hội.
          </p>

          <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-slate-300 pt-8">
            {STATS.map((s) => (
              <div key={s.label}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="font-display text-4xl text-slate-900 lg:text-5xl">{s.value}</dd>
                <dd className="mt-2 text-xs leading-snug text-slate-500">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <figure className="relative row-span-2 overflow-hidden rounded-2xl bg-slate-200 sm:aspect-auto aspect-[4/5]">
              <img
                src="https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=900&q=80"
                alt="Thuyền trên vịnh Hạ Long lúc bình minh"
                className="h-full w-full object-cover"
                loading="lazy"
              />
              <figcaption className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-5 text-xs text-cream/90">
                Vịnh Hạ Long, Quảng Ninh
              </figcaption>
            </figure>
            {PILLARS.slice(0, 2).map(({ Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6">
                <Icon className="h-6 w-6 text-terracotta-600" aria-hidden="true" />
                <h3 className="mt-5 font-display text-xl text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{text}</p>
              </div>
            ))}
            <div className="rounded-2xl bg-bamboo-800 p-6 text-cream sm:col-span-2">
              <div className="flex items-start gap-5">
                <HeartHandshake className="mt-1 h-6 w-6 shrink-0 text-terracotta-300" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-xl">{PILLARS[2].title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-cream/75">{PILLARS[2].text}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
