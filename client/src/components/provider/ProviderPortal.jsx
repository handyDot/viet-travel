import React, { useState, useEffect } from 'react';
import { Store, Plus, Building2, Utensils, Star, CheckCircle, RefreshCw } from 'lucide-react';

export default function ProviderPortal() {
  const [activeTab, setActiveTab] = useState('hotels');
  const [hotels, setHotels] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState(null);

  // Form states
  const [hotelForm, setHotelForm] = useState({
    name: '',
    city: 'Đà Nẵng',
    address: '',
    pricePerNight: 1500000,
    stars: 4,
    availableRooms: 15,
    amenities: 'Wifi tốc độ cao, Bể bơi, Bữa sáng buffet'
  });

  const [resForm, setResForm] = useState({
    name: '',
    city: 'Đà Nẵng',
    address: '',
    cuisineType: 'Ẩm thực Miền Trung',
    averageCostPerPerson: 180000
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [hRes, rRes] = await Promise.all([
        fetch('/api/v1/catalog/hotels'),
        fetch('/api/v1/catalog/restaurants')
      ]);
      const hData = await hRes.json();
      const rData = await rRes.json();
      if (hData.success) setHotels(hData.data);
      if (rData.success) setRestaurants(rData.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateHotel = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/catalog/hotels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...hotelForm,
          amenities: hotelForm.amenities.split(',').map(s => s.trim()).filter(Boolean)
        })
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg(`Đã thêm khách sạn "${hotelForm.name}" vào Catalog Service thành công!`);
        setHotelForm({ name: '', city: 'Đà Nẵng', address: '', pricePerNight: 1500000, stars: 4, availableRooms: 15, amenities: 'Wifi, Bể bơi' });
        fetchData();
        setTimeout(() => setSuccessMsg(null), 4000);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCreateRestaurant = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/catalog/restaurants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(resForm)
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg(`Đã thêm nhà hàng "${resForm.name}" vào Catalog Service thành công!`);
        setResForm({ name: '', city: 'Đà Nẵng', address: '', cuisineType: 'Ẩm thực Miền Trung', averageCostPerPerson: 180000 });
        fetchData();
        setTimeout(() => setSuccessMsg(null), 4000);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const formatPrice = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold mb-2">
            <Store className="w-3.5 h-3.5" />
            <span>Phân Hệ Dành Cho Đối Tác / Nhà Cung Cấp (Service Provider)</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Quản Lý Danh Mục Dịch Vụ (Catalog Service - MongoDB)
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Đăng tải và cập nhật thông tin Khách sạn, Nhà hàng vào Catalog DB phục vụ tra cứu & sinh lịch trình tự động.
          </p>
        </div>

        <button
          onClick={fetchData}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:text-indigo-600 rounded-xl text-xs font-bold shadow-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới dữ liệu</span>
        </button>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold rounded-2xl flex items-center gap-2 mb-6">
          <CheckCircle className="w-5 h-5 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-3 border-b border-slate-200 mb-8">
        <button
          onClick={() => setActiveTab('hotels')}
          className={`flex items-center gap-2 pb-3 font-bold text-sm border-b-2 transition-all ${
            activeTab === 'hotels'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Khách Sạn & Resort ({hotels.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('restaurants')}
          className={`flex items-center gap-2 pb-3 font-bold text-sm border-b-2 transition-all ${
            activeTab === 'restaurants'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Utensils className="w-4 h-4" />
          <span>Nhà Hàng Ẩm Thực ({restaurants.length})</span>
        </button>
      </div>

      {/* Grid: Form on Left, List on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Form Column */}
        <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          {activeTab === 'hotels' ? (
            <form onSubmit={handleCreateHotel} className="space-y-4">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-indigo-600" />
                <span>Đăng Ký Khách Sạn Mới</span>
              </h3>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tên khách sạn / Resort *</label>
                <input
                  type="text"
                  required
                  placeholder="Vd: Sông Hàn Luxury Riverside"
                  value={hotelForm.name}
                  onChange={(e) => setHotelForm({ ...hotelForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Thành phố *</label>
                  <select
                    value={hotelForm.city}
                    onChange={(e) => setHotelForm({ ...hotelForm, city: e.target.value })}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Đà Nẵng">Đà Nẵng</option>
                    <option value="Hạ Long">Hạ Long</option>
                    <option value="Sa Pa">Sa Pa</option>
                    <option value="Phú Quốc">Phú Quốc</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Xếp hạng sao</label>
                  <select
                    value={hotelForm.stars}
                    onChange={(e) => setHotelForm({ ...hotelForm, stars: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
                  >
                    <option value={3}>3 Sao</option>
                    <option value={4}>4 Sao</option>
                    <option value={5}>5 Sao Cao Cấp</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Địa chỉ chi tiết</label>
                <input
                  type="text"
                  placeholder="Vd: 25 Bạch Đằng, Hải Châu, Đà Nẵng"
                  value={hotelForm.address}
                  onChange={(e) => setHotelForm({ ...hotelForm, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Giá phòng / đêm (VND) *</label>
                  <input
                    type="number"
                    step="50000"
                    required
                    value={hotelForm.pricePerNight}
                    onChange={(e) => setHotelForm({ ...hotelForm, pricePerNight: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Số phòng sẵn có</label>
                  <input
                    type="number"
                    value={hotelForm.availableRooms}
                    onChange={(e) => setHotelForm({ ...hotelForm, availableRooms: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tiện ích (phân tách bởi dấu phẩy)</label>
                <input
                  type="text"
                  placeholder="Bể bơi, Bãi biển riêng, Buffet sáng, Spa"
                  value={hotelForm.amenities}
                  onChange={(e) => setHotelForm({ ...hotelForm, amenities: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-indigo-600/20"
              >
                Lưu Khách Sạn Vào Catalog
              </button>
            </form>
          ) : (
            <form onSubmit={handleCreateRestaurant} className="space-y-4">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-indigo-600" />
                <span>Đăng Ký Nhà Hàng Ẩm Thực Mới</span>
              </h3>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tên Nhà Hàng *</label>
                <input
                  type="text"
                  required
                  placeholder="Vd: Ẩm Thực Chợ Đêm Helio"
                  value={resForm.name}
                  onChange={(e) => setResForm({ ...resForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Thành phố *</label>
                <select
                  value={resForm.city}
                  onChange={(e) => setResForm({ ...resForm, city: e.target.value })}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
                >
                  <option value="Đà Nẵng">Đà Nẵng</option>
                  <option value="Hạ Long">Hạ Long</option>
                  <option value="Sa Pa">Sa Pa</option>
                  <option value="Hội An">Hội An</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Phong Cách Ẩm Thực</label>
                <input
                  type="text"
                  placeholder="Vd: Đặc sản hải sản tươi sống, Mì Quảng, Bánh tráng cuốn"
                  value={resForm.cuisineType}
                  onChange={(e) => setResForm({ ...resForm, cuisineType: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Chi phí trung bình / người (VND)</label>
                <input
                  type="number"
                  step="10000"
                  value={resForm.averageCostPerPerson}
                  onChange={(e) => setResForm({ ...resForm, averageCostPerPerson: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-indigo-600/20"
              >
                Lưu Nhà Hàng Vào Catalog
              </button>
            </form>
          )}
        </div>

        {/* List Column */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>DỮ LIỆU ĐANG LƯU TRỮ TRONG CATALOG DB (MONGODB)</span>
            <span>{activeTab === 'hotels' ? hotels.length : restaurants.length} cơ sở</span>
          </div>

          {activeTab === 'hotels' ? (
            <div className="space-y-3">
              {hotels.map((h) => (
                <div key={h.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-slate-900 text-sm">{h.name}</h4>
                      <span className="flex items-center text-amber-500 text-xs font-bold">
                        <Star className="w-3 h-3 fill-amber-400" /> {h.stars}★
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{h.address}</p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {h.amenities?.slice(0, 3).map((a, i) => (
                        <span key={i} className="text-[10px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                          {a}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs text-slate-400 block">Còn {h.availableRooms} phòng</span>
                    <span className="text-sm font-extrabold text-indigo-600">{formatPrice(h.pricePerNight)}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {restaurants.map((r) => (
                <div key={r.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between gap-4">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{r.name}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">{r.city} • {r.cuisineType}</p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {r.specialties?.map((s, i) => (
                        <span key={i} className="text-[10px] font-medium bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs text-slate-400 block">Ước tính / người</span>
                    <span className="text-sm font-extrabold text-indigo-600">{formatPrice(r.averageCostPerPerson)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

