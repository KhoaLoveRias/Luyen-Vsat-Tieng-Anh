import { Fragment, useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import 'katex/contrib/mhchem';
import { parseMathSegments } from '../utils/mathParser';

export { parseMathSegments } from '../utils/mathParser';

function renderKatexHtml(latex, displayMode = false) {
  try {
    return katex.renderToString(latex, {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
    });
  } catch {
    return null;
  }
}

export default function MathText({ text, children, className = '' }) {
  const source = text !== undefined ? text : children;
  const segments = useMemo(() => {
    if (source === null || source === undefined) return [];
    if (typeof source !== 'string' && typeof source !== 'number') return [];
    return parseMathSegments(String(source));
  }, [source]);

  if (segments.length === 0) return null;

  const content = segments.map((seg, idx) => {
    if (seg.type === 'text') {
      return <Fragment key={idx}>{seg.content}</Fragment>;
    }

    const isDisplay = seg.type === 'display';
    const html = renderKatexHtml(seg.content, isDisplay);

    if (!html) {
      return (
        <Fragment key={idx}>
          {isDisplay ? `$$${seg.content}$$` : `$${seg.content}$`}
        </Fragment>
      );
    }

    if (isDisplay) {
      return (
        <span
          key={idx}
          className="math-display-block my-2 block max-w-full overflow-x-auto py-0.5 text-center"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    }

    const isWideInline =
      /\\begin\{/.test(seg.content) ||
      (/\\ce\{/.test(seg.content) &&
        (seg.content.includes('->') ||
          seg.content.includes('<=>') ||
          seg.content.length > 35));

    return (
      <span
        key={idx}
        className={
          isWideInline
            ? 'math-inline inline-block max-w-full overflow-x-auto align-middle py-0.5'
            : 'math-inline'
        }
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  });

  if (className) {
    return <span className={className}>{content}</span>;
  }

  return <>{content}</>;
}
