import React, { useState, useEffect, useCallback } from "react";
import {
  Routes,
  Route,
  useNavigate,
  useLocation,
  Navigate,
} from "react-router-dom";

// 1. Layout & Navigation Components
import { MainHeader, MainFooter } from "./components/layout";

// 2. Authentication & Account Management Components
import {
  AuthModal,
  AccountView,
  RoleSwitcherModal,
} from "./components/auth";

// 3. Catalog, Search & Travel Package Components
import {
  DestinationCatalogView,
  AllInclusiveToursSection,
  FlashSaleSection,
  CombosSection,
} from "./components/catalog";

// 4. Booking & VietQR Payment Components
import {
  BookingModal,
  MyBookingsModal,
  VietQRPaymentModal,
} from "./components/booking";

// 5. Intelligent AI Itinerary Generation Components
import { ItineraryGeneratorModal } from "./components/itinerary";

// 6. Home, Marketing & Landing Page Sections
import { HeroPromoBanners, AboutUsSection } from "./components/home";

// 7. Provider Portal & Management Components
import { ProviderHeader, ProviderPortal } from "./components/provider";

// 8. Admin Portal & System Oversight Components
import { AdminPortal } from "./components/admin";

// 9. Transport & Flight Components
import {
  FlightSearchWidget,
  FlightSearchResultsView,
  FlightBookingModal,
} from "./components/transport";

// 10. Hotel & Resort Components
import { HotelSearchWidget, HotelSearchResultsView } from "./components/hotel";

// 11. Tour Search & Listing Components
import {
  TourSearchWidget,
  TourSearchResultsView,
  TourQuickViewModal,
} from "./components/tour";

