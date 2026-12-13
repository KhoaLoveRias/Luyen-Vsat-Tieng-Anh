import { Fragment, useMemo } from 'react';
import 'katex/dist/katex.min.css';
import {
  isWideInlineMath,
  parseChatBlocks,
  parseInlineTokens,
  renderKatexToHtml,
} from '../utils/chatMarkdown';

function InlineNodes({ nodes }) {
  return nodes.map((node, idx) => {
    if (node.type === 'text') {
      return <Fragment key={idx}>{node.content}</Fragment>;
    }

    if (node.type === 'code') {
      return (
        <code
          key={idx}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[12px] font-semibold text-blue-700 dark:bg-slate-800 dark:text-blue-300"
        >
          {node.content}
        </code>
      );
    }

    if (node.type === 'bold') {
      return (
        <strong key={idx} className="font-bold text-slate-900 dark:text-white">
          <InlineNodes nodes={node.children} />
        </strong>
      );
    }

    if (node.type === 'italic') {
      return (
        <em key={idx} className="italic">
          <InlineNodes nodes={node.children} />
        </em>
      );
    }

    if (node.type === 'math-display') {
      const html = renderKatexToHtml(node.content, true);
      if (!html) {
        return <Fragment key={idx}>{`$$${node.content}$$`}</Fragment>;
      }
      return (
        <span
          key={idx}
          className="chat-math-display my-1.5 block max-w-full overflow-x-auto py-1 text-center"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    }

    if (node.type === 'math-inline') {
      const html = renderKatexToHtml(node.content, false);
      if (!html) {
        return <Fragment key={idx}>{`$${node.content}$`}</Fragment>;
      }
      const wide = isWideInlineMath(node.content);
      return (
        <span
          key={idx}
          className={
            wide
              ? 'math-inline inline-block max-w-full overflow-x-auto align-middle py-0.5'
              : 'math-inline'
          }
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    }

    return null;
  });
}

function InlineText({ text }) {
  const nodes = useMemo(() => parseInlineTokens(text), [text]);
  return <InlineNodes nodes={nodes} />;
}

function CellLines({ lines }) {
  return lines.map((line, idx) => (
    <Fragment key={idx}>
      {idx > 0 && <br />}
      <InlineText text={line} />
    </Fragment>
  ));
}

function BlockList({ blocks }) {
  return blocks.map((block, idx) => {
    if (block.type === 'code-block') {
      return (
        <pre
          key={idx}
          className="my-1.5 max-w-full overflow-x-auto rounded-xl border border-slate-200 bg-slate-900 p-2.5 font-mono text-[12px] leading-relaxed text-slate-100 dark:border-slate-700"
        >
          <code>{block.content}</code>
        </pre>
      );
    }

    if (block.type === 'math-block') {
      const html = renderKatexToHtml(block.content, true);
      if (!html) {
        return (
          <p key={idx} className="my-1.5 overflow-x-auto font-mono text-xs text-slate-700 dark:text-slate-300">
            {`$$${block.content}$$`}
          </p>
        );
      }
      return (
        <div
          key={idx}
          className="chat-math-display my-2 max-w-full overflow-x-auto py-1 text-center"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    }

    if (block.type === 'hr') {
      return <hr key={idx} className="my-2 border-slate-200 dark:border-slate-700" />;
    }

    if (block.type === 'heading') {
      const sizeClass =
        block.level <= 2
          ? 'pt-1 text-[14px] font-bold text-slate-900 dark:text-slate-50'
          : 'pt-0.5 text-[13.5px] font-bold text-blue-800 dark:text-blue-300';
      return (
        <p key={idx} className={sizeClass}>
          <InlineText text={block.text} />
        </p>
      );
    }

    if (block.type === 'blockquote') {
      return (
        <blockquote
          key={idx}
          className="my-1.5 space-y-1.5 rounded-r-lg border-l-[3px] border-blue-600 bg-blue-50/70 px-3 py-2 text-slate-700 dark:border-blue-400 dark:bg-blue-950/35 dark:text-slate-200"
        >
          <BlockList blocks={block.blocks} />
        </blockquote>
      );
    }

    if (block.type === 'ul') {
      return (
        <ul key={idx} className="space-y-1.5 pl-0.5">
          {block.items.map((item, itemIdx) => (
            <li key={itemIdx} className="flex items-start gap-2">
              <span
                aria-hidden="true"
                className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600 dark:bg-blue-400"
              />
              <span className="min-w-0 flex-1">
                <InlineText text={item} />
              </span>
            </li>
          ))}
        </ul>
      );
    }

    if (block.type === 'ol') {
      return (
        <ol key={idx} className="space-y-1.5 pl-0.5">
          {block.items.map((item, itemIdx) => (
            <li key={itemIdx} className="flex items-start gap-1.5">
              <span className="shrink-0 font-bold text-blue-700 dark:text-blue-300">
                {item.marker}
              </span>
              <span className="min-w-0 flex-1">
                <InlineText text={item.text} />
              </span>
            </li>
          ))}
        </ol>
      );
    }

    if (block.type === 'table') {
      return (
        <div
          key={idx}
          className="my-2 max-w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700"
        >
          <table className="w-full min-w-[260px] border-collapse text-left text-[12.5px] leading-snug">
            <thead className="bg-slate-50 text-slate-900 dark:bg-slate-800/80 dark:text-slate-100">
              <tr className="border-b border-slate-200 dark:border-slate-700">
                {block.headers.map((cellLines, cIdx) => (
                  <th key={cIdx} className="px-2.5 py-2 font-bold align-top">
                    <CellLines lines={cellLines} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {block.rows.map((row, rIdx) => (
                <tr key={rIdx} className="bg-white dark:bg-slate-900/60">
                  {row.map((cellLines, cIdx) => (
                    <td key={cIdx} className="px-2.5 py-2 align-top text-slate-700 dark:text-slate-200">
                      <CellLines lines={cellLines} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (block.type === 'paragraph') {
      return (
        <p key={idx} className="min-w-0 break-words">
          {block.lines.map((line, lIdx) => (
            <Fragment key={lIdx}>
              {lIdx > 0 && <br />}
              <InlineText text={line} />
            </Fragment>
          ))}
        </p>
      );
    }

    return null;
  });
}

export default function ChatMessageRenderer({ content = '' }) {
  const blocks = useMemo(() => parseChatBlocks(content), [content]);

  return (
    <div className="chat-prose min-w-0 space-y-2 text-[13.5px] font-normal leading-relaxed text-slate-800 dark:text-slate-100">
      <BlockList blocks={blocks} />
    </div>
  );
}
