import { ArrowRight, Languages, Layers, ScrollText } from 'lucide-react';

const SUBJECT_ICON_MAP = {
  Languages,
  ScrollText,
};

export default function MainHubView({
  subjects = [],
  onSelectSubject,
}) {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 py-1 sm:space-y-5 sm:py-3 lg:space-y-6 lg:py-6 2xl:py-8">
      <section className="rounded-2xl border-2 border-[#E5E5E5] border-b-4 bg-white px-3.5 py-3 sm:rounded-3xl sm:px-5 sm:py-4 lg:px-6 lg:py-4">
        <div className="flex items-center gap-3 sm:gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6] sm:h-11 sm:w-11 sm:rounded-2xl">
            <Layers className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.5} />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-black tracking-tight text-[#3C3C3C] sm:text-lg lg:text-xl">
              Chọn môn ôn luyện V-SAT
            </h1>
            <p className="mt-0.5 text-[11px] font-bold leading-snug text-[#777777] sm:text-xs lg:text-sm">
              Tiến độ, bài đã lưu và thống kê được tách riêng hoàn toàn theo từng môn học
            </p>
          </div>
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
              className={`group flex min-w-0 flex-col justify-between rounded-2xl border-2 border-b-[5px] border-[#E5E5E5] bg-white p-3.5 text-left transition-all hover:-translate-y-0.5 active:translate-y-[2px] active:border-b-2 cursor-pointer sm:rounded-3xl sm:border-b-8 sm:p-5 sm:active:translate-y-[3px] sm:active:border-b-4 lg:p-6 ${subject.accent.cardBorderHover}`}
            >
              <div className="min-w-0">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-b-4 sm:h-14 sm:w-14 lg:h-16 lg:w-16 ${subject.accent.iconBox}`}
                >
                  <Icon className="h-5 w-5 sm:h-7 sm:w-7 lg:h-8 lg:w-8" strokeWidth={2.5} />
                </div>

                <h2 className="mt-3 truncate text-base font-black tracking-tight text-[#3C3C3C] sm:mt-4 sm:text-xl lg:text-2xl">
                  {subject.name}
                </h2>
              </div>

              <div className="mt-3.5 border-t-2 border-[#F0F0F0] pt-3 sm:mt-5 sm:pt-4">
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
