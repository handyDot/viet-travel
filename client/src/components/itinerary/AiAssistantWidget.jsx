import React, { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Send,
  RotateCcw,
  X,
  Compass,
  ArrowRight,
} from "lucide-react";
import aiMascotImg from "../../assets/images/ai_mascot.png";

const QUICK_PROMPTS = [
  "Gợi ý lịch trình Phú Quốc 3N2Đ",
  "Tour Đà Nẵng - Hội An 4N3Đ",
  "Đà Lạt cuối tuần cho cặp đôi",
  "Combo vé + khách sạn tiết kiệm",
];

const INITIAL_MESSAGES = [
  {
    id: "welcome",
    role: "assistant",
    text: "Xin chào! Mình là **Trợ lý Du lịch BambooTravel**.\nBạn muốn gợi ý lịch trình đi đâu, mấy ngày hay tìm Tour/Khách sạn phù hợp ngân sách? Nhắn cho mình hoặc chọn nhanh gợi ý bên dưới nhé!",
    ctaLabel: "Khám phá Tour nổi bật",
    ctaPath: "/tours/search",
  },
];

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
 * Widget AI Trợ lý du lịch nổi ở góc dưới bên phải (Kết nối Google Gemini + Catalog BambooTravel).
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
  const abortControllerRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isTyping, isOpen]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, []);

  if (location.pathname.startsWith("/admin")) {
    return null;
  }

  const sendMessageText = async (rawText) => {
    const trimmed = rawText.trim();
    if (!trimmed || isTyping) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmed,
    };

    const historySnapshot = messages
      .filter((m) => m.id !== "welcome")
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setIsTyping(true);

    if (abortControllerRef.current) abortControllerRef.current.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch("/api/v1/itineraries/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          message: trimmed,
          history: historySnapshot,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.message || "Không thể kết nối AI Trợ lý");
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: "assistant",
          text: json.data.reply,
          suggestedItems: json.data.suggestedItems || [],
          ctaLabel: json.data.ctaLabel,
          ctaPath: json.data.ctaPath,
          aiPowered: json.aiPowered,
        },
      ]);
    } catch (err) {
      if (err.name === "AbortError") return;
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-err-${Date.now()}`,
          role: "assistant",
          text: "Xin lỗi, kết nối tới trợ lý AI đang gián đoạn tạm thời. Bạn có thể thử lại hoặc xem trực tiếp các tour nổi bật bên dưới nhé!",
          ctaLabel: "Xem Tour nổi bật",
          ctaPath: "/tours/search",
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessageText(inputValue);
  };

  const handleReset = () => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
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
          aria-label="Trợ lý Du lịch BambooTravel"
          className="w-[calc(100vw-2rem)] sm:w-[390px] bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col animate-in slide-in-from-bottom-4 fade-in duration-200"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-brand-primary to-brand-ink text-white px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-full bg-white p-0.5 shadow-xs shrink-0 overflow-hidden">
                <img
                  src={aiMascotImg}
                  alt="AI Trợ lý Du lịch"
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold truncate">
                    AI Trợ lý Du lịch
                  </h3>
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-400/20 text-emerald-200 border border-emerald-300/30">
                    Thông minh
                  </span>
                </div>
                <p className="text-[11px] text-sky-100/90 flex items-center gap-1.5 truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                  Gợi ý lịch trình & dịch vụ BambooTravel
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
          <div className="bg-brand-lightBg h-[320px] overflow-y-auto p-4 space-y-3">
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
                        ? "bg-brand-primary text-white rounded-br-sm"
                        : "bg-white text-slate-700 border border-slate-200/80 rounded-bl-sm"
                    }`}
                  >
                    <FormattedMessage text={msg.text} />

                    {!isUser &&
                      Array.isArray(msg.suggestedItems) &&
                      msg.suggestedItems.length > 0 && (
                        <div className="mt-2.5 space-y-1.5">
                          {msg.suggestedItems.map((item) => (
                            <button
                              key={`${item.type}-${item.id}`}
                              type="button"
                              onClick={() => handleNavigateCta(item.path)}
                              className="w-full text-left px-2.5 py-2 rounded-xl bg-slate-50 hover:bg-sky-50 border border-slate-200/80 hover:border-sky-200 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <div className="min-w-0">
                                <span className="text-[10px] font-bold uppercase text-brand-primary block">
                                  {item.type === "hotel"
                                    ? "Khách sạn"
                                    : item.type === "combo"
                                      ? "Combo"
                                      : "Tour"}
                                </span>
                                <span className="text-xs font-semibold text-slate-800 truncate block">
                                  {item.title}
                                </span>
                              </div>
                              <span className="text-[11px] font-extrabold text-teal-600 shrink-0">
                                {Number(item.price || 0).toLocaleString("vi-VN")} ₫
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                    {!isUser && msg.ctaPath && (
                      <button
                        type="button"
                        onClick={() => handleNavigateCta(msg.ctaPath)}
                        className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-brand-primary text-xs font-bold transition-colors cursor-pointer"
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
                    <span className="w-1.5 h-1.5 bg-brand-primary/60 rounded-full animate-bounce" />
                    <span className="w-1.5 h-1.5 bg-brand-primary/60 rounded-full animate-bounce [animation-delay:120ms]" />
                    <span className="w-1.5 h-1.5 bg-brand-primary/60 rounded-full animate-bounce [animation-delay:240ms]" />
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
                className="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 hover:bg-sky-50 text-slate-600 hover:text-brand-primary border border-slate-200/80 hover:border-sky-200 transition-colors cursor-pointer disabled:opacity-50"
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
                className="flex-1 h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15 transition-all"
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isTyping}
                aria-label="Gửi tin nhắn"
                className="h-10 w-10 rounded-xl bg-brand-primary hover:bg-brand-ink disabled:bg-slate-200 disabled:text-slate-400 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[10px] text-slate-400 text-center">
              Trợ lý gợi ý lịch trình & dịch vụ của BambooTravel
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
        title={isOpen ? "Đóng trợ lý" : "AI Trợ lý du lịch"}
        className={
          isOpen
            ? "w-12 h-12 rounded-full bg-brand-primary hover:bg-brand-ink text-white shadow-xl shadow-brand-primary/25 flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
            : "group relative w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full p-0.5 bg-white border-2 border-sky-200/90 shadow-xl shadow-sky-900/20 hover:shadow-2xl hover:scale-105 active:scale-95 flex items-center justify-center transition-all duration-200 cursor-pointer select-none"
        }
      >
        {isOpen ? (
          <X className="w-5 h-5" />
        ) : (
          <>
            <img
              src={aiMascotImg}
              alt="AI Trợ lý du lịch"
              className="w-full h-full rounded-full object-cover"
            />
            <span
              aria-hidden="true"
              className="absolute bottom-0.5 right-0.5 flex h-3.5 w-3.5"
            >
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 ring-2 ring-white" />
            </span>
          </>
        )}
      </button>
    </div>
  );
}
