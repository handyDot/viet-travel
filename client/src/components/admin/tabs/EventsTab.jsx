import React, { useState } from "react";
import { Radio, Clock, Pause, Play } from "lucide-react";
import { Pagination, usePagination } from "../adminShared";

export default function EventsTab({ events }) {
  const [pausedEvents, setPausedEvents] = useState(null);
  const shownEvents = pausedEvents ?? events;
  const pagination = usePagination(shownEvents, 5);

  return (
    <div className="bg-slate-900 rounded-2xl shadow-lg border border-slate-800 text-white overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-slate-800">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Radio
              className={`w-4 h-4 ${pausedEvents ? "text-slate-500" : "text-emerald-400"}`}
            />
            <span>
              {pausedEvents ? "Đã tạm dừng" : "Đang theo dõi trực tiếp"}
            </span>
          </div>
          <p className="text-xs text-slate-400 font-mono mt-1 truncate">
            travel.booking.events, travel.payment.events
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-400">
            {pausedEvents && events.length > pausedEvents.length
              ? `${events.length - pausedEvents.length} sự kiện mới đang chờ`
              : `${shownEvents.length} sự kiện`}
          </span>
          <button
            type="button"
            onClick={() => setPausedEvents(pausedEvents ? null : events)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
          >
            {pausedEvents ? (
              <Play className="w-3.5 h-3.5" />
            ) : (
              <Pause className="w-3.5 h-3.5" />
            )}
            <span>{pausedEvents ? "Tiếp tục" : "Tạm dừng"}</span>
          </button>
        </div>
      </div>

      <div className="p-4 space-y-3 max-h-[60vh] overflow-y-auto font-mono">
        {shownEvents.length === 0 ? (
          <div className="py-12 text-center text-slate-400 font-sans">
            <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">
              Chưa có sự kiện nào. Sự kiện sẽ hiện ở đây ngay khi dịch vụ phát
              đi.
            </p>
          </div>
        ) : (
          pagination.pagedItems.map((evt, idx) => (
            <div
              key={`${evt.timestamp || "t"}-${pagination.startIndex + idx}`}
              className="p-3.5 bg-slate-950/80 rounded-xl border border-slate-800"
            >
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                <span className="font-semibold text-amber-400">
                  {evt.event || "UNKNOWN_EVENT"}
                </span>
                <span>
                  {evt.timestamp
                    ? new Date(evt.timestamp).toLocaleTimeString("vi-VN")
                    : "Vừa xong"}
                </span>
              </div>
              <pre className="text-emerald-400 overflow-x-auto text-xs leading-relaxed">
                {JSON.stringify(evt.payload || evt.data || evt, null, 2)}
              </pre>
            </div>
          ))
        )}
      </div>

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={pagination.setPage}
        variant="dark"
        className="px-5 py-3 border-t border-slate-800"
      />
    </div>
  );
}
