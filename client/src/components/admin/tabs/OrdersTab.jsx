import React, { useCallback } from "react";
import {
  DataTable,
  TableToolbar,
  StatusBadge,
  formatPrice,
  useTableFilter,
} from "../adminShared";

const ORDER_COLUMNS = [
  {
    key: "id",
    header: "Mã đơn",
    render: (o) => (
      <span className="font-mono font-semibold text-slate-900">
        {o.id || o.orderCode || o.order_code}
      </span>
    ),
  },
  {
    key: "customer",
    header: "Khách hàng",
    render: (o) => (
      <div className="min-w-0">
        <span className="font-medium text-slate-900 block">
          {o.customerName || o.customer_name || "Khách hàng"}
        </span>
        {(o.customerEmail || o.customerPhone) && (
          <span className="text-xs text-slate-500 block truncate">
            {o.customerEmail || o.customerPhone}
          </span>
        )}
      </div>
    ),
  },
  {
    key: "tour",
    header: "Tour",
    render: (o) => {
      const t = o.tourTitle || o.items?.[0]?.itemName || o.notes;
      return (
        <span className="block max-w-xs truncate" title={t}>
          {t || "—"}
        </span>
      );
    },
  },
  {
    key: "total",
    header: "Tổng tiền",
    align: "right",
    render: (o) => (
      <span className="font-semibold text-slate-900 tabular-nums">
        {formatPrice(o.totalPrice || o.totalAmount || o.total_amount)}
      </span>
    ),
  },
  {
    key: "status",
    header: "Trạng thái",
    render: (o) => <StatusBadge status={o.status} />,
  },
  {
    key: "time",
    header: "Thời gian",
    render: (o) => {
      const dateVal = o.createdAt || o.created_at;
      return (
        <span className="text-slate-500 whitespace-nowrap">
          {dateVal
            ? new Date(dateVal).toLocaleString("vi-VN", {
                dateStyle: "short",
                timeStyle: "short",
              })
            : "—"}
        </span>
      );
    },
  },
];

export default function OrdersTab({ orders, loading }) {
  const getSearchValues = useCallback(
    (o) => [
      o.id,
      o.orderCode,
      o.tourTitle,
      o.items?.[0]?.itemName,
      o.customerName,
      o.customerEmail,
      o.customerPhone,
    ],
    [],
  );

  const filter = useTableFilter(orders, {
    getSearchValues,
    filterKey: "status",
    noun: "đơn hàng",
  });

  return (
    <DataTable
      title="Danh sách đơn đặt tour"
      subtitle={filter.subtitle}
      toolbar={
        <TableToolbar
          search={filter.search}
          onSearch={filter.setSearch}
          placeholder="Tìm mã đơn, khách hàng, tour"
          status={filter.statusFilter}
          onStatus={filter.setStatusFilter}
          options={filter.options}
        />
      }
      columns={ORDER_COLUMNS}
      rows={filter.pagedRows}
      pagination={filter.pagination}
      rowKey={(o) => o.id || o.orderCode || o.order_code || Math.random()}
      loading={loading && orders.length === 0}
      empty={filter.empty}
    />
  );
}
