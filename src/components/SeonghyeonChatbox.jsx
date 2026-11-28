import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pin,
  RefreshCw,
  Send,
  Sparkles,
  X,
  AlertCircle,
} from 'lucide-react';
import { findExerciseByCode, getExercisePreview } from '../utils/exerciseLookup';
import { callGroqFallback } from '../utils/seonghyeonPrompt';

const AVATAR_SOURCES = ['/seonghyeon.jpg', '/seohyon.jpg'];

const WELCOME_MESSAGE = {
  id: 'welcome-default',
  role: 'assistant',
  content:
    'Chào em! Anh là Seonghyeon, hôm nay anh sẽ là trợ giảng tiếng Anh cho em nha. Em hãy gửi cho anh bài mà em chưa hiểu bằng cách copy code bài trên các bài tập của web.\nNhập mã bài (ví dụ: `tf1`, `rd2`, `af5`, `wrt10`) hoặc nhắn câu hỏi cho anh biết nha!',
};

function createMsgId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function SeonghyeonAvatar({ sizeClass = 'h-10 w-10', textClass = 'text-xs' }) {
  const [srcIndex, setSrcIndex] = useState(0);

  if (srcIndex < AVATAR_SOURCES.length) {
    return (
      <img
        src={AVATAR_SOURCES[srcIndex]}
        alt="Seonghyeon"
        onError={() => setSrcIndex((prev) => prev + 1)}
        className={`${sizeClass} rounded-full object-cover bg-indigo-100`}
      />
    );
  }

  return (
    <div
      aria-label="Seonghyeon"
      className={`${sizeClass} flex items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 via-violet-600 to-rose-500 font-bold text-white ${textClass}`}
    >
      SH
    </div>
  );
}

function renderInlineMarkdown(text) {
  const tokens = String(text || '').split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={idx} className="font-bold text-slate-900">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-200/80 px-1 py-0.5 font-mono text-[11px] font-semibold text-indigo-800"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      return (
        <em key={idx} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    }
    return <span key={idx}>{token}</span>;
  });
}

function FormattedMessage({ content }) {
  const lines = String(content || '').split(/\r?\n/);

  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed sm:text-[13.5px]">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }

        if (/^#{1,3}\s+/.test(trimmed)) {
          const heading = trimmed.replace(/^#{1,3}\s+/, '');
          return (
            <p key={idx} className="pt-1 text-[13px] font-bold text-indigo-900 sm:text-sm">
              {renderInlineMarkdown(heading)}
            </p>
          );
        }

        if (/^[-*•]\s+/.test(trimmed)) {
          const itemText = trimmed.replace(/^[-*•]\s+/, '');
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
              <div className="min-w-0 flex-1">{renderInlineMarkdown(itemText)}</div>
            </div>
          );
        }

        const numMatch = trimmed.match(/^(\d+\.)\s+(.*)$/);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1">
              <span className="shrink-0 font-bold text-indigo-700">{numMatch[1]}</span>
              <div className="min-w-0 flex-1">{renderInlineMarkdown(numMatch[2])}</div>
            </div>
          );
        }

        return <p key={idx}>{renderInlineMarkdown(trimmed)}</p>;
      })}
    </div>
  );
}

function analyzeUserInputForCode(rawText) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return { kind: 'empty' };

  // Standalone exercise code or code-like input (e.g., "tf1", "#RD-5", "tf99")
  const standaloneValid = findExerciseByCode(trimmed);
  if (standaloneValid && /^#?\s*(tf|rd|af|wrt)[\s_-]*\d+$/i.test(trimmed)) {
    return { kind: 'standalone_valid', entry: standaloneValid };
  }

  if (/^#?\s*(tf|rd|af|wrt)[\s_-]*\d+$/i.test(trimmed)) {
    return { kind: 'standalone_invalid', raw: trimmed };
  }

  // Embedded valid code inside a question (e.g., "giải giúp mình bài wrt3")
  const regex = /(?:^|[^a-z0-9])(#?(?:tf|rd|af|wrt)[\s_-]?\d{1,3})(?=$|[^a-z0-9])/gi;
  let match;
  while ((match = regex.exec(trimmed)) !== null) {
    const found = findExerciseByCode(match[1]);
    if (found) {
      return { kind: 'embedded_valid', entry: found };
    }
  }

  return { kind: 'chat' };
}

