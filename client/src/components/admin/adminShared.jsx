import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  Inbox,
} from "lucide-react";
import { Pagination, usePagination } from "../layout/Pagination";

export { Pagination, usePagination };

export const STATUS_TONES = {
  emerald: "bg-bamboo-50 text-bamboo-800 ring-bamboo-700/20",
  amber: "bg-terracotta-50 text-terracotta-700 ring-terracotta-600/20",
  rose: "bg-terracotta-100 text-terracotta-800 ring-terracotta-700/30",
  slate: "bg-slate-100 text-slate-600 ring-slate-500/20",
};

export const STATUS_META = {
  CONFIRMED: { label: "Đã xác nhận", tone: "emerald", icon: CheckCircle2 },
  SUCCESS: { label: "Thành công", tone: "emerald", icon: CheckCircle2 },
  PENDING_PAYMENT: { label: "Chờ thanh toán", tone: "amber", icon: Clock },
  INITIATED: { label: "Đang xử lý", tone: "amber", icon: Clock },
  CANCELLED: { label: "Đã hủy", tone: "slate", icon: XCircle },
  EXPIRED: { label: "Hết hạn", tone: "slate", icon: XCircle },
  FAILED: { label: "Thất bại", tone: "rose", icon: XCircle },
};

export function formatPrice(amount) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(amount || 0);
}

/** Chuẩn hóa chuỗi số nguyên khi người dùng gõ: cho phép xóa rỗng và bỏ số 0 đứng đầu vô nghĩa. */
export function sanitizeIntegerText(raw) {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.replace(/^0+(?=\d)/, "");
}

/** Chuyển giá trị số khởi tạo thành chuỗi hiển thị ổn định trong ô nhập. */
export function toEditableIntString(val, fallback = "") {
  if (val === "" || val === null || val === undefined) return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? String(Math.max(0, Math.trunc(n))) : fallback;
}

/** Tách chuỗi phân tách bằng dấu phẩy hoặc xuống dòng thành mảng sạch khi lưu. */
export function parseCommaList(text, { dedupe = false } = {}) {
  const items = String(text ?? "")
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
  return dedupe ? Array.from(new Set(items)) : items;
}

