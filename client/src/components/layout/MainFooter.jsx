import React from "react";
import { Mail, MapPin, PhoneCall } from "lucide-react";
import { BrandLogo } from "./LucideIcon";
import BrandMark from "./BrandMark";

const LINK_GROUPS = [
  {
    title: "Khám phá",
    links: ["Về chúng tôi", "Cẩm nang du lịch Việt", "Tạp chí du lịch", "Tin tức", "Trợ giúp & Hỏi đáp"],
  },
  {
    title: "Chính sách",
    links: [
      "Chính sách riêng tư",
      "Thoả thuận sử dụng",
      "Bảo vệ dữ liệu cá nhân",
      "Quy chế hoạt động",
      "Giải quyết khiếu nại",
    ],
  },
];

const SOCIALS = [
  { brand: "facebook", label: "Facebook" },
  { brand: "instagram", label: "Instagram" },
  { brand: "youtube", label: "YouTube" },
  { brand: "tiktok", label: "TikTok" },
];

const PAYMENTS = ["VISA", "Mastercard", "JCB", "PayOS", "MoMo", "ZaloPay"];

export default function MainFooter() {
  return (
    <footer className="grain relative bg-brand-ink text-cream/75" data-purpose="page-footer">
      <div className="container-page relative">
        {/* Tagline lớn */}
        <div className="flex flex-col gap-8 border-b border-cream/10 py-16 lg:flex-row lg:items-end lg:justify-between lg:py-20">
          <p className="max-w-3xl font-display text-4xl leading-[1.05] text-cream sm:text-5xl lg:text-6xl">
            Đi để thấy Việt Nam <em className="italic text-terracotta-300">đẹp</em> theo cách rất riêng.
          </p>
          <a
            href="tel:1800646888"
            className="group inline-flex shrink-0 items-center gap-4 self-start rounded-full border border-cream/20 py-2 pl-2 pr-6 transition-colors hover:border-cream/60 lg:self-auto"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-terracotta-600 text-white">
              <PhoneCall className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-[10px] uppercase tracking-eyebrow text-cream/50">Tổng đài miễn phí</span>
              <span className="block font-display text-xl text-cream">1800 646 888</span>
            </span>
          </a>
        </div>

        <div className="grid gap-12 py-14 md:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <BrandMark tone="light" />
            <p className="max-w-sm text-sm leading-relaxed">Công ty Cổ phần Du lịch &amp; Lữ hành BambooTravel</p>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-terracotta-300" />
                190 Pasteur, Phường Xuân Hoà, Quận 3, TP.HCM
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-terracotta-300" />
                <a className="hover:text-cream" href="mailto:contact@bambootravel.vn">
                  contact@bambootravel.vn
                </a>
              </li>
            </ul>
            <div className="flex gap-2 pt-2">
              {SOCIALS.map(({ brand, label }) => (
                <a
                  key={brand}
                  href="#"
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-cream/15 text-cream/80 transition-colors hover:border-cream hover:bg-cream hover:text-brand-ink"
                >
                  <BrandLogo brand={brand} className="h-3.5 w-3.5" />
                </a>
              ))}
            </div>
          </div>

          {LINK_GROUPS.map((group) => (
            <div key={group.title} className="lg:col-span-2">
              <h4 className="mb-5 text-[11px] font-semibold uppercase tracking-eyebrow text-cream/45">{group.title}</h4>
              <ul className="space-y-3 text-sm">
                {group.links.map((link) => (
                  <li key={link}>
                    <a href="#" className="transition-colors hover:text-cream">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="lg:col-span-3">
            <h4 className="mb-5 text-[11px] font-semibold uppercase tracking-eyebrow text-cream/45">Thanh toán</h4>
            <div className="flex flex-wrap gap-2">
              {PAYMENTS.map((p) => (
                <span
                  key={p}
                  className="rounded-md border border-cream/15 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-cream/80"
                >
                  {p}
                </span>
              ))}
            </div>
            <h4 className="mb-4 mt-8 text-[11px] font-semibold uppercase tracking-eyebrow text-cream/45">Chứng nhận</h4>
            <p className="text-sm">Đã thông báo Bộ Công Thương</p>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-cream/10 py-7 text-xs text-cream/45 md:flex-row">
          <p>© 2026 BambooTravel. Bảo lưu mọi quyền.</p>
          <div className="flex gap-5">
            <a href="#" className="hover:text-cream">
              Điều khoản dịch vụ
            </a>
            <a href="#" className="hover:text-cream">
              Bảo mật thông tin
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
