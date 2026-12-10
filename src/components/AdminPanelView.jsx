import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Clock,
  Crown,
  KeyRound,
  Loader2,
  RotateCcw,
  Save,
  ShieldCheck,
  UserCog,
  Wrench,
} from 'lucide-react';
import AdminAnalyticsTab from './AdminAnalyticsTab';
import AdminKeyGeneratorTab from './AdminKeyGeneratorTab';
import AdminUserManagerTab from './AdminUserManagerTab';
import { DEFAULT_MAINTENANCE_MESSAGE } from '../config/admin';
import {
  playLockThudSound,
  playSuccessChimeSound,
  playSwitchSnapSound,
} from '../utils/sound';
import {
  DEFAULT_VSAT_ROUNDS,
  normalizeVsatRounds,
  padTwo,
} from '../utils/vsatSchedule';

function formatUpdatedAt(updatedAt) {
  if (!updatedAt) return '';
  try {
    const date =
      typeof updatedAt?.toDate === 'function' ? updatedAt.toDate() : new Date(updatedAt);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function MaintenanceToggle3D({ checked, disabled, onToggle }) {
  return (
    <button
      type="button"
      role="switch"
      data-sound="none"
      aria-checked={checked}
      aria-label="Bật hoặc tắt chế độ bảo trì"
      disabled={disabled}
      onClick={onToggle}
      className={`relative inline-flex h-11 w-[82px] shrink-0 items-center rounded-2xl border-2 border-b-4 p-1 transition-all active:translate-y-[2px] active:border-b-2 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer ${
        checked
          ? 'border-[#EA2B2B] bg-[#FF4B4B]'
          : 'border-[#CBD5E1] bg-[#E2E8F0] dark:border-slate-600 dark:bg-slate-700'
      }`}
    >
      <span
        className={`switch-thumb-spring flex h-8 w-9 items-center justify-center rounded-xl border-2 border-b-2 bg-white text-[11px] font-black shadow-sm ${
          checked
            ? 'translate-x-9 border-[#FECACA] text-[#EA2B2B]'
            : 'translate-x-0 border-[#CBD5E1] text-[#64748B] dark:border-slate-500 dark:text-slate-600'
        }`}
      >
        {checked ? 'ON' : 'OFF'}
      </span>
    </button>
  );
}

export default function AdminPanelView({
  maintenanceConfig = null,
  onUpdateMaintenance,
  vsatRounds = null,
  onUpdateVsatRounds,
  onBack,
  subjectConfig = null,
  userProfile = null,
}) {
  const isMaintenance = Boolean(maintenanceConfig?.isMaintenance);
  const remoteMessage =
    typeof maintenanceConfig?.maintenanceMessage === 'string' &&
    maintenanceConfig.maintenanceMessage.trim()
      ? maintenanceConfig.maintenanceMessage
      : DEFAULT_MAINTENANCE_MESSAGE;

  const [draftMessage, setDraftMessage] = useState(remoteMessage);
  const [isEditingMessage, setIsEditingMessage] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [updatingTarget, setUpdatingTarget] = useState(null); // 'toggle' | 'message' | null
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text: string }
  const isUpdatingRef = useRef(false);
  const feedbackTimerRef = useRef(null);

  const normalizedRemoteRounds = normalizeVsatRounds(vsatRounds);
  const [draftRounds, setDraftRounds] = useState(() => normalizedRemoteRounds);
  const [isEditingRounds, setIsEditingRounds] = useState(false);
  const [isSavingRounds, setIsSavingRounds] = useState(false);
  const [scheduleFeedback, setScheduleFeedback] = useState(null);
  const [activeTab, setActiveTab] = useState('analytics'); // 'analytics' | 'keys' | 'users' | 'system'
  const isSavingRoundsRef = useRef(false);
  const scheduleFeedbackTimerRef = useRef(null);

  useEffect(() => {
    if (!isEditingMessage) {
      setDraftMessage(remoteMessage);
    }
  }, [remoteMessage, isEditingMessage]);

  useEffect(() => {
    if (!isEditingRounds) {
      setDraftRounds(normalizeVsatRounds(vsatRounds));
    }
  }, [vsatRounds, isEditingRounds]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      if (scheduleFeedbackTimerRef.current) clearTimeout(scheduleFeedbackTimerRef.current);
    };
  }, []);

  const showFeedback = (type, text) => {
    setFeedback({ type, text });
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => setFeedback(null), 3500);
  };

  const handleToggleMaintenance = async () => {
    if (isUpdatingRef.current || isUpdating) return;
    const nextValue = !isMaintenance;
    playSwitchSnapSound(nextValue);

    isUpdatingRef.current = true;
    setIsUpdating(true);
    setUpdatingTarget('toggle');
    setFeedback(null);
    const cleanMessage = draftMessage.trim() || DEFAULT_MAINTENANCE_MESSAGE;

    try {
      const result = await onUpdateMaintenance?.({
        isMaintenance: nextValue,
        maintenanceMessage: cleanMessage,
      });

      if (result?.ok) {
        setIsEditingMessage(false);
        showFeedback(
          'success',
          nextValue ? 'Đã bật chế độ bảo trì' : 'Đã tắt chế độ bảo trì'
        );
      } else {
        playLockThudSound();
        showFeedback(
          'error',
          result?.error || 'Không thể cập nhật trạng thái bảo trì lên Firestore.'
        );
      }
    } finally {
      isUpdatingRef.current = false;
      setIsUpdating(false);
      setUpdatingTarget(null);
    }
  };

  const handleSaveMessage = async () => {
    if (isUpdatingRef.current || isUpdating) return;
    const cleanMessage = draftMessage.trim() || DEFAULT_MAINTENANCE_MESSAGE;

    isUpdatingRef.current = true;
    setIsUpdating(true);
    setUpdatingTarget('message');
    setFeedback(null);

    try {
      const result = await onUpdateMaintenance?.({
        isMaintenance,
        maintenanceMessage: cleanMessage,
      });

      if (result?.ok) {
        setDraftMessage(cleanMessage);
        setIsEditingMessage(false);
        playSuccessChimeSound();
        showFeedback('success', 'Đã lưu nội dung thông báo bảo trì lên Cloud Firestore.');
      } else {
        playLockThudSound();
        showFeedback(
          'error',
          result?.error || 'Không thể lưu nội dung thông báo. Vui lòng thử lại.'
        );
      }
    } finally {
      isUpdatingRef.current = false;
      setIsUpdating(false);
      setUpdatingTarget(null);
    }
  };

  const handleResetDefaultMessage = () => {
    setIsEditingMessage(true);
    setDraftMessage(DEFAULT_MAINTENANCE_MESSAGE);
  };

  const showScheduleFeedback = (type, text) => {
    setScheduleFeedback({ type, text });
    if (scheduleFeedbackTimerRef.current) clearTimeout(scheduleFeedbackTimerRef.current);
    scheduleFeedbackTimerRef.current = setTimeout(() => setScheduleFeedback(null), 3500);
  };

  const handleRoundFieldChange = (roundNumber, field, rawValue) => {
    const parsed = Number(rawValue);
    if (!Number.isInteger(parsed)) return;
    setIsEditingRounds(true);
    setDraftRounds((prev) =>
      prev.map((item) =>
        item.round === roundNumber ? { ...item, [field]: parsed } : item
      )
    );
  };

  const handleResetDefaultRounds = () => {
    setIsEditingRounds(true);
    setDraftRounds(DEFAULT_VSAT_ROUNDS.map((item) => ({ ...item })));
    setScheduleFeedback(null);
  };

  const handleSaveRounds = async () => {
    if (isSavingRoundsRef.current || isSavingRounds) return;
    isSavingRoundsRef.current = true;
    setIsSavingRounds(true);
    setScheduleFeedback(null);

    try {
      const sanitized = normalizeVsatRounds(draftRounds);
      const result = await onUpdateVsatRounds?.(sanitized);

      if (result?.ok) {
        setDraftRounds(sanitized);
        setIsEditingRounds(false);
        showScheduleFeedback('success', 'Đã cập nhật lịch thi V-SAT');
      } else {
        playLockThudSound();
        showScheduleFeedback(
          'error',
          result?.error || 'Không thể lưu lịch thi V-SAT lên Firestore.'
        );
      }
    } finally {
      isSavingRoundsRef.current = false;
      setIsSavingRounds(false);
    }
  };

  const YEAR_OPTIONS = [2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032];

  const formattedUpdatedAt = formatUpdatedAt(maintenanceConfig?.updatedAt);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 py-1 sm:space-y-5 sm:py-2">
      {/* Back button */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          data-sound="back"
          onClick={onBack}
          className="inline-flex h-10 items-center gap-2 rounded-2xl btn-3d btn-3d-white px-3.5 text-xs sm:text-sm cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2.5} />
          <span>Quay lại Cài đặt</span>
        </button>

        <span className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
          <Crown className="h-3.5 w-3.5" strokeWidth={2.5} />
          <span>Quản trị viên</span>
        </span>
      </div>

      {/* Header Card */}
      <section className="card-3d relative overflow-hidden rounded-2xl p-4 sm:rounded-3xl sm:p-6">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-[#2563EB]"
        />
        <div className="flex items-center gap-3.5 pt-0.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-blue-200 bg-blue-50 text-[#2563EB] dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400 sm:h-14 sm:w-14">
            <ShieldCheck className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-black tracking-tight text-slate-900 dark:text-slate-100 sm:text-xl lg:text-2xl">
                Admin Panel
              </h1>
              {userProfile?.username && (
                <span className="rounded-lg border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                  @{userProfile.username}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm">
              Theo dõi thông số, tạo key bản quyền, quản lý user và điều khiển hệ thống
            </p>
          </div>
        </div>
      </section>

      {/* Admin Panel Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Chọn mục quản trị"
        className="flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-slate-100/80 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden dark:border-slate-800 dark:bg-slate-900/90 sm:inline-flex"
      >
        <button
          type="button"
          role="tab"
          data-sound="tick"
          aria-selected={activeTab === 'analytics'}
          onClick={() => setActiveTab('analytics')}
          className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm cursor-pointer ${
            activeTab === 'analytics'
              ? 'bg-white text-[#2563EB] shadow-xs dark:bg-slate-800 dark:text-blue-400'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <BarChart3 className="h-4 w-4 shrink-0" strokeWidth={2.2} />
          <span>Thông số &amp; Doanh thu</span>
        </button>

        <button
          type="button"
          role="tab"
          data-sound="tick"
          aria-selected={activeTab === 'keys'}
          onClick={() => setActiveTab('keys')}
          className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm cursor-pointer ${
            activeTab === 'keys'
              ? 'bg-white text-[#2563EB] shadow-xs dark:bg-slate-800 dark:text-blue-400'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <KeyRound className="h-4 w-4 shrink-0" strokeWidth={2.2} />
          <span>Tạo Key</span>
        </button>

        <button
          type="button"
          role="tab"
          data-sound="tick"
          aria-selected={activeTab === 'users'}
          onClick={() => setActiveTab('users')}
          className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm cursor-pointer ${
            activeTab === 'users'
              ? 'bg-white text-[#2563EB] shadow-xs dark:bg-slate-800 dark:text-blue-400'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <UserCog className="h-4 w-4 shrink-0" strokeWidth={2.2} />
          <span>Quản lý User</span>
        </button>

        <button
          type="button"
          role="tab"
          data-sound="tick"
          aria-selected={activeTab === 'system'}
          onClick={() => setActiveTab('system')}
          className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm cursor-pointer ${
            activeTab === 'system'
              ? 'bg-white text-[#2563EB] shadow-xs dark:bg-slate-800 dark:text-blue-400'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Wrench className="h-4 w-4 shrink-0" strokeWidth={2.2} />
          <span>Hệ thống &amp; Lịch thi</span>
        </button>
      </div>

      {activeTab === 'analytics' ? (
        <AdminAnalyticsTab />
      ) : activeTab === 'keys' ? (
        <AdminKeyGeneratorTab />
      ) : activeTab === 'users' ? (
        <AdminUserManagerTab />
      ) : (
        <>

      {/* Maintenance Mode Control Card */}
      <section className="card-3d rounded-2xl p-4 sm:rounded-3xl sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
            <div
              className={`icon-3d flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                isMaintenance
                  ? 'border-[#FF9E9E] bg-[#FFDFE0] text-[#EA2B2B]'
                  : 'border-[#89E219] bg-[#D7FFB8] text-[#46A302]'
              }`}
            >
              <Wrench className="h-5 w-5" strokeWidth={2.5} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-black text-[#3C3C3C] sm:text-base">
                  Chế độ bảo trì (Maintenance Mode)
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-black uppercase tracking-wide ${
                    isMaintenance
                      ? 'border-[#FF9E9E] bg-[#FFDFE0] text-[#EA2B2B]'
                      : 'border-[#89E219] bg-[#D7FFB8] text-[#46A302]'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isMaintenance ? 'bg-[#EA2B2B] animate-pulse' : 'bg-[#46A302]'
                    }`}
                  />
                  {isMaintenance ? 'Đang bật' : 'Đang tắt'}
                </span>
              </div>
              <p className="mt-1 text-xs font-semibold leading-relaxed text-[#777777] sm:text-[13px]">
                Khi bật, tất cả người dùng thường sẽ thấy màn hình khóa bảo trì toàn màn hình ngay lập tức. Tài khoản Admin vẫn thao tác bình thường.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 self-end sm:self-center">
            {isUpdating && updatingTarget === 'toggle' && (
              <Loader2 className="h-4 w-4 animate-spin text-[#1899D6]" strokeWidth={2.5} />
            )}
            <MaintenanceToggle3D
              checked={isMaintenance}
              disabled={isUpdating}
              onToggle={handleToggleMaintenance}
            />
          </div>
        </div>

        <div className="mt-5 border-t-2 border-[#E2E8F0] pt-4 sm:mt-6 sm:pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="maintenance-message-input"
              className="text-xs font-black uppercase tracking-wide text-[#555555] sm:text-[13px]"
            >
              Nội dung thông báo bảo trì
            </label>
            <button
              type="button"
              onClick={handleResetDefaultMessage}
              disabled={isUpdating}
              className="inline-flex items-center gap-1 rounded-xl border-2 border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-extrabold text-[#555555] transition hover:border-[#84D8FF] hover:text-[#1899D6] disabled:opacity-60 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" strokeWidth={2.5} />
              <span>Mặc định</span>
            </button>
          </div>

          <textarea
            id="maintenance-message-input"
            rows={3}
            value={draftMessage}
            onChange={(e) => {
              setIsEditingMessage(true);
              setDraftMessage(e.target.value);
            }}
            placeholder={DEFAULT_MAINTENANCE_MESSAGE}
            maxLength={400}
            className="mt-2.5 w-full resize-y rounded-2xl border-2 border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs font-bold leading-relaxed text-[#3C3C3C] outline-none transition focus:border-[#1CB0F6] focus:bg-white sm:text-sm"
          />

          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#777777]">
              <span>{draftMessage.length}/400 ký tự</span>
              {formattedUpdatedAt && (
                <span className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5">
                  <Clock className="h-3 w-3" strokeWidth={2.5} />
                  <span>Cập nhật: {formattedUpdatedAt}</span>
                </span>
              )}
            </div>

            <button
              type="button"
              data-sound="none"
              disabled={isUpdating}
              onClick={handleSaveMessage}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl btn-3d btn-3d-blue px-5 text-xs sm:text-sm disabled:opacity-60 cursor-pointer"
            >
              {isUpdating && updatingTarget === 'message' ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.5} />
              ) : (
                <Save className="h-4 w-4" strokeWidth={2.5} />
              )}
              <span>
                {isUpdating && updatingTarget === 'message' ? 'Đang lưu...' : 'Lưu thông báo'}
              </span>
            </button>
          </div>

          {feedback && (
            <div
              role="status"
              aria-live="polite"
              className={`animate-toast-in mt-4 flex items-start gap-2.5 rounded-2xl border-2 p-3 text-xs font-extrabold sm:text-[13px] ${
                feedback.type === 'success'
                  ? 'border-[#89E219] bg-[#D7FFB8] text-[#2B6600]'
                  : 'border-[#FF9E9E] bg-[#FFDFE0] text-[#EA2B2B]'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.5} />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.5} />
              )}
              <span>{feedback.text}</span>
            </div>
          )}
        </div>
      </section>

      {/* V-SAT 7-Round Schedule Manager Card */}
      <section className="card-3d rounded-2xl p-4 sm:rounded-3xl sm:p-6">
        <div className="flex items-start gap-3.5 sm:items-center">
          <div className="icon-3d flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-[#FFC800] bg-[#FFF0CC] text-[#CC7700]">
            <CalendarClock className="h-5 w-5" strokeWidth={2.5} />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-black text-[#3C3C3C] dark:text-slate-100 sm:text-base">
              Quản lý lịch 8 đợt thi V-SAT
            </h2>
            <p className="mt-1 text-xs font-semibold leading-relaxed text-[#777777] dark:text-slate-400 sm:text-[13px]">
              Thiết lập mốc Tháng/Năm cho từng đợt thi. Hệ thống đếm ngược sẽ tự động đồng bộ theo thời gian thực.
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-2.5 border-t-2 border-[#E2E8F0] pt-4 dark:border-slate-700 sm:mt-5 sm:pt-5">
          {draftRounds.map((item) => {
            const yearChoices = YEAR_OPTIONS.includes(item.year)
              ? YEAR_OPTIONS
              : [...YEAR_OPTIONS, item.year].sort((a, b) => a - b);

            return (
              <div
                key={item.round}
                className="flex flex-col gap-2.5 rounded-2xl border-2 border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/70 sm:flex-row sm:items-center sm:justify-between sm:px-4"
              >
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 min-w-[72px] items-center justify-center rounded-xl border-2 border-[#FFCF80] bg-[#FFF0CC] px-2.5 text-xs font-black text-[#9A5300] dark:border-amber-500/45 dark:bg-amber-500/15 dark:text-amber-300">
                    Đợt {item.round}
                  </span>
                  <span className="text-xs font-bold text-[#777777] dark:text-slate-400">
                    Tháng {padTwo(item.month)}/{item.year}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                  <select
                    aria-label={`Chọn tháng cho Đợt ${item.round}`}
                    value={item.month}
                    disabled={isSavingRounds}
                    onChange={(e) => handleRoundFieldChange(item.round, 'month', e.target.value)}
                    className="h-10 rounded-xl border-2 border-[#E2E8F0] bg-white px-2.5 text-xs font-extrabold text-[#3C3C3C] outline-none transition focus:border-[#1CB0F6] disabled:opacity-60 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 sm:w-32 sm:text-sm"
                  >
                    {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                      <option key={m} value={m}>
                        Tháng {padTwo(m)}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label={`Chọn năm cho Đợt ${item.round}`}
                    value={item.year}
                    disabled={isSavingRounds}
                    onChange={(e) => handleRoundFieldChange(item.round, 'year', e.target.value)}
                    className="h-10 rounded-xl border-2 border-[#E2E8F0] bg-white px-2.5 text-xs font-extrabold text-[#3C3C3C] outline-none transition focus:border-[#1CB0F6] disabled:opacity-60 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 sm:w-28 sm:text-sm"
                  >
                    {yearChoices.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-col gap-2.5 sm:mt-5 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            data-sound="tick"
            disabled={isSavingRounds}
            onClick={handleResetDefaultRounds}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl btn-3d btn-3d-white px-4 text-xs sm:text-sm disabled:opacity-60 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={2.5} />
            <span>Khôi phục mặc định</span>
          </button>

          <button
            type="button"
            data-sound="none"
            disabled={isSavingRounds}
            onClick={handleSaveRounds}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl btn-3d btn-3d-green px-5 text-xs sm:text-sm disabled:opacity-60 cursor-pointer"
          >
            {isSavingRounds ? (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.5} />
            ) : (
              <Save className="h-4 w-4" strokeWidth={2.5} />
            )}
            <span>{isSavingRounds ? 'Đang lưu...' : 'Lưu lịch thi'}</span>
          </button>
        </div>

        {scheduleFeedback && (
          <div
            role="status"
            aria-live="polite"
            className={`animate-toast-in mt-4 flex items-start gap-2.5 rounded-2xl border-2 p-3 text-xs font-extrabold sm:text-[13px] ${
              scheduleFeedback.type === 'success'
                ? 'border-[#89E219] bg-[#D7FFB8] text-[#2B6600]'
                : 'border-[#FF9E9E] bg-[#FFDFE0] text-[#EA2B2B]'
            }`}
          >
            {scheduleFeedback.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.5} />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.5} />
            )}
            <span>{scheduleFeedback.text}</span>
          </div>
        )}
      </section>
        </>
      )}
    </div>
  );
}
