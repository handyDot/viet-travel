## PROJECT OVERRIDE RULES (BẮT BUỘC TUÂN THỦ)

1. **Giữ nguyên Tech Stack & Thư viện:** Chỉ sử dụng React và Tailwind CSS hiện có. Tuyệt đối KHÔNG tự ý cài thêm thư viện UI/Animation mới (như Framer Motion, Headless UI, Material UI).
2. **Typography cố định:** Bỏ qua các gợi ý đổi font trong skill. Giữ nguyên `Plus Jakarta Sans` cho giao diện chính và `JetBrains Mono` (`font-mono`) cho mã đơn hàng, mã OTP và giá tiền.
3. **Bộ Icon duy nhất:** Chỉ sử dụng icon từ `lucide-react`. Không dùng FontAwesome hay Material Symbols.
4. **Bảo toàn 100% Logic:** Giữ nguyên toàn bộ tên biến, props, state, hooks, API calls và các hàm xử lý sự kiện (`onClick`, `onSubmit`). Chỉ chỉnh sửa cấu trúc thẻ JSX và các class Tailwind CSS.
5. **Tông màu thương hiệu:** Giữ màu xanh dương (`sky`/`blue`) làm màu chủ đạo cho thương hiệu du lịch; chỉ dùng màu đỏ/cam (`rose`) cho nhãn giảm giá hoặc cảnh báo hết chỗ.
6. **Ngôn ngữ giao diện:** Tiếng Việt tự nhiên cho người dùng cuối, không hiển thị thuật ngữ kỹ thuật (database, Redis, API...) hay dữ liệu giả cứng (mock data).
