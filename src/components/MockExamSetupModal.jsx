import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Atom,
  Calculator,
  Check,
  Clock,
  Dna,
  FlaskConical,
  Globe2,
  Landmark,
  Languages,
  Lock,
  Maximize2,
  Play,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  Shuffle,
  X,
} from 'lucide-react';
import { getSubjectMockDurationMinutes } from '../config/subjects';

const SUBJECT_ICON_MAP = {
  Languages,
  ScrollText,
  Calculator,
  Atom,
  FlaskConical,
  Dna,
  Landmark,
  Globe2,
};

const SUBJECT_ICON_COLORS = {
  math: 'bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-950/60 dark:text-blue-400 dark:border-blue-900',
  literature: 'bg-rose-50 text-rose-600 border-rose-100 dark:bg-rose-950/60 dark:text-rose-400 dark:border-rose-900',
  english: 'bg-sky-50 text-sky-600 border-sky-100 dark:bg-sky-950/60 dark:text-sky-400 dark:border-sky-900',
  physics: 'bg-indigo-50 text-indigo-600 border-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-400 dark:border-indigo-900',
  chemistry: 'bg-orange-50 text-orange-600 border-orange-100 dark:bg-orange-950/60 dark:text-orange-400 dark:border-orange-900',
  biology: 'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-900',
  history: 'bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-900',
  geography: 'bg-teal-50 text-teal-600 border-teal-100 dark:bg-teal-950/60 dark:text-teal-400 dark:border-teal-900',
};

