import React, { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Send,
  RotateCcw,
  X,
  Compass,
  ArrowRight,
  Maximize2,
  Minimize2,
  ChevronDown,
  ChevronUp,
  BookmarkPlus,
  BookmarkCheck,
  MapPin,
  Wallet,
  Calendar,
} from "lucide-react";
import aiMascotImg from "../../assets/images/ai_mascot.png";

const CHAT_STORAGE_PREFIX = "bambootravel_ai_chat_v1";

function getChatStorageKey(userId) {
  return `${CHAT_STORAGE_PREFIX}_${userId || "guest"}`;
}

function readStoredMessages(storageKey) {
  try {
    const saved = sessionStorage.getItem(storageKey);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const sanitized = parsed
          .filter((m) => m && (m.role === "user" || Boolean(m.text)))
          .map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m));
        if (sanitized.length > 0) return sanitized;
      }
    }
  } catch {
    // ignore storage parse failure
  }
  return INITIAL_MESSAGES;
}

const DEFAULT_QUICK_PROMPTS = [
  "Gợi ý lịch trình Phú Quốc 3N2Đ tầm 5 triệu",
  "Đà Lạt cuối tuần cho cặp đôi",
  "Tìm vé bay đi Đà Nẵng",
  "Combo vé + khách sạn tiết kiệm",
];

const BUDGET_TIER_OPTIONS = [
  { key: "economy", label: "Tiết kiệm", hint: "<1,5tr/ngày" },
  { key: "medium", label: "Trung bình", hint: "1,5–3,5tr" },
  { key: "luxury", label: "Cao cấp", hint: ">3,5tr/ngày" },
];

const INITIAL_MESSAGES = [
  {
    id: "welcome",
    role: "assistant",
    text: "Xin chào! Mình là **Trợ lý Du lịch BambooTravel**.\nBạn muốn đi đâu, mấy ngày, ngân sách khoảng bao nhiêu hay tìm Tour / Khách sạn / Vé bay / Combo? Nhắn cho mình hoặc chọn gợi ý bên dưới nhé!",
    followUps: DEFAULT_QUICK_PROMPTS,
    ctaLabel: "Khám phá Tour nổi bật",
    ctaPath: "/tours/search",
  },
];

const ITEM_TYPE_LABELS = {
  tour: "Tour",
  hotel: "Khách sạn",
  combo: "Combo",
  flight: "Vé máy bay",
};

/** Hiển thị văn bản có hỗ trợ in đậm đơn giản dạng **text** và xuống dòng. */
function FormattedMessage({ text }) {
  return (
    <div className="space-y-1 whitespace-pre-line leading-relaxed">
      {String(text || "")
        .split("**")
        .map((segment, idx) =>
          idx % 2 === 1 ? (
            <strong key={idx} className="font-bold">
              {segment}
            </strong>
          ) : (
            <React.Fragment key={idx}>{segment}</React.Fragment>
          ),
        )}
    </div>
  );
}

