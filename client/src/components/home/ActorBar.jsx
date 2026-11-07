import React from 'react';
import { User, Store, ShieldCheck, Terminal, FileCode2, ExternalLink } from 'lucide-react';

export default function ActorBar({ activeActor, onSelectActor, eventCount = 0 }) {
  const actors = [
    {
      id: 'consumer',
      name: 'Khách hàng (Consumer)',
      icon: User,
      badge: 'Đặt tour & Sinh lịch trình',
      color: 'bg-teal-600 text-white'
    },
    {
      id: 'provider',
      name: 'Nhà cung cấp (Provider)',
      icon: Store,
      badge: 'Đăng tải Khách sạn / Nhà hàng',
      color: 'bg-indigo-600 text-white'
    },
    {
      id: 'admin',
      name: 'Quản trị viên (Admin)',
      icon: ShieldCheck,
      badge: 'Users, Orders & RBAC',
      color: 'bg-rose-600 text-white'
    },
    {
      id: 'soa_monitor',
      name: 'Giám sát SOA & Event Bus',
      icon: Terminal,
      badge: `Redis Pub/Sub (${eventCount} events)`,
      color: 'bg-amber-600 text-white'
    }
  ];

  return (
    <div className="bg-slate-900 border-b border-slate-800 text-white py-2.5 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Title */}
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Hệ Thống 5 Microservices (SOA)
          </span>
          <span className="text-xs text-slate-500 font-mono hidden sm:inline">| Phân quyền theo 3 nhóm tác nhân</span>
        </div>

        {/* Actor Selector Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          {actors.map((actor) => {
            const Icon = actor.icon;
            const isActive = activeActor === actor.id;
            return (
              <button
                key={actor.id}
                onClick={() => onSelectActor(actor.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  isActive
                    ? actor.color + ' shadow-md scale-105'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{actor.name}</span>
              </button>
            );
          })}

          {/* Swagger link */}
          <a
            href="http://localhost:5000/api-docs"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-800/60 transition-all ml-1 whitespace-nowrap"
            title="Mở Swagger / OpenAPI UI"
          >
            <FileCode2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>OpenAPI Contract</span>
            <ExternalLink className="w-3 h-3 text-emerald-400" />
          </a>
        </div>
      </div>
    </div>
  );
}

