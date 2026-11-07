import React from 'react';
import { Compass, Mail, Phone, MapPin, Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer id="contact" className="bg-slate-900 text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
          {/* Col 1: Brand */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-teal-500 flex items-center justify-center text-white shadow-lg shadow-teal-500/20">
                <Compass className="w-6 h-6" />
              </div>
              <span className="text-xl font-black text-white">Việt Nam Travel</span>
            </div>
            <p className="text-slate-400 text-sm leading-relaxed mb-6">
              Nền tảng công nghệ du lịch hàng đầu Việt Nam, kết nối hàng triệu du khách đến với các kỳ quan thiên nhiên và trải nghiệm văn hoá độc đáo.
            </p>
            <div className="text-xs text-slate-500 space-y-1">
              <p>Mã dự án: Phát triển phần mềm hướng dịch vụ (SOA)</p>
              <p>Công nghệ: Express.js + React.js + Tailwind CSS</p>
            </div>
          </div>

          {/* Col 2: Quick Links */}
          <div>
            <h4 className="text-white font-bold text-base mb-4 tracking-wide">Điểm Đến Hấp Dẫn</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li><a href="#tours" className="hover:text-teal-400 transition-colors">Vịnh Hạ Long - Cát Bà</a></li>
              <li><a href="#tours" className="hover:text-teal-400 transition-colors">Đà Nẵng - Hội An - Cầu Vàng</a></li>
              <li><a href="#tours" className="hover:text-teal-400 transition-colors">Sa Pa - Fansipan mây ngàn</a></li>
              <li><a href="#tours" className="hover:text-teal-400 transition-colors">Đảo Ngọc Phú Quốc</a></li>
              <li><a href="#tours" className="hover:text-teal-400 transition-colors">Cao nguyên đá Hà Giang</a></li>
            </ul>
          </div>

          {/* Col 3: Policy & Support */}
          <div>
            <h4 className="text-white font-bold text-base mb-4 tracking-wide">Chính Sách & Hỗ Trợ</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li><a href="#" className="hover:text-teal-400 transition-colors">Điều khoản dịch vụ</a></li>
              <li><a href="#" className="hover:text-teal-400 transition-colors">Chính sách bảo mật</a></li>
              <li><a href="#" className="hover:text-teal-400 transition-colors">Chính sách hoàn huỷ tour</a></li>
              <li><a href="#" className="hover:text-teal-400 transition-colors">Bảo hiểm du lịch 24/7</a></li>
              <li><a href="#" className="hover:text-teal-400 transition-colors">Câu hỏi thường gặp (FAQ)</a></li>
            </ul>
          </div>

          {/* Col 4: Contact */}
          <div>
            <h4 className="text-white font-bold text-base mb-4 tracking-wide">Thông Tin Liên Hệ</h4>
            <ul className="space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-teal-400 shrink-0 mt-0.5" />
                <span>Trụ sở chính: Tầng 6, Toà nhà Công nghệ, Hà Nội</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-teal-400 shrink-0" />
                <span>Tổng đài miễn phí: 1900 6868</span>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-teal-400 shrink-0" />
                <span>hotro@dulichvietnam.vn</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© 2026 Việt Nam Travel. All rights reserved.</p>
          <p className="flex items-center gap-1">
            Thiết kế & phát triển với <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 inline" /> sử dụng Express.js + React.js + Tailwind CSS
          </p>
        </div>
      </div>
    </footer>
  );
}

