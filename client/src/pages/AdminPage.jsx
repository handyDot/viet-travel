import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import AdminSidebar from "../components/admin/AdminSidebar";
import { ConfirmDialog, adminFetch } from "../components/admin/adminShared";
import OrdersTab from "../components/admin/tabs/OrdersTab";
import TransactionsTab from "../components/admin/tabs/TransactionsTab";
import UsersTab from "../components/admin/tabs/UsersTab";
import TopologyTab from "../components/admin/tabs/TopologyTab";
import EventsTab from "../components/admin/tabs/EventsTab";
import BannersTab from "../components/admin/banners/BannersTab";
import ToursTab from "../components/admin/catalog/ToursTab";
import DestinationsTab from "../components/admin/catalog/DestinationsTab";
import HotelsTab from "../components/admin/catalog/HotelsTab";
import FlightsTab from "../components/admin/catalog/FlightsTab";
import CombosTab from "../components/admin/catalog/CombosTab";

const VALID_TABS = [
  "topology",
  "events",
  "orders",
  "users",
  "transactions",
  "tours",
  "destinations",
  "hotels",
  "flights",
  "combos",
  "banners",
];

const PAGE_META = {
  orders: {
    title: "Đơn hàng",
    desc: "Theo dõi đơn đặt tour và tiến trình thanh toán của từng đơn.",
  },
  transactions: {
    title: "Giao dịch",
    desc: "Đối soát thanh toán trực tuyến với mã giao dịch ngân hàng.",
  },
  tours: {
    title: "Tour du lịch Việt Nam",
    desc: "Thêm mới, chỉnh sửa, ẩn/hiện, xóa và cập nhật hình ảnh các tour du lịch trong nước.",
  },
  destinations: {
    title: "Điểm đến Việt Nam",
    desc: "Thêm mới, chỉnh sửa, ẩn/hiện và cập nhật hình ảnh các điểm đến hiển thị trên trang chủ.",
  },
  hotels: {
    title: "Khách sạn & Resort",
    desc: "Quản lý cơ sở lưu trú, hạng sao, giá phòng mỗi đêm và hình ảnh khách sạn/resort.",
  },
  flights: {
    title: "Vé máy bay nội địa",
    desc: "Quản lý lịch bay, hãng hàng không, giá gốc chặng, giờ bay, số ghế mở bán và trạng thái hiển thị.",
  },
  combos: {
    title: "Combo tiết kiệm",
    desc: "Quản lý các gói combo vé máy bay/xe kèm khách sạn và ưu đãi giảm giá.",
  },
  banners: {
    title: "Banner trang chủ",
    desc: "Chỉnh sửa banner và trang giới thiệu tour hiển thị ở đầu trang chủ.",
  },
  users: {
    title: "Người dùng",
    desc: "Tài khoản và vai trò của người dùng trong hệ thống.",
  },
  topology: {
    title: "Trạng thái dịch vụ",
    desc: "Tình trạng hoạt động và kết nối của các phân hệ trong hệ thống.",
  },
  events: {
    title: "Nhật ký hệ thống",
    desc: "Hoạt động đặt chỗ và thanh toán được ghi nhận theo thời gian thực.",
  },
};

const ENDPOINTS = [
  "/api/v1/system/topology",
  "/api/v1/system/events",
  "/api/v1/bookings?scope=admin",
  "/api/v1/auth/users",
  "/api/v1/payments/transactions",
  "/api/v1/catalog/banners?all=true",
  "/api/v1/catalog/tours?all=true",
  "/api/v1/catalog/destinations?all=true",
  "/api/v1/catalog/hotels?all=true",
  "/api/v1/catalog/flights?all=true",
  "/api/v1/catalog/combos?all=true",
];

