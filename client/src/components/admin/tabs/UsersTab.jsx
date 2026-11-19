import React, { useCallback } from "react";
import { DataTable, TableToolbar, useTableFilter } from "../adminShared";

const USER_COLUMNS = [
  {
    key: "name",
    header: "Họ và tên",
    render: (u) => (
      <span className="font-medium text-slate-900">{u.fullName}</span>
    ),
  },
  {
    key: "email",
    header: "Email",
    render: (u) => <span className="text-slate-600">{u.email}</span>,
  },
  {
    key: "role",
    header: "Vai trò",
    render: (u) => (
      <span
        className={`px-2.5 py-1 rounded-full font-semibold text-xs ${
          u.role === "ADMIN"
            ? "bg-rose-50 text-rose-700"
            : u.role === "PROVIDER"
              ? "bg-indigo-50 text-indigo-700"
              : "bg-teal-50 text-teal-700"
        }`}
      >
        {u.role}
      </span>
    ),
  },
  { key: "phone", header: "Số điện thoại", render: (u) => u.phone || "—" },
  {
    key: "status",
    header: "Trạng thái",
    render: (u) =>
      u.isActive === false ? (
        <span className="inline-flex items-center gap-1.5 text-slate-500">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
          Đã khóa
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 text-emerald-700">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Hoạt động
        </span>
      ),
  },
];

const identityLabel = (r) => r;

export default function UsersTab({ users, loading }) {
  const getSearchValues = useCallback(
    (u) => [u.fullName, u.email, u.phone],
    [],
  );

  const filter = useTableFilter(users, {
    getSearchValues,
    filterKey: "role",
    getOptionLabel: identityLabel,
    noun: "tài khoản",
  });

  return (
    <DataTable
      title="Tài khoản người dùng"
      subtitle={filter.subtitle}
      toolbar={
        <TableToolbar
          search={filter.search}
          onSearch={filter.setSearch}
          placeholder="Tìm tên, email, số điện thoại"
          status={filter.statusFilter}
          onStatus={filter.setStatusFilter}
          options={filter.options}
        />
      }
      columns={USER_COLUMNS}
      rows={filter.filteredRows}
      rowKey={(u) => u.id || u.email || Math.random()}
      loading={loading && users.length === 0}
      empty={filter.empty}
    />
  );
}
