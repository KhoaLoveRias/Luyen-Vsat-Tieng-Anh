import MathText from './MathText';

export function normalizeQuestionImages(item) {
  if (!item || typeof item !== 'object') return [];
  const list = [];
  const seenUrls = new Set();

  if (typeof item.image === 'string' && item.image.trim()) {
    const url = item.image.trim();
    seenUrls.add(url);
    list.push({
      url,
      caption: typeof item.imageCaption === 'string' ? item.imageCaption.trim() : '',
    });
  }

  if (Array.isArray(item.images)) {
    for (const img of item.images) {
      if (!img) continue;
      const url = typeof img === 'string' ? img.trim() : String(img.url || '').trim();
      if (!url || seenUrls.has(url)) continue;
      seenUrls.add(url);
      list.push({
        url,
        caption: typeof img === 'object' && typeof img.caption === 'string' ? img.caption.trim() : '',
        alt: typeof img === 'object' && typeof img.alt === 'string' ? img.alt.trim() : '',
      });
    }
  }

  return list;
}

export function normalizeQuestionTables(item) {
  if (!item || typeof item !== 'object' || !Array.isArray(item.tables)) return [];
  return item.tables.filter(
    (tbl) =>
      tbl &&
      typeof tbl === 'object' &&
      Array.isArray(tbl.headers) &&
      tbl.headers.length > 0 &&
      Array.isArray(tbl.rows)
  );
}

export function hasQuestionMedia(item) {
  return normalizeQuestionImages(item).length > 0 || normalizeQuestionTables(item).length > 0;
}

export function QuestionImages({ item, className = '' }) {
  const images = normalizeQuestionImages(item);
  if (images.length === 0) return null;

  return (
    <div className={`my-3 space-y-3 ${className}`}>
      {images.map((img, idx) => (
        <figure
          key={`${img.url}-${idx}`}
          className="science-figure-frame mx-auto flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-xs sm:p-4"
        >
          <img
            src={img.url}
            alt={img.alt || img.caption || `Hình minh họa ${idx + 1}`}
            loading="lazy"
            className="mx-auto max-h-[380px] max-w-full h-auto object-contain"
          />
          {img.caption && (
            <figcaption className="mt-2.5 text-xs font-semibold italic leading-relaxed text-slate-600 sm:text-[13px]">
              <MathText text={img.caption} />
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  );
}

export function QuestionTables({ item, className = '' }) {
  const tables = normalizeQuestionTables(item);
  if (tables.length === 0) return null;

  return (
    <div className={`my-3 space-y-3 ${className}`}>
      {tables.map((tbl, tIdx) => (
        <div
          key={tIdx}
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-700 dark:bg-slate-900"
        >
          {tbl.title && (
            <div className="border-b border-slate-200 bg-slate-50/90 px-3.5 py-2 text-xs font-extrabold text-slate-800 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 sm:text-[13px]">
              <MathText text={tbl.title} />
            </div>
          )}
          <div className="max-w-full overflow-x-auto">
            <table className="w-full min-w-max border-collapse text-left text-xs sm:text-[13px]">
              <thead>
                <tr className="border-b border-slate-200 bg-sky-50/80 dark:border-slate-700 dark:bg-slate-800">
                  {tbl.headers.map((header, hIdx) => (
                    <th
                      key={hIdx}
                      scope="col"
                      className="border-r border-slate-200/80 px-3 py-2 text-center font-extrabold text-slate-800 last:border-r-0 dark:border-slate-700 dark:text-slate-100"
                    >
                      <MathText text={header} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-700/80">
                {tbl.rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className={
                      rIdx % 2 === 1
                        ? 'bg-slate-50/60 dark:bg-slate-800/40'
                        : 'bg-white dark:bg-slate-900'
                    }
                  >
                    {(Array.isArray(row) ? row : []).map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="border-r border-slate-200/70 px-3 py-2 text-center font-semibold text-slate-700 last:border-r-0 dark:border-slate-700/80 dark:text-slate-200"
                      >
                        <MathText text={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function QuestionMedia({ item, className = '' }) {
  if (!hasQuestionMedia(item)) return null;
  return (
    <div className={className}>
      <QuestionImages item={item} />
      <QuestionTables item={item} />
    </div>
  );
}
