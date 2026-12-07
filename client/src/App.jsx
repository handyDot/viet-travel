import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Routes,
  Route,
  useNavigate,
  useLocation,
  Navigate,
} from "react-router-dom";

// 1. Pages (Route-level Views)
import {
  HomePage,
  TourDetailPage,
  DestinationDetailPage,
  HotelDetailPage,
  ComboDetailPage,
  BookingPage,
  PaymentPage,
  AccountPage,
  AdminPage,
  TourSearchResultsPage,
  HotelSearchResultsPage,
  FlightSearchResultsPage,
  ComboSearchResultsPage,
} from "./pages";

// 2. Layout & Navigation Components
import { MainHeader, MainFooter } from "./components/layout";

// 3. Authentication & Account Modals
import { AuthModal } from "./components/auth";

// 5. Intelligent AI Itinerary Generation Components
import { AiAssistantWidget } from "./components/itinerary";

// 6. Transport & Flight Components
import { FlightSearchWidget, FlightBookingModal } from "./components/transport";

// 7. Hotel & Resort Search Components
import { HotelSearchWidget } from "./components/hotel";

// 8. Tour Search & Quick View Components
import { TourSearchWidget, TourQuickViewModal } from "./components/tour";

// 9. Combo Search Components
import { ComboSearchWidget } from "./components/combo";

const AUTH_ROUTES = [
  "/login",
  "/register",
  "/forgot-password",
  "/auth",
  "/reset-password",
];

