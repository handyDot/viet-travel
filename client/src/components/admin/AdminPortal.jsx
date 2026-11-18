import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Database,
  Radio,
  ShoppingBag,
  Users,
  CreditCard,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  ArrowUpRight,
  Sparkles,
  Plus,
  Edit3,
  Trash2,
  Save,
  RotateCcw,
  Eye,
  Check,
  X,
  Image as ImageIcon,
  Layers,
  PhoneCall,
  Calendar,
  MapPin,
  ExternalLink,
  Tag
} from 'lucide-react';
import TourQuickViewModal from '../tour/TourQuickViewModal';

const PRESET_IMAGES = [
  { label: 'Ấn Độ Ahmedabad', url: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=800&q=80' },
  { label: 'Nước Nga Tuyết Trắng', url: 'https://images.unsplash.com/photo-1513622470522-26c3c8a854bc?auto=format&fit=crop&w=800&q=80' },
  { label: 'Đà Nẵng & Bà Nà', url: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=800&q=80' },
  { label: 'Vịnh Hạ Long', url: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=800&q=80' },
  { label: 'Sa Pa Ruộng Bậc Thang', url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80' },
  { label: 'Phú Quốc Biển Ngọc', url: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80' }
];

const PRESET_GRADIENTS = [
  { label: 'Hổ Phách Vàng', val: 'from-amber-700 via-amber-600 to-yellow-600', dot: 'bg-amber-500' },
  { label: 'Đại Dương Xanh', val: 'from-sky-800 via-blue-700 to-cyan-700', dot: 'bg-blue-600' },
  { label: 'Rừng Ngọc Xanh', val: 'from-emerald-800 via-teal-700 to-cyan-700', dot: 'bg-emerald-600' },
  { label: 'Hoàng Hôn Tím Hồng', val: 'from-rose-700 via-pink-600 to-purple-700', dot: 'bg-rose-500' },
  { label: 'Hoàng Gia Đậm', val: 'from-indigo-900 via-purple-800 to-blue-900', dot: 'bg-indigo-700' },
  { label: 'Huyền Bí Đen Vàng', val: 'from-slate-900 via-zinc-800 to-amber-900', dot: 'bg-slate-800' }
];

const PRESET_ICONS = [
  { label: 'Máy bay', icon: 'fa-plane-departure' },
  { label: 'Hộ chiếu', icon: 'fa-passport' },
  { label: 'Hot Deal', icon: 'fa-fire' },
  { label: 'Quà tặng', icon: 'fa-gift' },
  { label: 'Ngôi sao', icon: 'fa-star' },
  { label: 'Giảm giá', icon: 'fa-tag' },
  { label: 'Danh thắng', icon: 'fa-mountain-sun' }
];

export default function AdminPortal() {
  const [activeTab, setActiveTab] = useState('topology');
  const [topology, setTopology] = useState(null);
  const [events, setEvents] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(false);

  // Banner Editor Modal States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBannerId, setEditingBannerId] = useState(null);
  const [formTab, setFormTab] = useState('banner'); // 'banner' | 'tour'
  const [bannerForm, setBannerForm] = useState(null);
  const [previewTour, setPreviewTour] = useState(null);
  const [bannerToast, setBannerToast] = useState(null);
  const [isSavingBanner, setIsSavingBanner] = useState(false);

  const showBannerToast = (msg) => {
    setBannerToast(msg);
    setTimeout(() => setBannerToast(null), 3500);
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [topRes, evtRes, ordRes, usrRes, txRes, banRes] = await Promise.all([
        fetch('/api/v1/system/topology'),
        fetch('/api/v1/system/events'),
        fetch('/api/v1/bookings?scope=admin'),
        fetch('/api/v1/auth/users'),
        fetch('/api/v1/payments/transactions'),
        fetch('/api/v1/catalog/banners?all=true')
      ]);

      const topData = await topRes.json();
      const evtData = await evtRes.json();
      const ordData = await ordRes.json();
      const usrData = await usrRes.json();
      const txData = await txRes.json();
      const banData = await banRes.json();

      if (topData.success) setTopology(topData);
      if (evtData.success) setEvents(evtData.events || []);
      if (ordData.success) setOrders(ordData.data || []);
      if (usrData.success) setUsers(usrData.data || []);
      if (txData.success) setTransactions(txData.data || []);
      if (banData.success) setBanners(banData.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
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

  // Banner Actions
  const handleOpenCreateBanner = () => {
    setEditingBannerId(null);
    setBannerForm({
      id: `banner-${Date.now()}`,
      title: '',
      subtitle: '',
      badge: 'Ưu Đãi Nổi Bật',
      badgeIcon: 'fa-fire',
      bgGradient: 'from-amber-700 via-amber-600 to-yellow-600',
      price: 9990000,
      priceDisplay: '9.99 triệu',
      originalPrice: 12990000,
      buttonText: 'Khám phá ngay',
      hotline: '1800 646 888',
      image: PRESET_IMAGES[0].url,
      watermarkIcon: 'fa-plane',
      isActive: true,
      sortOrder: banners.length + 1,
      tour: {
        id: Date.now(),
        code: `TOUR-${Math.floor(100 + Math.random() * 900)}`,
        title: '',
        location: 'Việt Nam',
        category: 'Trọn gói cao cấp',
        price: 9990000,
        originalPrice: 12990000,
        duration: '4 ngày 3 đêm',
        departure: 'Hà Nội / TP.HCM',
        transport: 'Máy bay khứ hồi & Xe du lịch 5 sao',
        rating: 4.9,
        reviewsCount: 100,
        availableSeats: 12,
        tier: 'Cao cấp',
        esg: 85,
        lei: 88,
        image: PRESET_IMAGES[0].url,
        description: '',
        highlights: [
          'Vé máy bay khứ hồi chất lượng',
          'Khách sạn 4-5 sao trung tâm tiện nghi',
          'Thưởng thức đặc sản bản địa phong phú',
          'Bảo hiểm du lịch trọn gói an tâm'
        ],
        departureDates: ['2026-12-15', '2026-12-25', '2027-01-05']
      }
    });
    setFormTab('banner');
    setIsFormOpen(true);
  };

  const handleOpenEditBanner = (banner) => {
    setEditingBannerId(banner.id);
    const cloned = JSON.parse(JSON.stringify(banner));
    if (!cloned.tour) {
      cloned.tour = {
        id: cloned.tourId || cloned.id,
        code: `PROMO-${cloned.id}`,
        title: cloned.title,
        location: cloned.subtitle || 'Điểm đến cao cấp',
        category: 'Trọn gói khuyến mãi',
        price: cloned.price || 0,
        originalPrice: cloned.originalPrice || 0,
        duration: 'Trọn gói hấp dẫn',
        departure: 'Hà Nội / TP.HCM',
        transport: 'Máy bay & Xe du lịch',
        rating: 4.9,
        reviewsCount: 88,
        availableSeats: 8,
        image: cloned.image,
        description: cloned.subtitle,
        highlights: [cloned.badge, 'Khách sạn 4-5 sao', 'Bảo hiểm trọn gói'],
        departureDates: ['2026-12-20', '2027-01-10']
      };
    }
    setBannerForm(cloned);
    setFormTab('banner');
    setIsFormOpen(true);
  };

  const handleToggleBannerActive = async (banner) => {
    try {
      const res = await fetch(`/api/v1/catalog/banners/${banner.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !banner.isActive })
      });
      const data = await res.json();
      if (data.success) {
        setBanners((prev) =>
          prev.map((b) => (b.id === banner.id ? { ...b, isActive: !banner.isActive } : b))
        );
        showBannerToast(`✅ Đã ${!banner.isActive ? 'bật hiển thị' : 'tắt hiển thị'} banner "${banner.title}"`);
      }
    } catch (err) {
      showBannerToast(`❌ Lỗi cập nhật: ${err.message}`);
    }
  };

  const handleDeleteBanner = async (bannerId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa banner quảng cáo này khỏi hệ thống?')) return;
    try {
      const res = await fetch(`/api/v1/catalog/banners/${bannerId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setBanners((prev) => prev.filter((b) => b.id !== bannerId));
        showBannerToast('✅ Đã xóa banner thành công!');
      }
    } catch (err) {
      showBannerToast(`❌ Lỗi xóa banner: ${err.message}`);
    }
  };

  const handleResetBanners = async () => {
    if (!window.confirm('Khôi phục danh sách banner khuyến mãi về bộ mẫu chuẩn ban đầu?')) return;
    try {
      const res = await fetch('/api/v1/catalog/banners/reset', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setBanners(data.data || []);
        showBannerToast('✅ Đã khôi phục banner mặc định thành công!');
      }
    } catch (err) {
      showBannerToast(`❌ Lỗi khôi phục: ${err.message}`);
    }
  };

  const handleSaveBanner = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!bannerForm.title || !bannerForm.title.trim()) {
      alert('Vui lòng nhập Tiêu đề cho Banner');
      return;
    }

    setIsSavingBanner(true);
    try {
      const isEdit = Boolean(editingBannerId);
      const url = isEdit ? `/api/v1/catalog/banners/${editingBannerId}` : '/api/v1/catalog/banners';
      const method = isEdit ? 'PUT' : 'POST';

      const payload = {
        ...bannerForm,
        tour: {
          ...(bannerForm.tour || {}),
          id: bannerForm.tour?.id || bannerForm.id,
          title: bannerForm.tour?.title || bannerForm.title,
          image: bannerForm.tour?.image || bannerForm.image,
          price: Number(bannerForm.price) || 0,
          originalPrice: Number(bannerForm.originalPrice) || 0
        }
      };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (data.success) {
        if (isEdit) {
          setBanners((prev) => prev.map((b) => (b.id === editingBannerId ? data.data : b)));
        } else {
          setBanners((prev) => [...prev, data.data]);
        }
        setIsFormOpen(false);
        showBannerToast(`🎉 Đã lưu banner "${payload.title}" thành công!`);
      } else {
        throw new Error(data.message || 'Lưu thất bại');
      }
    } catch (err) {
      alert('Lỗi lưu banner: ' + err.message);
    } finally {
      setIsSavingBanner(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Toast Notification */}
      {bannerToast && (
        <div className="fixed top-24 right-6 z-50 bg-slate-900 text-white text-xs sm:text-sm font-semibold px-4 py-3 rounded-2xl shadow-2xl border border-slate-700 animate-in slide-in-from-top-4 flex items-center gap-2">
          <span>{bannerToast}</span>
        </div>
      )}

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
            Theo dõi trạng thái Database-per-service, luồng sự kiện Redis Pub/Sub, Users RBAC, Orders & Banners động.
          </p>
        </div>

        <button
          onClick={fetchData}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:text-rose-600 rounded-xl text-xs font-bold shadow-sm cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới thời gian thực</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-3 border-b border-slate-200 mb-8 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveTab('topology')}
          className={`flex items-center gap-2 pb-3 font-bold text-sm border-b-2 whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'topology' ? 'border-rose-600 text-rose-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>Kiến Trúc 5 Microservices</span>
        </button>

        <button
          onClick={() => setActiveTab('events')}
          className={`flex items-center gap-2 pb-3 font-bold text-sm border-b-2 whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'events' ? 'border-rose-600 text-rose-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Radio className="w-4 h-4 text-amber-500 animate-pulse" />
          <span>Live Redis Pub/Sub Events ({events.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('orders')}
          className={`flex items-center gap-2 pb-3 font-bold text-sm border-b-2 whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'orders' ? 'border-rose-600 text-rose-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Quản Lý Đơn Hàng ({orders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`flex items-center gap-2 pb-3 font-bold text-sm border-b-2 whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'users' ? 'border-rose-600 text-rose-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Người Dùng & RBAC ({users.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('transactions')}
          className={`flex items-center gap-2 pb-3 font-bold text-sm border-b-2 whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'transactions' ? 'border-rose-600 text-rose-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Giao Dịch VietQR ({transactions.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('banners')}
          className={`flex items-center gap-2 pb-3 font-bold text-sm border-b-2 whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'banners' ? 'border-rose-600 text-rose-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-500" />
          <span>Quản Lý Banner Trang Chủ ({banners.length})</span>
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
                    <span className="font-mono text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">Port {svc.port}</span>
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                      UP
                    </span>
                  </div>
                  <h3 className="font-black text-slate-900 text-lg">{svc.name}</h3>
                  <p className="text-xs text-slate-500 font-mono mt-1">ID: {svc.id}</p>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-600 font-medium">
                    <Database className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Database: <strong>{svc.db}</strong></span>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-400 font-mono truncate">
                  Target: {svc.targetUrl}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Live Redis Events */}
      {activeTab === 'events' && (
        <div className="bg-slate-900 rounded-3xl p-6 shadow-xl border border-slate-800 text-white font-mono text-xs">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
              <span className="font-bold text-sm text-slate-200">Kênh Redis Pub/Sub: travel.booking.events & travel.payment.events</span>
            </div>
            <span className="text-slate-400">{events.length} sự kiện đã bắt</span>
          </div>

          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
            {events.length === 0 ? (
              <div className="py-12 text-center text-slate-500">
                <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>Đang chờ sự kiện mới phát sinh từ các dịch vụ...</p>
              </div>
            ) : (
              events.map((evt, idx) => (
                <div key={idx} className="p-3.5 bg-slate-950/80 rounded-2xl border border-slate-800/80 hover:border-slate-700 transition">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
                    <span className="font-bold text-amber-400">{evt.event || 'UNKNOWN_EVENT'}</span>
                    <span>{evt.timestamp ? new Date(evt.timestamp).toLocaleTimeString('vi-VN') : 'Vừa xong'}</span>
                  </div>
                  <pre className="text-emerald-400 overflow-x-auto text-[11px] leading-relaxed">
                    {JSON.stringify(evt.payload || evt.data || evt, null, 2)}
                  </pre>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Orders (Booking DB) */}
      {activeTab === 'orders' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-extrabold text-slate-900">Quản Lý Đơn Đặt Chỗ (PostgreSQL booking_db)</h3>
            <span className="text-xs text-slate-400 font-medium">{orders.length} đơn hàng</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold">
                <tr>
                  <th className="p-4">Mã Đơn</th>
                  <th className="p-4">Khách Hàng</th>
                  <th className="p-4">Dịch Vụ / Tour</th>
                  <th className="p-4">Tổng Tiền</th>
                  <th className="p-4">Trạng Thái</th>
                  <th className="p-4">Thời Gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 font-mono font-bold text-rose-600">{ord.id || ord.orderCode}</td>
                    <td className="p-4 font-bold text-slate-900">{ord.customerName}</td>
                    <td className="p-4 text-slate-700 max-w-xs truncate">{ord.tourTitle || ord.items?.[0]?.itemName}</td>
                    <td className="p-4 font-black text-slate-900">{formatPrice(ord.totalPrice || ord.totalAmount)}</td>
                    <td className="p-4">{getStatusBadge(ord.status)}</td>
                    <td className="p-4 text-slate-400">{ord.createdAt ? new Date(ord.createdAt).toLocaleDateString('vi-VN') : '---'}</td>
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
            <h3 className="font-extrabold text-slate-900">Tài Khoản & Phân Quyền RBAC (PostgreSQL identity_db)</h3>
            <span className="text-xs text-slate-400 font-medium">{users.length} tài khoản</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold">
                <tr>
                  <th className="p-4">Họ Và Tên</th>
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

      {/* =========================================================================
          TAB 6: QUẢN LÝ BANNER QUẢNG CÁO HERO PROMO (MONGODB catalog_db: banners)
          ========================================================================= */}
      {activeTab === 'banners' && (
        <div className="space-y-6">
          {/* Header Bar */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold mb-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>MongoDB catalog_db: banners collection</span>
              </div>
              <h3 className="text-xl font-black text-slate-900">
                Quản Lý Banner Quảng Cáo Trang Chủ
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Chỉnh sửa hình ảnh, tiêu đề, nhãn nổi bật và tour giới thiệu xuất hiện ở đầu trang chủ.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleResetBanners}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition cursor-pointer"
                title="Khôi phục bộ banner mẫu ban đầu"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                <span>Khôi phục mẫu</span>
              </button>

              <button
                type="button"
                onClick={handleOpenCreateBanner}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md hover:shadow-lg transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm Banner Mới</span>
              </button>
            </div>
          </div>

          {/* Grid of Banners */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {banners.map((banner) => (
              <div
                key={banner.id}
                className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between"
              >
                {/* Visual Preview */}
                <div
                  className={`relative p-6 text-white bg-gradient-to-r ${
                    banner.bgGradient || 'from-amber-700 via-amber-600 to-yellow-600'
                  } min-h-[190px] flex flex-col justify-between overflow-hidden`}
                >
                  {banner.image && (
                    <img
                      src={banner.image}
                      alt={banner.title}
                      className="absolute inset-0 w-full h-full object-cover mix-blend-overlay opacity-30 pointer-events-none"
                    />
                  )}
                  <div className="absolute -right-8 -bottom-10 opacity-20 pointer-events-none">
                    <i className={`fa-solid ${banner.watermarkIcon || 'fa-plane'} text-[150px]`}></i>
                  </div>

                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-2">
                      <span className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur-md border border-white/30 text-white font-bold px-3 py-1 rounded-full text-[11px] uppercase tracking-wider">
                        <i className={`fa-solid ${banner.badgeIcon || 'fa-tag'} text-xs text-amber-300`}></i>
                        <span>{banner.badge}</span>
                      </span>

                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                          banner.isActive !== false ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-white'
                        }`}
                      >
                        {banner.isActive !== false ? '● Đang hiển thị' : '○ Đang ẩn'}
                      </span>
                    </div>

                    <h4 className="text-xl font-black uppercase leading-tight drop-shadow-sm">
                      {banner.title}
                    </h4>
                    <p className="text-xs text-white/90 mt-1 line-clamp-1">{banner.subtitle}</p>
                  </div>

                  <div className="relative z-10 flex items-end justify-between mt-4">
                    <div>
                      <div className="text-[10px] text-white/80 uppercase font-semibold">Chỉ từ</div>
                      <div className="text-2xl font-black text-amber-300">
                        {banner.priceDisplay || (banner.price ? `${banner.price.toLocaleString('vi-VN')}₫` : 'Liên hệ')}
                      </div>
                    </div>
                    <span className="bg-white text-slate-900 text-xs font-bold px-3.5 py-1.5 rounded-full shadow-sm">
                      {banner.buttonText || 'Khám phá'} →
                    </span>
                  </div>
                </div>

                {/* Banner Metadata & Action Bar */}
                <div className="p-5 bg-white space-y-4">
                  <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-700">{banner.id}</span>
                      <span>•</span>
                      <span>Thứ tự: <strong className="text-slate-800">{banner.sortOrder || 1}</strong></span>
                    </div>

                    {banner.hotline && (
                      <span className="font-semibold text-slate-700 flex items-center gap-1">
                        <PhoneCall className="w-3.5 h-3.5 text-brand-blue" />
                        {banner.hotline}
                      </span>
                    )}
                  </div>

                  {/* Tour Link Info */}
                  <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-xs text-slate-600">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10.5px] text-slate-400 uppercase font-bold block mb-0.5">
                          Trang Giới Thiệu Tour Liên Kết:
                        </span>
                        <p className="font-bold text-slate-900 line-clamp-1">
                          {banner.tour?.title || banner.title}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Mã: <strong className="font-mono text-blue-600">{banner.tour?.code || 'NDSGN846'}</strong> • Thời lượng: {banner.tour?.duration || '4N3Đ'} • Khởi hành: {banner.tour?.departure || 'Hà Nội'}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setPreviewTour(banner.tour || banner)}
                        className="p-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 transition cursor-pointer flex-shrink-0"
                        title="Xem trang giới thiệu tour như khách hàng thấy"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleToggleBannerActive(banner)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        banner.isActive !== false
                          ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {banner.isActive !== false ? 'Tạm ẩn banner' : 'Bật hiển thị'}
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenEditBanner(banner)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Chỉnh sửa</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteBanner(banner.id)}
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        title="Xóa banner"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Modal / Form Chỉnh Sửa & Thêm Mới Banner */}
          {isFormOpen && bannerForm && (
            <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
              <div
                className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-slate-200 my-auto animate-in zoom-in-95 max-h-[92vh] flex flex-col"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Header */}
                <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-lg sm:text-xl font-black text-slate-900">
                      {editingBannerId ? 'Chỉnh Sửa Banner Quảng Cáo' : 'Thêm Mới Banner Quảng Cáo'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Cập nhật thông tin hình ảnh, tiêu đề, nhãn nổi bật và nội dung tour giới thiệu.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center text-xs cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Form Tab Switches */}
                <div className="flex border-b border-slate-100 bg-slate-50 px-6 pt-2">
                  <button
                    type="button"
                    onClick={() => setFormTab('banner')}
                    className={`pb-3 px-4 font-bold text-xs sm:text-sm border-b-2 transition cursor-pointer flex items-center gap-2 ${
                      formTab === 'banner'
                        ? 'border-brand-blue text-brand-blue'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Layers className="w-4 h-4" />
                    <span>1. Cấu hình Banner Trang Chủ</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormTab('tour')}
                    className={`pb-3 px-4 font-bold text-xs sm:text-sm border-b-2 transition cursor-pointer flex items-center gap-2 ${
                      formTab === 'tour'
                        ? 'border-brand-blue text-brand-blue'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <MapPin className="w-4 h-4" />
                    <span>2. Trang Giới Thiệu Tour (Khi bấm vào)</span>
                  </button>
                </div>

                {/* Form Body */}
                <form onSubmit={handleSaveBanner} className="p-6 overflow-y-auto space-y-5 flex-1 text-xs">
                  {/* TAB 1: CẤU HÌNH BANNER NGOÀI TRANG CHỦ */}
                  {formTab === 'banner' && (
                    <div className="space-y-4">
                      {/* Tiêu đề & Phụ đề */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Tiêu đề chính Banner *
                          </label>
                          <input
                            type="text"
                            value={bannerForm.title}
                            onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
                            required
                            placeholder="Ví dụ: Hà Nội - Ahmedabad"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50 font-semibold text-slate-800"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Nội dung giới thiệu / Phụ đề
                          </label>
                          <input
                            type="text"
                            value={bannerForm.subtitle}
                            onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })}
                            placeholder="Ví dụ: Hành trình huyền bí & di sản thế giới"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50 text-slate-800"
                          />
                        </div>
                      </div>

                      {/* Nhãn nổi bật (Badge) & Icon */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Nhãn nổi bật (Badge)
                          </label>
                          <input
                            type="text"
                            value={bannerForm.badge}
                            onChange={(e) => setBannerForm({ ...bannerForm, badge: e.target.value })}
                            placeholder="Ví dụ: Khám phá cung đường vàng, Miễn Visa..."
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50 text-slate-800"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Icon biểu tượng nhãn
                          </label>
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {PRESET_ICONS.map((p) => (
                              <button
                                key={p.icon}
                                type="button"
                                onClick={() => setBannerForm({ ...bannerForm, badgeIcon: p.icon })}
                                className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                                  bannerForm.badgeIcon === p.icon
                                    ? 'bg-amber-100 border-amber-300 text-amber-900 font-bold'
                                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                                }`}
                              >
                                <i className={`fa-solid ${p.icon} text-xs`}></i>
                                <span>{p.label}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Mức giá hiển thị & Chữ nút bấm */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Giá hiển thị ngắn gọn
                          </label>
                          <input
                            type="text"
                            value={bannerForm.priceDisplay}
                            onChange={(e) => setBannerForm({ ...bannerForm, priceDisplay: e.target.value })}
                            placeholder="Ví dụ: 22.99 triệu"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50 font-bold text-amber-700"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Giá số (VND tính đơn hàng)
                          </label>
                          <input
                            type="number"
                            value={bannerForm.price}
                            onChange={(e) => setBannerForm({ ...bannerForm, price: Number(e.target.value) })}
                            placeholder="22990000"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50 text-slate-800"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Chữ trên nút bấm
                          </label>
                          <input
                            type="text"
                            value={bannerForm.buttonText}
                            onChange={(e) => setBannerForm({ ...bannerForm, buttonText: e.target.value })}
                            placeholder="Ví dụ: Đặt ngay, Khám phá ngay"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50 text-slate-800"
                          />
                        </div>
                      </div>

                      {/* Tông màu Gradient nền */}
                      <div>
                        <label className="block font-bold text-slate-700 mb-1.5">
                          Tông màu Gradient nền
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {PRESET_GRADIENTS.map((g) => (
                            <button
                              key={g.val}
                              type="button"
                              onClick={() => setBannerForm({ ...bannerForm, bgGradient: g.val })}
                              className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition cursor-pointer ${
                                bannerForm.bgGradient === g.val
                                  ? 'border-brand-blue bg-blue-50/50 shadow-xs ring-1 ring-brand-blue'
                                  : 'border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              <span className={`w-4 h-4 rounded-full ${g.dot} shrink-0`}></span>
                              <span className="font-semibold text-slate-800 truncate">{g.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Đường dẫn ảnh Banner & Presets chọn nhanh */}
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Đường dẫn ảnh Banner (Image URL)
                        </label>
                        <input
                          type="url"
                          value={bannerForm.image}
                          onChange={(e) => setBannerForm({ ...bannerForm, image: e.target.value })}
                          placeholder="https://images.unsplash.com/..."
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50 text-slate-800 font-mono text-[11px]"
                        />

                        <div className="mt-2">
                          <span className="text-[10.5px] text-slate-400 font-bold uppercase block mb-1">
                            Chọn nhanh ảnh phong cảnh mẫu chất lượng cao:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {PRESET_IMAGES.map((img) => (
                              <button
                                key={img.url}
                                type="button"
                                onClick={() => setBannerForm({ ...bannerForm, image: img.url })}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-medium transition cursor-pointer"
                              >
                                {img.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Hotline & Thứ tự hiển thị */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Hotline tư vấn
                          </label>
                          <input
                            type="text"
                            value={bannerForm.hotline}
                            onChange={(e) => setBannerForm({ ...bannerForm, hotline: e.target.value })}
                            placeholder="1800 646 888"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50 text-slate-800"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Thứ tự sắp xếp (Sort Order)
                          </label>
                          <input
                            type="number"
                            value={bannerForm.sortOrder}
                            onChange={(e) => setBannerForm({ ...bannerForm, sortOrder: Number(e.target.value) })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50 text-slate-800"
                          />
                        </div>
                      </div>

                      {/* Checkbox Bật / Tắt */}
                      <div className="pt-2">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={bannerForm.isActive !== false}
                            onChange={(e) => setBannerForm({ ...bannerForm, isActive: e.target.checked })}
                            className="w-4 h-4 rounded text-brand-blue focus:ring-brand-blue"
                          />
                          <span className="font-bold text-slate-800 text-xs">
                            Kích hoạt hiển thị ngay trên Trang Chủ
                          </span>
                        </label>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: THÔNG TIN TOUR GIỚI THIỆU CHI TIẾT KHI KHÁCH CLICK VÀO */}
                  {formTab === 'tour' && (
                    <div className="space-y-4">
                      <div className="p-3 bg-blue-50 border border-blue-200 rounded-2xl text-slate-700 text-xs flex items-center gap-2.5">
                        <MapPin className="w-4 h-4 text-brand-blue shrink-0" />
                        <span>
                          Khi người dùng nhấp vào banner này trên trang chủ, hệ thống sẽ mở <strong>Trang giới thiệu chi tiết tour</strong> này để người dùng tìm hiểu thông tin và bấm Đặt lịch.
                        </span>
                      </div>

                      {/* Tên tour & Mã tour */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="sm:col-span-2">
                          <label className="block font-bold text-slate-700 mb-1">
                            Tên Tour giới thiệu chi tiết *
                          </label>
                          <input
                            type="text"
                            value={bannerForm.tour?.title || ''}
                            onChange={(e) =>
                              setBannerForm({
                                ...bannerForm,
                                tour: { ...(bannerForm.tour || {}), title: e.target.value }
                              })
                            }
                            placeholder="Ví dụ: Hà Nội - Ahmedabad: Hành trình huyền bí & Di sản thế giới"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50 font-semibold text-slate-800"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Mã tour (Tour Code)
                          </label>
                          <input
                            type="text"
                            value={bannerForm.tour?.code || ''}
                            onChange={(e) =>
                              setBannerForm({
                                ...bannerForm,
                                tour: { ...(bannerForm.tour || {}), code: e.target.value }
                              })
                            }
                            placeholder="NDSGN846"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50 font-mono text-slate-800"
                          />
                        </div>
                      </div>

                      {/* Điểm đến, Thời lượng, Khởi hành, Phương tiện */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Điểm đến</label>
                          <input
                            type="text"
                            value={bannerForm.tour?.location || ''}
                            onChange={(e) =>
                              setBannerForm({
                                ...bannerForm,
                                tour: { ...(bannerForm.tour || {}), location: e.target.value }
                              })
                            }
                            placeholder="Ấn Độ / Nga / Đà Nẵng"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Thời gian</label>
                          <input
                            type="text"
                            value={bannerForm.tour?.duration || ''}
                            onChange={(e) =>
                              setBannerForm({
                                ...bannerForm,
                                tour: { ...(bannerForm.tour || {}), duration: e.target.value }
                              })
                            }
                            placeholder="5 ngày 4 đêm"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Khởi hành</label>
                          <input
                            type="text"
                            value={bannerForm.tour?.departure || ''}
                            onChange={(e) =>
                              setBannerForm({
                                ...bannerForm,
                                tour: { ...(bannerForm.tour || {}), departure: e.target.value }
                              })
                            }
                            placeholder="Hà Nội"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Phương tiện</label>
                          <input
                            type="text"
                            value={bannerForm.tour?.transport || ''}
                            onChange={(e) =>
                              setBannerForm({
                                ...bannerForm,
                                tour: { ...(bannerForm.tour || {}), transport: e.target.value }
                              })
                            }
                            placeholder="Máy bay & Xe 5 sao"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                          />
                        </div>
                      </div>

                      {/* Mô tả hành trình */}
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Mô tả hành trình giới thiệu
                        </label>
                        <textarea
                          rows={3}
                          value={bannerForm.tour?.description || ''}
                          onChange={(e) =>
                            setBannerForm({
                              ...bannerForm,
                              tour: { ...(bannerForm.tour || {}), description: e.target.value }
                            })
                          }
                          placeholder="Nhập mô tả hành trình, điểm tham quan nổi bật và trải nghiệm văn hoá..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50 text-slate-800"
                        />
                      </div>

                      {/* Danh sách Highlights (Điểm nhấn) */}
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Các trải nghiệm nổi bật (Highlights - Phân tách bằng dấu phẩy hoặc xuống dòng)
                        </label>
                        <textarea
                          rows={3}
                          value={
                            Array.isArray(bannerForm.tour?.highlights)
                              ? bannerForm.tour.highlights.join('\n')
                              : bannerForm.tour?.highlights || ''
                          }
                          onChange={(e) => {
                            const lines = e.target.value.split('\n').filter((l) => l.trim().length > 0);
                            setBannerForm({
                              ...bannerForm,
                              tour: { ...(bannerForm.tour || {}), highlights: lines }
                            });
                          }}
                          placeholder="Vé máy bay khứ hồi thẳng&#10;Khách sạn 4-5 sao trung tâm&#10;Tham quan di sản UNESCO&#10;Bảo hiểm du lịch quốc tế 1 tỷ đồng"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50 text-slate-800 font-mono text-[11px]"
                        />
                      </div>

                      {/* Nút xem thử popup tour */}
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewTour({
                              ...(bannerForm.tour || {}),
                              title: bannerForm.tour?.title || bannerForm.title,
                              image: bannerForm.image,
                              price: bannerForm.price
                            })
                          }
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Xem thử giao diện Pop-up Giới Thiệu Tour</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Modal Footer Controls */}
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setIsFormOpen(false)}
                      className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold transition cursor-pointer"
                    >
                      Hủy bỏ
                    </button>

                    <button
                      type="submit"
                      disabled={isSavingBanner}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-darkBlue text-white text-xs font-bold shadow-md hover:shadow-lg transition cursor-pointer disabled:opacity-50"
                    >
                      {isSavingBanner ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Đang lưu...</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" />
                          <span>Lưu Cập Nhật Banner</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Test Tour Quick View Modal right inside Admin */}
          {previewTour && (
            <TourQuickViewModal
              tour={previewTour}
              isOpen={Boolean(previewTour)}
              onClose={() => setPreviewTour(null)}
              onBookNow={() => {
                alert(`Khách hàng click "Đặt tour ngay" sẽ mở form đặt chỗ cho tour "${previewTour.title}".`);
                setPreviewTour(null);
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}
