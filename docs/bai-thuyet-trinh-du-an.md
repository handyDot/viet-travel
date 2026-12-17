# Kịch Bản Thuyết Trình Dự Án BambooTravel
**Đề tài:** Nền tảng đặt dịch vụ & gợi ý lịch trình du lịch theo Kiến trúc Hướng Dịch vụ (**SOA / Microservices**)  
**Thời lượng gợi ý:** 10 – 12 phút *(~3 phút giới thiệu kiến trúc & công nghệ · ~7 phút demo trực tiếp trên Web · ~2 phút tổng kết & Q&A)*

---

## Mục Lục Nhanh Khi Trình Bày
1. [Phần 1 — Mở đầu & Bài toán hệ thống](#phần-1--mở-đầu--bài-toán-hệ-thống-12-phút)
2. [Phần 2 — Công nghệ & Kiến trúc SOA](#phần-2--công-nghệ--kiến-trúc-soa-23-phút)
3. [Phần 3 — Kịch bản Demo Web trực tiếp (Trọng tâm)](#phần-3--kịch-bản-demo-web-trực-tiếp-67-phút)
4. [Phần 4 — Tổng kết & Dự phòng câu hỏi phản biện (Q&A)](#phần-4--tổng-kết--dự-phòng-câu-hỏi-phản-biện-qa)

---

## Phần 1 — Mở đầu & Bài toán hệ thống (1–2 phút)

> **Lời dẫn gợi ý:**  
> *"Kính chào thầy/cô và các bạn. Hôm nay nhóm xin trình bày đồ án môn Phát triển Phần mềm Hướng Dịch vụ: hệ thống **BambooTravel** — nền tảng đặt Tour du lịch, Khách sạn & Resort, Vé máy bay, Combo tiết kiệm và Trợ lý AI gợi ý lịch trình, được xây dựng hoàn toàn theo mô hình **Microservices / SOA** kết hợp **Event-Driven Architecture**."*

### Điểm nhấn khi nói về lý do chọn SOA
- Trong kiến trúc **Monolithic** truyền thống, toàn bộ module (đăng nhập, tra cứu danh mục, đặt chỗ, thanh toán, AI) chạy chung tiến trình và chung CSDL: khi khâu tra cứu hoặc AI quá tải dễ kéo sập cả hệ thống thanh toán, đồng thời bị bó buộc vào một loại CSDL duy nhất.
- **BambooTravel** tách thành **1 API Gateway + 5 Microservices độc lập** theo nguyên tắc **Database-per-Service**:
  - Dữ liệu giao dịch chặt chẽ (Người dùng, Đơn hàng, Giao dịch tiền) dùng **PostgreSQL**.
  - Dữ liệu danh mục & lịch trình linh hoạt (Tour, Khách sạn, Chuyến bay, Combo, Banner, Lịch trình nhiều ngày) dùng **MongoDB**.
  - Giao tiếp giữa các dịch vụ dùng **Redis 7** (Pub/Sub Event Bus, Caching, Distributed Lock giữ chỗ 15 phút) và HTTP/REST kèm **Circuit Breaker**.
- Hệ thống phục vụ 2 nhóm vai trò (**RBAC**):
  - **Khách hàng (`CONSUMER`)**: Tìm kiếm, lọc, xem chi tiết, hỏi Trợ lý AI, đặt dịch vụ, thanh toán VietQR qua PayOS, quản lý hồ sơ và đơn hàng.
  - **Quản trị viên (`ADMIN`)**: Quản lý toàn bộ vận hành, danh mục dịch vụ và giám sát sức khỏe/sự kiện hệ thống qua 10 phân hệ tại `/admin`.

---

## Phần 2 — Công nghệ & Kiến trúc SOA (2–3 phút)

*(Trình bày súc tích để chuyển nhanh sang phần Demo Web)*

### 1. Stack công nghệ chính
- **Frontend (`client/`):** React 18, Vite 5, React Router DOM 7, Tailwind CSS 3 (thiết kế **Editorial BambooTravel** dùng bảng màu `bamboo` – `terracotta` – `cream` `#f6f2ea`, font chữ `Fraunces` + `Be Vietnam Pro`), `lucide-react`, `qrcode`.
- **Backend (`services/`):** Node.js (ES Modules) + Express.js:
  - **API Gateway (`Port 5000`):** Cửa ngõ duy nhất (Single Entry Point), xác thực JWT Bearer, kiểm tra quyền RBAC, định tuyến Reverse Proxy (Docker) hoặc In-Process Hybrid (dev), gắn `Correlation ID` truy vết và tích hợp sẵn **Swagger UI (`/api-docs`)**.
  - **Identity Service (`5001` · PostgreSQL `identity_db`):** Đăng ký/Đăng nhập Email/SĐT + JWT, **Google OAuth**, đổi mật khẩu, quên mật khẩu OTP 3 bước gửi qua **Gmail OAuth2**.
  - **Catalog Service (`5002` · MongoDB `catalog_db`):** Quản lý Tour (có cờ `isFlashSale`, tìm kiếm theo 63 tỉnh thành Việt Nam), Khách sạn/Resort, Vé máy bay (tính giá động theo khung giờ/hãng/cận ngày), Combo máy bay (liên kết trực tiếp DB Khách sạn + Vé bay), Điểm đến và Banner trang chủ động.
  - **Itinerary Service (`5003` · MongoDB `itinerary_db` + Redis Cache):** Trợ lý AI dùng **Google Gemini (`@google/genai`, `gemini-3.5-flash-lite`)** tư vấn lịch trình dựa trên dữ liệu Catalog thật qua **Circuit Breaker**, tự đồng bộ dữ liệu mới ngay khi Admin sửa Catalog qua khóa `catalog:version` trên Redis.
  - **Booking Service (`5004` · PostgreSQL `booking_db` + Redis):** Checkout đa dịch vụ, khóa giữ chỗ phân tán **Redis Distributed Lock (15 phút)** chống đặt trùng, tự động hoàn trả ghế/chỗ nếu hủy hoặc quá hạn, xuất & gửi **vé điện tử** qua email.
  - **Payment Service (`5005` · PostgreSQL `payment_db` + PayOS):** Tạo link & mã **VietQR PayOS**, xác thực chữ ký Webhook HMAC-SHA256, phát sự kiện `PAYMENT_SUCCESS` / `PAYMENT_FAILED` qua **Redis Pub/Sub**.
- **Hạ tầng đóng gói (`docker-compose.yml`):** **14 containers** gồm 3 DB/Broker (`postgres`, `mongo`, `redis`), Gateway + 5 Microservices + Frontend Nginx, và 4 công cụ xem DB trực quan (`pgAdmin :5050`, `Mongo Express :8081`, `Redis Commander :8082`, `Adminer :8083`).

---

## Phần 3 — Kịch bản Demo Web trực tiếp (6–7 phút)

### A. Checklist chuẩn bị trước khi trình chiếu
1. **Khởi chạy hệ thống:**
   - Cách chạy kết hợp Docker Backend + Vite Hot-Reload:
     ```powershell
     docker compose up -d --build --scale frontend=0
     npm run client
     ```
   - *(Hoặc chạy full 14 containers Docker: `docker compose up -d --build`)*
2. **Mở sẵn các tab trình duyệt:**
   - Tab 1 (Chính): `http://localhost:5173` — Giao diện Web BambooTravel
   - Tab 2 (Dự phòng kỹ thuật): `http://localhost:5000/api-docs` — Swagger OpenAPI 3.0
   - Tab 3 (DB/Broker Viewers khi cần chứng minh): `http://localhost:8081` (Mongo Express), `http://localhost:8082` (Redis Commander), `http://localhost:8083` hoặc `5050` (Adminer / pgAdmin)
3. **Tài khoản mẫu sẵn có:**
   - **Khách hàng (`CONSUMER`):** `khachhang@gmail.com` / mật khẩu `123` *(hoặc bấm **Đăng nhập Google** / đăng ký mới bằng Gmail thật để test nhận mã OTP và vé điện tử trực tiếp)*.
   - **Quản trị viên (`ADMIN`):** `admin@dulich.vn` / mật khẩu `admin`.

---

### B. Kịch bản thao tác từng bước trên Web

#### Bước 1: Trải nghiệm Trang Chủ (`http://localhost:5173/`) — ~1 phút
- **Header & Thanh thông tin trên cùng:**
  - Chỉ vào thanh chọn **"Khởi hành từ"** ở góc trên phải (`TP. Hồ Chí Minh`, `Hà Nội`, `Đà Nẵng`, `Cần Thơ`), thanh tìm kiếm nhanh `"Bạn muốn đi đâu?"`, cùng 4 nhóm dịch vụ chính trên thanh điều hướng: **Tour · Khách sạn · Vé máy bay · Combo** và mục **Ưu đãi**.
- **Banner khuyến mãi động (`HeroPromoBanners`):**
  - Giải thích: Banner này không hard-code mà lấy động từ `Catalog Service` (`/api/v1/catalog/banners`).
  - Thao tác: Bấm mũi tên `< >` chuyển slide, sau đó click nút **"Đặt ngay"** trên banner để chứng minh link nhảy đúng vào chi tiết tour liên kết trong Catalog. Quay lại trang chủ.
- **Khối `01 · Tour trọn gói`:**
  - Thao tác: Bấm chuyển qua vài tab vùng miền (Miền Bắc, Miền Trung, Miền Nam...). Chỉ vào nút dropdown **`Khác ▾`** — nhấn mạnh thiết kế vùng miền động: nếu Admin thêm tour ở một vùng mới, hệ thống tự nhận diện và gom gọn vào `Khác ▾` để giao diện không bị tràn.
- **Khối `02 · Ưu đãi giờ chót` & `03 · Combo vé + phòng`:**
  - Kéo xuống giới thiệu khối **Ưu đãi giờ chót** nền xanh tre (lọc các tour đang bật cờ `isFlashSale`, hiện % giảm giá và số chỗ còn lại) và khối **Combo vé + phòng** (lọc *Máy bay + Khách sạn*).

#### Bước 2: Demo Tìm kiếm & Lọc dữ liệu thật cả 4 danh mục — ~1.5 phút
*(Đi nhanh qua từng danh mục để thấy sự đồng bộ bộ lọc, phân trang và tính giá động)*
1. **Tour (`/tours` → `/tours/search` → `/tours/:id`):**
   - Click mục **Tour** trên Header.
   - Cho thấy thanh tìm kiếm tối giản: `Điểm khởi hành` giữ trạng thái placeholder mặc định, ô `Điểm đến` cho phép gõ trực tiếp tên tour hoặc **tên tỉnh/thành bất kỳ trong 63 tỉnh thành** (ví dụ gõ `"Quảng Ninh"` vẫn tìm ra tour Hạ Long, hoặc `"Lâm Đồng"` ra tour Đà Lạt), chọn ngày đi (lịch xổ xuống dưới).
   - Nhấn **Tìm kiếm** → vào `/tours/search`: demo bộ lọc sidebar (vùng miền, phương tiện, khoảng giá) và chỉ vào **bộ phân trang** ở cuối danh sách (6 tour/trang). Click mở 1 tour để xem lịch trình & các ngày khởi hành thực tế.
2. **Khách sạn (`/hotels` → `/hotels/search` → `/hotels/:id`):**
   - Click **Khách sạn** trên Header.
   - Mở ô **Địa điểm**, chọn thành phố, chọn ngày nhận/trả phòng và mở popover **Phòng & Số khách** ở góc phải để chỉnh số phòng / người lớn / trẻ em.
   - Tìm kiếm → lọc theo hạng sao / mức giá → mở 1 khách sạn xem danh sách hạng phòng.
3. **Vé máy bay (`/flights` → `/flights/search` → `/flights/booking`):**
   - Click **Vé máy bay**.
   - Chọn **Khứ hồi** hoặc **Một chiều**, chọn sân bay đi/đến (gọn chỉ hiển thị tên địa danh & sân bay), chọn hành khách tách riêng **Người lớn (100%) / Trẻ em (75%) / Em bé (10%)**.
   - Nhấn tìm kiếm → chỉ ra giá vé **không cố định** mà tính động theo chặng, hãng bay, khung giờ và độ cận ngày bay. Chọn chuyến đi/về để vào trang `/flights/booking`, cho thấy phần chọn thêm **hành lý ký gửi (+20kg / +30kg)** và **vị trí ghế (Cửa sổ / Lối đi / Ngẫu nhiên)**.
4. **Combo tiết kiệm (`/combos` → `/combos/search` → `/combos/:id`):**
   - Click **Combo**.
   - Nhấn tìm với ngày khởi hành bất kỳ → mở 1 combo chi tiết (`/combos/:id`) để giải thích: Combo liên kết **dữ liệu thật** giữa **Khách sạn + Hạng phòng** và **Chuyến bay khứ hồi** trong MongoDB, tự động tính lại tổng giá vé theo ngày đi chọn và áp mức % chiết khấu.

#### Bước 3: Demo Trợ lý AI Du lịch (`AiAssistantWidget`) — ~1 phút
- Click vào **icon Trợ lý AI** ở góc dưới bên phải màn hình.
- Nhập một câu hỏi cụ thể (hoặc bấm prompt gợi ý), ví dụ:  
  `Gợi ý lịch trình Phú Quốc 3N2Đ cho cặp đôi`
- Trong khi/sau khi AI trả lời:
  - Giải thích cơ chế: Frontend gọi `/api/v1/itineraries/chat` → `Itinerary Service` gọi chéo sang `Catalog Service` qua **Circuit Breaker** để lấy danh sách Tour/Khách sạn/Điểm đến mới nhất → gửi qua **Google Gemini (`gemini-3.5-flash-lite`)** sinh lịch trình chi tiết từng buổi **Sáng / Trưa / Chiều / Tối** kèm chi phí tham khảo.
  - Chỉ vào các **thẻ Tour / Khách sạn gợi ý** ngay bên dưới câu trả lời và bấm thử 1 thẻ để mở thẳng trang chi tiết đặt chỗ.
  - *(Nhấn mạnh: Câu hỏi lặp lại sẽ trả về từ **Redis Cache** cực nhanh, và cache này tự làm mới qua `catalog:version` mỗi khi Admin thêm/sửa tour mới).*

#### Bước 4: Đăng nhập, Đặt chỗ & Thanh toán PayOS VietQR (Full Flow) — ~1.5 phút
1. **Đăng nhập & Tài khoản:**
   - Bấm **Đăng nhập** trên Header (`AuthModal`): giới thiệu 3 chức năng gọn trong 1 modal (*Đăng nhập Email/SĐT*, *Đăng nhập Google một chạm*, *Quên mật khẩu OTP 3 bước qua Gmail*).
   - Đăng nhập bằng `khachhang@gmail.com` / `123` (hoặc tài khoản Gmail của bạn).
   - Mở menu avatar → **Thông tin tài khoản (`/account/profile`)**: cho thấy chọn địa chỉ Tỉnh/Thành – Quận/Huyện Việt Nam, tab **Đơn hàng & Tour đã đặt** (`/account/bookings`) và **Đổi mật khẩu** (`/account/password`).
2. **Đặt chỗ & Thanh toán (`/booking/:type/:id` → `/payment/:orderId`):**
   - Chọn đặt 1 Tour (hoặc Khách sạn / Vé bay / Combo). Kiểm tra thông tin hành khách đã tự điền sẵn từ hồ sơ, nhấn **Tiếp tục thanh toán**.
   - Tại trang **`/payment/:orderId`**:
     - Chỉ rõ bên phải là tóm tắt đơn hàng trạng thái **`Chờ thanh toán`**, bên trái là **mã QR VietQR do PayOS sinh trực tiếp**.
     - Giải thích luồng SOA ngầm đang chạy phía sau:
       1. `Booking Service` vừa khóa giữ chỗ **Redis Distributed Lock 15 phút** và trừ tạm `availableSeats`, đồng thời phát sự kiện `ORDER_CREATED` lên Redis Pub/Sub.
       2. `Payment Service` nhận sự kiện tạo bản ghi giao dịch `INITIATED` trong `payment_db` và sinh mã VietQR.
     - Nếu đang bật PayOS thật & quét QR chuyển khoản (hoặc thử bấm *"Tôi đã chuyển khoản — kiểm tra ngay"* khi test giao dịch thật): đơn hàng chuyển **`CONFIRMED`**, phát sự kiện **`PAYMENT_SUCCESS` → `ORDER_CONFIRMED`** và gửi vé điện tử qua email. *(Nếu để quá hạn 15 phút hoặc hủy đơn, hệ thống tự nhả Lock và hoàn trả số ghế/phòng về `Catalog Service`).*

#### Bước 5: Cổng Quản trị Admin (`/admin`) & Kiểm chứng Kiến trúc SOA — ~1.5 phút
1. Đăng xuất tài khoản khách, đăng nhập bằng tài khoản **Admin** (`admin@dulich.vn` / `admin`) và bấm vào **Trang quản trị (`/admin`)**.
   - *(Có thể nói thêm: Nếu người dùng thường hoặc chưa đăng nhập cố truy cập `/admin`, Guard phân quyền sẽ chặn, không lộ giao diện quản trị).*
2. Lướt nhanh thanh **Sidebar trái (10 phân hệ quản trị)** và thao tác 2 điểm ăn tiền nhất:
   - **Điểm 1 — Cập nhật Catalog & Đồng bộ Real-time (Tour / Combo / Banner):**
     - Mở **Tour du lịch (`/admin/tours`)**: Bấm **Sửa** hoặc **Thêm tour mới**, cho thấy form nhập liệu linh hoạt (nhập vùng miền tự do, bật/tắt `Flash Sale`, nhiều ngày khởi hành). Thử thêm 1 tour mới (hoặc bật/tắt `Flash Sale` của 1 tour), sau đó quay về trang chủ / hỏi Trợ lý AI tour đó → **AI và giao diện khách hàng nhận ngay dữ liệu mới** nhờ cơ chế `catalog:version` invalidate cache Redis.
     - Mở qua **Combo tiết kiệm (`/admin/combos`)**: Chỉ ra form chỉ cần chọn **Khách sạn + Phòng + Sân bay + Hãng bay** từ DB và nhập **% giảm giá**, hệ thống tự động tính giá bán thực tế.
     - Mở **Banner trang chủ (`/admin/banners`)**: Cho thấy banner gắn 1-1 với Tour trong Catalog.
   - **Điểm 2 — Giám sát vận hành & SOA Realtime:**
     - Mở **Đơn hàng (`/admin/orders`)** & **Giao dịch (`/admin/transactions`)**: Thấy ngay đơn hàng & giao dịch vừa tạo ở Bước 4.
     - Mở **Trạng thái dịch vụ (`/admin/topology`)**: Chứng minh API Gateway đang kết nối đủ **5 Microservices** (`Identity`, `Catalog`, `Itinerary`, `Booking`, `Payment`) kèm DB riêng từng service và bảng route Reverse Proxy.
     - Mở **Nhật ký hệ thống (`/admin/events`)**: Show luồng sự kiện **Redis Pub/Sub** (`ORDER_CREATED`, `PAYMENT_SUCCESS`, `PAYMENT_FAILED`, `ORDER_CANCELLED`, `ORDER_CONFIRMED`) hiển thị theo thời gian thực ngay sau thao tác đặt chỗ ở Bước 4.
3. *(Chốt hạ kỹ thuật nếu giảng viên muốn xem sâu thêm — 30 giây):*
   - Chuyển nhanh sang tab **Swagger UI (`http://localhost:5000/api-docs`)** để thấy tài liệu OpenAPI 3.0 đầy đủ.
   - Chuyển qua **Mongo Express (`:8081`)** / **Redis Commander (`:8082`)** / **Adminer (`:8083`)** để chứng minh dữ liệu được phân tách đúng theo **Database-per-Service**.

---

## Phần 4 — Tổng kết & Dự phòng câu hỏi phản biện (Q&A)

### Thông điệp chốt bài (30 giây)
- Hệ thống đã hoàn thiện đầy đủ luồng nghiệp vụ khép kín từ **Tìm kiếm thông minh → Tư vấn AI Gemini → Đặt chỗ giữ lock → Thanh toán VietQR PayOS → Quản trị & Giám sát SOA**.
- Đã kiểm chứng tự động bằng bộ kiểm thử tích hợp gồm **22 ca test** (`tests/soa-integration.test.js`) bao phủ JWT/RBAC, CRUD Catalog, Circuit Breaker, Redis Cache, Distributed Lock 15 phút, Redis Pub/Sub hoàn ghế và bảo mật OTP/IDOR.

### Gợi ý trả lời nhanh các câu hỏi thường gặp từ giảng viên
1. **Làm sao chứng minh các services độc lập, không dùng chung DB?**  
   → Có thể chỉ trực tiếp trong `docker-compose.yml` và các DB Viewer: PostgreSQL tách 3 database riêng (`identity_db`, `booking_db`, `payment_db`); MongoDB tách 2 database riêng (`catalog_db`, `itinerary_db`). Mỗi service chỉ giữ kết nối tới DB của riêng mình; muốn lấy dữ liệu của service khác phải gọi qua HTTP/REST (`Itinerary → Catalog`) hoặc qua sự kiện Redis Pub/Sub (`Booking ↔ Payment ↔ Catalog`).
2. **Nếu 1 service bị tắt hoặc sập (ví dụ `Catalog Service` gặp sự cố) thì `Itinerary Service` có chết theo không?**  
   → Không. `Itinerary Service` bọc lời gọi sang `Catalog Service` bằng **Circuit Breaker** (`services/shared/circuitBreaker.js`). Khi lỗi liên tiếp vượt ngưỡng, mạch chuyển sang trạng thái `OPEN`, ngắt gọi sang service lỗi và trả về dữ liệu Fallback an toàn để web không bị treo.
3. **Hai người cùng đặt phòng/ghế cuối cùng lúc thì xử lý thế nào?**  
   → `Booking Service` sử dụng **Redis Distributed Lock (Mutex Lock TTL 15 phút)** theo khóa tài nguyên + ngày đi (`SET NX PX`), người đến trước giữ lock thành công mới tạo đơn và trừ chỗ; người đến sau nhận thông báo giữ chỗ không thành công (tránh overbooking).
4. **Nếu khách mở mã QR PayOS nhưng tắt trình duyệt không chuyển khoản thì chỗ bị khóa luôn sao?**  
   → Không. Hệ thống có cơ chế **Sweeper định kỳ** ở `Booking Service` và `Payment Service` + hết hạn TTL 15 phút: đơn quá hạn tự chuyển `CANCELLED`, nhả khóa Redis Lock và phát sự kiện `ORDER_CANCELLED` để `Catalog Service` cộng hoàn trả lại `availableSeats`.
5. **Khi Admin thêm tour mới trên web, làm sao AI Trợ lý biết ngay mà không bị dính Redis Cache cũ?**  
   → Mỗi khi `Catalog Service` có thao tác `POST / PUT / PATCH / DELETE` thành công, middleware tự động cập nhật khóa `catalog:version` trong Redis. `Itinerary Service` gắn `catalogVersion` vào key cache của `/chat` và `/generate` nên dữ liệu cũ tự động hết hiệu lực ngay lập tức.