export default function MockExamSetupModal({
  isOpen = false,
  subjects = [],
  examDataBySubject = {},
  onClose,
  onStartSession,
}) {
  const [selectedOrder, setSelectedOrder] = useState([]);

  // Reset selection each time modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedOrder([]);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const orderedSubjects = useMemo(() => {
    const map = new Map(subjects.map((s) => [s.id, s]));
    return selectedOrder.map((id) => map.get(id)).filter(Boolean);
  }, [subjects, selectedOrder]);

  const totalExamMinutes = useMemo(
    () => orderedSubjects.reduce((sum, s) => sum + getSubjectMockDurationMinutes(s), 0),
    [orderedSubjects]
  );

  if (!isOpen || typeof document === 'undefined') return null;

  const isSubjectAvailable = (subject) => {
    if (!subject || subject.locked) return false;
    const exams = examDataBySubject?.[subject.id]?.exams;
    return Array.isArray(exams) && exams.length > 0;
  };

  const toggleSubject = (subject) => {
    if (!isSubjectAvailable(subject)) return;
    setSelectedOrder((prev) => {
      if (prev.includes(subject.id)) {
        return prev.filter((id) => id !== subject.id);
      }
      return [...prev, subject.id];
    });
  };

  const handleStart = () => {
    if (selectedOrder.length === 0) return;
    onStartSession?.(selectedOrder);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="proctored-mock-setup-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="animate-drawer-backdrop-in fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
      />

      {/* Modal Panel */}
      <div className="animate-modal-pop-in relative z-10 flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900/90 sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
              <ShieldCheck className="h-5 w-5" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h2
                id="proctored-mock-setup-title"
                className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-lg"
              >
                Thiết lập phòng Thi thử V-SAT
              </h2>
              <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                Tích chọn 1 hoặc nhiều môn theo đúng thứ tự bạn muốn thi.
              </p>
            </div>
          </div>

          <button
            type="button"
            data-sound="back"
            onClick={onClose}
            aria-label="Đóng cửa sổ thiết lập thi thử"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={2.4} />
          </button>
        </div>

        {/* Body */}
        <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* Subject Checkbox Grid */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Chọn môn thi &amp; thứ tự làm bài
              </p>
              {selectedOrder.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedOrder([])}
                  className="text-xs font-semibold text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 cursor-pointer"
                >
                  Bỏ chọn tất cả
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {subjects.map((subject) => {
                const Icon = SUBJECT_ICON_MAP[subject.iconName] || Languages;
                const available = isSubjectAvailable(subject);
                const orderIdx = selectedOrder.indexOf(subject.id);
                const isSelected = orderIdx !== -1;
                const mins = getSubjectMockDurationMinutes(subject);
                const examCount = examDataBySubject?.[subject.id]?.exams?.length || 0;
                const iconCls =
                  SUBJECT_ICON_COLORS[subject.id] ||
                  'bg-blue-50 text-blue-600 border-blue-100';

                return (
                  <button
                    key={subject.id}
                    type="button"
                    disabled={!available}
                    data-sound={available ? 'tick' : 'lock'}
                    onClick={() => toggleSubject(subject)}
                    aria-pressed={isSelected}
                    className={`flex items-center justify-between gap-2.5 rounded-xl border p-3 text-left transition-all ${
                      !available
                        ? 'border-slate-200/80 bg-slate-50 opacity-60 cursor-not-allowed dark:border-slate-800 dark:bg-slate-800/40'
                        : isSelected
                          ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600/20 dark:border-blue-500 dark:bg-blue-950/40 cursor-pointer'
                          : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50/60 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-blue-700 cursor-pointer'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {/* Order badge or Checkbox indicator */}
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums transition-colors ${
                          !available
                            ? 'border border-slate-300 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800'
                            : isSelected
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'border border-slate-300 bg-white text-transparent dark:border-slate-600 dark:bg-slate-800'
                        }`}
                      >
                        {!available ? (
                          <Lock className="h-3 w-3" strokeWidth={2.2} />
                        ) : isSelected ? (
                          orderIdx + 1
                        ) : (
                          <Check className="h-3 w-3" />
                        )}
                      </span>

                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                          available
                            ? iconCls
                            : 'border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500'
                        }`}
                      >
                        <Icon className="h-4 w-4" strokeWidth={2.2} />
                      </div>

                      <div className="min-w-0">
                        <p
                          className={`truncate text-sm font-bold ${
                            available
                              ? 'text-slate-900 dark:text-slate-100'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {subject.name}
                        </p>
                        <p className="text-[11px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
                          {available
                            ? `${mins} phút · ${examCount} đề nguồn`
                            : 'Sắp mở khóa'}
                        </p>
                      </div>
                    </div>

                    {!available && (
                      <span className="shrink-0 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                        Sắp mở khóa
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Itinerary Summary */}
          <div className="rounded-xl border border-blue-200/80 bg-blue-50/40 p-3.5 dark:border-blue-900/60 dark:bg-blue-950/25">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-blue-800 dark:text-blue-300">
                Lộ trình phòng thi ({orderedSubjects.length} môn)
              </p>
              {orderedSubjects.length > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums text-blue-700 dark:text-blue-300">
                  <Clock className="h-3.5 w-3.5" strokeWidth={2.2} />
                  Tổng thời gian làm bài: {totalExamMinutes} phút
                </span>
              )}
            </div>

            {orderedSubjects.length === 0 ? (
              <p className="mt-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                Chưa chọn môn nào. Hãy tích chọn ít nhất 1 môn phía trên để tạo lịch thi thử.
              </p>
            ) : (
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                {orderedSubjects.map((subj, idx) => (
                  <div key={subj.id} className="inline-flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-900 shadow-2xs dark:border-blue-800 dark:bg-slate-900 dark:text-slate-100">
                      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold tabular-nums text-white">
                        {idx + 1}
                      </span>
                      <span>{subj.name}</span>
                      <span className="font-medium tabular-nums text-slate-500 dark:text-slate-400">
                        ({getSubjectMockDurationMinutes(subj)}p)
                      </span>
                    </span>
                    {idx < orderedSubjects.length - 1 && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                        → Nghỉ 45p →
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Concise Exam Rules */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
              <ShieldAlert className="h-4 w-4 text-rose-600 dark:text-rose-400" strokeWidth={2.2} />
              Quy chế phòng thi thử thực chiến
            </p>
            <ul className="mt-2 grid grid-cols-1 gap-1.5 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-300 sm:grid-cols-2">
              <li className="flex items-start gap-2">
                <Maximize2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                <span>Bắt buộc toàn màn hình (Fullscreen) suốt thời gian làm bài.</span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>
                  Không chuyển tab/rời cửa sổ — vi phạm <strong className="font-bold text-rose-600 dark:text-rose-400">2 lần</strong> hủy toàn bộ kết quả.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-600 dark:text-slate-400" />
                <span>Không thể tự ý thoát giữa giờ — chỉ nộp bài mới kết thúc môn thi.</span>
              </li>
              <li className="flex items-start gap-2">
                <Shuffle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                <span>Đề thi được ghép ngẫu nhiên độc lập 4 phần tạo mã đề độc nhất.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900 sm:px-5">
          <button
            type="button"
            data-sound="back"
            onClick={onClose}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:text-sm cursor-pointer"
          >
            Hủy
          </button>

          <button
            type="button"
            data-sound="magic"
            disabled={selectedOrder.length === 0}
            onClick={handleStart}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 active:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 sm:text-sm cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>
              Bắt đầu thi thử
              {selectedOrder.length > 0 ? ` (${selectedOrder.length} môn)` : ''}
            </span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
