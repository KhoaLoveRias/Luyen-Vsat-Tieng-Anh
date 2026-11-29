import { ArrowRight, Languages, LogOut, ScrollText, Sparkles } from 'lucide-react';
import UserAvatar from './UserAvatar';

const SUBJECT_ICON_MAP = {
  Languages,
  ScrollText,
};

export default function MainHubView({
  subjects = [],
  onSelectSubject,
  displayName = 'Bạn',
  avatarId = 'cat',
  onLogout,
}) {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 py-1 sm:space-y-5 sm:py-3 lg:space-y-6 lg:py-6 2xl:py-8">
      <section className="card-3d rounded-2xl px-3.5 py-3.5 sm:rounded-3xl sm:px-5 sm:py-4 lg:px-6 lg:py-5">
        <div className="flex items-center justify-between gap-3 sm:gap-4">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <UserAvatar avatarId={avatarId} size="lg" />
            <div className="min-w-0">
              <h1 className="text-sm font-black tracking-tight text-[#3C3C3C] sm:text-lg lg:text-xl">
                Chào <span className="text-[#0284C7]">{displayName}</span>! Hôm nay chinh phục môn nào?
              </h1>
              <p className="mt-0.5 text-[11px] font-bold leading-snug text-[#777777] sm:text-xs lg:text-sm">
                Tiến độ, bài đã lưu và thống kê được đồng bộ đám mây riêng cho từng môn học
              </p>
            </div>
          </div>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              title="Đăng xuất"
              aria-label="Đăng xuất"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl btn-3d btn-3d-white text-[#777777] hover:text-[#EA2B2B] cursor-pointer sm:h-10 sm:w-10"
            >
              <LogOut className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={2.5} />
            </button>
          )}
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:gap-6">
        {subjects.map((subject) => {
          const Icon = SUBJECT_ICON_MAP[subject.iconName] || Languages;

          return (
            <button
              key={subject.id}
              type="button"
              onClick={() => onSelectSubject?.(subject.id)}
              className={`group card-3d-interactive relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl p-3.5 text-left cursor-pointer sm:rounded-3xl sm:border-b-8 sm:p-5 sm:active:translate-y-[3px] sm:active:border-b-4 lg:p-6 ${subject.accent.cardBorderHover}`}
            >
              <div
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${
                  subject.accent.headerGlow || 'from-[#1CB0F6] to-[#10B981]'
                }`}
              />

              <div className="min-w-0 pt-0.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div
                    className={`icon-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl sm:h-14 sm:w-14 lg:h-16 lg:w-16 ${subject.accent.iconBox}`}
                  >
                    <Icon className="h-5 w-5 sm:h-7 sm:w-7 lg:h-8 lg:w-8" strokeWidth={2.5} />
                  </div>

                  {subject.badgeLabel && (
                    <span
                      className={`badge-3d hidden items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold sm:inline-flex ${subject.accent.badge}`}
                    >
                      <Sparkles className="h-2.5 w-2.5 shrink-0" />
                      <span>{subject.badgeLabel}</span>
                    </span>
                  )}
                </div>

                <h2 className="mt-3 truncate text-base font-black tracking-tight text-[#3C3C3C] sm:mt-4 sm:text-xl lg:text-2xl">
                  {subject.name}
                </h2>
                {subject.subtitle && (
                  <p className="mt-1 line-clamp-2 hidden text-xs font-bold leading-snug text-[#777777] sm:block">
                    {subject.subtitle}
                  </p>
                )}
              </div>

              <div className="mt-3.5 border-t-2 border-[#F1F5F9] pt-3 sm:mt-5 sm:pt-4">
                <div
                  className={`flex h-9 w-full items-center justify-center gap-1 whitespace-nowrap rounded-xl px-2 text-xs btn-3d sm:h-10 sm:gap-1.5 sm:rounded-2xl sm:px-3 sm:text-sm lg:h-11 ${subject.accent.buttonClass}`}
                >
                  <span>Vào ôn luyện</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 sm:h-4 sm:w-4"
                    strokeWidth={2.5}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
