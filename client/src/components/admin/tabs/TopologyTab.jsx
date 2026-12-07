import React from "react";
import { Database } from "lucide-react";
import { EmptyState } from "../adminShared";

export default function TopologyTab({ topology, initialLoading }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {initialLoading && !topology
        ? [0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-44 rounded-2xl bg-slate-100 animate-pulse motion-reduce:animate-none"
            />
          ))
        : (topology?.services || []).map((svc) => (
            <div
              key={svc.id}
              className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900 truncate">
                    {svc.name}
                  </h3>
                  <p className="text-xs text-slate-500 font-mono mt-0.5 truncate">
                    {svc.id}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Hoạt động
                </span>
              </div>
              <dl className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-slate-500">Cổng</dt>
                <dd className="font-mono text-slate-800">{svc.port}</dd>
                <dt className="text-slate-500">Cơ sở dữ liệu</dt>
                <dd className="text-slate-800">{svc.db}</dd>
                <dt className="text-slate-500">Địa chỉ</dt>
                <dd className="font-mono text-xs text-slate-600 break-all">
                  {svc.targetUrl}
                </dd>
              </dl>
            </div>
          ))}
      {!initialLoading && !topology?.services?.length && (
        <div className="md:col-span-2 xl:col-span-3 bg-white rounded-2xl border border-slate-200">
          <EmptyState
            icon={Database}
            title="Chưa lấy được danh sách dịch vụ"
            hint="Vui lòng kiểm tra kết nối máy chủ rồi bấm Làm mới."
          />
        </div>
      )}
    </div>
  );
}
