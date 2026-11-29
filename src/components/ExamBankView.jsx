import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Atom,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  Dna,
  Eye,
  EyeOff,
  FileDown,
  FileText,
  FlaskConical,
  Globe2,
  Landmark,
  Languages,
  Library,
  ScrollText,
  X,
} from 'lucide-react';
import { SUBJECTS } from '../config/subjects';
import { getExamsBySubject } from '../data/examBank';
import { exportExamToPdf } from '../utils/exportPdf';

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

function formatPreviewAnswer(q) {
  if (!q) return '—';
  if (q.type === 'tf' && Array.isArray(q.statements)) {
    return q.statements
      .map((st, idx) => `${st.label || String.fromCharCode(97 + idx)}) ${st.answer ? 'Đúng' : 'Sai'}`)
      .join(' • ');
  }
  if (q.type === 'matching' && q.answer && typeof q.answer === 'object') {
    return Object.entries(q.answer)
      .map(([k, v]) => `${k}-${v}`)
      .join(' • ');
  }
  if (q.answer !== undefined && q.answer !== null && q.answer !== '') {
    return String(q.answer);
  }
  return '—';
}

function ExamRow({ exam, index, subject, onPreview, onExportPdf }) {
  const orderLabel = exam.code || `Đề ${String(index + 1).padStart(2, '0')}`;

  return (
    <article className="card-3d-interactive rounded-2xl p-3.5 sm:rounded-3xl sm:p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex min-w-0 items-start gap-3 sm:items-center">
          <div className="icon-3d flex h-11 min-w-[3.25rem] shrink-0 items-center justify-center rounded-2xl border-[#84D8FF] bg-[#DDF4FF] px-2.5 text-xs font-black text-[#1899D6]">
            {orderLabel}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-sm font-black text-[#3C3C3C] sm:text-base">
                {exam.title || `Đề thi ${subject?.name || ''}`}
              </h3>
              {exam.tag && (
                <span className="badge-3d rounded-full border border-[#FFC800] bg-[#FFF4E0] px-2 py-0.5 text-[10px] font-extrabold text-[#CC7700]">
                  {exam.tag}
                </span>
              )}
            </div>

            {exam.duration && (
              <p className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[#777777]">
                <Clock className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" strokeWidth={2.5} />
                <span>{exam.duration}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:justify-end">
          <button
            type="button"
            data-sound="magic"
            onClick={() => onPreview?.(exam)}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl btn-3d btn-3d-white px-3.5 text-xs sm:flex-none cursor-pointer"
          >
            <Eye className="h-4 w-4 shrink-0 text-[#555555]" strokeWidth={2.5} />
            <span>Xem đề</span>
          </button>

          <button
            type="button"
            data-sound="magic"
            onClick={() => onExportPdf?.(exam)}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl btn-3d btn-3d-blue px-4 text-xs sm:flex-none cursor-pointer"
          >
            <FileDown className="h-4 w-4 shrink-0" strokeWidth={2.5} />
            <span>Xuất PDF</span>
          </button>
        </div>
      </div>
    </article>
  );
}

export default function ExamBankView({ onBack, subjectConfig = null }) {
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [previewExam, setPreviewExam] = useState(null);
  const [showPreviewAnswers, setShowPreviewAnswers] = useState(false);

  const selectedSubject = selectedSubjectId
    ? SUBJECTS.find((s) => s.id === selectedSubjectId) || null
    : null;
  const subjectExams = selectedSubject ? getExamsBySubject(selectedSubject.id) : [];

  useEffect(() => {
    if (!previewExam) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setPreviewExam(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewExam]);

  const handleOpenPreview = (exam) => {
    setShowPreviewAnswers(false);
    setPreviewExam(exam);
  };

  const handleExportPdf = (exam) => {
    if (!exam) return;
    exportExamToPdf(exam, selectedSubject);
  };

  // Màn hình 1: Danh sách 8 môn trong Kho đề
  if (!selectedSubject) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-4 py-1 sm:space-y-5 sm:py-2">
        <section className="card-3d relative overflow-hidden rounded-2xl p-4 sm:rounded-3xl sm:border-b-8 sm:p-6">
          <div
            aria-hidden="true"
            className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${
              subjectConfig?.accent?.headerGlow || 'from-[#1CB0F6] via-[#10B981] to-[#A55EEA]'
            }`}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="icon-3d flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-[#FFC800] bg-[#FFF0CC] text-[#CC7700] sm:h-14 sm:w-14">
                <Library className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.5} />
              </div>
              <div className="min-w-0">
                <h1 className="text-lg font-black tracking-tight text-[#3C3C3C] sm:text-xl lg:text-2xl">
                  Kho đề
                </h1>
                <p className="mt-0.5 text-xs font-bold leading-relaxed text-[#777777] sm:text-sm">
                  Chọn môn học bên dưới để xem danh sách đề thi và xuất file PDF khổ A4
                </p>
              </div>
            </div>

            <button
              type="button"
              data-sound="back"
              onClick={() => onBack?.()}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl btn-3d btn-3d-white px-3.5 text-xs sm:text-sm cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={2.5} />
              <span>Quay lại</span>
            </button>
          </div>
        </section>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {SUBJECTS.map((subject, idx) => {
            const Icon = SUBJECT_ICON_MAP[subject.iconName] || BookOpen;
            return (
              <button
                key={subject.id}
                type="button"
                data-sound="nav"
                onClick={() => {
                  setSelectedSubjectId(subject.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                style={{ animationDelay: `${idx * 40}ms` }}
                className={`animate-hub-stagger group card-3d-interactive relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl p-3.5 text-left cursor-pointer transition-[transform,border-color,border-bottom-width,box-shadow] duration-150 hover:-translate-y-1 active:translate-y-[3px] active:border-b-2 active:duration-75 sm:rounded-3xl sm:border-b-8 sm:p-4 sm:active:translate-y-[3px] sm:active:border-b-4 lg:p-5 ${
                  subject.accent?.cardBorderHover || 'hover:border-[#1CB0F6]'
                }`}
              >
                <div
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${
                    subject.accent?.headerGlow || 'from-[#1CB0F6] to-[#10B981]'
                  }`}
                />

                <div className="min-w-0 pt-0.5">
                  <div
                    className={`icon-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl sm:h-12 sm:w-12 ${
                      subject.accent?.iconBox || 'border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6]'
                    }`}
                  >
                    <Icon className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.5} />
                  </div>

                  <h2 className="mt-3 truncate text-base font-black tracking-tight text-[#3C3C3C] sm:mt-3.5 sm:text-lg">
                    {subject.name}
                  </h2>
                  {subject.subtitle && (
                    <p className="mt-1 line-clamp-2 hidden text-xs font-bold leading-snug text-[#777777] sm:block">
                      {subject.subtitle}
                    </p>
                  )}
                </div>

                <div className="mt-3.5 border-t-2 border-[#F0F0F0] pt-2.5 sm:mt-4 sm:pt-3">
                  <div className="flex items-center justify-end text-[11px] font-extrabold text-[#1899D6] sm:text-xs">
                    <span className="inline-flex items-center gap-1">
                      <span>Mở kho đề</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                        strokeWidth={2.5}
                      />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Màn hình 2: Danh sách các dòng đề của môn đã chọn
  const SubjectIcon = SUBJECT_ICON_MAP[selectedSubject.iconName] || BookOpen;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 py-1 sm:space-y-5 sm:py-2">
      <section className="card-3d relative overflow-hidden rounded-2xl p-4 sm:rounded-3xl sm:border-b-8 sm:p-6">
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${
            selectedSubject.accent?.headerGlow || 'from-[#1CB0F6] via-[#10B981] to-[#A55EEA]'
          }`}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
          <div className="flex min-w-0 items-center gap-3.5">
            <div
              className={`icon-3d flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl sm:h-14 sm:w-14 ${
                selectedSubject.accent?.iconBox || 'border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6]'
              }`}
            >
              <SubjectIcon className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-black tracking-tight text-[#3C3C3C] sm:text-xl lg:text-2xl">
                Kho đề môn {selectedSubject.name}
              </h1>
              <p className="mt-0.5 text-xs font-bold leading-relaxed text-[#777777] sm:text-sm">
                Xem chi tiết nội dung đề thi và xuất file PDF khổ A4 chuẩn tiếng Việt
              </p>
            </div>
          </div>

          <button
            type="button"
            data-sound="back"
            onClick={() => {
              setSelectedSubjectId(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl btn-3d btn-3d-white px-3.5 text-xs sm:text-sm cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={2.5} />
            <span>Quay lại danh sách môn</span>
          </button>
        </div>
      </section>

      {subjectExams.length === 0 ? (
        <section className="card-3d rounded-2xl border-dashed p-8 text-center sm:rounded-3xl sm:p-10">
          <div className="icon-3d mx-auto mb-3.5 flex h-14 w-14 items-center justify-center rounded-2xl border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6]">
            <FileText className="h-7 w-7" strokeWidth={2.5} />
          </div>
          <h2 className="text-sm font-black text-[#3C3C3C] sm:text-base">
            Kho đề môn {selectedSubject.name} đang trống — Sẵn sàng cập nhật đề mới
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs font-semibold leading-relaxed text-[#777777] sm:text-sm">
            Khi thêm dữ liệu đề vào file <code className="rounded bg-[#F7F7F7] px-1.5 py-0.5 font-mono text-[11px]">src/data/examBank.js</code>, danh sách đề thi và nút Xuất PDF khổ A4 sẽ hiển thị tự động tại đây.
          </p>
        </section>
      ) : (
        <div className="space-y-3">
          {subjectExams.map((exam, idx) => (
            <ExamRow
              key={exam.id || exam.code || `${selectedSubject.id}-${idx}`}
              exam={exam}
              index={idx}
              subject={selectedSubject}
              onPreview={handleOpenPreview}
              onExportPdf={handleExportPdf}
            />
          ))}
        </div>
      )}

      {/* Modal Xem trước đề thi */}
      {previewExam && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Xem đề ${previewExam.title || selectedSubject.name}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
        >
          <div
            onClick={() => setPreviewExam(null)}
            className="animate-drawer-backdrop-in fixed inset-0 bg-slate-900/45 backdrop-blur-sm"
          />

          <div className="animate-modal-pop-in card-3d relative z-10 flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border-2 border-b-4 shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b-2 border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 sm:px-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {previewExam.code && (
                    <span className="rounded-lg border border-[#84D8FF] bg-[#DDF4FF] px-2 py-0.5 text-[11px] font-black text-[#1899D6]">
                      {previewExam.code}
                    </span>
                  )}
                  <span className="text-xs font-extrabold text-[#777777]">
                    Môn {selectedSubject.name}
                  </span>
                </div>
                <h2 className="mt-0.5 truncate text-base font-black text-[#3C3C3C] sm:text-lg">
                  {previewExam.title || `Đề thi ${selectedSubject.name}`}
                </h2>
              </div>

              <button
                type="button"
                data-sound="back"
                onClick={() => setPreviewExam(null)}
                aria-label="Đóng xem đề"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl btn-3d btn-3d-white text-[#555555] cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={2.5} />
              </button>
            </div>

            <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
              {(Array.isArray(previewExam.sections) ? previewExam.sections : []).length === 0 ? (
                <p className="py-8 text-center text-xs font-bold text-[#777777] sm:text-sm">
                  Đề thi này chưa có phần câu hỏi chi tiết.
                </p>
              ) : (
                previewExam.sections.map((section, sIdx) => (
                  <div key={sIdx} className="space-y-3">
                    {section.title && (
                      <h3 className="border-l-4 border-[#1CB0F6] pl-2.5 text-sm font-black uppercase text-[#3C3C3C]">
                        {section.title}
                      </h3>
                    )}
                    {section.description && (
                      <p className="text-xs font-semibold italic text-[#777777]">
                        {section.description}
                      </p>
                    )}
                    {section.passage && (
                      <div className="passage-paper rounded-2xl p-3.5 text-xs font-medium leading-relaxed text-[#3C3C3C] whitespace-pre-line sm:text-sm">
                        {section.passage}
                      </div>
                    )}

                    <div className="space-y-2.5">
                      {(Array.isArray(section.questions) ? section.questions : []).map((q, qIdx) => (
                        <div
                          key={q.number ?? qIdx}
                          className="rounded-2xl border-2 border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs sm:text-sm"
                        >
                          <p className="font-bold text-[#3C3C3C] whitespace-pre-line">
                            <span className="font-black text-[#1899D6]">
                              Câu {q.number ?? qIdx + 1}.{' '}
                            </span>
                            {q.prompt}
                          </p>

                          {q.passage && (
                            <div className="mt-2 rounded-xl border border-[#E2E8F0] bg-white p-2.5 text-xs leading-relaxed text-[#555555] whitespace-pre-line">
                              {q.passage}
                            </div>
                          )}

                          {q.type === 'mcq' && q.options && (
                            <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                              {Object.entries(q.options).map(([k, val]) => (
                                <div
                                  key={k}
                                  className="rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#3C3C3C]"
                                >
                                  <strong className="mr-1 font-black">{k}.</strong>
                                  <span>{val}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {q.type === 'tf' && Array.isArray(q.statements) && (
                            <div className="mt-2 space-y-1">
                              {q.statements.map((st, idx) => (
                                <div
                                  key={idx}
                                  className="rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#3C3C3C]"
                                >
                                  <strong className="mr-1 font-black">
                                    {st.label || String.fromCharCode(97 + idx)})
                                  </strong>
                                  <span>{st.text}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {q.type === 'matching' && (
                            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                              <div className="space-y-1 rounded-xl border border-[#E2E8F0] bg-white p-2.5 text-xs">
                                {(q.leftItems || []).map((item, idx) => (
                                  <div key={item.id ?? idx} className="font-semibold text-[#3C3C3C]">
                                    <strong className="mr-1">{item.id ?? idx + 1}.</strong>
                                    {item.text}
                                  </div>
                                ))}
                              </div>
                              <div className="space-y-1 rounded-xl border border-[#E2E8F0] bg-white p-2.5 text-xs">
                                {Object.entries(q.rightOptions || {}).map(([k, val]) => (
                                  <div key={k} className="font-semibold text-[#3C3C3C]">
                                    <strong className="mr-1">{k}.</strong>
                                    {val}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {showPreviewAnswers && (
                            <div className="mt-2.5 flex items-start gap-1.5 rounded-xl border border-[#89E219] bg-[#D7FFB8] px-3 py-2 text-xs font-bold text-[#2B6600]">
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#46A302]" />
                              <div>
                                <span>Đáp án: {formatPreviewAnswer(q)}</span>
                                {q.explanation && (
                                  <p className="mt-0.5 font-semibold opacity-90">{q.explanation}</p>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 sm:px-6">
              <button
                type="button"
                data-sound="magic"
                onClick={() => setShowPreviewAnswers((prev) => !prev)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl btn-3d btn-3d-white px-3.5 text-xs cursor-pointer"
              >
                {showPreviewAnswers ? (
                  <>
                    <EyeOff className="h-4 w-4" />
                    <span>Ẩn đáp án</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4" />
                    <span>Xem đáp án</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-sound="back"
                  onClick={() => setPreviewExam(null)}
                  className="inline-flex h-10 items-center rounded-xl btn-3d btn-3d-white px-4 text-xs cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  data-sound="magic"
                  onClick={() => handleExportPdf(previewExam)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl btn-3d btn-3d-blue px-4 text-xs cursor-pointer"
                >
                  <FileDown className="h-4 w-4" strokeWidth={2.5} />
                  <span>Xuất PDF</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
