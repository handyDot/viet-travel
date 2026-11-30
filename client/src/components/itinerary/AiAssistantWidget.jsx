import React, { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Sparkles,
  Send,
  RotateCcw,
  X,
  Compass,
  ArrowRight,
  MessageCircle,
} from "lucide-react";

const QUICK_PROMPTS = [
  "Gợi ý lịch trình Phú Quốc 3N2Đ",
  "Tour Đà Nẵng - Hội An 4N3Đ",
  "Đà Lạt cuối tuần cho cặp đôi",
  "Cách săn Combo vé + khách sạn rẻ",
];

const DEMO_SCENARIOS = [
  {
    keywords: ["phú quốc", "phu quoc", "biển", "đảo"],
    reply:
      "Gợi ý nhanh **Phú Quốc 3N2Đ** (Demo):\n• Ngày 1: Đáp sân bay PQC → nhận phòng Dương Đông → ngắm hoàng hôn Sunset Sanato & dạo chợ đêm.\n• Ngày 2: Tour 4 đảo Nam Đảo + cáp treo Hòn Thơm.\n• Ngày 3: Rạch Vẹm / Grand World → mua đặc sản tiêu & nước mắm.",
    ctaLabel: "Xem Tour Phú Quốc",
    ctaPath: "/tours/search",
  },
  {
    keywords: ["đà nẵng", "da nang", "hội an", "hoi an", "bà nà"],
    reply:
      "Lịch trình **Đà Nẵng – Hội An 4N3Đ** (Demo):\n• Ngày 1: Biển Mỹ Khê → cầu Rồng & cầu Tình Yêu.\n• Ngày 2: Bà Nà Hills & Cầu Vàng trọn ngày.\n• Ngày 3: Ngũ Hành Sơn → Phố cổ Hội An thả đèn hoa đăng.\n• Ngày 4: Bán đảo Sơn Trà → chùa Linh Ứng → ra sân bay.",
    ctaLabel: "Khám phá Tour miền Trung",
    ctaPath: "/tours/search",
  },
  {
    keywords: ["đà lạt", "da lat", "cuối tuần", "cặp đôi", "núi"],
    reply:
      "Gợi ý **Đà Lạt 3N2Đ thư giãn** (Demo):\n• Ngày 1: Check-in homestay đồi thông → café ngắm thung lũng → lẩu gà lá é.\n• Ngày 2: Săn mây Cầu Đất → Vườn ánh sáng Lumiere → dạo Hồ Xuân Hương.\n• Ngày 3: Chợ Đà Lạt mua dâu & mứt trước giờ về.",
    ctaLabel: "Tìm Khách sạn Đà Lạt",
    ctaPath: "/hotels/search",
  },
  {
    keywords: ["combo", "rẻ", "tiết kiệm", "vé", "khách sạn"],
    reply:
      "Mẹo tiết kiệm 15–25% cùng VietVoyage (Demo):\n• Chọn **Combo Vé máy bay + Khách sạn** cho chuyến đi 2–4 ngày.\n• Khởi hành giữa tuần (Thứ 3 – Thứ 5) thường rẻ hơn cuối tuần 20%.\n• Theo dõi mục Khuyến mãi Hot để lấy mã giảm trực tiếp.",
    ctaLabel: "Xem Combo Tiết kiệm",
    ctaPath: "/combos/search",
  },
];

const INITIAL_MESSAGES = [
  {
    id: "welcome",
    role: "assistant",
    text: "Xin chào! Mình là **AI Trợ lý Du lịch VietVoyage** (phiên bản Demo).\nBạn muốn gợi ý lịch trình đi đâu, mấy ngày hay tìm Combo tiết kiệm? Chọn nhanh gợi ý bên dưới hoặc nhắn cho mình nhé!",
    ctaLabel: "Khám phá Tour nổi bật",
    ctaPath: "/tours/search",
  },
];

/** Trả về phản hồi mẫu dựa trên từ khóa người dùng nhập (Demo UI). */
function buildDemoReply(inputText) {
  const normalized = inputText.toLowerCase();
  const matched = DEMO_SCENARIOS.find((scenario) =>
    scenario.keywords.some((kw) => normalized.includes(kw))
  );
  if (matched) return matched;

  return {
    reply:
      "Cảm ơn bạn! Đây là **giao diện Demo AI Trợ lý Du lịch** — tính năng sinh lịch trình thông minh theo ngân sách thực tế đang được đội ngũ phát triển.\n\nTrong lúc chờ ra mắt bản chính thức, bạn có thể tham khảo ngay các Tour & Combo có sẵn trên VietVoyage:",
    ctaLabel: "Tìm Tour phù hợp",
    ctaPath: "/tours/search",
  };
}

/** Hiển thị văn bản có hỗ trợ in đậm đơn giản dạng **text** và xuống dòng. */
function FormattedMessage({ text }) {
  return (
    <div className="space-y-1 whitespace-pre-line leading-relaxed">
      {text.split("**").map((segment, idx) =>
        idx % 2 === 1 ? (
          <strong key={idx} className="font-bold">
            {segment}
          </strong>
        ) : (
          <React.Fragment key={idx}>{segment}</React.Fragment>
        )
      )}
    </div>
  );
}

