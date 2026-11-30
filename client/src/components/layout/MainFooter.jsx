import React from "react";
import { Mail, MapPin, Phone, PhoneCall, ShieldCheck } from "lucide-react";
import { BrandLogo } from "./LucideIcon";

export default function MainFooter({ onNavigateAdmin }) {
  return (
    <footer
      className="bg-white border-t border-slate-200 pt-12 pb-8 text-slate-600"
      data-purpose="page-footer"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Footer Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 mb-12">
          {/* Col 1 & 2: Contact Info */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl font-black text-brand-blue">
                VietVoyage
              </span>
            </div>
            <p className="font-bold text-slate-800 text-sm">
              Công Ty Cổ Phần Du Lịch & Lữ Hành VietVoyage
            </p>
            <p className="text-xs flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-brand-red mt-0.5 shrink-0" />
              <span>190 Pasteur, Phường Xuân Hoà, Quận 3, TP.HCM</span>
            </p>
            <p className="text-xs flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-brand-blue shrink-0" />
              <a
                className="hover:underline"
                href="mailto:contact@vietvoyage.vn"
              >
                contact@vietvoyage.vn
              </a>
            </p>

            <div className="pt-2">
              <span className="text-xs font-bold text-slate-700 block mb-2">
                Theo dõi chúng tôi trên:
              </span>
              <div className="flex items-center gap-2 text-slate-500">
                <a
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-brand-blue hover:text-white flex items-center justify-center transition"
                  href="#"
                  aria-label="Facebook"
                >
                  <BrandLogo brand="facebook" className="w-3.5 h-3.5" />
                </a>
                <a
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-brand-blue hover:text-white flex items-center justify-center transition"
                  href="#"
                  aria-label="Instagram"
                >
                  <BrandLogo brand="instagram" className="w-3.5 h-3.5" />
                </a>
                <a
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-brand-blue hover:text-white flex items-center justify-center transition"
                  href="#"
                  aria-label="YouTube"
                >
                  <BrandLogo brand="youtube" className="w-3.5 h-3.5" />
                </a>
                <a
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-brand-blue hover:text-white flex items-center justify-center transition"
                  href="#"
                  aria-label="TikTok"
                >
                  <BrandLogo brand="tiktok" className="w-3.5 h-3.5" />
                </a>
                <a
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-brand-blue hover:text-white flex items-center justify-center transition"
                  href="#"
                  aria-label="Hotline"
                >
                  <Phone className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Hotline Callout */}
            <div className="inline-flex items-center gap-3 bg-red-50 border border-red-200 text-brand-red px-4 py-2.5 rounded-2xl mt-2">
              <PhoneCall className="w-5 h-5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase font-bold text-slate-500 leading-none">
                  Tổng đài miễn phí 24/7
                </div>
                <div className="text-lg font-black text-brand-red leading-tight">
                  1800 646 888
                </div>
              </div>
            </div>
          </div>

          {/* Col 3: Information Links */}
          <div>
            <h4 className="font-bold text-slate-900 text-sm uppercase tracking-wider mb-4">
              THÔNG TIN
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <a className="hover:text-brand-blue transition" href="#">
                  Về chúng tôi
                </a>
              </li>
              <li>
                <a className="hover:text-brand-blue transition" href="#">
                  Cẩm nang du lịch Việt
                </a>
              </li>
              <li>
                <a className="hover:text-brand-blue transition" href="#">
                  Tạp chí du lịch
                </a>
              </li>
              <li>
                <a className="hover:text-brand-blue transition" href="#">
                  Tin tức
                </a>
              </li>
              <li>
                <a className="hover:text-brand-blue transition" href="#">
                  Sơ đồ trang
                </a>
              </li>
              <li>
                <a className="hover:text-brand-blue transition" href="#">
                  Trợ giúp & Hỏi đáp
                </a>
              </li>
              <li>
                <a
                  className="hover:text-rose-600 transition flex items-center gap-1.5 font-medium"
                  href="/admin"
                  onClick={(e) => {
                    e.preventDefault();
                    if (onNavigateAdmin) {
                      onNavigateAdmin();
                    } else {
                      window.location.href = "/admin";
                    }
                  }}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <span>Quản trị hệ thống (Admin)</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Col 4: Terms & Policies */}
          <div>
            <h4 className="font-bold text-slate-900 text-sm uppercase tracking-wider mb-4">
              ĐIỀU KIỆN & ĐIỀU KHOẢN
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <a className="hover:text-brand-blue transition" href="#">
                  Chính sách riêng tư
                </a>
              </li>
              <li>
                <a className="hover:text-brand-blue transition" href="#">
                  Thỏa thuận sử dụng
                </a>
              </li>
              <li>
                <a className="hover:text-brand-blue transition" href="#">
                  Chính sách bảo vệ dữ liệu cá nhân
                </a>
              </li>
              <li>
                <a className="hover:text-brand-blue transition" href="#">
                  Quy chế hoạt động
                </a>
              </li>
              <li>
                <a className="hover:text-brand-blue transition" href="#">
                  Giải quyết khiếu nại
                </a>
              </li>
            </ul>
          </div>

          {/* Col 5: Certifications & Payments */}
          <div>
            <h4 className="font-bold text-slate-900 text-sm uppercase tracking-wider mb-4">
              CHỨNG NHẬN
            </h4>
            <div className="flex items-center gap-2 mb-6">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 border border-blue-200 text-brand-blue text-[10px] font-bold rounded">
                <ShieldCheck className="w-3 h-3 shrink-0" />
                <span>ĐÃ THÔNG BÁO BỘ CÔNG THƯƠNG</span>
              </span>
              <span className="inline-block px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold rounded">
                BẢN QUYỀN SỐ ĐƯỢC BẢO VỆ
              </span>
            </div>

            <h4 className="font-bold text-slate-900 text-sm uppercase tracking-wider mb-3">
              CHẤP NHẬN THANH TOÁN
            </h4>
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-10 h-6 bg-slate-100 border border-slate-200 rounded flex items-center justify-center text-[10px] font-bold text-blue-700">
                VISA
              </span>
              <span className="w-10 h-6 bg-slate-100 border border-slate-200 rounded flex items-center justify-center text-[10px] font-bold text-red-600">
                MC
              </span>
              <span className="w-10 h-6 bg-slate-100 border border-slate-200 rounded flex items-center justify-center text-[10px] font-bold text-emerald-700">
                JCB
              </span>
              <span className="w-10 h-6 bg-slate-100 border border-slate-200 rounded flex items-center justify-center text-[10px] font-bold text-blue-600">
                VNPAY
              </span>
              <span className="w-10 h-6 bg-slate-100 border border-slate-200 rounded flex items-center justify-center text-[10px] font-bold text-pink-600">
                MOMO
              </span>
              <span className="w-10 h-6 bg-slate-100 border border-slate-200 rounded flex items-center justify-center text-[10px] font-bold text-blue-500">
                ZALOPAY
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="border-t border-slate-100 pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-400 text-center md:text-left">
          <p>
            © 2026 Bản quyền thuộc về VietVoyage - Nền tảng du lịch hàng đầu
            Việt Nam. Thiết kế chuẩn giao diện VietVoyage
          </p>
          <div className="flex items-center gap-4">
            <a className="hover:underline" href="#">
              Điều khoản dịch vụ
            </a>
            <span>•</span>
            <a className="hover:underline" href="#">
              Bảo mật thông tin
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