function RequireAdmin({ currentUser, onUnauthorized, children }) {
  const isAdmin = Boolean(currentUser && currentUser.role === "ADMIN");

  useEffect(() => {
    if (!isAdmin) {
      onUnauthorized?.();
    }
  }, [isAdmin, onUnauthorized]);

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const latestLocationRef = useRef(location);
  latestLocationRef.current = location;

  // Authentication State (Identity Service)
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem("bambootravel_user");
      const token = localStorage.getItem("bambootravel_token");
      if (saved && token) {
        return JSON.parse(saved);
      }
      if (saved && !token) {
        localStorage.removeItem("bambootravel_user");
      }
      return null;
    } catch {
      return null;
    }
  });
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState("login");

  // Consumer Data & Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCity, setSelectedCity] = useState("TP. Hồ Chí Minh");
  const [serverTours, setServerTours] = useState([]);
  const [eventCount, setEventCount] = useState(0);

  // Modals state
  const [introTour, setIntroTour] = useState(null);
  const [bookingCount, setBookingCount] = useState(0);

  // Flight Search & Booking States
  const [flightSearchParams, setFlightSearchParams] = useState({
    tripType: "roundtrip",
    origin: "TP HCM (SGN)",
    destination: "Hà Nội (HAN)",
    departDate: "2026-11-08",
    returnDate: "2026-11-09",
    passengers: { adults: 2, children: 0, infants: 0 },
  });
  const [flightBookingData, setFlightBookingData] = useState(null);
  const [showFlightBookingModal, setShowFlightBookingModal] = useState(false);

  // Hotel Search & Booking States
  const [hotelSearchParams, setHotelSearchParams] = useState({
    destination: "Vũng Tàu",
    checkIn: "2026-11-14",
    checkOut: "2026-11-15",
    nights: 1,
    rooms: 1,
    guests: { adults: 2, children: 0 },
  });

  // Tour Search & Booking States
  const [tourSearchParams, setTourSearchParams] = useState({
    tripType: "domestic",
    departure: "Tất cả",
    destination: "Tất cả",
    departDate: "",
  });

  // Combo Deals Search & Booking States
  const [comboSearchParams, setComboSearchParams] = useState({
    comboType: "all",
    departure: "Tất cả",
    destination: "Tất cả",
    departDate: "2026-11-08",
    duration: "3 ngày 2 đêm",
  });

  // Toast notification
  const [toastState, setToastState] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((msg, type = "success") => {
    setToastState({ message: msg, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastState(null), 4500);
  }, []);

  const handleUnauthorizedAdmin = useCallback(() => {
    showToast(
      "Khu vực quản trị: Vui lòng đăng nhập bằng tài khoản Quản trị viên.",
      "error",
    );
  }, [showToast]);

  // Điều hướng bằng React Router
  const handleNavigateHome = () => {
    navigate("/");
  };

  const handleNavigateFlights = () => {
    navigate("/flights");
  };

  const handleNavigateHotels = () => {
    navigate("/hotels");
  };

  const handleNavigateTours = () => {
    navigate("/tours");
  };

  const handleNavigateCombos = () => {
    navigate("/combos");
  };

  const handleOpenAccount = (tab = "profile") => {
    navigate(tab ? `/account/${tab}` : "/account/profile");
  };

  const handleNavigateAdmin = (tab = "") => {
    if (currentUser?.role !== "ADMIN") {
      handleUnauthorizedAdmin();
      return;
    }
    navigate(tab ? `/admin/${tab}` : "/admin");
  };

  // Helper tạo query string sạch cho các trang kết quả tìm kiếm
  const buildSearchPath = (basePath, entries) => {
    const query = new URLSearchParams();
    Object.entries(entries).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") {
        query.set(k, String(v));
      }
    });
    const qs = query.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  // Handle Combo Deals Search -> /combos/search?...
  const handleComboSearch = (params) => {
    setComboSearchParams(params);
    navigate(
      buildSearchPath("/combos/search", {
        comboType: params.comboType,
        departure: params.departure,
        destination: params.destination,
        departDate: params.departDate,
        duration: params.duration,
      }),
    );
  };

  // Handle Tour Search -> /tours/search?...
  const handleTourSearch = (params) => {
    setTourSearchParams(params);
    navigate(
      buildSearchPath("/tours/search", {
        departure: params.departure,
        destination: params.destination,
        departDate: params.departDate,
      }),
    );
  };

  // Handle Flight Search -> /flights/search?...
  const handleFlightSearch = (params) => {
    setFlightSearchParams(params);
    navigate(
      buildSearchPath("/flights/search", {
        tripType: params.tripType,
        origin: params.origin,
        destination: params.destination,
        departDate: params.departDate,
        returnDate: params.returnDate,
        adults: params.passengers?.adults ?? 2,
        children: params.passengers?.children ?? 0,
        infants: params.passengers?.infants ?? 0,
      }),
    );
  };

  // Handle Hotel Search -> /hotels/search?...
  const handleHotelSearch = (params) => {
    setHotelSearchParams(params);
    navigate(
      buildSearchPath("/hotels/search", {
        destination: params.destination,
        checkIn: params.checkIn,
        checkOut: params.checkOut,
        nights: params.nights ?? 1,
        rooms: params.rooms ?? 1,
        adults: params.guests?.adults ?? 2,
        children: params.guests?.children ?? 0,
      }),
    );
  };

  const hasAuthenticatedSession = useCallback(() => {
    try {
      return Boolean(currentUser && localStorage.getItem("bambootravel_token"));
    } catch {
      return false;
    }
  }, [currentUser]);

  // Điều hướng sang trang Đặt chỗ (/booking/:type/:id hoặc /booking)
  const navigateToBooking = (item, defaultType = "tour") => {
    if (!item) return;
    if (!hasAuthenticatedSession()) {
      showToast("Vui lòng đăng nhập để đặt dịch vụ.", "error");
      handleOpenAuth("login");
      return;
    }
    const itemType = item.bookingType || defaultType;
    const bookingItem = { ...item, bookingType: itemType };
    const targetPath = item.id
      ? `/booking/${encodeURIComponent(itemType)}/${encodeURIComponent(item.id)}`
      : "/booking";
    navigate(targetPath, { state: { bookingItem } });
  };

  // Điều hướng sang trang Thanh toán PayOS (/payment/:orderId)
  const navigateToPayment = (order) => {
    if (!order?.id) return;
    navigate(`/payment/${encodeURIComponent(order.id)}`, {
      state: { order },
    });
  };

  // Handle Book Hotel
  const handleBookHotel = (hotelBooking) => {
    navigateToBooking(hotelBooking, "hotel");
  };

  // Handle Book Flight
  const handleBookFlight = (bookingInfo) => {
    if (!hasAuthenticatedSession()) {
      showToast("Vui lòng đăng nhập để đặt vé máy bay.", "error");
      handleOpenAuth("login");
      return;
    }
    setFlightBookingData(bookingInfo);
    setShowFlightBookingModal(true);
  };

  // Handle Flight Proceed Payment -> Chuyển sang trang thanh toán PayOS (/payment/:orderId)
  const handleFlightProceedPayment = async (flightOrder) => {
    const token = (() => {
      try {
        return localStorage.getItem("bambootravel_token") || "";
      } catch {
        return "";
      }
    })();

    if (!currentUser || !token) {
      setShowFlightBookingModal(false);
      showToast("Vui lòng đăng nhập để đặt vé máy bay.", "error");
      handleOpenAuth("login");
      return;
    }

    setShowFlightBookingModal(false);
    const items = [
      {
        itemType: "FLIGHT",
        itemId: flightOrder.outbound?.id || `flt_${Date.now()}`,
        itemName: `Vé máy bay ${flightOrder.outbound?.airline || "BambooTravel"} (${flightOrder.outbound?.departureAirport} - ${flightOrder.outbound?.arrivalAirport})`,
        unitPrice: flightOrder.totalAmount,
        quantity: 1,
        checkInDate:
          flightSearchParams.departDate ||
          new Date().toISOString().split("T")[0],
      },
    ];

    try {
      const res = await fetch("/api/v1/bookings/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderId: flightOrder.id,
          customerName: flightOrder.customerName || currentUser.fullName,
          customerPhone: flightOrder.customerPhone || currentUser.phone,
          customerEmail: flightOrder.customerEmail || currentUser.email,
          totalAmount: flightOrder.totalAmount,
          items,
        }),
      });
      const json = await res.json();
      if (res.status === 401) {
        showToast("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.", "error");
        handleOpenAuth("login");
        return;
      }
      if (!res.ok || !json.success || !json.data) {
        showToast(json.message || "Đặt vé không thành công.", "error");
        return;
      }

      fetchBookingCount();
      navigateToPayment(json.data);
    } catch {
      showToast("Không thể kết nối máy chủ đặt vé lúc này.", "error");
    }
  };

  // Lấy số lượng đơn hàng đang chờ thanh toán trên icon giỏ hàng (CSDL PostgreSQL booking_db)
  const fetchBookingCount = useCallback(
    async (ordersOverride) => {
      const isPendingOrder = (o) =>
        o?.status === "PENDING_PAYMENT" || o?.status === "INITIATED";

      if (Array.isArray(ordersOverride)) {
        setBookingCount(ordersOverride.filter(isPendingOrder).length);
        return;
      }

      try {
        if (!currentUser?.email && !currentUser?.id) {
          setBookingCount(0);
          return;
        }
        const targetEmail = (currentUser?.email || "").trim().toLowerCase();
        const targetId = currentUser?.id
          ? String(currentUser.id).trim().toLowerCase()
          : "";
        const res = await fetch(
          `/api/v1/bookings?customerEmail=${encodeURIComponent(targetEmail)}&userId=${encodeURIComponent(currentUser?.id || "")}`,
        );
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          const pendingOrders = json.data.filter((o) => {
            if (!isPendingOrder(o)) return false;
            const matchesEmail =
              Boolean(targetEmail) &&
              (o.customerEmail || "").trim().toLowerCase() === targetEmail;
            const matchesUserId =
              Boolean(targetId) &&
              Boolean(o.userId) &&
              String(o.userId).trim().toLowerCase() === targetId;
            return matchesEmail || matchesUserId;
          });
          setBookingCount(pendingOrders.length);
        }
      } catch (err) {
        console.warn("Lỗi tải số lượng giỏ hàng:", err);
      }
    },
    [currentUser],
  );

  useEffect(() => {
    fetchBookingCount();
  }, [fetchBookingCount]);

  // Chỉ poll số sự kiện hệ thống khi đang ở phân hệ Admin với tài khoản ADMIN
  useEffect(() => {
    if (
      currentUser?.role !== "ADMIN" ||
      !location.pathname.startsWith("/admin")
    ) {
      return undefined;
    }
    const checkEvents = () => {
      let token = "";
      try {
        token = localStorage.getItem("bambootravel_token") || "";
      } catch {
        token = "";
      }
      fetch("/api/v1/system/events", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.success) setEventCount(data.totalEvents || 0);
        })
        .catch(() => {});
    };
    checkEvents();
    const interval = setInterval(checkEvents, 4000);
    return () => clearInterval(interval);
  }, [currentUser, location.pathname]);

  // Fetch Tours from API Gateway
  const fetchTours = useCallback(async () => {
    try {
      const res = await fetch("/api/tours");
      const data = await res.json();
      if (data.success) {
        setServerTours(data.data || []);
      }
    } catch {
      // Fallback
    }
  }, []);

  useEffect(() => {
    if (location.pathname === "/" || location.pathname === "/tours") {
      fetchTours();
    }
  }, [fetchTours, location.pathname]);

  // Handle Booking Created -> sync cart badge (BookingPage handles navigation)
  const handleBookingCreated = () => {
    fetchBookingCount();
  };

  // Nhận diện các đường dẫn Authentication của React Router
  const isAuthRoute = AUTH_ROUTES.includes(location.pathname);

  const getAuthTabFromPath = () => {
    if (location.pathname === "/register") return "register";
    if (
      location.pathname === "/forgot-password" ||
      location.pathname === "/reset-password"
    )
      return "forgot";
    return "login";
  };

  // Xác định vị trí nền (background location) để giữ nguyên giao diện trang web khi mở Modal
  const state = location.state;
  const backgroundLocation =
    state?.backgroundLocation || (isAuthRoute ? { pathname: "/" } : null);
  const isAuthModalOpen = isAuthRoute || showAuthModal;

  // Tự động cuộn lên đầu trang khi chuyển sang route mới (bỏ qua mở/đóng popup Auth)
  const scrollPathKey = isAuthRoute
    ? null
    : `${location.pathname}${location.search}`;
  const prevScrollPathKeyRef = useRef(scrollPathKey);

  useEffect(() => {
    if (!scrollPathKey) return;
    if (prevScrollPathKeyRef.current !== scrollPathKey) {
      prevScrollPathKeyRef.current = scrollPathKey;
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, [scrollPathKey]);

  // Điều hướng Auth: Luôn nối với React Router để URL hiển thị đúng /login, /register, /forgot-password
  const handleOpenAuth = (tab = "login") => {
    setAuthInitialTab(tab);
    const targetPath =
      tab === "register"
        ? "/register"
        : tab === "forgot"
          ? "/forgot-password"
          : "/login";
    navigate(targetPath, { state: { backgroundLocation: location } });
  };

  // Đóng Modal Auth: Trả lại URL về trang nền trước đó (chỉ khi thực sự còn ở Auth route)
  const handleCloseAuth = useCallback(() => {
    setShowAuthModal(false);
    const currentLoc = latestLocationRef.current;
    if (AUTH_ROUTES.includes(currentLoc.pathname)) {
      if (currentLoc.state?.backgroundLocation) {
        navigate(-1);
      } else {
        navigate("/", { replace: true });
      }
    }
  }, [navigate]);

  const handleLoginSuccess = (user, token) => {
    setCurrentUser(user);
    try {
      localStorage.setItem("bambootravel_user", JSON.stringify(user));
      if (token) localStorage.setItem("bambootravel_token", token);
    } catch {}
    showToast(
      `Xin chào ${user.fullName} (${user.role === "ADMIN" ? "Quản trị viên" : "Khách hàng"})!`,
    );
    setShowAuthModal(false);

    if (user.role === "ADMIN") {
      navigate("/admin", { replace: true });
    } else {
      if (
        location.state?.backgroundLocation &&
        location.state.backgroundLocation.pathname !== "/"
      ) {
        navigate(-1);
      } else {
        navigate("/", { replace: true });
      }
    }
  };

  const handleLogout = () => {
    const name = currentUser?.fullName || "bạn";
    setCurrentUser(null);
    try {
      localStorage.removeItem("bambootravel_user");
      localStorage.removeItem("bambootravel_token");
    } catch {}
    showToast(`Đã đăng xuất tài khoản ${name}.`, "info");
    navigate("/");
  };

  // Tính toán currentPath cho MainHeader dựa vào pathname của React Router
  const getHeaderCurrentPath = () => {
    const activePath = backgroundLocation?.pathname || location.pathname;
    if (activePath.startsWith("/flights")) return "FLIGHTS";
    if (activePath.startsWith("/hotels")) return "HOTELS";
    if (activePath.startsWith("/tours")) return "TOURS";
    if (activePath.startsWith("/combos")) return "COMBOS";
    if (activePath.startsWith("/account")) return "ACCOUNT";
    if (activePath.startsWith("/admin")) return "ADMIN";
    return "HOME";
  };

  // Header chung cho phân hệ khách hàng
  const renderCustomerHeader = () => (
    <MainHeader
      searchTerm={searchTerm}
      onSearchChange={setSearchTerm}
      bookingCount={bookingCount}
      onOpenBookings={() => {
        if (!hasAuthenticatedSession()) {
          showToast("Vui lòng đăng nhập để xem giỏ hàng và đơn đặt chỗ.", "info");
          handleOpenAuth("login");
          return;
        }
        handleOpenAccount("bookings");
      }}
      selectedCity={selectedCity}
      onSelectCity={setSelectedCity}
      currentUser={currentUser}
      onOpenAuth={(tab) => handleOpenAuth(tab)}
      onLogout={handleLogout}
      onNavigateHome={handleNavigateHome}
      onOpenAccount={handleOpenAccount}
      onNavigateFlights={handleNavigateFlights}
      onNavigateHotels={handleNavigateHotels}
      onNavigateTours={handleNavigateTours}
      onNavigateCombos={handleNavigateCombos}
      onNavigateAdmin={handleNavigateAdmin}
      currentPath={getHeaderCurrentPath()}
    />
  );

  const renderAccountElement = () => (
    <>
      {renderCustomerHeader()}
      <main className="flex-1 bg-brand-lightBg">
        <AccountPage
          currentUser={currentUser}
          onUpdateUser={(updated) => {
            setCurrentUser(updated);
            try {
              localStorage.setItem(
                "bambootravel_user",
                JSON.stringify(updated),
              );
            } catch {}
            showToast("Cập nhật thông tin tài khoản thành công.", "success");
          }}
          onShowToast={showToast}
          onOpenPayment={(order) => navigateToPayment(order)}
          onOrderUpdated={fetchBookingCount}
          onNavigateHome={handleNavigateHome}
        />
      </main>
      <MainFooter onNavigateAdmin={handleNavigateAdmin} />
    </>
  );

  return (
    <div className="min-h-screen flex flex-col bg-cream text-slate-800">
      {/* Toast Notification */}
      {toastState && (
        <div
          role="status"
          aria-live="polite"
          className="rise-in fixed inset-x-0 bottom-6 z-[60] mx-auto flex w-fit max-w-[92vw] items-center gap-3 rounded-full bg-brand-ink py-3 pl-4 pr-6 text-sm text-cream shadow-2xl"
        >
          <span
            aria-hidden="true"
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${
              toastState.type === "error"
                ? "bg-terracotta-400"
                : toastState.type === "info"
                  ? "bg-cream/60"
                  : "bg-bamboo-300"
            }`}
          />
          <span>{toastState.message}</span>
        </div>
      )}

      {/* =========================================================================
          REACT ROUTER CONFIGURATION: ĐIỀU HƯỚNG THEO ĐƯỜNG DẪN URL
          ========================================================================= */}
      <Routes location={backgroundLocation || location}>
        {/* 1. TRANG CHỦ KHÁCH HÀNG (HOME VIEW) */}
        <Route
          path="/"
          element={
            <>
              {renderCustomerHeader()}
              <main className="flex-1">
                <HomePage
                  serverTours={serverTours}
                  onSelectIntroTour={(t) => setIntroTour(t)}
                  onBookTour={(t) => navigateToBooking(t, "tour")}
                  onBookCombo={(c) => navigateToBooking(c, "combo")}
                  onViewMoreTours={handleNavigateTours}
                  onViewMoreCombos={handleNavigateCombos}
                />
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />

        {/* 2. TRANG TOUR DU LỊCH TRỌN GÓI (/tours, /tours/search, /tours/:id) */}
        <Route
          path="/tours"
          element={
            <>
              {renderCustomerHeader()}
              <main className="relative flex-1 bg-brand-lightBg">
                <TourSearchWidget
                  initialValues={tourSearchParams}
                  onSearch={handleTourSearch}
                  standaloneHero={true}
                />
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />
        <Route
          path="/tours/search"
          element={
            <>
              {renderCustomerHeader()}
              <main className="relative flex-1 bg-brand-lightBg">
                <TourSearchResultsPage
                  fallbackParams={tourSearchParams}
                  onBackToHome={handleNavigateHome}
                  onBookTour={(tour) => navigateToBooking(tour, "tour")}
                />
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />

        <Route
          path="/tours/:id"
          element={
            <>
              {renderCustomerHeader()}
              <main className="flex-1 bg-brand-lightBg">
                <TourDetailPage
                  onBookTour={(tour) => navigateToBooking(tour, "tour")}
                />
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />

        <Route
          path="/destinations/:id"
          element={
            <>
              {renderCustomerHeader()}
              <main className="flex-1 bg-brand-lightBg">
                <DestinationDetailPage
                  onBookTour={(tour) => navigateToBooking(tour, "tour")}
                  onBookHotel={handleBookHotel}
                />
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />

        {/* 2. TRANG VÉ MÁY BAY & XE (/flights & /flights/search) */}
        <Route
          path="/flights"
          element={
            <>
              {renderCustomerHeader()}
              <main className="relative flex-1 bg-brand-lightBg">
                <FlightSearchWidget
                  initialValues={flightSearchParams}
                  onSearch={handleFlightSearch}
                  standaloneHero={true}
                />
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />
        <Route
          path="/flights/search"
          element={
            <>
              {renderCustomerHeader()}
              <main className="relative flex-1 bg-brand-lightBg">
                <FlightSearchResultsPage
                  fallbackParams={flightSearchParams}
                  onBackToHome={handleNavigateHome}
                  onBookFlight={handleBookFlight}
                />
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />

        {/* 3. TRANG KHÁCH SẠN & RESORT (/hotels, /hotels/search, /hotels/:id) */}
        <Route
          path="/hotels"
          element={
            <>
              {renderCustomerHeader()}
              <main className="relative flex-1 bg-brand-lightBg">
                <HotelSearchWidget
                  initialValues={hotelSearchParams}
                  onSearch={handleHotelSearch}
                  standaloneHero={true}
                />
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />
        <Route
          path="/hotels/search"
          element={
            <>
              {renderCustomerHeader()}
              <main className="relative flex-1 bg-brand-lightBg">
                <HotelSearchResultsPage
                  fallbackParams={hotelSearchParams}
                  onBackToHome={handleNavigateHome}
                  onBookHotel={handleBookHotel}
                />
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />
        <Route
          path="/hotels/:id"
          element={
            <>
              {renderCustomerHeader()}
              <main className="flex-1 bg-brand-lightBg">
                <HotelDetailPage onBookHotel={handleBookHotel} />
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />

        {/* 4. TRANG COMBO TIẾT KIỆM (/combos, /combos/search, /combos/:id) */}
        <Route
          path="/combos"
          element={
            <>
              {renderCustomerHeader()}
              <main className="relative flex-1 bg-brand-lightBg">
                <ComboSearchWidget
                  initialValues={comboSearchParams}
                  onSearch={handleComboSearch}
                  standaloneHero={true}
                />
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />
        <Route
          path="/combos/search"
          element={
            <>
              {renderCustomerHeader()}
              <main className="relative flex-1 bg-brand-lightBg">
                <ComboSearchResultsPage
                  fallbackParams={comboSearchParams}
                  onBackToHome={handleNavigateHome}
                  onBookCombo={(combo) => navigateToBooking(combo, "combo")}
                />
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />
        <Route
          path="/combos/:id"
          element={
            <>
              {renderCustomerHeader()}
              <main className="flex-1 bg-brand-lightBg">
                <ComboDetailPage
                  onBookCombo={(combo) => navigateToBooking(combo, "combo")}
                />
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />

        {/* 4.5 TRANG ĐẶT CHỖ & THANH TOÁN PAYOS (/booking, /booking/:type/:id, /payment/:orderId) */}
        <Route
          path="/booking"
          element={
            <>
              {renderCustomerHeader()}
              <main className="flex-1 bg-brand-lightBg">
                <BookingPage
                  currentUser={currentUser}
                  onBookingCreated={handleBookingCreated}
                  onRequireAuth={() => handleOpenAuth("login")}
                />
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />
        <Route
          path="/booking/:type/:id"
          element={
            <>
              {renderCustomerHeader()}
              <main className="flex-1 bg-brand-lightBg">
                <BookingPage
                  currentUser={currentUser}
                  onBookingCreated={handleBookingCreated}
                  onRequireAuth={() => handleOpenAuth("login")}
                />
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />
        <Route
          path="/payment/:orderId"
          element={
            <>
              {renderCustomerHeader()}
              <main className="flex-1 bg-brand-lightBg">
                <PaymentPage
                  onPaymentDone={() => {
                    fetchBookingCount();
                  }}
                />
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />

        {/* 5. TRANG QUẢN LÝ TÀI KHOẢN CÁ NHÂN (/account & /account/:tab) */}
        <Route path="/account" element={renderAccountElement()} />
        <Route path="/account/:tab" element={renderAccountElement()} />

        {/* 5. PHÂN HỆ XÁC THỰC: ĐÃ ĐỒNG BỘ HOÀN TOÀN SANG POPUP MODAL NỐI REACT ROUTER */}
        <Route path="/auth" element={<Navigate to="/" replace />} />
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="/register" element={<Navigate to="/" replace />} />
        <Route path="/forgot-password" element={<Navigate to="/" replace />} />
        <Route path="/reset-password" element={<Navigate to="/" replace />} />

        {/* 6. PHÂN HỆ QUẢN TRỊ VIÊN HỆ THỐNG SOA (/admin & /admin/:tab) - BẮT BUỘC QUYỀN ADMIN */}
        <Route
          path="/admin"
          element={
            <RequireAdmin
              currentUser={currentUser}
              onUnauthorized={handleUnauthorizedAdmin}
            >
              <main className="flex-1 bg-brand-lightBg flex flex-col min-h-screen">
                <AdminPage
                  currentUser={currentUser}
                  onNavigateHome={handleNavigateHome}
                  onLogout={handleLogout}
                  eventCount={eventCount}
                />
              </main>
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/:tab"
          element={
            <RequireAdmin
              currentUser={currentUser}
              onUnauthorized={handleUnauthorizedAdmin}
            >
              <main className="flex-1 bg-brand-lightBg flex flex-col min-h-screen">
                <AdminPage
                  currentUser={currentUser}
                  onNavigateHome={handleNavigateHome}
                  onLogout={handleLogout}
                  eventCount={eventCount}
                />
              </main>
            </RequireAdmin>
          }
        />

        {/* 8. WILDCARD FALLBACK: Mọi đường dẫn không khớp đều về Trang Chủ */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* =========================================================================
          CÁC MODAL HỆ THỐNG DÙNG CHUNG (GLOBAL MODALS)
          ========================================================================= */}

      {/* Modal Giới Thiệu Tour Chi Tiết (Tour Quick View / Intro) */}
      {introTour && (
        <TourQuickViewModal
          tour={introTour}
          isOpen={Boolean(introTour)}
          onClose={() => setIntroTour(null)}
          onBookNow={(tour) => {
            setIntroTour(null);
            navigateToBooking(tour, "tour");
          }}
        />
      )}

      {/* Modal Đặt Vé Máy Bay */}
      {showFlightBookingModal && flightBookingData && (
        <FlightBookingModal
          isOpen={showFlightBookingModal}
          bookingData={flightBookingData}
          currentUser={currentUser}
          onClose={() => setShowFlightBookingModal(false)}
          onProceedPayment={handleFlightProceedPayment}
        />
      )}

      {/* Modal Đăng Nhập & Đăng Ký Tài Khoản (Identity Service) - Đồng bộ 100% với React Router */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={handleCloseAuth}
        initialTab={isAuthRoute ? getAuthTabFromPath() : authInitialTab}
        onLoginSuccess={handleLoginSuccess}
      />

      {/* Widget AI Trợ lý du lịch nổi góc dưới phải (Demo UI) */}
      <AiAssistantWidget />
    </div>
  );
}