/**
 * Widget AI Trợ lý du lịch nổi ở góc dưới bên phải (Demo chat popup).
 * Tự động ẩn trên các tuyến đường quản trị (/admin*).
 */
export default function AiAssistantWidget() {
  const location = useLocation();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const scrollEndRef = useRef(null);
  const replyTimerRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isTyping, isOpen]);

  useEffect(() => {
    return () => {
      if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    };
  }, []);

  if (location.pathname.startsWith("/admin")) {
    return null;
  }

  const sendMessageText = (rawText) => {
    const trimmed = rawText.trim();
    if (!trimmed || isTyping) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setIsTyping(true);

    if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    replyTimerRef.current = setTimeout(() => {
      const demo = buildDemoReply(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: "assistant",
          text: demo.reply,
          ctaLabel: demo.ctaLabel,
          ctaPath: demo.ctaPath,
        },
      ]);
      setIsTyping(false);
    }, 450);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessageText(inputValue);
  };

  const handleReset = () => {
    if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    setIsTyping(false);
    setMessages(INITIAL_MESSAGES);
  };

  const handleNavigateCta = (path) => {
    navigate(path);
    setIsOpen(false);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {/* Hộp thoại Chat Popup */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="AI Trợ lý Du lịch Demo"
          className="w-[calc(100vw-2rem)] sm:w-[380px] bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col animate-in slide-in-from-bottom-4 fade-in duration-200"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-[#005baa] to-[#003d73] text-white px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-amber-300" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold truncate">
                    AI Trợ lý Du lịch
                  </h3>
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-400/20 text-amber-200 border border-amber-300/30">
                    Demo
                  </span>
                </div>
                <p className="text-[11px] text-sky-100/90 flex items-center gap-1.5 truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                  Gợi ý lịch trình & điểm đến 24/7
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                title="Làm mới cuộc trò chuyện"
                aria-label="Làm mới cuộc trò chuyện"
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Đóng trợ lý"
                aria-label="Đóng trợ lý"
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Vùng tin nhắn */}
          <div className="bg-[#f8fafc] h-[320px] overflow-y-auto p-4 space-y-3">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isUser ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13px] shadow-xs ${
                      isUser
                        ? "bg-[#005baa] text-white rounded-br-sm"
                        : "bg-white text-slate-700 border border-slate-200/80 rounded-bl-sm"
                    }`}
                  >
                    <FormattedMessage text={msg.text} />

                    {!isUser && msg.ctaPath && (
                      <button
                        type="button"
                        onClick={() => handleNavigateCta(msg.ctaPath)}
                        className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#005baa] text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        <span>{msg.ctaLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {isTyping && (
              <div className="flex items-start">
                <div className="bg-white border border-slate-200/80 rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs text-slate-500 flex items-center gap-2 shadow-xs">
                  <span className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-[#005baa]/60 rounded-full animate-bounce" />
                    <span className="w-1.5 h-1.5 bg-[#005baa]/60 rounded-full animate-bounce [animation-delay:120ms]" />
                    <span className="w-1.5 h-1.5 bg-[#005baa]/60 rounded-full animate-bounce [animation-delay:240ms]" />
                  </span>
                  <span>Đang gợi ý lịch trình...</span>
                </div>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* Gợi ý nhanh */}
          <div className="bg-white border-t border-slate-100 px-3 pt-2.5 pb-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isTyping}
                onClick={() => sendMessageText(prompt)}
                className="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 hover:bg-sky-50 text-slate-600 hover:text-[#005baa] border border-slate-200/80 hover:border-sky-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Ô nhập tin nhắn */}
          <form
            onSubmit={handleSubmit}
            className="bg-white px-3 pt-1.5 pb-3 space-y-1.5"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Nhập điểm đến bạn muốn đi..."
                className="flex-1 h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#005baa] focus:ring-2 focus:ring-[#005baa]/15 transition-all"
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isTyping}
                aria-label="Gửi tin nhắn"
                className="h-10 w-10 rounded-xl bg-[#005baa] hover:bg-[#003d73] disabled:bg-slate-200 disabled:text-slate-400 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[10px] text-slate-400 text-center">
              Chế độ Demo giao diện — tính năng AI trực tuyến đang hoàn thiện
            </p>
          </form>
        </div>
      )}

      {/* Nút mở/đóng nổi ở góc dưới phải */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Thu gọn AI Trợ lý Du lịch" : "Mở AI Trợ lý Du lịch"}
        className="group inline-flex items-center gap-2.5 h-12 px-4 sm:px-5 rounded-full bg-gradient-to-r from-[#005baa] to-[#003d73] hover:from-[#004c91] hover:to-[#002f59] text-white shadow-xl shadow-[#005baa]/25 hover:shadow-2xl hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer select-none"
      >
        {isOpen ? (
          <>
            <X className="w-4 h-4" />
            <span className="text-sm font-bold">Đóng trợ lý</span>
          </>
        ) : (
          <>
            <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-white/15">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 group-hover:rotate-12 transition-transform" />
              <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
            </span>
            <span className="text-sm font-bold hidden sm:inline">
              AI Trợ lý du lịch
            </span>
            <MessageCircle className="w-4 h-4 sm:hidden" />
          </>
        )}
      </button>
    </div>
  );
}