/** Hiển thị thẻ lịch trình thu gọn/mở rộng từng ngày ngay trong hộp thoại chat. */
function DayTimelineCards({ days = [] }) {
  const [openDay, setOpenDay] = useState(days[0]?.dayNumber ?? 1);

  if (!Array.isArray(days) || days.length === 0) return null;

  return (
    <div className="mt-2.5 space-y-1.5">
      {days.map((day) => {
        const isExpanded = openDay === day.dayNumber;
        return (
          <div
            key={day.dayNumber}
            className="rounded-xl border border-slate-200/90 bg-slate-50/70 overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setOpenDay(isExpanded ? null : day.dayNumber)}
              className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-100/80 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-bamboo-800 text-cream text-[10px] font-bold shrink-0">
                  <Calendar className="w-2.5 h-2.5" />
                  Ngày {day.dayNumber}
                </span>
                <span className="text-xs font-semibold text-slate-800 truncate">
                  {day.title}
                </span>
              </div>
              {isExpanded ? (
                <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              )}
            </button>

            {isExpanded &&
              Array.isArray(day.activities) &&
              day.activities.length > 0 && (
                <div className="px-2.5 pb-2.5 pt-1 space-y-1.5 border-t border-slate-200/70 bg-white">
                  {day.activities.map((act, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-2 text-[11.5px] leading-snug"
                    >
                      <div className="min-w-0 text-slate-700">
                        <span className="font-bold text-bamboo-800 mr-1">
                          {act.period}:
                        </span>
                        <span>{act.activity}</span>
                      </div>
                      {Number(act.costVnd) > 0 && (
                        <span className="text-[10.5px] font-semibold text-terracotta-700 shrink-0 tabular-nums">
                          ~{Number(act.costVnd).toLocaleString("vi-VN")} ₫
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Widget AI Trợ lý du lịch nổi ở góc dưới bên phải (Google Gemini Streaming + Catalog BambooTravel).
 * Tự động ẩn trên các tuyến đường quản trị (/admin*).
 */
export default function AiAssistantWidget({
  selectedCity = "TP. Hồ Chí Minh",
  currentUser = null,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const storageKey = getChatStorageKey(currentUser?.id);

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState(() => readStoredMessages(storageKey));
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [savingMsgId, setSavingMsgId] = useState(null);
  const [selectedBudgetTier, setSelectedBudgetTier] = useState("");

  const scrollEndRef = useRef(null);
  const abortControllerRef = useRef(null);
  const prevStorageKeyRef = useRef(storageKey);

  useEffect(() => {
    if (prevStorageKeyRef.current !== storageKey) {
      if (abortControllerRef.current) abortControllerRef.current.abort();
      setIsTyping(false);
      setSavingMsgId(null);
      setSelectedBudgetTier("");
      setMessages(readStoredMessages(storageKey));
      prevStorageKeyRef.current = storageKey;
      return;
    }
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(messages.slice(-20)));
    } catch {
      // ignore quota error
    }
  }, [messages, storageKey]);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isTyping, isOpen, isExpanded]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, []);

  if (location.pathname.startsWith("/admin")) {
    return null;
  }

  const applyFinalAssistantData = (msgId, payload) => {
    const data = payload?.data || {};
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              text: data.reply || m.text || "Mình đã gợi ý xong cho bạn!",
              days: Array.isArray(data.days) ? data.days : [],
              detectedDestination: data.detectedDestination || "",
              detectedDays: Number(data.detectedDays || 3),
              budgetTier: data.budgetTier || "",
              budgetTierLabel: data.budgetTierLabel || "",
              budgetBreakdown: data.budgetBreakdown || null,
              estimatedBudgetVnd: Number(data.estimatedBudgetVnd || 0),
              budgetNote: data.budgetNote || "",
              followUps: Array.isArray(data.followUps) ? data.followUps : [],
              suggestedItems: data.suggestedItems || [],
              ctaLabel: data.ctaLabel,
              ctaPath: data.ctaPath,
              aiPowered: payload?.aiPowered,
              isStreaming: false,
            }
          : m,
      ),
    );
  };

  const sendMessageText = async (rawText) => {
    const trimmed = rawText.trim();
    if (!trimmed || isTyping) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    const streamMsgId = `ai-${Date.now() + 1}`;
    const placeholderAiMsg = {
      id: streamMsgId,
      role: "assistant",
      text: "",
      isStreaming: true,
    };

    const historySnapshot = messages
      .filter((m) => m.id !== "welcome" && m.text)
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg, placeholderAiMsg]);
    setInputValue("");
    setIsTyping(true);

    if (abortControllerRef.current) abortControllerRef.current.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const requestBody = JSON.stringify({
      message: trimmed,
      history: historySnapshot,
      context: {
        selectedCity,
        currentPath: location.pathname,
        budgetTier: selectedBudgetTier || undefined,
      },
    });

    try {
      const res = await fetch("/api/v1/itineraries/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: requestBody,
      });

      const contentType = res.headers.get("content-type") || "";
      if (res.ok && contentType.includes("text/event-stream") && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";
        let finalized = false;
        let receivedDelta = false;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const blocks = buffer.split("\n\n");
          buffer = blocks.pop() || "";

          for (const block of blocks) {
            if (!block.trim()) continue;
            let eventName = "message";
            let dataLine = "";
            for (const line of block.split(/\r?\n/)) {
              if (line.startsWith("event:")) {
                eventName = line.slice(6).trim();
              } else if (line.startsWith("data:")) {
                dataLine += line.slice(5).trim();
              }
            }
            if (!dataLine) continue;
            let parsed;
            try {
              parsed = JSON.parse(dataLine);
            } catch {
              continue;
            }

            if (eventName === "delta" && parsed?.text) {
              receivedDelta = true;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === streamMsgId
                    ? { ...m, text: (m.text || "") + parsed.text }
                    : m,
                ),
              );
            } else if (eventName === "done") {
              finalized = true;
              applyFinalAssistantData(streamMsgId, parsed);
            } else if (eventName === "error") {
              throw new Error(parsed?.message || "Lỗi streaming AI");
            }
          }
        }

        if (finalized || receivedDelta) {
          if (!finalized) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === streamMsgId ? { ...m, isStreaming: false } : m,
              ),
            );
          }
          return;
        }
      }

      // Fallback về endpoint JSON chuẩn nếu môi trường proxy chưa bật SSE
      const fallbackRes = await fetch("/api/v1/itineraries/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: requestBody,
      });
      const json = await fallbackRes.json();
      if (!fallbackRes.ok || !json.success || !json.data) {
        throw new Error(json.message || "Không thể kết nối AI Trợ lý");
      }
      applyFinalAssistantData(streamMsgId, json);
    } catch (err) {
      if (err.name === "AbortError") return;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === streamMsgId
            ? {
                ...m,
                text: "Xin lỗi, kết nối tới trợ lý AI đang gián đoạn tạm thời. Bạn có thể thử lại hoặc xem trực tiếp các tour nổi bật bên dưới nhé!",
                ctaLabel: "Xem Tour nổi bật",
                ctaPath: "/tours/search",
                isStreaming: false,
              }
            : m,
        ),
      );
    } finally {
      setIsTyping(false);
    }
  };

  const handleSaveItinerary = async (msg) => {
    if (
      !msg?.detectedDestination ||
      savingMsgId === msg.id ||
      msg.savedItineraryId
    ) {
      return;
    }
    setSavingMsgId(msg.id);
    try {
      const res = await fetch("/api/v1/itineraries/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destinationCity: msg.detectedDestination,
          durationDays: msg.detectedDays || 3,
          budget: msg.estimatedBudgetVnd || undefined,
          budgetCategory: msg.budgetTier || selectedBudgetTier || undefined,
          days: Array.isArray(msg.days) && msg.days.length > 0 ? msg.days : undefined,
          budgetBreakdown: msg.budgetBreakdown || undefined,
          title: `Lịch trình ${msg.detectedDestination} ${msg.detectedDays || 3}N${(msg.detectedDays || 3) > 1 ? (msg.detectedDays || 3) - 1 : 0}Đ`,
          userId: currentUser?.id || "usr_consumer_001",
        }),
      });
      const json = await res.json();
      if (res.ok && json.success && json.data?.id) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msg.id ? { ...m, savedItineraryId: json.data.id } : m,
          ),
        );
      }
    } catch {
      // keep retryable
    } finally {
      setSavingMsgId(null);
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
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  };

  const handleNavigateCta = (path) => {
    navigate(path);
    setIsOpen(false);
  };

  const latestAssistantMsg = [...messages]
    .reverse()
    .find((m) => m.role === "assistant" && !m.isStreaming);
  const selectedTierObj = BUDGET_TIER_OPTIONS.find(
    (opt) => opt.key === selectedBudgetTier,
  );
  const baseFollowUps =
    latestAssistantMsg?.followUps?.length > 0
      ? latestAssistantMsg.followUps
      : DEFAULT_QUICK_PROMPTS;
  const activeFollowUps =
    selectedTierObj &&
    latestAssistantMsg?.detectedDestination &&
    selectedTierObj.key !== latestAssistantMsg?.budgetTier
      ? [
          `Cân đối ${latestAssistantMsg.detectedDestination} mức ${selectedTierObj.label}`,
          ...baseFollowUps.slice(0, 2),
        ]
      : baseFollowUps;

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-50 flex flex-col items-end gap-2.5">
      {/* Hộp thoại Chat Popup */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Trợ lý Du lịch BambooTravel"
          className={`w-[calc(100vw-2rem)] ${
            isExpanded
              ? "sm:w-[560px] h-[min(620px,calc(100dvh-6.25rem))]"
              : "sm:w-[400px] h-[min(520px,calc(100dvh-6.25rem))]"
          } bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col animate-in slide-in-from-bottom-4 fade-in duration-200 transition-[width,height]`}
        >
          {/* Header */}
          <div className="shrink-0 bg-gradient-to-r from-brand-primary to-brand-ink text-white px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-full bg-white p-0.5 shadow-xs shrink-0 overflow-hidden">
                <img
                  src={aiMascotImg}
                  alt="AI Trợ lý Du lịch"
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold truncate">
                  AI Trợ lý Du lịch
                </h3>
                <p className="text-[11px] text-white/80 flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span>Khởi hành: {selectedCity}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                title={isExpanded ? "Thu gọn khung chat" : "Mở rộng khung chat"}
                aria-label={
                  isExpanded ? "Thu gọn khung chat" : "Mở rộng khung chat"
                }
                className="hidden sm:inline-flex p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                {isExpanded ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>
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
          <div className="bg-brand-lightBg flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              const isWaitingFirstToken =
                !isUser && msg.isStreaming && !msg.text;

              if (isWaitingFirstToken) {
                return (
                  <div key={msg.id} className="flex items-start">
                    <div className="bg-white border border-slate-200/80 rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs text-slate-500 flex items-center gap-2 shadow-xs">
                      <span className="flex gap-1">
                        <span className="w-1.5 h-1.5 bg-brand-primary/60 rounded-full animate-bounce" />
                        <span className="w-1.5 h-1.5 bg-brand-primary/60 rounded-full animate-bounce [animation-delay:120ms]" />
                        <span className="w-1.5 h-1.5 bg-brand-primary/60 rounded-full animate-bounce [animation-delay:240ms]" />
                      </span>
                      <span>Đang thiết kế lịch trình...</span>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isUser ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`${
                      isExpanded ? "max-w-[92%]" : "max-w-[90%]"
                    } rounded-2xl px-3.5 py-2.5 text-[13px] shadow-xs ${
                      isUser
                        ? "bg-brand-primary text-white rounded-br-sm"
                        : "bg-white text-slate-700 border border-slate-200/80 rounded-bl-sm"
                    }`}
                  >
                    <FormattedMessage text={msg.text} />

                    {!isUser && msg.budgetNote && (
                      <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200/70 text-[11px] font-semibold text-amber-900">
                        <Wallet className="w-3 h-3 text-amber-700 shrink-0" />
                        <span>{msg.budgetNote}</span>
                      </div>
                    )}

                    {!isUser && msg.budgetBreakdown && (
                      <div className="mt-2 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-50/90 border border-slate-200/70 p-2 text-[11px]">
                        <div className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-lg bg-white border border-slate-100">
                          <span className="text-slate-500">Di chuyển</span>
                          <span className="font-bold text-slate-800 tabular-nums">
                            {Number(msg.budgetBreakdown.transportVnd || 0).toLocaleString("vi-VN")} ₫
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-lg bg-white border border-slate-100">
                          <span className="text-slate-500">Lưu trú</span>
                          <span className="font-bold text-slate-800 tabular-nums">
                            {Number(msg.budgetBreakdown.accommodationVnd || 0).toLocaleString("vi-VN")} ₫
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-lg bg-white border border-slate-100">
                          <span className="text-slate-500">Ăn uống</span>
                          <span className="font-bold text-slate-800 tabular-nums">
                            {Number(msg.budgetBreakdown.foodVnd || 0).toLocaleString("vi-VN")} ₫
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-lg bg-white border border-slate-100">
                          <span className="text-slate-500">Tham quan</span>
                          <span className="font-bold text-slate-800 tabular-nums">
                            {Number(msg.budgetBreakdown.activityVnd || 0).toLocaleString("vi-VN")} ₫
                          </span>
                        </div>
                      </div>
                    )}

                    {!isUser && <DayTimelineCards days={msg.days} />}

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
                                  {ITEM_TYPE_LABELS[item.type] || "Dịch vụ"}
                                </span>
                                <span className="text-xs font-semibold text-slate-800 truncate block">
                                  {item.title}
                                </span>
                              </div>
                              {Number(item.price || 0) > 0 && (
                                <span className="text-[11px] font-extrabold text-teal-600 shrink-0 tabular-nums">
                                  {Number(item.price).toLocaleString("vi-VN")} ₫
                                </span>
                              )}
                            </button>
                          ))}
                        </div>
                      )}

                    {!isUser &&
                      !msg.isStreaming &&
                      (msg.ctaPath || msg.detectedDestination) && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          {msg.ctaPath && (
                            <button
                              type="button"
                              onClick={() => handleNavigateCta(msg.ctaPath)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-brand-primary text-xs font-bold transition-colors cursor-pointer"
                            >
                              <Compass className="w-3.5 h-3.5" />
                              <span>{msg.ctaLabel}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {msg.detectedDestination && (
                            <button
                              type="button"
                              disabled={
                                savingMsgId === msg.id ||
                                Boolean(msg.savedItineraryId)
                              }
                              onClick={() => handleSaveItinerary(msg)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                msg.savedItineraryId
                                  ? "bg-bamboo-50 border-bamboo-200 text-bamboo-800 cursor-default"
                                  : "bg-white hover:bg-slate-50 border-slate-200 text-slate-700"
                              }`}
                            >
                              {msg.savedItineraryId ? (
                                <>
                                  <BookmarkCheck className="w-3.5 h-3.5 text-bamboo-700" />
                                  <span>Đã lưu lịch trình</span>
                                </>
                              ) : (
                                <>
                                  <BookmarkPlus className="w-3.5 h-3.5" />
                                  <span>
                                    {savingMsgId === msg.id
                                      ? "Đang lưu..."
                                      : "Lưu lịch trình"}
                                  </span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      )}
                  </div>
                </div>
              );
            })}

            <div ref={scrollEndRef} />
          </div>

          {/* Chọn mức ngân sách 3 hạng */}
          <div className="shrink-0 bg-slate-50/70 border-t border-slate-100 px-3 pt-2 pb-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 pr-0.5">
              <Wallet className="w-3 h-3 text-brand-primary" />
              Mức:
            </span>
            {BUDGET_TIER_OPTIONS.map((tier) => {
              const active = selectedBudgetTier === tier.key;
              return (
                <button
                  key={tier.key}
                  type="button"
                  disabled={isTyping}
                  onClick={() =>
                    setSelectedBudgetTier((prev) =>
                      prev === tier.key ? "" : tier.key,
                    )
                  }
                  className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                    active
                      ? "bg-brand-primary text-white border-brand-primary shadow-2xs"
                      : "bg-white hover:bg-amber-50 text-slate-600 border-slate-200/90 hover:border-amber-300"
                  }`}
                >
                  {tier.label}{" "}
                  <span className={active ? "text-white/85" : "text-slate-400"}>
                    ({tier.hint})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Gợi ý nối tiếp theo ngữ cảnh */}
          <div className="shrink-0 bg-white border-t border-slate-100 px-3 pt-2 pb-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {activeFollowUps.map((prompt) => (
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
            className="shrink-0 bg-white px-3 pt-1.5 pb-2.5 space-y-1.5"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Nhập điểm đến, số ngày hoặc ngân sách..."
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
              Trợ lý gợi ý lịch trình &amp; dịch vụ của BambooTravel
            </p>
          </form>
        </div>
      )}

      {/* Nút mở/đóng nổi ở góc dưới phải */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={
          isOpen ? "Thu gọn AI Trợ lý Du lịch" : "Mở AI Trợ lý Du lịch"
        }
        title={isOpen ? "Đóng trợ lý" : "AI Trợ lý du lịch"}
        className={
          isOpen
            ? "w-11 h-11 rounded-full bg-brand-primary hover:bg-brand-ink text-white shadow-xl shadow-brand-primary/25 flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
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