// 12. Combo Deals Components
import { ComboSearchWidget, ComboSearchResultsView } from "./components/combo";

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  // Current Role: 'CONSUMER' | 'PROVIDER' | 'ADMIN'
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
  const [selectedTour, setSelectedTour] = useState(null);
  const [introTour, setIntroTour] = useState(null);
  const [showBookingsModal, setShowBookingsModal] = useState(false);
  const [showItineraryModal, setShowItineraryModal] = useState(false);
  const [paymentOrder, setPaymentOrder] = useState(null);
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
  const [hasSearchedFlights, setHasSearchedFlights] = useState(false);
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
  const [hasSearchedHotels, setHasSearchedHotels] = useState(false);

  // Tour Search & Booking States (Hình 1 & Hình 2)
  const [tourSearchParams, setTourSearchParams] = useState({
    tripType: "domestic",
    departure: "Tất cả",
    destination: "Tất cả",
    departDate: "2026-11-08",
  });
  const [hasSearchedTours, setHasSearchedTours] = useState(false);

  // Combo Deals Search & Booking States
  const [comboSearchParams, setComboSearchParams] = useState({
    comboType: "all",
    departure: "Tất cả",
    destination: "Tất cả",
    departDate: "2026-11-08",
    duration: "3 ngày 2 đêm",
  });
  const [hasSearchedCombos, setHasSearchedCombos] = useState(false);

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
    setHasSearchedFlights(false);
    navigate("/flights");
  };

  const handleNavigateHotels = () => {
    setHasSearchedHotels(false);
    navigate("/hotels");
  };

  const handleNavigateTours = () => {
    setHasSearchedTours(false);
    navigate("/tours");
  };

  const handleNavigateCombos = () => {
    setHasSearchedCombos(false);
    navigate("/combos");
  };

  const handleOpenAccount = () => {
    navigate("/account");
  };

  const handleNavigateAdmin = (tab = "") => {
    navigate(tab ? `/admin/${tab}` : "/admin");
  };

  // Handle Combo Deals Search
  const handleComboSearch = (params) => {
    setComboSearchParams(params);
    setHasSearchedCombos(true);
    navigate("/combos");
    showToast(
      `🎁 Đang tìm kiếm gói combo tiết kiệm từ ${params.departure} đến ${params.destination}...`,
    );
  };

  // Handle Tour Search (Từ Widget Hình 1 -> Hình 2)
  const handleTourSearch = (params) => {
    setTourSearchParams(params);
    setHasSearchedTours(true);
    navigate("/tours");
    showToast(
      `🎯 Đang tìm kiếm tour du lịch khởi hành từ ${params.departure} đến ${params.destination}...`,
    );
  };

  // Handle Flight Search (Từ Widget Hình 1 -> Hình 2)
  const handleFlightSearch = (params) => {
    setFlightSearchParams(params);
    setHasSearchedFlights(true);
    navigate("/flights");
    showToast(
      `✈ Đang tìm kiếm chuyến bay từ ${params.origin} đến ${params.destination}...`,
    );
  };

  // Handle Hotel Search (Từ Widget Hình 1 -> Hình 2)
  const handleHotelSearch = (params) => {
    setHotelSearchParams(params);
    setHasSearchedHotels(true);
    navigate("/hotels");
    showToast(
      `🏨 Đang tìm kiếm khách sạn & resort tại ${params.destination}...`,
    );
  };

  // Handle Book Hotel
  const handleBookHotel = (hotelBooking) => {
    setSelectedTour(hotelBooking);
  };

  // Handle Book Flight
  const handleBookFlight = (bookingInfo) => {
    setFlightBookingData(bookingInfo);
    setShowFlightBookingModal(true);
  };

  // Handle Flight Proceed Payment -> Chuyển sang VietQR Modal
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
        setPaymentOrder(json.data);
      } else {
        setPaymentOrder({
          id: flightOrder.id,
          customerName: flightOrder.customerName,
          customerPhone: flightOrder.customerPhone,
          customerEmail: flightOrder.customerEmail,
          totalAmount: flightOrder.totalAmount,
          items,
        });
      }
    } catch {
      setPaymentOrder({
        id: flightOrder.id,
        customerName: flightOrder.customerName,
        customerPhone: flightOrder.customerPhone,
        customerEmail: flightOrder.customerEmail,
        totalAmount: flightOrder.totalAmount,
        items,
      });
    }

    fetchBookingCount();
    showToast(
      `🎉 Đã tạo đơn vé máy bay ${flightOrder.id}! Đang mở thanh toán VietQR...`,
    );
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

  // Poll system events count for Admin / Provider metrics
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
    fetchTours();
  }, [fetchTours]);

  // Handle Booking Success -> opens VietQR Payment Modal
  const handleBookingSuccess = (newBooking) => {
    fetchBookingCount();
    showToast(
      `🎉 Tạo đơn thành công: ${newBooking.id}! Đang mở cổng thanh toán VietQR Napas...`,
    );
    setSelectedTour(null);

    setPaymentOrder({
      id: newBooking.id,
      totalAmount: newBooking.totalPrice || newBooking.totalAmount || 11990000,
      customerName: newBooking.customerName,
      status: "PENDING_PAYMENT",
    });
  };

  // Handle Itinerary Book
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
      if (data.success) {
        fetchBookingCount();
        showToast(
          `🎉 Đã đặt lịch trình ${itineraryData.title}! Mã đơn: ${data.data.id}`,
        );
        setPaymentOrder(data.data);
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
      `🎉 Xin chào ${user.fullName} (${user.role === "ADMIN" ? "Quản Trị Viên" : user.role === "PROVIDER" ? "Nhà Cung Cấp" : "Khách Hàng"})!`,
    );
    setShowAuthModal(false);

    if (user.role === "ADMIN") {
      navigate("/admin", { replace: true });
    } else if (user.role === "PROVIDER") {
      navigate("/provider", { replace: true });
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
                <HeroPromoBanners onSelectTour={(t) => setIntroTour(t)} />
                <DestinationCatalogView
                  onSelectDestination={(dest) =>
                    showToast(`📍 Đã chọn điểm đến: ${dest.name}`)
                  }
                  onOpenAiItinerary={(city) => {
                    setSelectedCity(city);
                    setShowItineraryModal(true);
                  }}
                  onSelectHotelForBooking={(hotel) => {
                    setSelectedTour({
                      id: hotel.id,
                      title: `Kỳ nghỉ dưỡng tại ${hotel.name} (${hotel.stars} sao)`,
                      location: hotel.city,
                      duration: "3N2Đ",
                      price: hotel.pricePerNight,
                      rating: hotel.stars,
                      image:
                        hotel.images[0] ||
                        "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800",
                      transport: "Xe đưa đón sân bay",
                    });
                  }}
                />
                <AllInclusiveToursSection
                  onSelectTour={(t) => setSelectedTour(t)}
                  serverTours={serverTours}
                />
                <FlashSaleSection onSelectTour={(t) => setSelectedTour(t)} />
                <CombosSection
                  onSelectTour={(t) => setSelectedTour(t)}
                  onViewMoreCombos={handleNavigateCombos}
                />
                <AboutUsSection />
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />

        {/* 2. TRANG TOUR DU LỊCH TRỌN GÓI (/tours) */}
        <Route
          path="/tours"
          element={
            <>
              {renderCustomerHeader()}
              <main className="flex-1 bg-[#f8fafc] relative z-20">
                {!hasSearchedTours ? (
                  <TourSearchWidget
                    initialValues={tourSearchParams}
                    onSearch={handleTourSearch}
                    standaloneHero={true}
                  />
                ) : (
                  <TourSearchResultsView
                    searchParams={tourSearchParams}
                    onBackToHome={handleNavigateHome}
                    onBookTour={(tour) => setSelectedTour(tour)}
                    onReopenSearch={() => setHasSearchedTours(false)}
                  />
                )}
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />

        {/* 2. TRANG VÉ MÁY BAY & XE (/flights) */}
        <Route
          path="/flights"
          element={
            <>
              {renderCustomerHeader()}
              <main className="flex-1 bg-[#f8fafc] relative z-20">
                {!hasSearchedFlights ? (
                  <FlightSearchWidget
                    initialValues={flightSearchParams}
                    onSearch={handleFlightSearch}
                    standaloneHero={true}
                  />
                ) : (
                  <FlightSearchResultsView
                    searchParams={flightSearchParams}
                    onBackToHome={handleNavigateHome}
                    onBookFlight={handleBookFlight}
                    onReopenSearch={() => setHasSearchedFlights(false)}
                  />
                )}
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />

        {/* 3. TRANG KHÁCH SẠN & RESORT (/hotels) */}
        <Route
          path="/hotels"
          element={
            <>
              {renderCustomerHeader()}
              <main className="flex-1 bg-[#f8fafc] relative z-20">
                {!hasSearchedHotels ? (
                  <HotelSearchWidget
                    initialValues={hotelSearchParams}
                    onSearch={handleHotelSearch}
                    standaloneHero={true}
                  />
                ) : (
                  <HotelSearchResultsView
                    searchParams={hotelSearchParams}
                    onBackToHome={handleNavigateHome}
                    onBookHotel={handleBookHotel}
                    onReopenSearch={() => setHasSearchedHotels(false)}
                  />
                )}
              </main>
              <MainFooter onNavigateAdmin={handleNavigateAdmin} />
            </>
          }
        />

        {/* 4. TRANG COMBO TIẾT KIỆM (/combos) */}
        <Route
          path="/combos"
          element={
            <>
              {renderCustomerHeader()}
              <main className="flex-1 bg-[#f8fafc] relative z-20">
                {!hasSearchedCombos ? (
                  <ComboSearchWidget
                    initialValues={comboSearchParams}
                    onSearch={handleComboSearch}
                    standaloneHero={true}
                  />
                ) : (
                  <ComboSearchResultsView
                    searchParams={comboSearchParams}
                    onBackToHome={handleNavigateHome}
                    onBookCombo={(combo) => {
                      setSelectedTour({
                        id: combo.id,
                        title: combo.title,
                        location: combo.destination,
                        duration: combo.duration,
                        price: combo.price,
                        rating: combo.hotelStars,
                        image: combo.image,
                        transport: combo.vehicle,
                      });
                    }}
                    onReopenSearch={() => setHasSearchedCombos(false)}
                  />
                )}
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
                <AccountView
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
                  onOpenPayment={(order) => setPaymentOrder(order)}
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

        {/* 6. PHÂN HỆ ĐỐI TÁC / NHÀ CUNG CẤP (/provider) - ĐÃ LƯỢC BỎ, CHUYỂN HƯỚNG VỀ TRANG CHỦ */}
        <Route path="/provider/*" element={<Navigate to="/" replace />} />

        {/* 7. PHÂN HỆ QUẢN TRỊ VIÊN HỆ THỐNG SOA (/admin & /admin/:tab) */}
        <Route
          path="/admin"
          element={
            <main className="flex-1 bg-[#f4f7fb] flex flex-col min-h-screen">
              <AdminPortal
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
              <AdminPortal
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
            setSelectedTour(tour);
          }}
        />
      )}

      {/* Modal Đặt Tour (Booking Service) */}
      {selectedTour && (
        <BookingModal
          tour={selectedTour}
          currentUser={currentUser}
          onClose={() => setSelectedTour(null)}
          onBookingSuccess={handleBookingSuccess}
        />
      )}

      {/* Modal Sinh Lịch Trình Tự Động (Itinerary Service) */}
      <ItineraryGeneratorModal
        isOpen={showItineraryModal}
        onClose={() => setShowItineraryModal(false)}
        onBookItinerary={handleBookItinerary}
      />

      {/* Modal Quét Mã VietQR Napas (Payment Service) */}
      {paymentOrder && (
        <VietQRPaymentModal
          order={paymentOrder}
          isOpen={Boolean(paymentOrder)}
          onClose={() => setPaymentOrder(null)}
          onPaymentDone={(orderId) => {
            showToast(`✅ Đơn hàng ${orderId} đã được xác nhận thành công!`);
            fetchBookingCount();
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

      {/* Modal Giỏ Hàng & Danh Sách Đơn Đặt Chỗ (PostgreSQL booking_db) */}
      <MyBookingsModal
        isOpen={showBookingsModal}
        onClose={() => setShowBookingsModal(false)}
        currentUser={currentUser}
        onOpenPayment={(order) => setPaymentOrder(order)}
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