/** Tách chuỗi nhiều dòng thành mảng sạch (mỗi dòng một mục) khi lưu. */
export function parseNewlineList(text) {
  return String(text ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

export function statusLabel(status) {
  return STATUS_META[status]?.label || status;
}

export function StatusBadge({ status }) {
  const meta = STATUS_META[status] || {
    label: status || "Không rõ",
    tone: "slate",
    icon: XCircle,
  };
  const Icon = meta.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ring-1 ring-inset whitespace-nowrap ${STATUS_TONES[meta.tone]}`}
    >
      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, hint }) {
  return (
    <div className="flex flex-col items-center text-center py-14 px-6">
      <div className="w-12 h-12 rounded-full bg-cream flex items-center justify-center mb-4">
        <Icon className="w-5 h-5 text-slate-400" />
      </div>
      <p className="font-display text-xl text-slate-900">{title}</p>
      {hint && <p className="text-sm text-slate-500 mt-1 max-w-sm">{hint}</p>}
    </div>
  );
}

export function TableToolbar({
  search,
  onSearch,
  placeholder,
  status,
  onStatus,
  options,
}) {
  return (
    <div className="flex flex-col sm:flex-row gap-2">
      <label className="relative block">
        <span className="sr-only">Tìm kiếm</span>
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={placeholder}
          className="w-full sm:w-72 pl-9 pr-3 py-2 rounded-full border border-slate-300 bg-white text-sm text-slate-800 focus:outline-none focus:border-bamboo-700 focus:ring-1 focus:ring-bamboo-700"
        />
      </label>
      {options.length > 1 && (
        <select
          aria-label="Lọc theo trạng thái"
          value={status}
          onChange={(e) => onStatus(e.target.value)}
          className="pl-4 pr-9 py-2 rounded-full border border-slate-300 bg-white text-sm text-slate-700 focus:outline-none focus:border-bamboo-700 focus:ring-1 focus:ring-bamboo-700 cursor-pointer"
        >
          {options.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

export function DataTable({
  title,
  subtitle,
  toolbar,
  columns,
  rows,
  rowKey,
  loading,
  empty,
  pagination,
}) {
  return (
    <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
      <div className="px-6 py-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-xl text-slate-900">{title}</h3>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
        {toolbar}
      </div>
      <div className="overflow-auto max-h-[70vh]">
        <table className="w-full text-left text-sm">
          <thead className="bg-cream text-slate-500 text-[11px] font-semibold uppercase tracking-[0.12em] sticky top-0 z-10">
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  className={`px-6 py-3 whitespace-nowrap ${c.align === "right" ? "text-right" : ""}`}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {columns.map((c) => (
                    <td key={c.key} className="px-5 py-4">
                      <div className="h-4 rounded bg-slate-100 animate-pulse motion-reduce:animate-none" />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>
                  <EmptyState title={empty.title} hint={empty.hint} />
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={rowKey(row)}
                  className="hover:bg-cream/60 transition-colors"
                >
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={`px-6 py-4 text-slate-700 ${c.align === "right" ? "text-right" : ""}`}
                    >
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {!loading && pagination && (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={pagination.setPage}
          className="px-6 py-3 border-t border-slate-200"
        />
      )}
    </div>
  );
}

export function useTableFilter(
  rows,
  {
    getSearchValues,
    filterKey = "status",
    getOptionLabel = statusLabel,
    noun,
    pageSize = 10,
  },
) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const q = search.trim().toLowerCase();
  const hasFilter = Boolean(q) || statusFilter !== "ALL";

  const filteredRows = useMemo(
    () =>
      rows.filter((row) => {
        const matchesQuery =
          !q ||
          getSearchValues(row).some((v) =>
            String(v ?? "")
              .toLowerCase()
              .includes(q),
          );
        const matchesFilter =
          statusFilter === "ALL" || row[filterKey] === statusFilter;
        return matchesQuery && matchesFilter;
      }),
    [rows, q, statusFilter, filterKey, getSearchValues],
  );

  const pagination = usePagination(filteredRows, pageSize, [q, statusFilter]);

  const options = useMemo(
    () => [
      ["ALL", "Tất cả"],
      ...[...new Set(rows.map((r) => r[filterKey]).filter(Boolean))].map((v) => [
        v,
        getOptionLabel(v),
      ]),
    ],
    [rows, filterKey, getOptionLabel],
  );

  const subtitle =
    filteredRows.length === rows.length
      ? `${rows.length} ${noun}`
      : `${filteredRows.length} / ${rows.length} ${noun}`;

  const empty = {
    title: hasFilter ? "Không tìm thấy kết quả phù hợp" : "Chưa có dữ liệu",
    hint: hasFilter
      ? "Thử đổi từ khóa hoặc bỏ bộ lọc trạng thái."
      : "Dữ liệu sẽ xuất hiện ở đây khi hệ thống ghi nhận.",
  };

  return {
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    filteredRows,
    pagedRows: pagination.pagedItems,
    pagination,
    options,
    subtitle,
    empty,
  };
}

export function ConfirmDialog({ state, onClose }) {
  useEffect(() => {
    if (!state) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state, onClose]);

  if (!state) return null;
  return (
    <div
      className="fixed inset-0 z-[60] bg-brand-ink/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-desc"
        className="rise-in bg-cream rounded-3xl shadow-2xl w-full max-w-md p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="confirm-title" className="font-display text-2xl text-slate-900">
          {state.title}
        </h3>
        <p id="confirm-desc" className="text-sm text-slate-600 mt-2">
          {state.message}
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="px-4 py-2.5 rounded-full text-slate-700 hover:text-slate-900 text-sm font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-700"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={() => {
              const run = state.onConfirm;
              onClose();
              run();
            }}
            className={`px-5 py-2.5 rounded-full text-cream text-sm font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
              state.danger
                ? "bg-terracotta-600 hover:bg-terracotta-700 focus-visible:ring-terracotta-500"
                : "bg-bamboo-800 hover:bg-bamboo-900 focus-visible:ring-bamboo-700"
            }`}
          >
            {state.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Shared modal lifecycle guard: locks body scroll, handles Escape key,
 * and asks confirmation when closing with unsaved edits.
 */
export function useUnsavedModalGuard({
  isOpen,
  initialValue,
  currentValue,
  hasBlockingOverlay,
  askConfirm,
  onClose,
  confirmMessage = "Các thay đổi chưa lưu sẽ bị mất.",
}) {
  const snapshotRef = useRef("");
  const closeGuardRef = useRef(() => {});

  useEffect(() => {
    if (!isOpen || !initialValue) return undefined;
    snapshotRef.current = JSON.stringify(initialValue);
    return undefined;
  }, [isOpen, initialValue]);

  const requestClose = () => {
    if (hasBlockingOverlay) return;
    if (JSON.stringify(currentValue) === snapshotRef.current) {
      onClose();
      return;
    }
    askConfirm({
      title: "Đóng mà không lưu?",
      message: confirmMessage,
      confirmLabel: "Đóng và bỏ thay đổi",
      danger: true,
      onConfirm: onClose,
    });
  };
  closeGuardRef.current = requestClose;

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") closeGuardRef.current();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  return requestClose;
}

/**
 * Wrapper fetch cho phân hệ Admin: tự động gắn Authorization Bearer Token từ localStorage.
 */
export function adminFetch(url, options = {}) {
  let token = "";
  try {
    token = localStorage.getItem("bambootravel_token") || "";
  } catch {
    token = "";
  }

  const headers = { ...(options.headers || {}) };
  if (token && !headers.Authorization && !headers.authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  return fetch(url, {
    ...options,
    headers,
  });
}