export default function SeonghyeonChatbox({
  isOpen,
  onOpen,
  onClose,
  isExamLocked = false,
  requestedExercise = null,
}) {
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [activeExercise, setActiveExercise] = useState(null);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const isComposingRef = useRef(false);
  const abortControllerRef = useRef(null);
  const lastRequestNonceRef = useRef(null);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  // Force close & halt requests when exam focus lock becomes active
  useEffect(() => {
    if (isExamLocked) {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (isOpen) {
        onClose?.();
      }
    }
  }, [isExamLocked, isOpen, onClose]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Smooth scroll to latest message
  useEffect(() => {
    if (!isOpen) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isLoading, isOpen]);

  // Escape closes chatbox cleanly
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const sendToSeonghyeonApi = useCallback(async ({ nextMessages, exerciseEntry, mode }) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setApiError('');
    setIsLoading(true);

    const exercisePayload = exerciseEntry
      ? {
          code: exerciseEntry.code,
          partKey: exerciseEntry.partKey,
          partLabel: exerciseEntry.partLabel,
          item: exerciseEntry.item,
        }
      : null;

    const mappedMessages = nextMessages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    try {
      let replyText = '';

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          signal: controller.signal,
          body: JSON.stringify({
            mode,
            exercise: exercisePayload,
            messages: mappedMessages,
          }),
        });

        const data = await response.json().catch(() => ({}));
        if (response.ok) {
          const candidateReply = String(data?.reply || '').trim();
          if (candidateReply) {
            replyText = candidateReply;
            console.debug(
              '[Seonghyeon Chat] Reply received via',
              data?.provider || 'gemini',
              data?.model || ''
            );
          }
        } else {
          console.debug('[Seonghyeon Chat] /api/chat failed:', response.status, data?.error);
        }
      } catch (primaryErr) {
        if (primaryErr?.name === 'AbortError') throw primaryErr;
        console.debug('[Seonghyeon Chat] /api/chat network error:', primaryErr?.message);
      }

      if (!replyText) {
        const clientGroqKey = import.meta.env.VITE_GROQ_API_KEY;
        if (clientGroqKey && String(clientGroqKey).trim()) {
          console.debug('[Seonghyeon Chat] Switching to direct Groq fallback...');
          const groqResult = await callGroqFallback({
            messages: mappedMessages,
            exercise: exercisePayload,
            mode,
            apiKey: clientGroqKey,
            signal: controller.signal,
          });
          if (groqResult.ok && groqResult.reply) {
            replyText = groqResult.reply;
          }
        }
      }

      if (!replyText) {
        throw new Error(
          'Anh Seonghyeon chưa thể phản hồi lúc này. Em thử gửi lại sau vài giây giúp anh nha.'
        );
      }

      setMessages((prev) => [
        ...prev,
        {
          id: createMsgId(),
          role: 'assistant',
          content: replyText,
        },
      ]);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setApiError(err?.message || 'Có lỗi kết nối tới anh Seonghyeon rồi, em thử lại nha.');
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setIsLoading(false);
      }
    }
  }, []);

  const triggerExplainForCode = useCallback(
    (entry, customUserPrompt = null) => {
      if (!entry) return;
      setActiveExercise(entry);

      const userPrompt =
        customUserPrompt || `Anh giải chi tiết bài mã ${entry.code} giúp em với nhé!`;

      const userMsg = {
        id: createMsgId(),
        role: 'user',
        content: userPrompt,
      };

      // Keep clean history starting from greeting + active explain thread
      const baseHistory = messagesRef.current.filter((m) => m.id === 'welcome-default');
      const nextMessages = [...baseHistory, userMsg];
      setMessages(nextMessages);

      sendToSeonghyeonApi({
        nextMessages: [userMsg],
        exerciseEntry: entry,
        mode: 'explain',
      });
    },
    [sendToSeonghyeonApi]
  );

  // Triggered when learner clicks "💬 Hỏi Seonghyeon" on an exercise card
  useEffect(() => {
    if (!requestedExercise?.code || !requestedExercise?.nonce || isExamLocked) return;
    if (lastRequestNonceRef.current === requestedExercise.nonce) return;
    lastRequestNonceRef.current = requestedExercise.nonce;

    const found = findExerciseByCode(requestedExercise.code);
    if (!found) return;

    // Avoid redundant API call if this exact code already has an active conversation
    const hasHistory = messagesRef.current.length > 1;
    if (activeExercise?.code === found.code && hasHistory) {
      return;
    }

    triggerExplainForCode(found);
  }, [requestedExercise, isExamLocked, activeExercise?.code, triggerExplainForCode]);

  const handleResetCode = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsLoading(false);
    }
    setActiveExercise(null);
    setApiError('');
    setMessages((prev) => [
      ...prev,
      {
        id: createMsgId(),
        role: 'assistant',
        content:
          'Anh bỏ ghim bài cũ rồi nha! Em muốn chuyển sang mã bài nào tiếp theo? Nhập mã mới (ví dụ: `tf1`, `rd2`, `af5`, `wrt10`) hoặc nhắn câu hỏi cho anh biết nha!',
      },
    ]);
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  const clearInputCompletely = useCallback(() => {
    isComposingRef.current = false;
    setInputValue('');
    if (inputRef.current) {
      inputRef.current.value = '';
      inputRef.current.style.height = 'auto';
    }
    requestAnimationFrame(() => {
      setInputValue('');
      if (inputRef.current) {
        inputRef.current.value = '';
        inputRef.current.style.height = 'auto';
      }
    });
  }, []);

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (isLoading) return;

    const text = (inputRef.current?.value ?? inputValue).trim();
    if (!text) {
      clearInputCompletely();
      return;
    }

    clearInputCompletely();
    setApiError('');

    const analysis = analyzeUserInputForCode(text);

    if (analysis.kind === 'standalone_invalid') {
      const userMsg = { id: createMsgId(), role: 'user', content: text };
      const helperMsg = {
        id: createMsgId(),
        role: 'assistant',
        content: `Anh chưa tìm thấy mã \`${analysis.raw}\` trong kho đề rồi! Em nhập đúng mã bài như \`tf1\` hay \`rd2\` để anh giải chi tiết cho nhé!\n- **Part 1 (Thông báo T/F):** \`tf1\` – \`tf75\`\n- **Part 2 (Đọc hiểu):** \`rd1\` – \`rd35\`\n- **Part 3 (Nối câu):** \`af1\` – \`af55\`\n- **Part 4 (Điền từ):** \`wrt1\` – \`wrt35\``,
      };
      setMessages((prev) => [...prev, userMsg, helperMsg]);
      return;
    }

    if (analysis.kind === 'standalone_valid') {
      triggerExplainForCode(analysis.entry, text);
      return;
    }

    let nextExercise = activeExercise;
    let nextMode = 'chat';

    if (analysis.kind === 'embedded_valid' && analysis.entry.code !== activeExercise?.code) {
      nextExercise = analysis.entry;
      setActiveExercise(analysis.entry);
      nextMode = 'explain';
    }

    const userMsg = { id: createMsgId(), role: 'user', content: text };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);

    sendToSeonghyeonApi({
      nextMessages,
      exerciseEntry: nextExercise,
      mode: nextMode,
    });
  };

  const activePreview = useMemo(() => {
    if (!activeExercise) return null;
    return getExercisePreview(activeExercise.partKey, activeExercise.item);
  }, [activeExercise]);

  // Completely hide launcher & drawer during active Mock Exam focus lock
  if (isExamLocked) {
    return null;
  }

  return (
    <>
      {/* Responsive Chat Window / Mobile Bottom Drawer */}
      {isOpen && (
        <>
          <div
            onClick={() => onClose?.()}
            className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-[1px] sm:hidden"
          />

          <section
            role="dialog"
            aria-label="Chat cùng anh Seonghyeon"
            className="fixed inset-x-0 bottom-0 z-50 flex h-[85dvh] max-h-[85dvh] flex-col overflow-hidden rounded-t-2xl border-t-2 border-[#E5E5E5] bg-white shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 lg:bottom-24 lg:right-6 sm:h-[600px] sm:max-h-[82vh] sm:w-[400px] sm:rounded-2xl sm:border-2"
          >
            {/* Chat Header (#1CB0F6 Fresh Blue) */}
            <header className="flex shrink-0 items-center justify-between gap-2 border-b-2 border-[#1899D6] bg-[#1CB0F6] px-3.5 py-2.5 text-white">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="relative shrink-0">
                  <SeonghyeonAvatar
                    sizeClass="h-9 w-9 border-2 border-white"
                    textClass="text-xs"
                  />
                  <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#58CC02]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="truncate text-sm font-black text-white">Seonghyeon</h2>
                    <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-extrabold text-white">
                      CORTIS
                    </span>
                  </div>
                  <p className="truncate text-[11px] font-bold text-white/95">
                    Trợ giảng Tiếng Anh V-SAT của em
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onClose?.()}
                aria-label="Đóng chatbox Seonghyeon"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white transition hover:bg-white/25 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            {/* Pinned Active Exercise Strip */}
            {activeExercise && (
              <div className="flex shrink-0 items-center justify-between gap-2 border-b-2 border-[#84D8FF] bg-[#EAF7FF] px-3.5 py-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <Pin className="h-3.5 w-3.5 shrink-0 text-[#1899D6]" />
                  <span className="shrink-0 font-mono text-xs font-extrabold text-[#0F4C75]">
                    Đang giải: {activeExercise.code}
                  </span>
                  {activePreview?.title && (
                    <span className="truncate text-[11px] font-bold text-[#1899D6]">
                      • {activePreview.title}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleResetCode}
                  className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg btn-3d btn-3d-white px-2 text-[11px] text-[#1899D6] cursor-pointer"
                >
                  <RefreshCw className="h-2.5 w-2.5" />
                  <span>Đổi mã</span>
                </button>
              </div>
            )}

            {/* Message History */}
            <div className="custom-scrollbar flex-1 space-y-3 overflow-y-auto overscroll-contain bg-[#F7F7F7] p-3">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className="shrink-0 self-start pt-0.5">
                        <SeonghyeonAvatar
                          sizeClass="h-7 w-7 border border-[#E5E5E5]"
                          textClass="text-[10px]"
                        />
                      </div>
                    )}

                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 ${
                        isUser
                          ? 'rounded-br-sm border-2 border-[#1899D6] bg-[#1CB0F6] font-bold text-white'
                          : 'rounded-bl-sm border-2 border-[#E5E5E5] bg-white font-semibold text-[#3C3C3C]'
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap text-[13px] leading-relaxed sm:text-[13.5px]">
                          {msg.content}
                        </p>
                      ) : (
                        <FormattedMessage content={msg.content} />
                      )}
                    </div>
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex items-end gap-2">
                  <SeonghyeonAvatar
                    sizeClass="h-7 w-7 border border-[#E5E5E5]"
                    textClass="text-[10px]"
                  />
                  <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border-2 border-[#E5E5E5] bg-white px-3 py-2 text-xs font-extrabold text-[#555555]">
                    <Sparkles className="h-3.5 w-3.5 animate-pulse text-[#1CB0F6]" />
                    <span>Anh Seonghyeon đang xem bài cho em...</span>
                    <span className="flex gap-0.5">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#1CB0F6] [animation-delay:-0.2s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#1CB0F6] [animation-delay:-0.1s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#1CB0F6]" />
                    </span>
                  </div>
                </div>
              )}

              {apiError && (
                <div className="flex items-start gap-2 rounded-xl border-2 border-[#FF9E9E] bg-[#FFDFE0] px-3 py-2 text-xs font-bold text-[#EA2B2B]">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#EA2B2B]" />
                  <span>{apiError}</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input Bar (strictly font-size 16px / text-base to block Safari iOS zoom) */}
            <form
              onSubmit={handleSubmit}
              className="shrink-0 border-t-2 border-[#E5E5E5] bg-white px-2.5 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))]"
            >
              <div className="flex items-end gap-2">
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={inputValue}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    e.target.style.height = 'auto';
                    e.target.style.height = `${Math.min(e.target.scrollHeight, 96)}px`;
                  }}
                  onCompositionStart={() => {
                    isComposingRef.current = true;
                  }}
                  onCompositionEnd={(e) => {
                    isComposingRef.current = false;
                    setInputValue(e.currentTarget.value);
                  }}
                  onKeyDown={(e) => {
                    if (
                      e.nativeEvent?.isComposing ||
                      e.keyCode === 229 ||
                      isComposingRef.current
                    ) {
                      return;
                    }
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmit(e);
                    }
                  }}
                  placeholder={
                    activeExercise
                      ? `Hỏi anh thêm về bài ${activeExercise.code} hoặc nhập mã mới...`
                      : 'Nhập mã bài (tf1, rd2...) hoặc câu hỏi cho anh...'
                  }
                  className="max-h-24 min-h-[42px] flex-1 resize-none rounded-xl border-2 border-[#E5E5E5] bg-[#F7F7F7] px-3 py-2 text-base font-bold leading-snug text-[#3C3C3C] placeholder:text-xs placeholder:font-semibold placeholder:text-[#AFAFAF] focus:border-[#1CB0F6] focus:bg-white focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={isLoading || !inputValue.trim()}
                  aria-label="Gửi tin nhắn"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl btn-3d btn-3d-blue disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </form>
          </section>
        </>
      )}

      {/* Floating Desktop/Laptop Bottom-Right Avatar Button (hidden on < lg mobile) */}
      <button
        type="button"
        onClick={() => (isOpen ? onClose?.() : onOpen?.())}
        aria-label={isOpen ? 'Đóng chatbox anh Seonghyeon' : 'Mở chat cùng anh Seonghyeon'}
        aria-pressed={isOpen}
        title={isOpen ? 'Đóng chatbox anh Seonghyeon' : 'Hỏi anh Seonghyeon'}
        className={`hidden lg:flex fixed bottom-6 right-6 z-40 h-16 w-16 items-center justify-center rounded-full border-[3px] border-white bg-white p-0.5 transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer ${
          isOpen
            ? 'ring-4 ring-[#1CB0F6] shadow-[0_10px_28px_rgba(28,176,246,0.45)]'
            : 'ring-2 ring-[#1CB0F6] hover:ring-[#1899D6] shadow-[0_8px_24px_rgba(28,176,246,0.35)]'
        }`}
      >
        <SeonghyeonAvatar sizeClass="h-full w-full" textClass="text-base" />
        <span
          aria-hidden="true"
          className="absolute bottom-0.5 right-0.5 h-4 w-4 rounded-full border-2 border-white bg-[#58CC02]"
        />
      </button>
    </>
  );
}
