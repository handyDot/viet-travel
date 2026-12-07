import React, { useCallback } from "react";
import {
  DataTable,
  TableToolbar,
  StatusBadge,
  formatPrice,
  useTableFilter,
} from "../adminShared";

const TX_COLUMNS = [
  {
    key: "id",
    header: "Mã giao dịch",
    render: (t) => (
      <span className="font-mono font-semibold text-slate-900">
        {t.id || t.transaction_code}
      </span>
    ),
  },
  {
    key: "order",
    header: "Mã đơn",
    render: (t) => (
      <span className="font-mono">{t.orderId || t.order_id}</span>
    ),
  },
  {
    key: "amount",
    header: "Số tiền",
    align: "right",
    render: (t) => (
      <span className="font-semibold text-slate-900 tabular-nums">
        {formatPrice(t.amount)}
      </span>
    ),
  },
  {
    key: "method",
    header: "Kênh thanh toán",
    render: (t) => {
      const method = t.paymentMethod || t.payment_method || "PAYOS";
      const bank = t.bankCode || t.bank_code;
      return bank && bank !== method ? `${method} (${bank})` : method;
    },
  },
  {
    key: "ref",
    header: "Mã tham chiếu",
    render: (t) => (
      <span className="font-mono text-slate-500">
        {t.transactionRef || t.transaction_ref || "—"}
      </span>
    ),
  },
  {
    key: "status",
    header: "Trạng thái",
    render: (t) => <StatusBadge status={t.status} />,
  },
];

export default function TransactionsTab({ transactions, loading }) {
  const getSearchValues = useCallback(
    (t) => [t.id, t.orderId, t.transactionRef, t.paymentMethod],
    [],
  );

  const filter = useTableFilter(transactions, {
    getSearchValues,
    filterKey: "status",
    noun: "giao dịch",
  });

  return (
    <DataTable
      title="Lịch sử giao dịch"
      subtitle={filter.subtitle}
      toolbar={
        <TableToolbar
          search={filter.search}
          onSearch={filter.setSearch}
          placeholder="Tìm mã giao dịch, mã đơn, mã FT"
          status={filter.statusFilter}
          onStatus={filter.setStatusFilter}
          options={filter.options}
        />
      }
      columns={TX_COLUMNS}
      rows={filter.pagedRows}
      pagination={filter.pagination}
      rowKey={(t) =>
        t.id || t.transactionRef || t.transaction_ref || Math.random()
      }
      loading={loading && transactions.length === 0}
      empty={filter.empty}
    />
  );
}
