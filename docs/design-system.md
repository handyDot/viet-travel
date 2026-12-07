# Quy Chuẩn Hệ Thống Thiết Kế Giao Diện (Design System) — BambooTravel

Tài liệu này quy định khung chuẩn cho toàn bộ giao diện frontend trong `client/` nhằm đảm bảo tính nhất quán về màu sắc, kiểu chữ, icon, bố cục, component tái sử dụng và định tuyến khi phát triển tính năng mới hoặc chỉnh sửa màn hình hiện có.

---

## 1. Kiến trúc & Quy ước Thư mục Giao diện

| Thành phần | Thư mục / File | Quy ước bắt buộc |
|---|---|---|
| Trang định tuyến URL | [client/src/pages/](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/client/src/pages/) | Mọi màn hình tương ứng một `<Route>` trong [App.jsx](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/client/src/App.jsx) đặt tại đây (`HomePage`, `*DetailPage`, `*SearchResultsPage`, `BookingPage`, `PaymentPage`, `AccountPage`, `AdminPage`). |
| Component tái sử dụng | [client/src/components/](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/client/src/components/) | Chia theo domain/vai trò (`layout/`, `home/`, `tour/`, `hotel/`, `transport/`, `combo/`, `booking/`, `auth/`, `itinerary/`, `admin/`). |
| Khung shell dùng chung | [client/src/components/layout/](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/client/src/components/layout/index.js) | Chứa `MainHeader`, `MainFooter`, `DetailPageShell`, `HorizontalCarousel`, `LayeredPromoCard`, `DynamicIcon`, `BrandLogo`. |
| Cấu hình Tailwind & CSS | [tailwind.config.js](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/client/tailwind.config.js), [index.css](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/client/src/index.css) | Toàn bộ token thương hiệu, font stack và animation dùng chung khai báo tập trung tại đây. |

**Nguyên tắc ngôn ngữ:** Toàn bộ nhãn UI, placeholder, thông báo lỗi/toast và metadata hiển thị cho người dùng cuối sử dụng **tiếng Việt có dấu**.

---

## 2. Bảng màu & Token Ngữ nghĩa (Color Tokens)

### 2.1 Màu thương hiệu (`tailwind.config.js`)

| Token Tailwind | Giá trị Hex | Mục đích sử dụng chuẩn |
|---|---|---|
| `brand-blue` | `#005baa` | Màu chủ đạo: nút CTA chính, tiêu đề giá nổi bật, trạng thái active menu, focus border/ring. |
| `brand-darkBlue` | `#003d73` | Trạng thái `:hover` của nút chính và nền gradient banner tài khoản/header phụ. |
| `brand-red` | `#e51937` | Nhấn mạnh khuyến mãi nóng, Flash Sale (Ưu đãi giờ chót), badge số lượng, giá ưu đãi. |
| `brand-redDark` | `#c20e27` | Trạng thái `:hover` của nút khuyến mãi/đặt chỗ khẩn. |
| `brand-yellow` | `#ffb300` | Huy hiệu nổi bật, icon AI/VIP, nút thanh toán nổi bật trên nền tối. |
| `brand-gold` | `#f59e0b` | Đánh giá sao, nút CTA phụ nổi bật (ví dụ nút xem chi tiết khách sạn). |
| `brand-lightBg` | `#f8fafc` | Nền trang tìm kiếm và vùng nội dung sáng. |

### 2.2 Màu nền & Bề mặt (Surfaces)

