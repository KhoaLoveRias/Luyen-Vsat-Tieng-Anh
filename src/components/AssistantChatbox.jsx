import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Pin,
  RefreshCw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { findExerciseByCode, getExercisePreview } from '../utils/exerciseLookup';
import { buildDefaultExplainUserMessage, getSubjectDisplayName, normalizeSubjectKey } from '../utils/tutorPrompt';
import { AUTH_EXPIRED_MESSAGE_VI, fetchWithFirebaseAuth } from '../utils/apiAuth';
import AssistantAvatar from './AssistantAvatar';
import ChatMessageRenderer from './ChatMessageRenderer';

export { AssistantAvatar };

const SAMPLE_CODES_BY_SUBJECT = {
  'tieng-anh': ['tf_e001_01', 'rd_e001_01', 'af_e001_16', 'wrt_e001_01'],
  'hoa-hoc': ['hh1_e001_01', 'hh2_e001_01', 'hh3_e001_01', 'hh4_e001_01'],
  toan: ['toan1_e001_01', 'toan2_e001_01', 'toan3_e001_01', 'toan4_e001_01'],
  'vat-ly': ['vl1_e001_01', 'vl2_e001_01', 'vl3_e001_01', 'vl4_e001_01'],
  'ngu-van': ['vtf_e001_01', 'vrd_e001_01', 'vaf_e001_16', 'vwrt_e001'],
  'sinh-hoc': ['sh1_e001_01', 'sh2_e001_01', 'sh3_e001_01', 'sh4_e001_01'],
  'lich-su': ['ls1_e001_01', 'ls2_e001_01'],
  'dia-li': ['dl1_e001_01', 'dl2_e001_01'],
};

const CODE_PATTERN_STR =
  '#?(?:v?(?:tf|rd|af|wrt)|(?:toan|hh|vl|sh|ls|dl)[1-4]?)(?:[\\s_-]*e\\d+(?:[\\s_-]*\\d{1,3})?|[\\s_-]*\\d{1,3})';
const STANDALONE_CODE_RE = new RegExp(`^\\s*${CODE_PATTERN_STR}\\s*$`, 'i');
const EMBEDDED_CODE_RE = new RegExp(
  `(?:^|[^a-z0-9])(${CODE_PATTERN_STR})(?=$|[^a-z0-9])`,
  'gi'
);

function getWelcomeMessage(subjectId = 'english', subjectName = '', displayName = '') {
  const canonical = normalizeSubjectKey(subjectId);
  const label = subjectName || getSubjectDisplayName(canonical);
  const sampleList = (SAMPLE_CODES_BY_SUBJECT[canonical] || SAMPLE_CODES_BY_SUBJECT['tieng-anh'])
    .map((c) => `\`${c}\``)
    .join(', ');

  const cleanName = String(displayName || '').trim();
  const isGenericName =
    !cleanName || cleanName.toLowerCase() === 'bạn' || cleanName.toLowerCase() === 'bạn học v-sat';
  const greeting = isGenericName ? 'Chào bạn!' : `Chào ${cleanName}!`;

  return {
    id: 'welcome-default',
    role: 'assistant',
    content: `${greeting} Mình là **Trợ lý ảo** đồng hành ôn thi môn **${label} V-SAT** cùng bạn.\nBạn hãy bấm nút **Hỏi Trợ lý ảo** trên câu hỏi, gửi mã bài (ví dụ: ${sampleList}) hoặc nhắn điều bạn còn băn khoăn để mình giải chi tiết nhé!`,
  };
}

function createMsgId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function analyzeUserInputForCode(rawText, subjectId = null) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return { kind: 'empty' };

  const standaloneValid = findExerciseByCode(trimmed, subjectId) || findExerciseByCode(trimmed);
  if (standaloneValid && STANDALONE_CODE_RE.test(trimmed)) {
    return { kind: 'standalone_valid', entry: standaloneValid };
  }

  if (STANDALONE_CODE_RE.test(trimmed)) {
    return { kind: 'standalone_invalid', raw: trimmed };
  }

  EMBEDDED_CODE_RE.lastIndex = 0;
  let match;
  while ((match = EMBEDDED_CODE_RE.exec(trimmed)) !== null) {
    const found = findExerciseByCode(match[1], subjectId) || findExerciseByCode(match[1]);
    if (found) {
      return { kind: 'embedded_valid', entry: found };
    }
  }

  return { kind: 'chat' };
}

