import React from 'react';
import { Users, Compass, Award, ShieldCheck } from 'lucide-react';

export default function Stats({ stats }) {
  const items = [
    {
      icon: Users,
      value: stats?.totalBookings ? `${stats.totalBookings.toLocaleString('vi-VN')}+` : '1,500+',
      label: 'Du khách tin chọn',
      color: 'text-teal-600',
      bgColor: 'bg-teal-50'
    },
    {
      icon: Compass,
      value: stats?.totalDestinations ? `${stats.totalDestinations}+` : '50+',
      label: 'Điểm đến độc đáo',
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50'
    },
    {
      icon: Award,
      value: stats?.satisfactionRate ? `${stats.satisfactionRate}%` : '99%',
      label: 'Khách hàng hài lòng',
      color: 'text-amber-600',
      bgColor: 'bg-amber-50'
    },
    {
      icon: ShieldCheck,
      value: '24/7',
      label: 'Bảo hiểm & Hỗ trợ',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50'
    }
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 sm:-mt-8 mb-16 relative z-10">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 bg-white p-6 sm:p-8 rounded-3xl shadow-lg shadow-slate-100 border border-slate-100">
        {items.map((item, index) => {
          const Icon = item.icon;
          return (
            <div key={index} className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl ${item.bgColor} flex items-center justify-center shrink-0`}>
                <Icon className={`w-6 h-6 ${item.color}`} />
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">{item.value}</p>
                <p className="text-xs sm:text-sm font-medium text-slate-500">{item.label}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