- **Nền ứng dụng mặc định:** `bg-[#f4f7fb] text-slate-800 antialiased` (khai báo tại root wrapper trong [App.jsx](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/client/src/App.jsx#L580) và [index.html](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/client/index.html#L16)).
- **Nền trang tìm kiếm / kết quả:** `bg-[#f8fafc]`.
- **Thẻ Card / Panel nổi:** `bg-white border border-slate-200/80` (hoặc `border-slate-100` bên trong card lồng).
- **Khung phụ / Input mặc định:** `bg-slate-50 border border-slate-200`, chuyển `bg-white` khi focus.

### 2.3 Màu ngữ nghĩa & Trạng thái (`adminShared.jsx` & Customer Badges)

| Ngữ nghĩa | Nền & Chữ & Viền chuẩn | Ví dụ áp dụng |
|---|---|---|
| Thành công / Xác nhận / ESG | `bg-emerald-50 text-emerald-700 ring-emerald-600/20` (hoặc `text-emerald-800 border-emerald-200`) | `CONFIRMED`, `SUCCESS`, huy hiệu ESG/LEI, đánh giá tốt. |
| Chờ xử lý / Cảnh báo | `bg-amber-50 text-amber-800 ring-amber-600/20` | `PENDING_PAYMENT`, `INITIATED`, hạng sao, hạng `Cao cấp`. |
| Lỗi / Hủy khẩn / Giảm giá | `bg-rose-50 text-rose-700 ring-rose-600/20` (hoặc `bg-rose-100 text-rose-700`) | `FAILED`, chip ngày khởi hành viền đỏ (`border-rose-300 text-rose-600`), pill `Giá tốt`, nút Admin. |
| Thông tin / Phân khúc | `bg-sky-100 text-sky-800` / `bg-purple-100 text-purple-800` | Badge vùng miền, hạng `Tiêu chuẩn` (`sky`), hạng `Tiết kiệm` (`purple`). |
| Trung tính / Đã hủy | `bg-slate-100 text-slate-600 ring-slate-500/20` | `CANCELLED`, `EXPIRED`, nhãn phụ không kích hoạt. |

---

## 3. Hệ thống Kiểu chữ & Định dạng Dữ liệu (Typography)

### 3.1 Cấu hình Font chuẩn

- **Font UI chính (`sans`):** `'Plus Jakarta Sans', system-ui, -apple-system, BlinkMacSystemFont, sans-serif`
  - Nguồn nạp: Google Fonts (`wght@400;500;600;700;800`) tại [index.html](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/client/index.html#L10-L12).
  - **Không** yêu cầu weight `900` từ Google Fonts (`Plus Jakarta Sans` hỗ trợ tối đa `800`).
  - Đã áp dụng toàn cục qua `body` trong [index.css](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/client/src/index.css#L10-L12) và `tailwind.config.js` — **không** khai báo lặp lại class `font-sans` trên các page hoặc widget con.
- **Font đơn cách (`mono`):** `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` (khai báo trong [tailwind.config.js](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/client/tailwind.config.js#L22)).
  - Chỉ dùng `font-mono` cho: mã tour (`tour.code`), mã đơn hàng (`order.id`), mã sân bay (`SGN`, `HAN`), mã OTP, URL input trong Admin, và log sự kiện/port dịch vụ.
- **Không** nạp lại `Material Symbols Outlined` hay `Font Awesome` qua CDN.

### 3.2 Thang kích thước chữ (Type Scale)

| Vai trò | Class Tailwind chuẩn | Ghi chú |
|---|---|---|
| Hero Display Title | `text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight` | Dùng trên banner Hero các trang `/tours`, `/hotels`, `/flights`, `/combos`. |
| Section / Page Title | `text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900` | Tiêu đề mục trang chủ và trang kết quả tìm kiếm. |
| Modal / Sub-panel Title | `text-lg sm:text-xl font-black text-slate-900 tracking-tight` | Header của các Modal và Panel trong `AccountPage` / `AdminPage`. |
| Card Title | `font-bold text-slate-900 text-sm line-clamp-2 min-h-[2.5rem] leading-snug` | Đảm bảo tất cả card trong hàng ngang cao đều nhau (`min-h-[2.5rem]`). |
| Body / Form Text | `text-xs sm:text-sm text-slate-700 leading-relaxed` | Nội dung mô tả, input, lựa chọn bộ lọc. |
| Meta / Helper / Label | `text-[11px] font-medium text-slate-500` | Địa điểm, thời lượng, nhãn phụ trên input/giá. |
| Micro Badge / Tag | `text-[10px]` hoặc `text-[11px] font-bold` | Badge góc ảnh, chip ngày khởi hành, tag tiện ích. |

### 3.3 Định dạng tiền tệ & thời gian

- **Giá tiền VNĐ:** Sử dụng helper `formatPriceVND` tại [DetailPageShell.jsx](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/client/src/components/layout/DetailPageShell.jsx#L5-L7) hoặc `Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })`. Hiển thị phần nhãn nhỏ `Giá từ:` ở trên và con số `text-base font-extrabold text-brand-blue` (hoặc `text-brand-red` cho deal giảm giá) ở dưới.
- **Ngày hiển thị:** Chip ngày khởi hành trên card dùng `DD/MM`; chi tiết lịch khởi hành/tìm kiếm dùng `DD/MM/YYYY` hoặc `DD thg MM, YYYY`.

---

## 4. Hệ thống Biểu tượng (Icons — Chuẩn `lucide-react`)

- **Thư viện duy nhất:** **`lucide-react`** (SVG nội bộ qua bundler Vite, không phụ thuộc CDN ngoài).
- **Quy tắc sử dụng:**
  - Icon UI tĩnh: import trực tiếp từ `lucide-react` (`MapPin`, `Clock`, `CalendarDays`, `Search`, `ChevronRight`, `Eye`, `SlidersHorizontal`, `Shield`,...).
  - Icon động từ dữ liệu/CSDL/preset (`banner.badgeIcon`, `dest.icon`): render qua `<DynamicIcon name={...} className="..." />` từ [LucideIcon.jsx](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/client/src/components/layout/LucideIcon.jsx) để tự động ánh xạ cả key Lucide lẫn key cũ (`fa-bolt`, `fa-sun`, `fa-plane`, `fa-ship`...).
  - Logo thương hiệu/mạng xã hội (Facebook, Instagram, YouTube, TikTok, Apple): render qua `<BrandLogo brand="..." className="..." />` từ [LucideIcon.jsx](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/client/src/components/layout/LucideIcon.jsx).
- **Thang kích thước icon chuẩn:**

| Ngữ cảnh | Kích thước (`className`) |
|---|---|
| Trong badge nhỏ, chip tiện ích, mũi tên breadcrumb | `w-3 h-3` hoặc `w-3.5 h-3.5` |
| Trong nút bấm, input, nav item, metadata card | `w-3.5 h-3.5` hoặc `w-4 h-4` |
| Trong tiêu đề modal, avatar icon, nút FAB, empty state | `w-5 h-5` đến `w-7 h-7` |

---

## 5. Hệ thống Bố cục, Sticky & Z-Index

### 5.1 Container & Khoảng cách chuẩn

- **Chiều rộng tối đa nội dung:** `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`
- **Khoảng cách dọc giữa các section trang chủ:** `py-8`
- **Khoảng cách grid nội bộ:** `gap-5` (carousel cards), `gap-6` (layout 2 cột sidebar + kết quả).

### 5.2 Quy tắc Sticky Header & Sticky Sidebar

1. **Header khách hàng ([MainHeader.jsx](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/client/src/components/layout/MainHeader.jsx)):**
   - Thiết kế **1 tầng gọn nhẹ (`h-20`, `80px`)** với `sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80`:
     - Trái: Logo BambooTravel + thanh tìm kiếm gọn.
     - Phải: Chọn điểm khởi hành + Dropdown `MENU` (gom 4 danh mục dịch vụ chính & `Khuyến mãi Hot`) + Dropdown Tài khoản + Giỏ hàng.
2. **Sidebar bộ lọc / điều hướng dính theo cuộn (`TourSearchResultsView`, `AccountPage`):**
   - Offset chuẩn trên desktop: `lg:sticky lg:top-24` (`96px`) để luôn nằm gọn bên dưới Header `80px`, không bị che mất phần đầu.
   - Kèm `lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto` nếu cột lọc có nhiều mục (ẩn scrollbar bằng `no-scrollbar` hoặc selector ẩn scrollbar).
   - **Điều kiện kỹ thuật bắt buộc:** Grid cha **phải** có `items-start` (`align-items: start`) và mọi thẻ cha phía trên **không** được đặt `overflow-hidden` (chỉ đặt `overflow-hidden` bên trong từng card con nếu cần bo góc ảnh).

### 5.3 Phân tầng Z-Index

| Lớp (`z-*`) | Thành phần áp dụng |
|---|---|
| `z-10` | Overlay gradient/badge trong card, sidebar dính |
| `z-20` – `z-30` | Hero section chứa thanh tìm kiếm & thanh tìm kiếm inline (đảm bảo dropdown đè lên kết quả/footer bên dưới) |
| `z-40` | `MainHeader`, nút nổi cuộn lên đầu trang / hotline (`bottom-6 left-6`) |
| `z-50` | Modals (`AuthModal`, `RoleSwitcherModal`, `TourQuickViewModal`, `ComboQuickViewModal`, `ConfirmDialog`), Widget `AiAssistantWidget` (`bottom-6 right-6`), Toast thông báo (`top-24 right-6`) |
| `z-[60]` – `z-[100]` | Popover/Dropdown chọn địa điểm và hành khách bên trong Search Widget |

---

## 6. Component Chuẩn & Khuôn mẫu Giao diện (UI Patterns)

### 6.1 Card Quảng bá "Card within a Card" & Carousel Ngang (Trang chủ)

Mọi danh sách giới thiệu theo mục trên trang chủ (**Điểm đến**, **Khách sạn**, **Tour du lịch trọn gói**, **Ưu đãi giờ chót**, **Combo hấp dẫn**) **bắt buộc** hiển thị theo **phương ngang** qua `HorizontalCarousel` + `LayeredPromoCard` thay vì xếp grid dọc nhiều hàng:

- **Khung trượt ngang:** `<HorizontalCarousel itemCount={...}>` tại [HorizontalCarousel.jsx](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/client/src/components/layout/HorizontalCarousel.jsx) với bề rộng card `CAROUSEL_CARD_CLASS` (`4` card trên `lg:`, `2` card trên `sm:`, `82vw` trượt peek trên mobile) và nút điều hướng `<` / `>` tự ẩn/hiện theo `ResizeObserver`.
- **Cấu trúc thẻ lồng (`LayeredPromoCard` tại [LayeredPromoCard.jsx](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/client/src/components/layout/LayeredPromoCard.jsx)):**
  1. Khối ngoài: `bg-slate-100 rounded-2xl overflow-hidden border border-slate-200/80 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col`.
  2. Ảnh bìa trên: `h-56 shrink-0` với pill phân khúc góc `top-3 left-3`, badge phụ `bottom-10 left-3` và nút `Xem nhanh` / `Chi tiết` nền tối `bg-slate-900/80 rounded-full` ở `bottom-10 right-3`.
  3. Thẻ trắng nổi bên trong: `relative z-10 mx-2 mb-2 -mt-8 bg-white rounded-2xl border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.08)] flex-1 flex flex-col justify-between overflow-hidden`.
  4. Nội dung thẻ trong: tiêu đề `line-clamp-2 min-h-[2.5rem]`, 1 dòng meta trái/phải (`location` / `duration`), 1 dòng chip cuộn ngang (`no-scrollbar`) cho ngày khởi hành hoặc điểm nổi bật.
  5. Footer thẻ trong: bên trái là `priceLabel` + `priceText`; bên phải là nút **Xem chi tiết** bo góc chéo ôm khít góc dưới phải (`rounded-tl-2xl rounded-br-2xl px-5 py-2.5`).

### 6.2 Khung Trang Chi Tiết (`DetailPageShell`)

Mọi trang chi tiết (`/tours/:id`, `/destinations/:id`, `/hotels/:id`, `/combos/:id`) bắt buộc bọc trong `<DetailPageShell>` tại [DetailPageShell.jsx](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/client/src/components/layout/DetailPageShell.jsx) và tải dữ liệu bằng hook `useCatalogDetail` để thống nhất:
- Breadcrumb có link `Trang chủ` + phân cấp dịch vụ + nút `Quay lại` pill trắng.
- Trạng thái `loading` dùng Skeleton 2 cột (`lg:col-span-2` + `1` cột tóm tắt giá).
- Trạng thái `error` hiển thị card thông báo căn giữa với 2 nút `Quay lại` / `Về trang chủ`.

### 6.3 Trang Tìm Kiếm & Trang Kết Quả Tìm Kiếm

- **Trang khởi tạo (`/tours`, `/hotels`, `/flights`, `/combos`):** dùng Widget tìm kiếm với `standaloneHero={true}` (ảnh nền full hero + thanh tìm kiếm capsule bo tròn `rounded-full`).
- **Trang kết quả (`/tours/search`, `/hotels/search`, `/flights/search`, `/combos/search`):**
  - Thanh tìm kiếm inline đặt ở đầu trang (`standaloneHero={false}` bọc `relative z-30`) cho phép sửa trực tiếp tham số và cập nhật URL query string tại chỗ mà không bật ngược về trang trước.
  - Layout 2 cột `grid-cols-1 lg:grid-cols-12 gap-6 items-start`: sidebar bộ lọc bên trái (`3–4` cột, `lg:sticky`), danh sách kết quả bên phải (`8–9` cột) kèm thanh sắp xếp (`select`), nút chuyển chế độ xem lưới/danh sách và modal `Xem nhanh`.

### 6.4 Hệ Thống Quản Trị (`/admin`, `/admin/:tab`)

- Dùng layout toàn màn hình riêng với `AdminSidebar` bên trái (nền tối/tương phản) và vùng nội dung bên phải trên nền sáng.
- Các bảng danh sách sử dụng `StatusBadge` và `EmptyState` từ [adminShared.jsx](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/client/src/components/admin/adminShared.jsx); mọi hành động xóa/đổi trạng thái nhạy cảm bắt buộc đi qua `ConfirmDialog`.

---

## 7. Nút Bấm, Input & Modal

### 7.1 Biến thể Nút Bấm (Buttons)

| Loại nút | Class chuẩn | Dùng ở đâu |
|---|---|---|
| CTA Pill chính (Customer) | `bg-brand-blue hover:bg-brand-darkBlue text-white font-bold text-xs px-5 py-2.5 rounded-full shadow-xs transition` | Nút tìm kiếm, đặt chỗ, xác nhận thanh toán. |
| CTA Đóng góc Card | `rounded-tl-2xl rounded-br-2xl px-5 py-2.5 text-xs font-bold text-white` | Nút `Xem chi tiết` bên trong `LayeredPromoCard`. |
| Nút Biểu mẫu / Admin | `rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition` | Form `AccountPage`, `AuthModal`, Admin tabs & modals. |
| Nút Phụ (Secondary/Ghost) | `rounded-full` hoặc `rounded-xl` + `bg-slate-100 hover:bg-slate-200 text-slate-700` hoặc `border border-slate-200 bg-white` | Nút `Đóng`, `Đặt lại`, `Quay lại`. |
| Nút Nổi (FAB) | `w-11 h-11 rounded-full bg-[#005baa] text-white shadow-xl flex items-center justify-center` | Nút lên đầu trang, hotline tư vấn đặt ở **góc dưới trái** (`bottom-6 left-6`) để nhường góc dưới phải cho `AiAssistantWidget`. |

### 7.2 Form Input & Modal

- **Input chuẩn:** `w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:bg-white focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 transition`
- **Modal chuẩn:**
  - Backdrop: `fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4`
  - Hộp thoại: `bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden max-h-[90vh]`
  - Nút đóng góc trên phải: `w-8 h-8` hoặc `w-9 h-9` `rounded-full flex items-center justify-center`.

---

## 8. Quy Ước Định Tuyến React Router ([App.jsx](file:///d:/HAU/PHAT_TRIEN_PHAN_MEM_HUONG_DICH_VU/du_lich/client/src/App.jsx))

| Nhóm | Route Path | Trang (`pages/`) / Component |
|---|---|---|
| Trang chủ | `/` | `HomePage` |
| Tour | `/tours`, `/tours/search`, `/tours/:id` | `TourSearchWidget`, `TourSearchResultsPage`, `TourDetailPage` |
| Điểm đến | `/destinations/:id` | `DestinationDetailPage` |
| Khách sạn | `/hotels`, `/hotels/search`, `/hotels/:id` | `HotelSearchWidget`, `HotelSearchResultsPage`, `HotelDetailPage` |
| Vé máy bay | `/flights`, `/flights/search` | `FlightSearchWidget`, `FlightSearchResultsPage` |
| Combo | `/combos`, `/combos/search`, `/combos/:id` | `ComboSearchWidget`, `ComboSearchResultsPage`, `ComboDetailPage` |
| Đặt chỗ & Thanh toán | `/booking`, `/booking/:type/:id`, `/payment/:orderId` | `BookingPage`, `PaymentPage` |
| Tài khoản | `/account`, `/account/:tab` (`profile`, `bookings`, `password`) | `AccountPage` + Dropdown tài khoản trên `MainHeader` (gồm nút duy nhất tới `/admin` cho Admin) |
| Quản trị | `/admin`, `/admin/:tab` | `AdminPage` |
| Xác thực | `/auth`, `/login`, `/register`, `/forgot-password`, `/reset-password` | Popup modal `AuthModal` đồng bộ URL |

---

## 9. Checklist Bắt Buộc Khi Thêm Hoặc Sửa Giao Diện

1. **Vị trí file:** Trang mới đặt trong `client/src/pages/` và gắn route vào `App.jsx`; component dùng chung đặt đúng thư mục domain trong `client/src/components/`.
2. **Font & Màu sắc:** Dùng `brand-*` và thang `slate/emerald/amber/rose/sky` sẵn có; không thêm link font CDN mới hoặc gắn `font-sans` trùng lặp; chỉ dùng `font-mono` cho mã/ID/OTP/URL.
3. **Icon:** Chỉ import từ `lucide-react` (hoặc dùng `DynamicIcon` / `BrandLogo` cho dữ liệu động & logo brand); tuyệt đối không dùng `fa-*` hay `material-symbols`.
4. **Card & Danh sách:** Danh sách giới thiệu trang chủ dùng `HorizontalCarousel` + `LayeredPromoCard`; trang chi tiết dùng `DetailPageShell`.
5. **Sticky & Dropdown:** Mọi sidebar sticky dưới `MainHeader` phải dùng `lg:sticky lg:top-36` (hoặc `lg:top-[152px]`), grid cha có `items-start`, và không có thẻ cha nào đặt `overflow-hidden`.
6. **Kiểm tra sau chỉnh sửa:** Luôn chạy `npm run build --prefix client` để xác nhận không lỗi cú pháp/import trước khi hoàn thành.
