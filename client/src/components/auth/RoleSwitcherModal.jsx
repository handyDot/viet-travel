import React from 'react';
import { Check, Shield, User, UserCog, Users, X } from 'lucide-react';

export default function RoleSwitcherModal({ isOpen, onClose, currentRole, onSelectRole }) {
  if (!isOpen) return null;

  const roles = [
    {
      id: 'GUEST',
      title: 'Chưa Đăng Nhập (Khách vãng lai)',
      account: 'Chế độ công khai (Khách vãng lai)',
      badge: 'Khách vãng lai & Tra cứu tour',
      Icon: Users,
      color: 'border-slate-400 bg-slate-50/70 text-slate-700',
      btnColor: 'bg-slate-700 hover:bg-slate-800 text-white',
      features: [
        'Tra cứu danh mục tour du lịch, khách sạn & địa điểm nổi bật',
        'Sử dụng AI gợi ý kế hoạch khám phá du lịch cơ bản',
        'Xem chi tiết thông tin, chính sách & giá dịch vụ',
        'Cần đăng nhập tài khoản Khách Hàng để tạo đơn đặt chỗ và thanh toán'
      ]
    },
    {
      id: 'CONSUMER',
      title: 'Khách Hàng (Customer)',
      account: 'Nguyễn Văn An (khachhang@gmail.com)',
      badge: 'Giao diện đặt tour & khách hàng',
      Icon: User,
      color: 'border-brand-blue bg-blue-50/40 text-brand-blue',
      btnColor: 'bg-brand-blue hover:bg-brand-darkBlue text-white',
      features: [
        'Tra cứu đầy đủ danh mục tour & khách sạn VietVoyage',
        'Sử dụng AI Trợ lý du lịch sinh lịch trình tự động (Itinerary Service)',
        'Tạo đơn đặt vé & phòng nghỉ trực tuyến (Booking Service)',
        'Thanh toán trực tuyến an toàn quét mã VietQR Napas (Payment Service)',
        'Quản lý hồ sơ cá nhân và theo dõi trạng thái các đơn hàng'
      ]
    },
    {
      id: 'ADMIN',
      title: 'Quản Trị Viên (Admin & System Architect)',
      account: 'Trần Quản Trị (admin@dulich.vn)',
      badge: 'Trung tâm quản trị SOA & Microservices',
      Icon: Shield,
      color: 'border-rose-500 bg-rose-50/40 text-rose-700',
      btnColor: 'bg-rose-600 hover:bg-rose-700 text-white',
      features: [
        'Giám sát sức khỏe vận hành 5 Microservices lõi & CSDL riêng biệt',
        'Theo dõi trực tiếp dòng sự kiện Redis Pub/Sub (Event Bus Log Stream)',
        'Quản lý Đơn hàng (Orders) và Giao dịch tài chính (Transactions)',
        'Quản trị Người dùng & Phân quyền hệ thống (Identity DB)',
        'Truy cập tài liệu OpenAPI / Swagger UI Contract'
      ]
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="bg-slate-900 px-6 py-5 text-white flex items-center justify-between border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <UserCog className="w-5 h-5 text-brand-yellow" />
              <h3 className="text-lg font-black tracking-tight">Chuyển Đổi Vai Trò Người Dùng (RBAC)</h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Hệ thống sẽ chuyển sang giao diện chuyên biệt tương ứng với phân quyền của vai trò được chọn
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition-colors text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Roles List */}
        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {roles.map((r) => {
            const isCurrent = currentRole === r.id;
            const RoleIcon = r.Icon;
            return (
              <div
                key={r.id}
                className={`p-5 rounded-2xl border-2 transition-all ${
                  isCurrent ? `${r.color} shadow-md` : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                      isCurrent ? 'bg-white shadow-xs' : 'bg-slate-100 text-slate-600'
                    }`}>
                      <RoleIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-extrabold text-slate-900 text-base">{r.title}</h4>
                        {isCurrent && (
                          <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                            Đang hoạt động
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-mono font-medium text-slate-500 mt-0.5">{r.account}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      onSelectRole(r.id);
                      onClose();
                    }}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
                      isCurrent
                        ? 'bg-slate-900 text-white hover:bg-slate-800'
                        : `${r.btnColor}`
                    }`}
                  >
                    {isCurrent ? 'Đang chọn' : 'Đăng nhập vai trò này'}
                  </button>
                </div>

                <div className="pt-3 border-t border-slate-200/60">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                    Đặc quyền & Chức năng trong phân hệ:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-600">
                    {r.features.map((f, idx) => (
                      <div key={idx} className="flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs text-slate-500">
          <span>Khảo sát kiến trúc: Mô hình phân quyền đa cấp bậc Role-Based Access Control (RBAC).</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 font-bold text-slate-700 rounded-xl transition"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

