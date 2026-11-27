import React, { useState, useEffect, useCallback } from "react";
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
import { AuthModal, RoleSwitcherModal } from "./components/auth";

// 4. Booking & Cart Modals
import { MyBookingsModal } from "./components/booking";

// 5. Intelligent AI Itinerary Generation Components
import { ItineraryGeneratorModal } from "./components/itinerary";

// 6. Transport & Flight Components
import { FlightSearchWidget, FlightBookingModal } from "./components/transport";

// 7. Hotel & Resort Search Components
import { HotelSearchWidget } from "./components/hotel";

// 8. Tour Search & Quick View Components
import { TourSearchWidget, TourQuickViewModal } from "./components/tour";

// 9. Combo Search Components
import { ComboSearchWidget } from "./components/combo";

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  // Current Role: 'CONSUMER' | 'ADMIN'
  const [currentRole, setCurrentRole] = useState("CONSUMER");
  const [showRoleSwitcherModal, setShowRoleSwitcherModal] = useState(false);

  // Authentication State (Identity Service)
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem("vietvoyage_user");
      return saved
        ? JSON.parse(saved)
        : {
            id: "c0000000-0000-0000-0000-000000000001",
            fullName: "Nguyễn Văn An",
            email: "khachhang@gmail.com",
            role: "CONSUMER",
            phone: "0905556666",
          };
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
  const [showBookingsModal, setShowBookingsModal] = useState(false);
  const [showItineraryModal, setShowItineraryModal] = useState(false);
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
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4500);
  };

  // Tự động đồng bộ currentRole theo đường dẫn URL khi người dùng F5 hoặc gõ URL trực tiếp
  useEffect(() => {
    if (location.pathname.startsWith("/admin")) {
      setCurrentRole("ADMIN");
    } else {
      setCurrentRole("CONSUMER");
    }
  }, [location.pathname]);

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

  const handleOpenAccount = () => {
    navigate("/account");
  };

  const handleNavigateAdmin = (tab = "") => {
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
    showToast(
      `🎁 Đang tìm kiếm gói combo tiết kiệm từ ${params.departure} đến ${params.destination}...`,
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
    showToast(
      `🎯 Đang tìm kiếm tour du lịch khởi hành từ ${params.departure} đến ${params.destination}...`,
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
    showToast(
      `✈ Đang tìm kiếm chuyến bay từ ${params.origin} đến ${params.destination}...`,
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
    showToast(
      `🏨 Đang tìm kiếm khách sạn & resort tại ${params.destination}...`,
    );
  };

  // Điều hướng sang trang Đặt chỗ (/booking/:type/:id hoặc /booking)
  const navigateToBooking = (item, defaultType = "tour") => {
    if (!item) return;
    const itemType = item.bookingType || defaultType;
    const bookingItem = { ...item, bookingType: itemType };
    const targetPath = item.id
      ? `/booking/${encodeURIComponent(itemType)}/${encodeURIComponent(item.id)}`
      : "/booking";
    navigate(targetPath, { state: { bookingItem } });
  };

  // Điều hướng sang trang Thanh toán VietQR (/payment/:orderId)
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
    setFlightBookingData(bookingInfo);
    setShowFlightBookingModal(true);
  };

  // Handle Flight Proceed Payment -> Chuyển sang trang thanh toán VietQR (/payment/:orderId)
  const handleFlightProceedPayment = async (flightOrder) => {
    setShowFlightBookingModal(false);
    const items = [
      {
        itemType: "FLIGHT",
        itemId: flightOrder.outbound?.id || `flt_${Date.now()}`,
        itemName: `Vé máy bay ${flightOrder.outbound?.airline || "VietVoyage"} (${flightOrder.outbound?.departureAirport} - ${flightOrder.outbound?.arrivalAirport})`,
        unitPrice: flightOrder.totalAmount,
        quantity: 1,
        checkInDate:
          flightSearchParams.departDate ||
          new Date().toISOString().split("T")[0],
      },
    ];

    let paymentTarget = {
      id: flightOrder.id,
      customerName: flightOrder.customerName,
      customerPhone: flightOrder.customerPhone,
      customerEmail: flightOrder.customerEmail,
      totalAmount: flightOrder.totalAmount,
      items,
    };

    try {
      const res = await fetch("/api/v1/bookings/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: flightOrder.id,
          userId: currentUser?.id,
          customerName:
            flightOrder.customerName || currentUser?.fullName || "Khách hàng",
          customerPhone:
            flightOrder.customerPhone || currentUser?.phone || "0000000000",
          customerEmail: flightOrder.customerEmail || currentUser?.email || "",
          totalAmount: flightOrder.totalAmount,
          items,
        }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        paymentTarget = json.data;
      }
    } catch {
      // fallback to local order payload
    }

    fetchBookingCount();
    showToast(
      `🎉 Đã tạo đơn vé máy bay ${flightOrder.id}! Đang chuyển sang trang thanh toán VietQR...`,
    );
    navigateToPayment(paymentTarget);
  };

  // Lấy số lượng đơn hàng / giỏ hàng thực tế từ CSDL PostgreSQL (booking_db)
  const fetchBookingCount = useCallback(async () => {
    try {
      if (!currentUser?.email) {
        setBookingCount(0);
        return;
      }
      const targetEmail = currentUser.email.trim().toLowerCase();
      const res = await fetch(
        `/api/v1/bookings?customerEmail=${encodeURIComponent(targetEmail)}&userId=${encodeURIComponent(currentUser.id || "")}`,
      );
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        const activeOrders = json.data.filter(
          (o) =>
            o.status !== "CANCELLED" &&
            ((o.customerEmail || "").trim().toLowerCase() === targetEmail ||
              (currentUser.id && o.userId === currentUser.id)),
        );
        setBookingCount(activeOrders.length);
      }
    } catch (err) {
      console.warn("Lỗi tải số lượng giỏ hàng:", err);
    }
  }, [currentUser]);

  useEffect(() => {
    fetchBookingCount();
  }, [fetchBookingCount]);

  // Poll system events count for Admin metrics
  useEffect(() => {
    const checkEvents = () => {
      fetch("/api/v1/system/events")
        .then((res) => res.json())
        .then((data) => {
          if (data.success) setEventCount(data.totalEvents || 0);
        })
        .catch(() => {});
    };
    checkEvents();
    const interval = setInterval(checkEvents, 4000);
    return () => clearInterval(interval);
  }, []);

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

  // Handle Booking Created -> sync cart badge and show toast (BookingPage handles navigation)
  const handleBookingCreated = (newBooking) => {
    fetchBookingCount();
    showToast(
      `🎉 Tạo đơn thành công: ${newBooking.id}! Vui lòng quét mã VietQR để hoàn tất.`,
    );
  };

  // Handle Itinerary Book -> chuyển sang trang thanh toán VietQR
  const handleBookItinerary = async (itineraryData) => {
    try {
      const res = await fetch("/api/v1/bookings/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: currentUser?.fullName || "Khách hàng",
          customerEmail: currentUser?.email || "",
          customerPhone: currentUser?.phone || "0000000000",
          userId: currentUser?.id,
          items: [
            {
              itemType: "ITINERARY",
              itemId: `itin_${Date.now()}`,
              itemName: itineraryData.title,
              unitPrice: itineraryData.price,
              quantity: 1,
              checkInDate: new Date(Date.now() + 7 * 86400000)
                .toISOString()
                .split("T")[0],
            },
          ],
        }),
      });

      const data = await res.json();
      if (data.success && data.data) {
        fetchBookingCount();
        showToast(
          `🎉 Đã đặt lịch trình ${itineraryData.title}! Mã đơn: ${data.data.id}`,
        );
        navigateToPayment(data.data);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  // Nhận diện các đường dẫn Authentication của React Router
  const isAuthRoute =
    location.pathname === "/login" ||
    location.pathname === "/register" ||
    location.pathname === "/forgot-password" ||
    location.pathname === "/auth" ||
    location.pathname === "/reset-password";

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

  // Đóng Modal Auth: Trả lại URL về trang nền trước đó (hoặc về "/")
  const handleCloseAuth = () => {
    setShowAuthModal(false);
    if (isAuthRoute) {
      if (location.state?.backgroundLocation) {
        navigate(-1);
      } else {
        navigate("/", { replace: true });
      }
    }
  };

  const handleLoginSuccess = (user, token) => {
    setCurrentUser(user);
    setCurrentRole(user.role);
    try {
      localStorage.setItem("vietvoyage_user", JSON.stringify(user));
      if (token) localStorage.setItem("vietvoyage_token", token);
    } catch {}
    showToast(
      `🎉 Xin chào ${user.fullName} (${user.role === "ADMIN" ? "Quản Trị Viên" : "Khách Hàng"})!`,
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
    setCurrentRole("CONSUMER");
    try {
      localStorage.removeItem("vietvoyage_user");
      localStorage.removeItem("vietvoyage_token");
    } catch {}
    showToast(`👋 Đã đăng xuất tài khoản ${name}`);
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
      onOpenBookings={() => setShowBookingsModal(true)}
      onOpenAiAssistant={() => setShowItineraryModal(true)}
      selectedCity={selectedCity}
      onSelectCity={setSelectedCity}
      onOpenRoleSwitcher={() => setShowRoleSwitcherModal(true)}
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

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f7fb] text-slate-800 font-sans antialiased selection:bg-[#005baa] selection:text-white">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-16 right-6 z-50 bg-slate-900 text-white text-xs sm:text-sm font-semibold px-5 py-3.5 rounded-2xl shadow-2xl border border-slate-700 animate-in slide-in-from-bottom-5 duration-300 flex items-center gap-2">
          <span>{toastMessage}</span>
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
                  onSelectDestination={(dest) =>
                    showToast(`📍 Đã chọn điểm đến: ${dest.name}`)
                  }
                  onBookHotel={(hotel) => {
                    navigateToBooking(
                      {
                        id: hotel.id,
                        bookingType: "hotel",
                        name: hotel.name,
                        title: `Kỳ nghỉ dưỡng tại ${hotel.name} (${hotel.stars || 4} sao)`,
                        location: hotel.city,
                        duration: "3N2Đ",
                        price: hotel.pricePerNight,
                        pricePerNight: hotel.pricePerNight,
                        availableRooms: hotel.availableRooms,
                        rating: hotel.stars,
                        image: hotel.image || hotel.images?.[0] || "",
                        amenities: hotel.amenities,
                        transport: "Xe đưa đón sân bay",
                      },
                      "hotel",
                    );
                  }}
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
              <main className="flex-1 bg-[#f8fafc] relative z-20">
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
              <main className="flex-1 bg-[#f8fafc] relative z-20">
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
              <main className="flex-1 bg-[#f4f7fb]">
                <TourDetailPage
                  onBookTour={(tour) => navigateToBooking(tour, "tour")}
                  onOpenAiItinerary={(city) => {
                    setSelectedCity(city);
                    setShowItineraryModal(true);
                  }}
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
              <main className="flex-1 bg-[#f4f7fb]">
                <DestinationDetailPage
                  onOpenAiItinerary={(city) => {
                    setSelectedCity(city);
                    setShowItineraryModal(true);
                  }}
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
              <main className="flex-1 bg-[#f8fafc] relative z-20">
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
              <main className="flex-1 bg-[#f8fafc] relative z-20">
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
              <main className="flex-1 bg-[#f8fafc] relative z-20">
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
              <main className="flex-1 bg-[#f8fafc] relative z-20">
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
              <main className="flex-1 bg-[#f4f7fb]">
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
              <main className="flex-1 bg-[#f8fafc] relative z-20">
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
              <main className="flex-1 bg-[#f8fafc] relative z-20">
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
              <main className="flex-1 bg-[#f4f7fb]">
                <ComboDetailPage
                  onBookCombo={(combo) => navigateToBooking(combo, "combo")}
                />
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />

        {/* 4.5 TRANG ĐẶT CHỖ & THANH TOÁN VIETQR (/booking, /booking/:type/:id, /payment/:orderId) */}
        <Route
          path="/booking"
          element={
            <>
              {renderCustomerHeader()}
              <main className="flex-1 bg-[#f4f7fb]">
                <BookingPage
                  currentUser={currentUser}
                  onBookingCreated={handleBookingCreated}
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
              <main className="flex-1 bg-[#f4f7fb]">
                <BookingPage
                  currentUser={currentUser}
                  onBookingCreated={handleBookingCreated}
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
              <main className="flex-1 bg-[#f4f7fb]">
                <PaymentPage
                  onPaymentDone={(orderId) => {
                    showToast(
                      `✅ Đơn hàng ${orderId} đã được xác nhận thành công!`,
                    );
                    fetchBookingCount();
                  }}
                />
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />

        {/* 5. TRANG QUẢN LÝ TÀI KHOẢN CÁ NHÂN (/account) */}
        <Route
          path="/account"
          element={
            <>
              {renderCustomerHeader()}
              <main className="flex-1 bg-[#f4f7fb]">
                <AccountPage
                  currentUser={currentUser}
                  onUpdateUser={(updated) => {
                    setCurrentUser(updated);
                    try {
                      localStorage.setItem(
                        "vietvoyage_user",
                        JSON.stringify(updated),
                      );
                    } catch {}
                    showToast("✅ Đã lưu cập nhật thông tin cá nhân!");
                  }}
                  onLogout={handleLogout}
                  onOpenPayment={(order) => navigateToPayment(order)}
                  onNavigateHome={handleNavigateHome}
                  onNavigateAdmin={handleNavigateAdmin}
                />
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />

        {/* 5. PHÂN HỆ XÁC THỰC: ĐÃ ĐỒNG BỘ HOÀN TOÀN SANG POPUP MODAL NỐI REACT ROUTER */}
        <Route path="/auth" element={<Navigate to="/" replace />} />
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="/register" element={<Navigate to="/" replace />} />
        <Route path="/forgot-password" element={<Navigate to="/" replace />} />
        <Route path="/reset-password" element={<Navigate to="/" replace />} />

        {/* 6. PHÂN HỆ QUẢN TRỊ VIÊN HỆ THỐNG SOA (/admin & /admin/:tab) */}
        <Route
          path="/admin"
          element={
            <main className="flex-1 bg-[#f4f7fb] flex flex-col min-h-screen">
              <AdminPage
                currentUser={currentUser}
                onOpenRoleSwitcher={() => setShowRoleSwitcherModal(true)}
                onNavigateHome={handleNavigateHome}
                onLogout={handleLogout}
                eventCount={eventCount}
              />
            </main>
          }
        />
        <Route
          path="/admin/:tab"
          element={
            <main className="flex-1 bg-[#f4f7fb] flex flex-col min-h-screen">
              <AdminPage
                currentUser={currentUser}
                onOpenRoleSwitcher={() => setShowRoleSwitcherModal(true)}
                onNavigateHome={handleNavigateHome}
                onLogout={handleLogout}
                eventCount={eventCount}
              />
            </main>
          }
        />

        {/* 8. WILDCARD FALLBACK: Mọi đường dẫn không khớp đều về Trang Chủ */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* =========================================================================
          CÁC MODAL HỆ THỐNG DÙNG CHUNG (GLOBAL MODALS)
          ========================================================================= */}

      {/* Modal Chuyển Đổi Vai Trò Người Dùng (RBAC Role Switcher) */}
      <RoleSwitcherModal
        isOpen={showRoleSwitcherModal}
        onClose={() => setShowRoleSwitcherModal(false)}
        currentRole={!currentUser ? "GUEST" : currentRole}
        onSelectRole={(role) => {
          if (role === "GUEST") {
            handleLogout();
            showToast("Đã chuyển về trạng thái: Chưa đăng nhập");
            navigate("/");
          } else if (role === "ADMIN") {
            const adminUser = {
              id: "usr_admin_001",
              fullName: "Trần Quản Trị",
              email: "admin@dulich.vn",
              phone: "0909999888",
              role: "ADMIN",
            };
            setCurrentUser(adminUser);
            setCurrentRole("ADMIN");
            try {
              localStorage.setItem("vietvoyage_user", JSON.stringify(adminUser));
              localStorage.setItem("vietvoyage_token", "mock_admin_token_jwt");
            } catch {}
            showToast("Đã chuyển sang vai trò: Quản Trị Viên (Admin)");
            navigate("/admin");
          } else {
            const consumerUser = {
              id: "usr_consumer_001",
              fullName: "Nguyễn Văn An",
              email: "khachhang@gmail.com",
              phone: "0912345678",
              role: "CONSUMER",
            };
            setCurrentUser(consumerUser);
            setCurrentRole("CONSUMER");
            try {
              localStorage.setItem("vietvoyage_user", JSON.stringify(consumerUser));
              localStorage.setItem("vietvoyage_token", "mock_consumer_token_jwt");
            } catch {}
            showToast("Đã chuyển sang vai trò: Khách Hàng (Customer)");
            navigate("/");
          }
        }}
      />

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

      {/* Modal Sinh Lịch Trình Tự Động (Itinerary Service) */}
      <ItineraryGeneratorModal
        isOpen={showItineraryModal}
        onClose={() => setShowItineraryModal(false)}
        onBookItinerary={handleBookItinerary}
      />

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

      {/* Modal Giỏ Hàng & Danh Sách Đơn Đặt Chỗ (PostgreSQL booking_db) */}
      <MyBookingsModal
        isOpen={showBookingsModal}
        onClose={() => setShowBookingsModal(false)}
        currentUser={currentUser}
        onOpenPayment={(order) => navigateToPayment(order)}
        onOrderUpdated={fetchBookingCount}
      />

      {/* Modal Đăng Nhập & Đăng Ký Tài Khoản (Identity Service) - Đồng bộ 100% với React Router */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={handleCloseAuth}
        initialTab={isAuthRoute ? getAuthTabFromPath() : authInitialTab}
        onLoginSuccess={handleLoginSuccess}
      />
    </div>
  );
}