export default function AssistantChatbox({
  isOpen,
  onClose,
  isExamLocked = false,
  requestedExercise = null,
  onConsumeRequest = null,
  subjectId = 'english',
  subjectName = 'Tiếng Anh',
  displayName = '',
}) {
  const [messages, setMessages] = useState(() => [
    getWelcomeMessage(subjectId, subjectName, displayName),
  ]);
  const [activeExercise, setActiveExercise] = useState(null);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [chatRendered, setChatRendered] = useState(isOpen);
  const closeTimerRef = useRef(null);

  const canonicalSubject = normalizeSubjectKey(subjectId);
  const resolvedSubjectLabel = subjectName || getSubjectDisplayName(canonicalSubject);
  const sampleCodes =
    SAMPLE_CODES_BY_SUBJECT[canonicalSubject] || SAMPLE_CODES_BY_SUBJECT['tieng-anh'];

  useEffect(() => {
    if (isOpen) {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      setChatRendered(true);
    } else if (chatRendered) {
      closeTimerRef.current = window.setTimeout(() => {
        setChatRendered(false);
        closeTimerRef.current = null;
      }, 200);
    }
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, [isOpen, chatRendered]);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const isComposingRef = useRef(false);
  const abortControllerRef = useRef(null);
  const lastRequestNonceRef = useRef(null);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  // Keep default welcome message aligned when switching subject or displayName before chatting
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0]?.id === 'welcome-default') {
        return [getWelcomeMessage(subjectId, subjectName, displayName)];
      }
      return prev;
    });
  }, [subjectId, subjectName, displayName]);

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

  const sendToAssistantApi = useCallback(
    async ({ nextMessages, exerciseEntry, mode }) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setApiError('');
      setIsLoading(true);

      const resolvedSubj = exerciseEntry?.subjectId || subjectId;
      const exercisePayload = exerciseEntry
        ? {
            code: exerciseEntry.code,
            subjectId: resolvedSubj,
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
        let serverError = '';

        try {
          const authRes = await fetchWithFirebaseAuth('/api/chat', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            signal: controller.signal,
            body: JSON.stringify({
              mode,
              subjectId: resolvedSubj,
              displayName,
              exercise: exercisePayload,
              messages: mappedMessages,
            }),
          });

          if (authRes.authFailed || authRes.status === 401) {
            serverError = authRes.errorMessageVi || AUTH_EXPIRED_MESSAGE_VI;
            console.debug('[Assistant Chat] /api/chat unauthorized:', authRes.status);
          } else {
            const response = authRes.response;
            const data = await response.json().catch(() => ({}));
            if (response.ok) {
              const candidateReply = String(data?.reply || '').trim();
              if (candidateReply) {
                replyText = candidateReply;
              }
            } else {
              serverError = String(data?.error || '').trim();
              console.debug('[Assistant Chat] /api/chat failed:', response.status);
            }
          }
        } catch (primaryErr) {
          if (primaryErr?.name === 'AbortError') throw primaryErr;
          console.debug('[Assistant Chat] /api/chat network error:', primaryErr?.message);
        }

        if (!replyText) {
          throw new Error(
            serverError ||
              'Trợ lý ảo chưa thể phản hồi lúc này. Bạn thử gửi lại sau vài giây nhé.'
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
        setApiError(
          err?.message || 'Có lỗi kết nối tới Trợ lý ảo rồi, bạn thử lại giúp mình nhé.'
        );
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
          setIsLoading(false);
        }
      }
    },
    [subjectId, displayName]
  );

  const triggerExplainForCode = useCallback(
    (entry, customUserPrompt = null) => {
      if (!entry) return;
      setActiveExercise(entry);

      const entrySubject = entry.subjectId || subjectId;
      const userPrompt =
        customUserPrompt || buildDefaultExplainUserMessage(entrySubject, entry.code);

      const userMsg = {
        id: createMsgId(),
        role: 'user',
        content: userPrompt,
      };

      const baseHistory = messagesRef.current.filter((m) => m.id === 'welcome-default');
      const nextMessages = [...baseHistory, userMsg];
      setMessages(nextMessages);

      sendToAssistantApi({
        nextMessages: [userMsg],
        exerciseEntry: entry,
        mode: 'explain',
      });
    },
    [sendToAssistantApi, subjectId]
  );

  // Triggered when learner clicks "Hỏi Trợ lý ảo" on an exercise card
  useEffect(() => {
    if (!requestedExercise?.code || !requestedExercise?.nonce || isExamLocked) return;
    if (lastRequestNonceRef.current === requestedExercise.nonce) return;
    lastRequestNonceRef.current = requestedExercise.nonce;

    const found =
      findExerciseByCode(requestedExercise.code, subjectId) ||
      findExerciseByCode(requestedExercise.code);
    onConsumeRequest?.();
    if (!found) return;

    const hasHistory = messagesRef.current.length > 1;
    if (activeExercise?.code === found.code && hasHistory) {
      return;
    }

    triggerExplainForCode(found);
  }, [
    requestedExercise,
    isExamLocked,
    activeExercise?.code,
    triggerExplainForCode,
    subjectId,
    onConsumeRequest,
  ]);

  const handleResetCode = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsLoading(false);
    }
    setActiveExercise(null);
    setApiError('');
    const formattedSamples = sampleCodes.map((c) => `\`${c}\``).join(', ');
    setMessages((prev) => [
      ...prev,
      {
        id: createMsgId(),
        role: 'assistant',
        content: `Mình đã bỏ ghim câu cũ rồi nhé! Bạn muốn chuyển sang câu ${resolvedSubjectLabel} nào tiếp theo? Nhập mã mới (ví dụ: ${formattedSamples}) hoặc nhắn câu hỏi cho mình biết nha!`,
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

    const analysis = analyzeUserInputForCode(text, subjectId);

    if (analysis.kind === 'standalone_invalid') {
      const formattedSamples = sampleCodes.map((c) => `\`${c}\``).join(', ');
      const userMsg = { id: createMsgId(), role: 'user', content: text };
      const helperMsg = {
        id: createMsgId(),
        role: 'assistant',
        content: `Mình chưa tìm thấy mã \`${analysis.raw}\` trong kho đề **${resolvedSubjectLabel}**! Bạn kiểm tra lại hoặc nhập đúng mã bài như ${formattedSamples} để mình giải chi tiết nhé!`,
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

    sendToAssistantApi({
      nextMessages,
      exerciseEntry: nextExercise,
      mode: nextMode,
    });
  };

  const activePreview = useMemo(() => {
    if (!activeExercise) return null;
    return getExercisePreview(activeExercise.partKey, activeExercise.item);
  }, [activeExercise]);

  if (isExamLocked) {
    return null;
  }

  const headerSubtitle = subjectName
    ? `Hỗ trợ giải chi tiết ${subjectName} V-SAT`
    : 'Bạn đồng hành ôn thi V-SAT';

  return (
    <>
      {/* Responsive Chat Window / Mobile Bottom Drawer */}
      {chatRendered && (
        <>
          <div
            onClick={() => onClose?.()}
            className={`fixed inset-0 z-40 bg-slate-900/35 backdrop-blur-sm sm:hidden ${
              isOpen ? 'animate-drawer-backdrop-in' : 'animate-drawer-backdrop-out'
            }`}
          />

          <section
            role="dialog"
            aria-label="Khung chat Trợ lý ảo"
            className={`fixed inset-x-0 bottom-0 z-50 flex h-[85dvh] max-h-[85dvh] flex-col overflow-hidden rounded-t-2xl border-t border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:h-[600px] sm:max-h-[82vh] sm:w-[410px] sm:rounded-2xl sm:border ${
              isOpen ? 'animate-chat-in' : 'animate-chat-out'
            }`}
          >
            {/* Chat Header (Cobalt Blue) */}
            <header className="flex shrink-0 items-center justify-between gap-2 border-b border-blue-700 bg-gradient-to-r from-blue-600 to-blue-700 px-3.5 py-2.5 text-white">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="relative shrink-0">
                  <AssistantAvatar
                    variant="inverted"
                    sizeClass="h-9 w-9"
                    iconClass="h-5 w-5"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-blue-600 bg-emerald-400"
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-bold tracking-tight text-white">
                    Trợ lý ảo
                  </h2>
                  <p className="truncate text-[11px] font-medium text-blue-100">
                    {headerSubtitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                data-sound="back"
                onClick={() => onClose?.()}
                aria-label="Đóng khung chat Trợ lý ảo"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white transition hover:bg-white/25 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            {/* Pinned Active Exercise Strip */}
            {activeExercise && (
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-blue-200 bg-blue-50/90 px-3.5 py-2 dark:border-blue-900/70 dark:bg-blue-950/40">
                <div className="flex min-w-0 items-center gap-1.5">
                  <Pin className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                  <span className="shrink-0 font-mono text-xs font-bold text-blue-900 dark:text-blue-200">
                    Đang giải: {activeExercise.code}
                  </span>
                  {activePreview?.title && (
                    <span className="truncate text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                      • {activePreview.title}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  data-sound="tick"
                  onClick={handleResetCode}
                  className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg btn-3d btn-3d-white px-2 text-[11px] text-blue-600 dark:text-blue-400 cursor-pointer"
                >
                  <RefreshCw className="h-2.5 w-2.5" />
                  <span>Đổi mã</span>
                </button>
              </div>
            )}

            {/* Message History */}
            <div className="custom-scrollbar flex-1 space-y-3 overflow-y-auto overscroll-contain bg-slate-50 p-3 dark:bg-slate-950">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className="relative shrink-0 self-start pt-0.5">
                        <AssistantAvatar
                          sizeClass="h-7 w-7 border border-blue-700/20"
                          iconClass="h-4 w-4"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-white bg-emerald-500 dark:border-slate-950"
                        />
                      </div>
                    )}

                    <div
                      className={
                        isUser
                          ? 'max-w-[85%] rounded-2xl rounded-br-sm border border-blue-700 bg-blue-600 px-3.5 py-2.5 font-medium text-white shadow-xs'
                          : 'max-w-[88%] min-w-0 overflow-hidden rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs dark:border-slate-700 dark:bg-slate-900'
                      }
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed sm:text-[13.5px]">
                          {msg.content}
                        </p>
                      ) : (
                        <ChatMessageRenderer content={msg.content} />
                      )}
                    </div>
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex items-end gap-2">
                  <div className="relative shrink-0">
                    <AssistantAvatar sizeClass="h-7 w-7" iconClass="h-4 w-4" />
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-white bg-emerald-500 dark:border-slate-950"
                    />
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                    <Sparkles className="h-3.5 w-3.5 animate-pulse text-blue-600 dark:text-blue-400" />
                    <span>Trợ lý ảo đang phân tích bài cho bạn...</span>
                    <span className="flex gap-0.5">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-600 dark:bg-blue-400 [animation-delay:-0.2s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-600 dark:bg-blue-400 [animation-delay:-0.1s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-600 dark:bg-blue-400" />
                    </span>
                  </div>
                </div>
              )}

              {apiError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                  <span>{apiError}</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input Bar (strictly font-size 16px / text-base to block Safari iOS zoom) */}
            <form
              onSubmit={handleSubmit}
              className="shrink-0 border-t border-slate-200 bg-white px-2.5 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] dark:border-slate-700 dark:bg-slate-900"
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
                      ? `Hỏi mình thêm về câu ${activeExercise.code} hoặc nhập mã câu khác...`
                      : `Hỏi mình thêm về ${resolvedSubjectLabel} hoặc nhập mã câu (${sampleCodes[0]})...`
                  }
                  className="max-h-24 min-h-[42px] flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base font-medium leading-snug text-slate-800 placeholder:text-xs placeholder:font-normal placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:bg-slate-900"
                />

                <button
                  type="submit"
                  data-sound="magic"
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
    </>
  );
}
