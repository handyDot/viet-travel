import React, { useState, useEffect } from 'react';
import { ShieldCheck, Database, Radio, ShoppingBag, Users, CreditCard, RefreshCw, CheckCircle2, Clock, XCircle, ArrowUpRight } from 'lucide-react';

export default function AdminPortal() {
  const [activeTab, setActiveTab] = useState('topology');
  const [topology, setTopology] = useState(null);
  const [events, setEvents] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [topRes, evtRes, ordRes, usrRes, txRes] = await Promise.all([
        fetch('/api/v1/system/topology'),
        fetch('/api/v1/system/events'),
        fetch('/api/v1/bookings?scope=admin'),
        fetch('/api/v1/auth/users'),
        fetch('/api/v1/payments/transactions')
      ]);

      const topData = await topRes.json();
      const evtData = await evtRes.json();
      const ordData = await ordRes.json();
      const usrData = await usrRes.json();
      const txData = await txRes.json();

      if (topData.success) setTopology(topData);
      if (evtData.success) setEvents(evtData.events || []);
      if (ordData.success) setOrders(ordData.data || []);
      if (usrData.success) setUsers(usrData.data || []);
      if (txData.success) setTransactions(txData.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 4000); // Polling update every 4s for real-time events
    return () => clearInterval(interval);
  }, []);

  const formatPrice = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'CONFIRMED':
      case 'SUCCESS':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" /> CONFIRMED / SUCCESS
          </span>
        );
      case 'PENDING_PAYMENT':
      case 'INITIATED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 animate-pulse">
            <Clock className="w-3.5 h-3.5" /> PENDING_PAYMENT
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
            <XCircle className="w-3.5 h-3.5" /> {status}
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-bold mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Phân Hệ Dành Cho Quản Trị Viên (Admin & System Architect)</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Bảng Điều Khiển Quản Trị & Giám Sát SOA Microservices
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Theo dõi trạng thái Database-per-service, luồng sự kiện Redis Pub/Sub, Users RBAC, Orders & Transactions.
          </p>
        </div>

        <button
          onClick={fetchData}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:text-rose-600 rounded-xl text-xs font-bold shadow-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới thời gian thực</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-3 border-b border-slate-200 mb-8 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveTab('topology')}
          className={`flex items-center gap-2 pb-3 font-bold text-sm border-b-2 whitespace-nowrap transition-all ${
            activeTab === 'topology' ? 'border-rose-600 text-rose-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>Kiến Trúc 5 Microservices</span>
        </button>

        <button
          onClick={() => setActiveTab('events')}
          className={`flex items-center gap-2 pb-3 font-bold text-sm border-b-2 whitespace-nowrap transition-all ${
            activeTab === 'events' ? 'border-rose-600 text-rose-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Radio className="w-4 h-4 text-amber-500 animate-pulse" />
          <span>Live Redis Pub/Sub Events ({events.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('orders')}
          className={`flex items-center gap-2 pb-3 font-bold text-sm border-b-2 whitespace-nowrap transition-all ${
            activeTab === 'orders' ? 'border-rose-600 text-rose-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Quản Lý Đơn Hàng ({orders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`flex items-center gap-2 pb-3 font-bold text-sm border-b-2 whitespace-nowrap transition-all ${
            activeTab === 'users' ? 'border-rose-600 text-rose-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Người Dùng & RBAC ({users.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('transactions')}
          className={`flex items-center gap-2 pb-3 font-bold text-sm border-b-2 whitespace-nowrap transition-all ${
            activeTab === 'transactions' ? 'border-rose-600 text-rose-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Giao Dịch VietQR ({transactions.length})</span>
        </button>
      </div>

      {/* Tab 1: Topology */}
      {activeTab === 'topology' && topology && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {topology.services?.map((svc) => (
              <div key={svc.id} className="p-5 bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-xs font-bold text-slate-400">Port: {svc.port}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                      ● {svc.status}
                    </span>
                  </div>
                  <h4 className="font-black text-slate-900 text-base">{svc.name}</h4>
                  <div className="mt-3 p-3 bg-slate-50 rounded-xl text-xs space-y-1">
                    <p className="text-slate-500">Cơ sở dữ liệu độc lập:</p>
                    <p className="font-bold text-teal-700">{svc.db}</p>
                    <div className="pt-1 text-[11px] text-slate-600">
                      <strong>Cấu trúc:</strong> {svc.tables ? svc.tables.join(', ') : svc.collections?.join(', ')}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Giao tiếp:</span>
                  <span className="font-bold text-indigo-600">HTTP REST & Event Bus</span>
                </div>
              </div>
            ))}

            {/* Broker card */}
            <div className="p-5 bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-3xl shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-xs font-bold text-amber-400">Message Broker</span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400/20 text-amber-300">
                    ACTIVE
                  </span>
                </div>
                <h4 className="font-black text-white text-base">Redis Pub/Sub Event Bus</h4>
                <p className="text-xs text-slate-300 mt-2">
                  Điều phối giao tiếp bất đồng bộ giữa Booking Service, Payment Service và Catalog Service.
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {topology.broker?.events.map((ev, i) => (
                    <span key={i} className="text-[10px] font-mono font-bold bg-slate-800 text-amber-300 px-2 py-0.5 rounded">
                      {ev}
                    </span>
                  ))}
                </div>
              </div>
              <div className="pt-4 border-t border-slate-700/60 mt-4 text-xs text-slate-400">
                Loosely coupled event-driven architecture
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Redis Pub/Sub Events Stream */}
      {activeTab === 'events' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Radio className="w-4 h-4 text-amber-500 animate-pulse" />
                <span>Nhật Ký Luồng Sự Kiện Bất Đồng Bộ (Redis Pub/Sub Event Stream)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Các sự kiện được phát tán và tiêu thụ tự động giữa các microservices
              </p>
            </div>
            <span className="text-xs font-bold font-mono text-teal-700 bg-teal-50 px-3 py-1 rounded-full">
              {events.length} Events Logged
            </span>
          </div>

          {events.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <Radio className="w-10 h-10 mx-auto text-slate-300 mb-2" />
              <p className="font-bold">Chưa có sự kiện nào được phát tán.</p>
              <p className="text-xs mt-1">Hãy thử đặt một tour hoặc thanh toán ở phía Khách Hàng để thấy event ORDER_CREATED và PAYMENT_SUCCESS xuất hiện tại đây!</p>
            </div>
          ) : (
            <div className="space-y-3 font-mono text-xs">
              {events.map((evt) => (
                <div key={evt.eventId} className="p-4 bg-slate-900 text-slate-200 rounded-2xl border border-slate-800 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] border-b border-slate-800 pb-2">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded font-black text-xs ${
                        evt.eventType.includes('SUCCESS')
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : evt.eventType.includes('CREATED')
                          ? 'bg-blue-500/20 text-blue-400'
                          : 'bg-rose-500/20 text-rose-400'
                      }`}>
                        {evt.eventType}
                      </span>
                      <span className="text-slate-400">từ</span>
                      <span className="text-teal-400 font-bold">{evt.sourceService}</span>
                    </div>
                    <span className="text-slate-500">{new Date(evt.timestamp).toLocaleTimeString('vi-VN')} ({evt.eventId})</span>
                  </div>
                  <pre className="text-slate-300 text-[11px] overflow-x-auto p-2 bg-slate-950 rounded-xl">
                    {JSON.stringify(evt.data, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Orders (Booking DB) */}
      {activeTab === 'orders' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-extrabold text-slate-900">Danh Sách Đơn Hàng (PostgreSQL booking_db: orders)</h3>
            <span className="text-xs text-slate-400 font-medium">{orders.length} đơn</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold">
                <tr>
                  <th className="p-4">Mã Đơn</th>
                  <th className="p-4">Khách Hàng</th>
                  <th className="p-4">Dịch Vụ Đặt</th>
                  <th className="p-4">Tổng Tiền</th>
                  <th className="p-4">Trạng Thái</th>
                  <th className="p-4">Thời Gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 font-mono font-bold text-teal-700">{o.id}</td>
                    <td className="p-4">
                      <p className="font-bold text-slate-900">{o.customerName}</p>
                      <p className="text-slate-400 text-[11px]">{o.customerPhone}</p>
                    </td>
                    <td className="p-4">
                      {o.items?.map((it, idx) => (
                        <p key={idx} className="font-medium text-slate-700">
                          {it.itemName} ({it.quantity}x)
                        </p>
                      ))}
                    </td>
                    <td className="p-4 font-black text-slate-900">{formatPrice(o.totalAmount)}</td>
                    <td className="p-4">{getStatusBadge(o.status)}</td>
                    <td className="p-4 text-slate-500">{new Date(o.createdAt).toLocaleString('vi-VN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Users (Identity DB) */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-extrabold text-slate-900">Tài Khoản & Phân Quyền (PostgreSQL identity_db: users)</h3>
            <span className="text-xs text-slate-400 font-medium">{users.length} tài khoản</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold">
                <tr>
                  <th className="p-4">Họ và Tên</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Vai Trò (Role)</th>
                  <th className="p-4">Số Điện Thoại</th>
                  <th className="p-4">Trạng Thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 font-bold text-slate-900">{u.fullName}</td>
                    <td className="p-4 font-mono text-slate-600">{u.email}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full font-bold text-[11px] ${
                        u.role === 'ADMIN'
                          ? 'bg-rose-100 text-rose-800'
                          : u.role === 'PROVIDER'
                          ? 'bg-indigo-100 text-indigo-800'
                          : 'bg-teal-100 text-teal-800'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="p-4 text-slate-600">{u.phone}</td>
                    <td className="p-4">
                      <span className="text-emerald-600 font-bold">● Đang hoạt động</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 5: Transactions (Payment DB) */}
      {activeTab === 'transactions' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-extrabold text-slate-900">Giao Dịch Tài Chính (PostgreSQL payment_db: transactions)</h3>
            <span className="text-xs text-slate-400 font-medium">{transactions.length} giao dịch</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold">
                <tr>
                  <th className="p-4">Mã Giao Dịch</th>
                  <th className="p-4">Mã Đơn Hàng</th>
                  <th className="p-4">Số Tiền</th>
                  <th className="p-4">Kênh Thanh Toán</th>
                  <th className="p-4">Mã FT Ngân Hàng</th>
                  <th className="p-4">Trạng Thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 font-mono font-bold text-indigo-600">{tx.id}</td>
                    <td className="p-4 font-mono font-bold text-slate-700">{tx.orderId}</td>
                    <td className="p-4 font-black text-slate-900">{formatPrice(tx.amount)}</td>
                    <td className="p-4 font-semibold text-slate-700">{tx.paymentMethod} ({tx.bankCode || 'MB'})</td>
                    <td className="p-4 font-mono text-slate-500">{tx.transactionRef || '---'}</td>
                    <td className="p-4">{getStatusBadge(tx.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