export default function AdminPage({
  currentUser,
  onNavigateHome,
  onLogout,
  eventCount = 0,
}) {
  const navigate = useNavigate();
  const { tab: urlTab } = useParams();
  const goHome = onNavigateHome || (() => navigate("/"));

  const [activeTab, setActiveTabState] = useState(() =>
    urlTab && VALID_TABS.includes(urlTab) ? urlTab : "orders",
  );

  useEffect(() => {
    if (urlTab && VALID_TABS.includes(urlTab) && urlTab !== activeTab) {
      setActiveTabState(urlTab);
    }
  }, [urlTab, activeTab]);

  const handleTabChange = (tabId) => {
    setActiveTabState(tabId);
    navigate(`/admin/${tabId}`, { replace: true });
  };

  const [topology, setTopology] = useState(null);
  const [events, setEvents] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [tours, setTours] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [flights, setFlights] = useState([]);
  const [combos, setCombos] = useState([]);
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [authError, setAuthError] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [bannerToast, setBannerToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showBannerToast = (msg, explicitType) => {
    const cleanText = String(msg || "").replace(/^[^\p{L}\p{N}]+/u, "");
    const lower = cleanText.toLowerCase();
    const type =
      explicitType ||
      (String(msg || "").startsWith("❌") ||
      lower.startsWith("lỗi") ||
      lower.startsWith("không ")
        ? "error"
        : "success");
    setBannerToast({ type, text: cleanText });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setBannerToast(null), 4000);
  };

  // background=true: tải ngầm, không bật spinner để tránh nhấp nháy mỗi lần tự làm mới
  const fetchData = async (background = false) => {
    if (!background) setLoading(true);
    let unauthorizedCount = 0;
    const results = await Promise.allSettled(
      ENDPOINTS.map(async (url) => {
        const res = await adminFetch(url);
        if (!res.ok) {
          if (res.status === 401 || res.status === 403) {
            unauthorizedCount += 1;
          }
          throw new Error(`HTTP ${res.status}`);
        }
        return res.json();
      }),
    );
    const [top, evt, ord, usr, tx, ban, trs, dst, htl, flt, cmb] = results.map((r) =>
      r.status === "fulfilled" && r.value?.success ? r.value : null,
    );
    if (top) setTopology(top);
    if (evt) setEvents(evt.events || []);
    if (ord) setOrders(ord.data || []);
    if (usr) setUsers(usr.data || []);
    if (tx) setTransactions(tx.data || []);
    if (ban) setBanners(ban.data || []);
    if (trs) setTours(trs.data || []);
    if (dst) setDestinations(dst.data || []);
    if (htl) setHotels(htl.data || []);
    if (flt) setFlights(flt.data || []);
    if (cmb) setCombos(cmb.data || []);

    const failed = [top, evt, ord, usr, tx, ban, trs, dst, htl, flt, cmb].filter(
      (x) => !x,
    ).length;
    setAuthError(unauthorizedCount > 0);
    setFetchError(
      unauthorizedCount > 0
        ? "Phiên đăng nhập Quản trị viên đã hết hạn hoặc chữ ký JWT không khớp. Vui lòng đăng xuất và đăng nhập lại"
        : failed
          ? `${failed}/${ENDPOINTS.length} nguồn dữ liệu chưa phản hồi`
          : null,
    );
    if (failed < ENDPOINTS.length) setLastUpdated(new Date());
    setLoading(false);
    setInitialLoading(false);
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => {
      if (!document.hidden) fetchData(true);
    }, 10000);
    return () => {
      clearInterval(interval);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const counts = {
    orders: orders.length,
    transactions: transactions.length,
    tours: tours.length,
    destinations: destinations.length,
    hotels: hotels.length,
    flights: flights.length,
    combos: combos.length,
    banners: banners.length,
    users: users.length,
    events: events.length,
    topology: topology?.services?.length,
  };
  const serviceCount = topology?.services?.length ?? 0;

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 flex flex-col">
      {/* Toast Notification */}
      {bannerToast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 right-4 sm:right-6 z-[70] max-w-sm text-white text-sm font-medium px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 animate-in slide-in-from-bottom-4 ${
            bannerToast.type === "error" ? "bg-rose-700" : "bg-slate-900"
          }`}
        >
          {bannerToast.type === "error" ? (
            <XCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          )}
          <span>{bannerToast.text}</span>
        </div>
      )}

      <ConfirmDialog
        state={confirmState}
        onClose={() => setConfirmState(null)}
      />

      {/* Main Layout: Left Sidebar + Right Content Area */}
      <div className="flex flex-col lg:flex-row gap-6 items-start flex-1">
        <AdminSidebar
          activeTab={activeTab}
          onTabChange={handleTabChange}
          counts={counts}
          fetchError={fetchError}
          serviceCount={serviceCount}
          lastUpdated={lastUpdated}
          currentUser={currentUser}
          onNavigateHome={goHome}
          onLogout={onLogout}
          eventCount={eventCount}
        />

        <section className="flex-1 min-w-0 w-full space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                {PAGE_META[activeTab]?.title || "Bảng điều khiển"}
              </h2>
              <p className="text-sm text-slate-500 mt-1 max-w-2xl">
                {PAGE_META[activeTab]?.desc || ""}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {lastUpdated && (
                <span className="hidden md:inline text-xs text-slate-400">
                  Cập nhật lúc {lastUpdated.toLocaleTimeString("vi-VN")}
                </span>
              )}
              <button
                type="button"
                onClick={() => fetchData()}
                disabled={loading}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-sm font-semibold transition cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-700"
              >
                <RefreshCw
                  className={`w-4 h-4 ${loading ? "animate-spin text-rose-600" : ""}`}
                />
                <span>{loading ? "Đang tải…" : "Làm mới"}</span>
              </button>
            </div>
          </div>

          {fetchError && (
            <div
              role="alert"
              className={`flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-sm ${
                authError
                  ? "border-rose-200 bg-rose-50 text-rose-900"
                  : "border-amber-200 bg-amber-50 text-amber-900"
              }`}
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                {authError
                  ? `${fetchError}.`
                  : `${fetchError}. Dữ liệu đang hiển thị có thể chưa mới nhất.`}
              </span>
              {authError && onLogout ? (
                <button
                  type="button"
                  onClick={onLogout}
                  className="ml-auto font-semibold underline underline-offset-2 cursor-pointer"
                >
                  Đăng xuất & đăng nhập lại
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => fetchData()}
                  className="ml-auto font-semibold underline underline-offset-2 cursor-pointer"
                >
                  Thử lại
                </button>
              )}
            </div>
          )}

          {activeTab === "topology" && (
            <TopologyTab topology={topology} initialLoading={initialLoading} />
          )}

          {activeTab === "events" && <EventsTab events={events} />}

          {activeTab === "orders" && (
            <OrdersTab orders={orders} loading={initialLoading} />
          )}

          {activeTab === "users" && (
            <UsersTab users={users} loading={initialLoading} />
          )}

          {activeTab === "transactions" && (
            <TransactionsTab
              transactions={transactions}
              loading={initialLoading}
            />
          )}

          {activeTab === "tours" && (
            <ToursTab
              tours={tours}
              setTours={setTours}
              askConfirm={setConfirmState}
              hasConfirmOpen={Boolean(confirmState)}
              showToast={showBannerToast}
            />
          )}

          {activeTab === "destinations" && (
            <DestinationsTab
              destinations={destinations}
              setDestinations={setDestinations}
              askConfirm={setConfirmState}
              hasConfirmOpen={Boolean(confirmState)}
              showToast={showBannerToast}
            />
          )}

          {activeTab === "hotels" && (
            <HotelsTab
              hotels={hotels}
              setHotels={setHotels}
              askConfirm={setConfirmState}
              hasConfirmOpen={Boolean(confirmState)}
              showToast={showBannerToast}
            />
          )}

          {activeTab === "flights" && (
            <FlightsTab
              flights={flights}
              setFlights={setFlights}
              askConfirm={setConfirmState}
              hasConfirmOpen={Boolean(confirmState)}
              showToast={showBannerToast}
            />
          )}

          {activeTab === "combos" && (
            <CombosTab
              combos={combos}
              setCombos={setCombos}
              askConfirm={setConfirmState}
              hasConfirmOpen={Boolean(confirmState)}
              showToast={showBannerToast}
            />
          )}

          {activeTab === "banners" && (
            <BannersTab
              banners={banners}
              setBanners={setBanners}
              askConfirm={setConfirmState}
              hasConfirmOpen={Boolean(confirmState)}
              showBannerToast={showBannerToast}
            />
          )}

          <footer className="mt-10 pt-5 border-t border-slate-200 text-xs text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>BambooTravel Admin Portal, phiên bản 1.0.0</span>
            <span>
              {serviceCount > 0
                ? `${serviceCount} phân hệ đang kết nối`
                : "Chưa có dữ liệu dịch vụ"}
            </span>
          </footer>
        </section>
      </div>
    </div>
  );
}
