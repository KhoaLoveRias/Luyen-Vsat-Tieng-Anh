import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import katex from 'katex';
import 'katex/contrib/mhchem';
import puppeteer from 'puppeteer-core';
import { SUBJECTS } from '../src/config/subjects.js';
import { parseMathSegments } from '../src/utils/mathParser.js';
import {
  cleanPart2Paragraphs,
  getPassageBodyText,
  getStatementAnswer,
} from '../src/utils/examStore.js';
import { naturalSortFileNames } from './examSchema.mjs';

const ACTIVE_PDF_SUBJECT_SLUGS = ['tieng-anh', 'ngu-van', 'toan', 'vat-ly', 'hoa-hoc'];

const CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/CocCoc.app/Contents/MacOS/CocCoc',
];

function parseCliArgs(argv = process.argv.slice(2)) {
  const opts = {
    subject: null,
    limit: null,
    force: false,
    concurrency: 5,
    chrome: null,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--force') {
      opts.force = true;
    } else if (arg === '--subject' && argv[i + 1]) {
      opts.subject = String(argv[++i]).trim();
    } else if (arg.startsWith('--subject=')) {
      opts.subject = arg.slice('--subject='.length).trim();
    } else if (arg === '--limit' && argv[i + 1]) {
      opts.limit = Math.max(1, Number.parseInt(argv[++i], 10) || 1);
    } else if (arg.startsWith('--limit=')) {
      opts.limit = Math.max(1, Number.parseInt(arg.slice('--limit='.length), 10) || 1);
    } else if (arg === '--concurrency' && argv[i + 1]) {
      const n = Number.parseInt(argv[++i], 10);
      if (Number.isFinite(n)) opts.concurrency = Math.min(8, Math.max(1, n));
    } else if (arg.startsWith('--concurrency=')) {
      const n = Number.parseInt(arg.slice('--concurrency='.length), 10);
      if (Number.isFinite(n)) opts.concurrency = Math.min(8, Math.max(1, n));
    } else if (arg === '--chrome' && argv[i + 1]) {
      opts.chrome = String(argv[++i]).trim();
    } else if (arg.startsWith('--chrome=')) {
      opts.chrome = arg.slice('--chrome='.length).trim();
    }
  }

  return opts;
}

function findChromeExecutable(explicitPath = null) {
  const candidates = [
    explicitPath,
    process.env.CHROME_PATH,
    process.env.PUPPETEER_EXECUTABLE_PATH,
    ...CHROME_CANDIDATES,
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(
    `Không tìm thấy trình duyệt Chrome/Chromium trên máy. Đã kiểm tra: ${candidates.join(', ')}`
  );
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const SYS_FONT_MAP = {
  'ExamSerif-Regular.ttf': '/System/Library/Fonts/Supplemental/Times New Roman.ttf',
  'ExamSerif-Bold.ttf': '/System/Library/Fonts/Supplemental/Times New Roman Bold.ttf',
  'ExamSerif-Italic.ttf': '/System/Library/Fonts/Supplemental/Times New Roman Italic.ttf',
  'ExamSerif-BoldItalic.ttf': '/System/Library/Fonts/Supplemental/Times New Roman Bold Italic.ttf',
};

function escapeCssContentString(str) {
  return String(str || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

/**
 * Starts a local HTTP server serving KaTeX .woff2 fonts and mapped TrueType system fonts
 * via @font-face so Blink's FreeType webfont loader embeds each font ONCE per PDF.
 */
async function startAssetServer(rootDir) {
  const katexDistDir = path.join(rootDir, 'node_modules', 'katex', 'dist');
  const fontsDir = path.join(katexDistDir, 'fonts');
  const rawCss = fs.readFileSync(path.join(katexDistDir, 'katex.min.css'), 'utf8');

  const server = http.createServer((req, res) => {
    const reqPath = (req.url || '').split('?')[0];
    if (reqPath.startsWith('/fonts/')) {
      const fontName = path.basename(reqPath);
      if (!fontName.endsWith('.woff2')) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const fontPath = path.join(fontsDir, fontName);
      if (!fs.existsSync(fontPath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'font/woff2',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=3600',
      });
      fs.createReadStream(fontPath).pipe(res);
      return;
    }

    if (reqPath.startsWith('/sysfonts/')) {
      const alias = path.basename(reqPath);
      const sysPath = SYS_FONT_MAP[alias];
      if (!sysPath || !fs.existsSync(sysPath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'font/ttf',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=3600',
      });
      fs.createReadStream(sysPath).pipe(res);
      return;
    }

    res.writeHead(404);
    res.end('Not found');
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  // Strip .woff and .ttf fallbacks from @font-face src so only .woff2 is loaded.
  const katexCss = rawCss.replace(
    /src:url\(fonts\/([^)]+\.woff2)\) format\("woff2"\),url\([^)]+\.woff\) format\("woff"\),url\([^)]+\.ttf\) format\("truetype"\)/g,
    `src:url(${baseUrl}/fonts/$1) format("woff2")`
  );

  const webFontsCss = `
@font-face { font-family: 'ExamSerif'; font-style: normal; font-weight: 400; src: url('${baseUrl}/sysfonts/ExamSerif-Regular.ttf') format('truetype'); }
@font-face { font-family: 'ExamSerif'; font-style: normal; font-weight: 600 900; src: url('${baseUrl}/sysfonts/ExamSerif-Bold.ttf') format('truetype'); }
@font-face { font-family: 'ExamSerif'; font-style: italic; font-weight: 400; src: url('${baseUrl}/sysfonts/ExamSerif-Italic.ttf') format('truetype'); }
@font-face { font-family: 'ExamSerif'; font-style: italic; font-weight: 600 900; src: url('${baseUrl}/sysfonts/ExamSerif-BoldItalic.ttf') format('truetype'); }
`;

  return { server, baseUrl, katexCss: `${webFontsCss}\n${katexCss}` };
}

function unwrapEnglishInline(text) {
  if (!text) return '';
  return String(text).replace(/[ \t]*\r?\n[ \t]*/g, ' ').trim();
}

function unwrapEnglishNotice(text) {
  if (!text) return '';
  const lines = String(text)
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l, idx, arr) => l.length > 0 || (idx > 0 && idx < arr.length - 1));

  if (lines.length <= 1) return lines.join('');

  const out = [lines[0]];
  for (let i = 1; i < lines.length; i += 1) {
    const prev = out[out.length - 1];
    const curr = lines[i];
    const prevIsAllCapsHeading = prev === prev.toUpperCase() && /[A-Z]/.test(prev) && prev.length <= 80;
    const currStartsListOrField = /^(?:[-•*]|\d+[.)]|Date:|Venue:|Time:|Location:|Price:|Fee:|Admission:|Note:|Contact:|Registration:)/i.test(
      curr
    );
    const prevEndsSentence = /[.!?:]$/.test(prev);

    if (prevIsAllCapsHeading || currStartsListOrField || (prevEndsSentence && /^[A-Z]/.test(curr) && prev.length < 70)) {
      out.push(curr);
    } else {
      out[out.length - 1] = `${prev} ${curr}`;
    }
  }
  return out.join('\n');
}

function unwrapEnglishPassage(text) {
  if (!text) return '';
  const rawLines = String(text).replace(/\r\n/g, '\n').split('\n');
  const paragraphs = [];
  let buf = '';

  const flush = () => {
    if (buf.trim()) {
      paragraphs.push(buf.trim());
      buf = '';
    }
  };

  for (let i = 0; i < rawLines.length; i += 1) {
    const line = rawLines[i].trim();
    if (!line) {
      flush();
      continue;
    }

    const isLeadIn = /^Read the passage/i.test(line);
    const isAllCapsHeading = line === line.toUpperCase() && /[A-Z]/.test(line) && line.length <= 90;

    if (isLeadIn || isAllCapsHeading) {
      flush();
      paragraphs.push(line);
      continue;
    }

    if (!buf) {
      buf = line;
      continue;
    }

    // Preserve paragraph boundary when previous line clearly ended a paragraph
    const prevEnded = /[.!?”"]$/.test(buf);
    const prevLineLen = rawLines[i - 1]?.trim().length || 0;
    const currStartsParagraph = /^(?:\[I{1,3}V?\]|[A-Z“"])/.test(line);

    if (prevEnded && currStartsParagraph && prevLineLen < 96) {
      flush();
      buf = line;
    } else {
      buf += ` ${line}`;
    }
  }
  flush();
  return paragraphs.join('\n\n');
}

function stripLatexForLength(str) {
  return String(str || '')
    .replace(/\$\$?/g, '')
    .replace(/\\(?:text|ce|frac|sqrt|left|right|mathbb|mathrm|mathbf)\b/g, '')
    .replace(/[{}]/g, '')
    .trim();
}

function createRenderContext({ rootDir, isEnglish, katexCss }) {
  const stats = {
    katexErrors: [],
    englishFalseMath: [],
    missingSvgs: [],
    svgCount: 0,
  };
  const svgCache = new Map();

  function renderRichText(input, { preserveNewlines = false, unwrapEnglish = false } = {}) {
    if (input === null || input === undefined) return '';
    let str = String(input);
    if (!str) return '';

    if (isEnglish && unwrapEnglish) {
      str = unwrapEnglishInline(str);
    }

    const segments = parseMathSegments(str);
    if (segments.length === 0) return '';

    let html = '';
    for (const seg of segments) {
      if (seg.type === 'text') {
        const escaped = escapeHtml(seg.content);
        html += preserveNewlines ? escaped.replace(/\r?\n/g, '<br/>') : escaped;
        continue;
      }

      if (isEnglish) {
        stats.englishFalseMath.push(seg.content);
        const raw = seg.type === 'display' ? `$$${seg.content}$$` : `$${seg.content}$`;
        const escaped = escapeHtml(raw);
        html += preserveNewlines ? escaped.replace(/\r?\n/g, '<br/>') : escaped;
        continue;
      }

      const isDisplay = seg.type === 'display';
      try {
        const rendered = katex.renderToString(seg.content, {
          displayMode: isDisplay,
          throwOnError: true,
          strict: 'ignore',
          trust: false,
        });
        if (isDisplay) {
          html += `<span class="math-display">${rendered}</span>`;
        } else {
          html += `<span class="math-inline">${rendered}</span>`;
        }
      } catch (err) {
        stats.katexErrors.push({ expr: seg.content, message: err?.message || String(err) });
        const fallback = isDisplay ? `$$${seg.content}$$` : `$${seg.content}$`;
        html += `<code>${escapeHtml(fallback)}</code>`;
      }
    }
    return html;
  }

  function renderParagraphsHtml(text, { isPoem = false, isEnglishProse = false } = {}) {
    if (!text) return '';
    const cleaned = isEnglishProse ? unwrapEnglishPassage(text) : String(text).replace(/\r\n/g, '\n');

    if (isPoem) {
      const stanzas = cleaned.split(/\n{2,}/);
      return stanzas
        .map(
          (stanza) =>
            `<p class="poem-stanza">${renderRichText(stanza.trim(), { preserveNewlines: true })}</p>`
        )
        .join('');
    }

    const paras = cleaned
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    return paras
      .map((p) => `<p class="passage-p">${renderRichText(p, { preserveNewlines: true })}</p>`)
      .join('');
  }

  function inlineSvgFromUrl(url) {
    const cleanRel = String(url || '').trim().replace(/^\/+/, '');
    if (!cleanRel) return '';
    const fullPath = path.join(rootDir, 'public', cleanRel);
    if (!fs.existsSync(fullPath)) {
      stats.missingSvgs.push(url);
      return '';
    }

    let rawSvg = svgCache.get(fullPath);
    if (rawSvg === undefined) {
      rawSvg = fs.readFileSync(fullPath, 'utf8');
      svgCache.set(fullPath, rawSvg);
    }
    if (!rawSvg || !rawSvg.includes('<svg')) {
      stats.missingSvgs.push(url);
      return '';
    }

    stats.svgCount += 1;
    const prefix = `s${stats.svgCount}_`;

    let svg = rawSvg
      .replace(/<\?xml[\s\S]*?\?>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .trim();

    // Namespace all SVG internal IDs so multiple inline SVGs in one document never collide
    const idMap = new Map();
    for (const match of svg.matchAll(/\bid="([^"]+)"/g)) {
      const origId = match[1];
      if (!idMap.has(origId)) {
        idMap.set(origId, `${prefix}${origId}`);
      }
    }

    if (idMap.size > 0) {
      svg = svg.replace(/\bid="([^"]+)"/g, (m, id) => `id="${idMap.get(id) || id}"`);
      svg = svg.replace(
        /url\(\s*(?:['"])?#([^)'"]+)(?:['"])?\s*\)/g,
        (m, id) => `url(#${idMap.get(id) || id})`
      );
      svg = svg.replace(
        /\b(xlink:href|href)=(["'])#([^"']+)\2/g,
        (m, attr, quote, id) => `${attr}=${quote}#${idMap.get(id) || id}${quote}`
      );
    }

    // Rewrite SVG font-family attributes & CSS declarations (handles nested quotes safely)
    svg = svg.replace(/\bfont-family="([^"]+)"/gi, `font-family="'ExamSerif', serif"`);
    svg = svg.replace(/\bfont-family='([^']+)'/gi, `font-family="'ExamSerif', serif"`);
    svg = svg.replace(/font-family\s*:\s*([^;"}]+)(;?)/gi, `font-family: 'ExamSerif', serif$2`);

    // Inject class="exam-svg" on root <svg> tag
    svg = svg.replace(/<svg\b([^>]*)>/i, (m, attrs) => {
      if (/\bclass=/.test(attrs)) {
        return `<svg${attrs.replace(/\bclass=(["'])/, 'class=$1exam-svg ')}>`;
      }
      return `<svg class="exam-svg"${attrs}>`;
    });

    return svg;
  }

  function renderMediaHtml(item) {
    if (!item || typeof item !== 'object') return '';
    const imgs = [];
    const seen = new Set();

    if (typeof item.image === 'string' && item.image.trim()) {
      const u = item.image.trim();
      seen.add(u);
      imgs.push({ url: u, caption: item.imageCaption || '' });
    }
    if (Array.isArray(item.images)) {
      for (const im of item.images) {
        if (!im) continue;
        const u = typeof im === 'string' ? im.trim() : String(im.url || '').trim();
        if (!u || seen.has(u)) continue;
        seen.add(u);
        imgs.push({
          url: u,
          caption: typeof im === 'object' ? im.caption || '' : '',
        });
      }
    }

    let out = '';

    for (const im of imgs) {
      const svgMarkup = inlineSvgFromUrl(im.url);
      if (!svgMarkup) continue;
      out += `<figure class="figure-block">
        <div class="svg-wrap">${svgMarkup}</div>
        ${im.caption ? `<figcaption class="figure-caption">${renderRichText(im.caption)}</figcaption>` : ''}
      </figure>`;
    }

    const tables = Array.isArray(item.tables)
      ? item.tables.filter((t) => t && Array.isArray(t.headers) && t.headers.length > 0 && Array.isArray(t.rows))
      : [];

    for (const tbl of tables) {
      out += `<div class="data-table-wrap">
        ${tbl.title ? `<div class="data-table-title">${renderRichText(tbl.title)}</div>` : ''}
        <table class="data-table">
          <thead>
            <tr>${tbl.headers.map((h) => `<th>${renderRichText(h)}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${tbl.rows
              .map(
                (row) =>
                  `<tr>${(Array.isArray(row) ? row : [])
                    .map((cell) => `<td>${renderRichText(cell)}</td>`)
                    .join('')}</tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>`;
    }

    return out;
  }

  function renderNotesHtml(notes) {
    const list = Array.isArray(notes)
      ? notes.map((n) => String(n || '').trim()).filter(Boolean)
      : typeof notes === 'string' && notes.trim()
        ? [notes.trim()]
        : [];
    if (list.length === 0) return '';
    return `<div class="notes-box">
      <div class="notes-label">Chú thích:</div>
      ${list.map((n) => `<p class="notes-line">${renderRichText(n, { preserveNewlines: true })}</p>`).join('')}
    </div>`;
  }

  return {
    katexCss,
    stats,
    renderRichText,
    renderParagraphsHtml,
    renderMediaHtml,
    renderNotesHtml,
  };
}

function renderTfTableHtml(statements, ctx, isEnglish) {
  const colStatement = isEnglish ? 'Statements' : 'Nội dung mệnh đề';
  const colTrue = isEnglish ? 'True' : 'Đúng';
  const colFalse = isEnglish ? 'False' : 'Sai';

  const rows = (statements || [])
    .map((st, idx) => {
      const label = st.label || String.fromCharCode(97 + idx);
      return `<tr>
        <td class="tf-stmt-cell"><span class="stmt-label">${escapeHtml(label)})</span> ${ctx.renderRichText(
          st.text,
          { unwrapEnglish: isEnglish, preserveNewlines: !isEnglish }
        )}</td>
        <td class="tf-check-cell"><span class="check-sq"></span></td>
        <td class="tf-check-cell"><span class="check-sq"></span></td>
      </tr>`;
    })
    .join('');

  return `<table class="tf-table">
    <thead>
      <tr>
        <th class="tf-th-stmt">${colStatement}</th>
        <th class="tf-th-flag">${colTrue}</th>
        <th class="tf-th-flag">${colFalse}</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function buildExamHtml(exam, { fileName, subject, rootDir, katexCss }) {
  const slug = subject.slug || subject.examFolder;
  const isEnglish = subject.id === 'english' || slug === 'tieng-anh';
  const isLiterature = subject.id === 'literature' || slug === 'ngu-van';
  const fileStem = fileName.replace(/\.json$/i, '');
  const durationMinutes = Math.round((Number(exam.durationSeconds) || Number(subject.mockDurationSeconds) || 3600) / 60);
  const parts = exam.parts || {};
  const ctx = createRenderContext({ rootDir, isEnglish, katexCss });

  // --- PART I ---
  let part1Html = '';
  if (Array.isArray(parts.part1) && parts.part1.length > 0) {
    const p1Title = isEnglish
      ? 'PART I. TRUE / FALSE (Questions 1–7)'
      : `PHẦN I. ĐÚNG / SAI (Câu 1–${parts.part1.length})`;
    const p1Sub = isEnglish
      ? 'Read each notice, message, or advertisement and decide whether statements a–d are TRUE or FALSE.'
      : 'Thí sinh đọc dữ kiện và xác định mỗi mệnh đề a, b, c, d là ĐÚNG hay SAI.';

    const itemsHtml = parts.part1
      .map((item, idx) => {
        const qNum = item.number ?? idx + 1;
        const isPoem = item.kind === 'poem';
        const rawBody = getPassageBodyText(item);
        const rawTitle = String(item.title || '').trim();
        const hideGenericEnglishTitle = isEnglish && /^Question\s+\d+/i.test(rawTitle);

        let bodyHtml = '';
        if (rawBody) {
          if (isEnglish) {
            bodyHtml = `<div class="notice-box">${ctx.renderRichText(unwrapEnglishNotice(rawBody), {
              preserveNewlines: true,
            })}</div>`;
          } else if (isLiterature) {
            bodyHtml = `<div class="lit-passage-box ${isPoem ? 'lit-poem-box' : ''}">${ctx.renderParagraphsHtml(
              rawBody,
              { isPoem }
            )}</div>`;
          } else {
            bodyHtml = `<div class="science-stem">${ctx.renderParagraphsHtml(rawBody)}</div>`;
          }
        }

        const hasLongPassage = isLiterature && rawBody.length > 520;
        const wrapClass = hasLongPassage ? 'question-block' : 'question-block break-avoid';

        return `<div class="${wrapClass}">
          <div class="q-head-row">
            <span class="q-num">${isEnglish ? `Question ${qNum}.` : `Câu ${qNum}.`}</span>
            ${
              !hideGenericEnglishTitle && rawTitle
                ? `<span class="q-title">${ctx.renderRichText(rawTitle)}</span>`
                : ''
            }
          </div>
          ${item.instruction ? `<p class="q-instruction">${ctx.renderRichText(item.instruction)}</p>` : ''}
          ${item.intro ? `<p class="q-intro">${ctx.renderRichText(item.intro)}</p>` : ''}
          ${bodyHtml}
          ${ctx.renderMediaHtml(item)}
          ${ctx.renderNotesHtml(item.notes)}
          ${renderTfTableHtml(item.statements, ctx, isEnglish)}
        </div>`;
      })
      .join('');

    part1Html = `<section class="exam-section">
      <div class="section-banner">
        <div class="section-title">${p1Title}</div>
        <div class="section-sub">${p1Sub}</div>
      </div>
      ${itemsHtml}
    </section>`;
  }

  // --- PART II ---
  let part2Html = '';
  if (Array.isArray(parts.part2) && parts.part2.length > 0) {
    const p2Title = isEnglish
      ? 'PART II. READING COMPREHENSION (Questions 8–15)'
      : 'PHẦN II. TRẮC NGHIỆM 4 LỰA CHỌN (Câu 10–15)';
    const p2Sub = isEnglish
      ? 'Read the passage carefully and answer Questions 8–9 (True/False) and Questions 10–15 (A, B, C, or D).'
      : 'Đọc kỹ cụm ngữ liệu/dữ kiện dưới đây và trả lời các câu hỏi tương ứng.';

    const clustersHtml = parts.part2
      .map((cluster, cIdx) => {
        const cleanedParas = cleanPart2Paragraphs(cluster.paragraphs, cluster.content);
        const clusterLabel =
          parts.part2.length > 1 ? (isLiterature ? `Cụm ngữ liệu ${cIdx + 1}` : `Cụm dữ kiện ${cIdx + 1}`) : '';

        const passageHtml =
          cleanedParas.length > 0
            ? `<div class="${isEnglish ? 'reading-box' : isLiterature ? 'lit-passage-box' : 'science-stem-box'}">
                ${cleanedParas.map((p) => ctx.renderParagraphsHtml(p, { isEnglishProse: isEnglish })).join('')}
              </div>`
            : '';

        const tfGroupsHtml = (cluster.tfGroups || [])
          .map((grp) => {
            return `<div class="question-block break-avoid">
              <div class="q-head-row">
                <span class="q-num">${isEnglish ? `Question ${grp.number}.` : `Câu ${grp.number}.`}</span>
                <span class="q-subtag">${
                  isEnglish
                    ? 'Decide whether each statement is TRUE or FALSE based on the passage.'
                    : 'Xác định Đúng / Sai cho từng nhận định.'
                }</span>
              </div>
              ${renderTfTableHtml(grp.statements, ctx, isEnglish)}
            </div>`;
          })
          .join('');

        const mcqHtml = (cluster.mcq || [])
          .map((q) => {
            const opts = q.options || {};
            const optEntries = ['A', 'B', 'C', 'D']
              .filter((k) => opts[k] !== undefined)
              .map((k) => [k, opts[k]]);

            const maxOptLen = optEntries.reduce((max, [, val]) => {
              const plain = stripLatexForLength(isEnglish ? unwrapEnglishInline(val) : val);
              return Math.max(max, plain.length);
            }, 0);
            const hasMultiLineOpt = optEntries.some(
              ([, val]) => (!isEnglish && /\n/.test(String(val))) || /\\begin\{/.test(String(val))
            );
            const useTwoCol = maxOptLen <= 36 && !hasMultiLineOpt;

            const optsGridHtml = `<div class="mcq-options ${useTwoCol ? 'mcq-grid-2' : 'mcq-grid-1'}">
              ${optEntries
                .map(
                  ([k, val]) => `<div class="mcq-opt">
                    <span class="opt-key">${k}.</span>
                    <span class="opt-val">${ctx.renderRichText(val, {
                      unwrapEnglish: isEnglish,
                      preserveNewlines: !isEnglish,
                    })}</span>
                  </div>`
                )
                .join('')}
            </div>`;

            return `<div class="question-block mcq-item break-avoid">
              <div class="q-prompt">
                <span class="q-num">${isEnglish ? `Question ${q.number}.` : `Câu ${q.number}.`}</span>
                ${ctx.renderRichText(q.question, { unwrapEnglish: isEnglish, preserveNewlines: true })}
              </div>
              ${ctx.renderMediaHtml(q)}
              ${ctx.renderNotesHtml(q.notes)}
              ${optsGridHtml}
            </div>`;
          })
          .join('');

        return `<div class="part2-cluster">
          <div class="cluster-header-wrap">
            ${clusterLabel ? `<div class="cluster-badge">${escapeHtml(clusterLabel)}</div>` : ''}
            ${cluster.instruction ? `<p class="q-instruction">${ctx.renderRichText(cluster.instruction)}</p>` : ''}
            ${cluster.title ? `<h4 class="cluster-title">${ctx.renderRichText(cluster.title)}</h4>` : ''}
            ${cluster.intro ? `<p class="q-intro">${ctx.renderRichText(cluster.intro)}</p>` : ''}
          </div>
          ${passageHtml}
          ${ctx.renderMediaHtml(cluster)}
          ${ctx.renderNotesHtml(cluster.notes)}
          <div class="cluster-questions">
            ${tfGroupsHtml}
            ${mcqHtml}
          </div>
        </div>`;
      })
      .join('');

    part2Html = `<section class="exam-section">
      <div class="section-banner">
        <div class="section-title">${p2Title}</div>
        <div class="section-sub">${p2Sub}</div>
      </div>
      ${clustersHtml}
    </section>`;
  }

  // --- PART III ---
  let part3Html = '';
  if (Array.isArray(parts.part3) && parts.part3.length > 0) {
    const p3Title = isEnglish
      ? 'PART III. MATCHING 4×6 (Questions 16–20)'
      : 'PHẦN III. GHÉP CỘT 4×6 (Câu 16–20)';
    const p3Sub = isEnglish
      ? 'Match each item in Column I (1–4) with the corresponding option in Column II (A–F).'
      : 'Ghép mỗi nội dung ở Cột I (1–4) với một phương án phù hợp ở Cột II (A–F).';

    const itemsHtml = parts.part3
      .map((item, idx) => {
        const qNum = item.number ?? 16 + idx;
        const leftItems = item.prompts || [];
        const rightEntries = Object.entries(item.options || {});
        const maxRows = Math.max(leftItems.length, rightEntries.length);

        const rowsHtml = Array.from({ length: maxRows }, (_, rIdx) => {
          const left = leftItems[rIdx];
          const right = rightEntries[rIdx];
          const leftCell = left
            ? `<span class="match-key">${escapeHtml(left.id ?? rIdx + 1)}.</span> ${ctx.renderRichText(
                left.text,
                { unwrapEnglish: isEnglish, preserveNewlines: !isEnglish }
              )}`
            : '';
          const rightCell = right
            ? `<span class="match-key">${escapeHtml(right[0])}.</span> ${ctx.renderRichText(right[1], {
                unwrapEnglish: isEnglish,
                preserveNewlines: !isEnglish,
              })}`
            : '';
          return `<tr>
            <td class="match-col-left">${leftCell}</td>
            <td class="match-col-right">${rightCell}</td>
          </tr>`;
        }).join('');

        const hasLongPassage = Boolean(item.content && String(item.content).length > 520);

        return `<div class="question-block ${hasLongPassage ? '' : 'break-avoid'}">
          <div class="q-head-row">
            <span class="q-num">${isEnglish ? `Question ${qNum}.` : `Câu ${qNum}.`}</span>
            ${
              item.instruction
                ? `<span class="q-instruction-inline">${ctx.renderRichText(item.instruction)}</span>`
                : ''
            }
          </div>
          ${item.passageTitle ? `<h4 class="cluster-title">${ctx.renderRichText(item.passageTitle)}</h4>` : ''}
          ${item.intro ? `<p class="q-intro">${ctx.renderRichText(item.intro)}</p>` : ''}
          ${
            item.content
              ? `<div class="lit-passage-box">${ctx.renderParagraphsHtml(item.content)}</div>`
              : ''
          }
          ${ctx.renderMediaHtml(item)}
          ${ctx.renderNotesHtml(item.notes)}
          <div class="matching-block break-avoid">
            <table class="matching-table">
              <thead>
                <tr>
                  <th>${isEnglish ? 'Column I (1–4)' : 'Cột I (1–4)'}</th>
                  <th>${isEnglish ? 'Column II (A–F)' : 'Cột II (A–F)'}</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
            <div class="matching-answer-row">
              <span class="ans-label">${isEnglish ? 'Answer:' : 'Trả lời:'}</span>
              ${leftItems
                .map(
                  (left, lIdx) =>
                    `<span class="ans-slot">${escapeHtml(left.id ?? lIdx + 1)}. <span class="blank-line-sm"></span></span>`
                )
                .join('')}
            </div>
          </div>
        </div>`;
      })
      .join('');

    part3Html = `<section class="exam-section">
      <div class="section-banner">
        <div class="section-title">${p3Title}</div>
        <div class="section-sub">${p3Sub}</div>
      </div>
      ${itemsHtml}
    </section>`;
  }

  // --- PART IV ---
  let part4Html = '';
  if (Array.isArray(parts.part4) && parts.part4.length > 0) {
    const p4 = parts.part4[0];

    if (p4.type === 'essay') {
      const linesHtml = Array.from({ length: 15 }, () => '<div class="essay-rule-line"></div>').join('');
      const quoteBody = p4.leadInQuote || p4.content || p4.passage || '';
      const quoteSource = p4.leadInSource || p4.source || '';

      part4Html = `<section class="exam-section">
        <div class="section-banner">
          <div class="section-title">PHẦN IV. TỰ LUẬN VIẾT ĐOẠN VĂN (Câu ${p4.number ?? 21})</div>
          <div class="section-sub">Viết 01 đoạn văn nghị luận xã hội (khoảng ${p4.maxWords || 200} chữ).</div>
        </div>
        <div class="question-block">
          ${
            quoteBody
              ? `<blockquote class="essay-quote">
                  ${ctx.renderRichText(quoteBody, { preserveNewlines: true })}
                  ${quoteSource ? `<footer class="essay-quote-src">— ${ctx.renderRichText(quoteSource)}</footer>` : ''}
                </blockquote>`
              : ''
          }
          <div class="q-prompt">
            <span class="q-num">Câu ${p4.number ?? 21}.</span>
            ${ctx.renderRichText(p4.prompt, { preserveNewlines: true })}
          </div>
          ${ctx.renderNotesHtml(p4.notes)}
          <div class="essay-lines-box break-avoid">
            <div class="essay-box-header">BÀI LÀM (Đúng 01 đoạn văn, tối đa ${p4.maxWords || 200} chữ)</div>
            ${linesHtml}
          </div>
        </div>
      </section>`;
    } else if (isEnglish || p4.type === 'cloze') {
      const blanksMap = new Map((p4.blanks || []).map((b, idx) => [String(b.index ?? idx + 1), b.number ?? 21 + idx]));
      const rawPassage = unwrapEnglishPassage(p4.text || p4.content || '');
      const formattedPassage = rawPassage.replace(/\{\{(\d+)\}\}/g, (m, idxStr) => {
        const qNum = blanksMap.get(idxStr) ?? Number(idxStr) + 20;
        return `<strong>(${qNum})</strong> _________`;
      });

      const answerSlots = (p4.blanks || [])
        .map(
          (b, idx) => `<div class="cloze-ans-item">
            <span class="ans-num">${b.number ?? 21 + idx}.</span>
            <span class="ans-input-box"></span>
          </div>`
        )
        .join('');

      part4Html = `<section class="exam-section">
        <div class="section-banner">
          <div class="section-title">PART IV. OPEN CLOZE (Questions 21–25)</div>
          <div class="section-sub">Read the text below and think of ONE word which best fits each gap (21–25).</div>
        </div>
        <div class="reading-box">${ctx.renderParagraphsHtml(formattedPassage)}</div>
        ${ctx.renderMediaHtml(p4)}
        <div class="cloze-answers break-avoid">
          <div class="cloze-ans-title">Write ONE word for each blank:</div>
          <div class="cloze-ans-grid">${answerSlots}</div>
        </div>
      </section>`;
    } else {
      const blanks = Array.isArray(p4.blanks) ? p4.blanks : [];
      const blanksHtml = blanks
        .map((b, idx) => {
          const qNum = b.number ?? 21 + idx;
          const unitHtml = b.unit ? ` <span class="short-unit">(${ctx.renderRichText(b.unit)})</span>` : '';
          return `<div class="question-block short-item break-avoid">
            <div class="q-prompt">
              <span class="q-num">Câu ${qNum}.</span>
              ${ctx.renderRichText(b.prompt, { preserveNewlines: true })}
            </div>
            ${ctx.renderMediaHtml(b)}
            ${ctx.renderNotesHtml(b.notes)}
            <div class="short-ans-row">
              <span class="ans-label">Đáp án:</span>
              <span class="short-ans-box"></span>${unitHtml}
            </div>
          </div>`;
        })
        .join('');

      part4Html = `<section class="exam-section">
        <div class="section-banner">
          <div class="section-title">PHẦN IV. TRẢ LỜI NGẮN (Câu 21–25)</div>
          <div class="section-sub">${ctx.renderRichText(
            p4.instruction || 'Tính toán và ghi kết quả chính xác vào ô đáp án.'
          )}</div>
        </div>
        ${ctx.renderMediaHtml(p4)}
        ${blanksHtml}
      </section>`;
    }
  }

  // --- FINAL PAGE: ANSWER KEY ---
  const answerKeyHtml = buildAnswerKeyPageHtml(exam, { fileStem, subject, isEnglish, isLiterature, ctx });

  // --- CANDIDATE & HEADER ---
  const examCodeLabel = exam.code ? `${exam.code} (${fileStem})` : fileStem;
  const constantsHtml = subject.examConstantsNote
    ? `<div class="constants-banner">${ctx.renderRichText(subject.examConstantsNote)}</div>`
    : '';

  const footerLeftText = escapeCssContentString(`Đề luyện tập V-SAT • Môn ${subject.name} • ${fileStem}`);

  const html = `<!DOCTYPE html>
<html lang="${isEnglish ? 'en' : 'vi'}">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(exam.title || fileStem)}</title>
  <style>
    ${ctx.katexCss}

    @page {
      size: A4 portrait;
      margin: 12mm 13mm 15mm 13mm;
      @bottom-left {
        content: "${footerLeftText}";
        font-family: 'ExamSerif', serif;
        font-size: 7.5pt;
        color: #64748b;
        vertical-align: top;
        padding-top: 3mm;
      }
      @bottom-right {
        content: "Trang " counter(page) " / " counter(pages);
        font-family: 'ExamSerif', serif;
        font-size: 7.5pt;
        color: #64748b;
        vertical-align: top;
        padding-top: 3mm;
      }
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      padding: 0;
      font-family: 'ExamSerif', serif;
      font-size: 10pt;
      line-height: 1.38;
      color: #111827;
      background: #ffffff;
    }

    .ui-font {
      font-family: 'ExamSerif', serif;
    }

    /* Header */
    .exam-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 14px;
      border-bottom: 2px solid #1e3a8a;
      padding-bottom: 6px;
      margin-bottom: 7px;
    }

    .header-left {
      text-align: center;
      flex: 1;
    }

    .header-right {
      text-align: center;
      flex: 1.15;
    }

    .hdr-kicker {
      font-family: 'ExamSerif', serif;
      font-size: 8.5pt;
      font-weight: 700;
      letter-spacing: 0.4px;
      color: #334155;
      text-transform: uppercase;
    }

    .hdr-brand {
      font-family: 'ExamSerif', serif;
      font-size: 12pt;
      font-weight: 900;
      color: #1d4ed8;
      margin-top: 2px;
    }

    .hdr-sub {
      font-size: 9pt;
      font-style: italic;
      color: #475569;
      margin-top: 1px;
    }

    .hdr-subject {
      font-family: 'ExamSerif', serif;
      font-size: 11.5pt;
      font-weight: 800;
      color: #0f172a;
      text-transform: uppercase;
    }

    .hdr-meta {
      font-size: 9.5pt;
      color: #1e293b;
      margin-top: 2px;
    }

    .hdr-code {
      display: inline-block;
      margin-top: 3px;
      padding: 1.5px 8px;
      border: 1px solid #93c5fd;
      background: #eff6ff;
      border-radius: 4px;
      font-family: 'ExamSerif', serif;
      font-size: 8.5pt;
      font-weight: 700;
      color: #1d4ed8;
    }

    .candidate-bar {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      font-size: 9.5pt;
      padding: 4px 9px;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      border-radius: 4px;
      margin-bottom: 8px;
    }

    .constants-banner {
      border: 1px solid #cbd5e1;
      border-left: 3px solid #1d4ed8;
      background: #f8fafc;
      padding: 5px 9px;
      font-size: 9pt;
      line-height: 1.35;
      margin-bottom: 9px;
      border-radius: 3px;
    }

    /* Sections */
    .exam-section {
      margin-bottom: 11px;
    }

    .section-banner {
      border-left: 3.5px solid #1d4ed8;
      background: #eff6ff;
      padding: 4.5px 9px;
      margin: 10px 0 7px 0;
      break-after: avoid;
      page-break-after: avoid;
    }

    .section-title {
      font-family: 'ExamSerif', serif;
      font-size: 10pt;
      font-weight: 800;
      color: #1e3a8a;
      text-transform: uppercase;
    }

    .section-sub {
      font-size: 8.8pt;
      font-style: italic;
      color: #475569;
      margin-top: 1px;
    }

    .break-avoid {
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .question-block {
      margin-bottom: 8.5px;
    }

    .q-head-row {
      margin-bottom: 3px;
      break-after: avoid;
      page-break-after: avoid;
    }

    .q-num {
      font-family: 'ExamSerif', serif;
      font-weight: 800;
      color: #1e3a8a;
      margin-right: 4px;
    }

    .q-title {
      font-weight: 700;
      color: #0f172a;
    }

    .q-subtag {
      font-size: 9.2pt;
      font-style: italic;
      color: #475569;
    }

    .q-instruction {
      margin: 2px 0 4px 0;
      font-size: 9.2pt;
      font-style: italic;
      color: #334155;
      break-after: avoid;
      page-break-after: avoid;
    }

    .q-instruction-inline {
      font-size: 9.8pt;
      color: #111827;
    }

    .q-intro {
      margin: 3px 0 5px 0;
      padding: 3.5px 8px;
      border-left: 2px solid #94a3b8;
      background: #f8fafc;
      font-size: 9.2pt;
      font-style: italic;
      color: #334155;
    }

    .q-prompt {
      margin-bottom: 4px;
    }

    /* Passages & Boxes */
    .notice-box,
    .reading-box,
    .lit-passage-box,
    .science-stem-box {
      border: 1px solid #cbd5e1;
      background: #fafafa;
      border-radius: 4px;
      padding: 6px 9px;
      margin: 4px 0 6px 0;
      font-size: 9.8pt;
    }

    .notice-box {
      background: #f8fafc;
      font-size: 9.5pt;
      line-height: 1.36;
    }

    .lit-poem-box {
      padding-left: 16px;
      font-style: normal;
    }

    .poem-stanza {
      margin: 0 0 6px 0;
    }
    .poem-stanza:last-child {
      margin-bottom: 0;
    }

    .passage-p {
      margin: 0 0 4.5px 0;
      text-align: justify;
    }
    .passage-p:last-child {
      margin-bottom: 0;
    }

    .science-stem {
      margin: 2px 0 5px 0;
    }

    /* Cluster (Part 2) */
    .part2-cluster {
      margin-bottom: 11px;
    }

    .cluster-header-wrap {
      break-after: avoid;
      page-break-after: avoid;
    }

    .cluster-badge {
      display: inline-block;
      font-family: 'ExamSerif', serif;
      font-size: 8.5pt;
      font-weight: 700;
      color: #1d4ed8;
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      border-radius: 3px;
      padding: 1px 6px;
      margin-bottom: 3px;
    }

    .cluster-title {
      margin: 2px 0 4px 0;
      font-size: 10pt;
      font-weight: 700;
      color: #0f172a;
      break-after: avoid;
      page-break-after: avoid;
    }

    .cluster-questions {
      margin-top: 5px;
    }

    /* True / False 3-column table */
    .tf-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 3px;
      font-size: 9.5pt;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .tf-table th,
    .tf-table td {
      border: 1px solid #94a3b8;
      padding: 3px 6px;
      vertical-align: middle;
    }

    .tf-table thead th {
      background: #f1f5f9;
      font-family: 'ExamSerif', serif;
      font-size: 8.3pt;
      font-weight: 700;
      color: #1e293b;
      text-align: center;
    }

    .tf-table thead th.tf-th-stmt {
      text-align: left;
    }

    .tf-th-flag {
      width: 42px;
    }

    .tf-check-cell {
      text-align: center;
      width: 42px;
    }

    .stmt-label {
      font-family: 'ExamSerif', serif;
      font-weight: 700;
      margin-right: 3px;
    }

    .check-sq {
      display: inline-block;
      width: 10.5px;
      height: 10.5px;
      border: 1.2px solid #334155;
      border-radius: 1.5px;
      vertical-align: middle;
      background: #ffffff;
    }

    /* MCQ options */
    .mcq-options {
      display: grid;
      gap: 2.5px 12px;
      margin-top: 3px;
      padding-left: 8px;
    }

    .mcq-grid-2 {
      grid-template-columns: 1fr 1fr;
    }

    .mcq-grid-1 {
      grid-template-columns: 1fr;
    }

    .mcq-opt {
      display: flex;
      align-items: baseline;
      gap: 4px;
      font-size: 9.8pt;
    }

    .opt-key {
      font-family: 'ExamSerif', serif;
      font-weight: 700;
      color: #0f172a;
      flex-shrink: 0;
    }

    /* Matching 4x6 */
    .matching-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 3px;
      font-size: 9.5pt;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .matching-table th,
    .matching-table td {
      border: 1px solid #94a3b8;
      padding: 3.5px 6px;
      vertical-align: top;
      width: 50%;
    }

    .matching-table thead th {
      background: #f1f5f9;
      font-family: 'ExamSerif', serif;
      font-size: 8.3pt;
      font-weight: 700;
      color: #1e293b;
      text-align: left;
    }

    .match-key {
      font-family: 'ExamSerif', serif;
      font-weight: 700;
    }

    .matching-answer-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 14px;
      margin-top: 4px;
      padding: 3.5px 8px;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      border-radius: 3px;
      font-family: 'ExamSerif', serif;
      font-size: 8.8pt;
    }

    .ans-label {
      font-family: 'ExamSerif', serif;
      font-weight: 700;
      color: #1e3a8a;
    }

    .blank-line-sm {
      display: inline-block;
      width: 28px;
      border-bottom: 1px solid #334155;
      height: 10px;
    }

    /* Part 4 */
    .cloze-answers {
      margin-top: 7px;
      padding: 6px 9px;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      border-radius: 4px;
    }

    .cloze-ans-title {
      font-family: 'ExamSerif', serif;
      font-size: 8.8pt;
      font-weight: 700;
      color: #1e3a8a;
      margin-bottom: 5px;
    }

    .cloze-ans-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 8px;
    }

    .cloze-ans-item {
      display: flex;
      align-items: center;
      gap: 5px;
      font-family: 'ExamSerif', serif;
      font-size: 9.2pt;
      font-weight: 700;
    }

    .ans-input-box {
      flex: 1;
      height: 19px;
      border: 1px solid #64748b;
      border-radius: 3px;
      background: #ffffff;
    }

    .short-item {
      padding-bottom: 5px;
      border-bottom: 0.75px solid #e2e8f0;
    }
    .short-item:last-child {
      border-bottom: none;
    }

    .short-ans-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 4px;
      font-size: 9.2pt;
    }

    .short-ans-box {
      display: inline-block;
      width: 125px;
      height: 19px;
      border: 1px solid #475569;
      border-radius: 3px;
      background: #ffffff;
    }

    .short-unit {
      font-size: 9.2pt;
      color: #334155;
    }

    .essay-quote {
      margin: 4px 0 7px 0;
      padding: 6px 10px;
      border-left: 3px solid #1d4ed8;
      background: #f8fafc;
      font-style: italic;
    }

    .essay-quote-src {
      margin-top: 3px;
      text-align: right;
      font-style: normal;
      font-size: 8.8pt;
      font-weight: 700;
      color: #475569;
    }

    .essay-lines-box {
      margin-top: 7px;
      border: 1px solid #94a3b8;
      border-radius: 4px;
      padding: 7px 11px 9px 11px;
      background: #ffffff;
    }

    .essay-box-header {
      font-family: 'ExamSerif', serif;
      font-size: 8.3pt;
      font-weight: 700;
      color: #475569;
      margin-bottom: 5px;
      text-transform: uppercase;
    }

    .essay-rule-line {
      height: 20px;
      border-bottom: 0.75px solid #cbd5e1;
    }

    /* Figures, Tables, Notes */
    .figure-block {
      margin: 5px auto;
      padding: 5px 8px;
      border: 1px solid #e2e8f0;
      border-radius: 4px;
      background: #ffffff;
      text-align: center;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .svg-wrap {
      display: flex;
      justify-content: center;
      align-items: center;
    }

    svg.exam-svg {
      max-width: 100%;
      max-height: 195px;
      width: auto;
      height: auto;
      display: block;
      margin: 0 auto;
    }

    svg.exam-svg text,
    svg.exam-svg tspan {
      font-family: 'ExamSerif', serif;
    }

    .figure-caption {
      margin-top: 3.5px;
      font-size: 8.6pt;
      font-style: italic;
      color: #475569;
    }

    .data-table-wrap {
      margin: 5px 0;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .data-table-title {
      font-family: 'ExamSerif', serif;
      font-size: 8.8pt;
      font-weight: 700;
      color: #1e293b;
      margin-bottom: 3px;
    }

    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 9pt;
    }

    .data-table th,
    .data-table td {
      border: 1px solid #94a3b8;
      padding: 3px 6px;
      text-align: center;
      vertical-align: middle;
    }

    .data-table thead th {
      background: #eff6ff;
      font-family: 'ExamSerif', serif;
      font-size: 8.3pt;
      font-weight: 700;
      color: #1e3a8a;
    }

    .notes-box {
      margin: 4px 0 5px 0;
      padding: 4px 8px;
      border: 1px solid #e2e8f0;
      background: #f8fafc;
      border-radius: 3px;
      font-size: 8.8pt;
      color: #334155;
    }

    .notes-label {
      font-family: 'ExamSerif', serif;
      font-size: 7.8pt;
      font-weight: 700;
      text-transform: uppercase;
      color: #475569;
      margin-bottom: 2px;
    }

    .notes-line {
      margin: 0 0 2px 0;
    }
    .notes-line:last-child {
      margin-bottom: 0;
    }

    /* KaTeX spacing */
    .math-display {
      display: block;
      text-align: center;
      margin: 3.5px 0;
    }
    .katex {
      font-size: 1.02em;
    }

    /* Answer Key Final Page */
    .answer-key-page {
      break-before: page;
      page-break-before: always;
    }

    .ak-header {
      border-bottom: 2px solid #1e3a8a;
      padding-bottom: 5px;
      margin-bottom: 9px;
      display: flex;
      justify-content: space-between;
      align-items: baseline;
    }

    .ak-title {
      font-family: 'ExamSerif', serif;
      font-size: 11.5pt;
      font-weight: 900;
      color: #1e3a8a;
      text-transform: uppercase;
    }

    .ak-meta {
      font-family: 'ExamSerif', serif;
      font-size: 8.8pt;
      font-weight: 700;
      color: #475569;
    }

    .ak-section {
      margin-bottom: 9px;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .ak-sec-title {
      font-family: 'ExamSerif', serif;
      font-size: 9pt;
      font-weight: 800;
      color: #1e3a8a;
      margin-bottom: 3.5px;
      text-transform: uppercase;
    }

    .ak-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 8.8pt;
    }

    .ak-table th,
    .ak-table td {
      border: 1px solid #94a3b8;
      padding: 3px 6px;
      text-align: center;
    }

    .ak-table thead th {
      background: #eff6ff;
      font-family: 'ExamSerif', serif;
      font-size: 8.2pt;
      font-weight: 700;
      color: #1e3a8a;
    }

    .ak-left {
      text-align: left !important;
    }

    .ak-rubric-box {
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      padding: 6px 9px;
      background: #f8fafc;
      font-size: 8.8pt;
      line-height: 1.35;
    }

    .ak-rubric-box p {
      margin: 0 0 3.5px 0;
    }

    .ak-rubric-list {
      margin: 2.5px 0 0 15px;
      padding: 0;
    }

    .ak-rubric-list li {
      margin-bottom: 2px;
    }
  </style>
</head>
<body>
  <header class="exam-header">
    <div class="header-left">
      <div class="hdr-kicker">KỲ THI ĐÁNH GIÁ NĂNG LỰC ĐẦU VÀO ĐẠI HỌC</div>
      <div class="hdr-brand">V-SAT</div>
      <div class="hdr-sub">Đề thi luyện tập chuẩn cấu trúc</div>
    </div>
    <div class="header-right">
      <div class="hdr-subject">MÔN THI: ${escapeHtml(subject.name.toUpperCase())}</div>
      <div class="hdr-meta">Thời gian làm bài: <strong>${durationMinutes} phút</strong> (không kể thời gian phát đề)</div>
      <div class="hdr-code">Mã đề: ${escapeHtml(examCodeLabel)}</div>
    </div>
  </header>

  <div class="candidate-bar">
    <span><strong>Họ và tên thí sinh:</strong> .....................................................................................</span>
    <span><strong>Số báo danh:</strong> ..............................</span>
  </div>

  ${constantsHtml}
  ${part1Html}
  ${part2Html}
  ${part3Html}
  ${part4Html}
  ${answerKeyHtml}
</body>
</html>`;

  return { html, stats: ctx.stats };
}

function buildAnswerKeyPageHtml(exam, { fileStem, subject, isEnglish, isLiterature, ctx }) {
  const parts = exam.parts || {};
  const tLabel = isEnglish ? 'T' : 'Đ';
  const fLabel = isEnglish ? 'F' : 'S';

  let sectionsHtml = '';

  // Part 1 key
  if (Array.isArray(parts.part1) && parts.part1.length > 0) {
    const rows = parts.part1
      .map((item, idx) => {
        const qNum = item.number ?? idx + 1;
        const cells = (item.statements || [])
          .map((st) => `<td><strong>${getStatementAnswer(st) === 'T' ? tLabel : fLabel}</strong></td>`)
          .join('');
        return `<tr><td><strong>${isEnglish ? 'Q' : 'Câu '}${qNum}</strong></td>${cells}</tr>`;
      })
      .join('');

    sectionsHtml += `<div class="ak-section">
      <div class="ak-sec-title">${isEnglish ? 'Part I — True / False' : 'Phần I — Đúng / Sai'}</div>
      <table class="ak-table">
        <thead><tr><th>Câu</th><th>a</th><th>b</th><th>c</th><th>d</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
  }

  // Part 2 key
  if (Array.isArray(parts.part2) && parts.part2.length > 0) {
    const tfItems = [];
    const mcqItems = [];
    for (const cluster of parts.part2) {
      for (const g of cluster.tfGroups || []) tfItems.push(g);
      for (const q of cluster.mcq || []) mcqItems.push(q);
    }

    let tfHtml = '';
    if (tfItems.length > 0) {
      const tfRows = tfItems
        .map((g) => {
          const cells = (g.statements || [])
            .map((st) => `<td><strong>${getStatementAnswer(st) === 'T' ? tLabel : fLabel}</strong></td>`)
            .join('');
          return `<tr><td><strong>${isEnglish ? 'Q' : 'Câu '}${g.number}</strong></td>${cells}</tr>`;
        })
        .join('');
      tfHtml = `<table class="ak-table" style="margin-bottom:6px">
        <thead><tr><th>Câu (T/F)</th><th>a</th><th>b</th><th>c</th><th>d</th></tr></thead>
        <tbody>${tfRows}</tbody>
      </table>`;
    }

    let mcqHtml = '';
    if (mcqItems.length > 0) {
      const headers = mcqItems.map((q) => `<th>${isEnglish ? 'Q' : 'Câu '}${q.number}</th>`).join('');
      const vals = mcqItems.map((q) => `<td><strong>${escapeHtml(q.correctAnswer ?? q.answer ?? '—')}</strong></td>`).join('');
      mcqHtml = `<table class="ak-table">
        <thead><tr>${headers}</tr></thead>
        <tbody><tr>${vals}</tr></tbody>
      </table>`;
    }

    sectionsHtml += `<div class="ak-section">
      <div class="ak-sec-title">${isEnglish ? 'Part II — Reading Comprehension' : 'Phần II — Trắc nghiệm 4 lựa chọn'}</div>
      ${tfHtml}
      ${mcqHtml}
    </div>`;
  }

  // Part 3 key
  if (Array.isArray(parts.part3) && parts.part3.length > 0) {
    const rows = parts.part3
      .map((item, idx) => {
        const qNum = item.number ?? 16 + idx;
        const cells = (item.prompts || [])
          .map((p) => `<td><strong>${escapeHtml(p.correctAnswer ?? p.answer ?? '—')}</strong></td>`)
          .join('');
        return `<tr><td><strong>${isEnglish ? 'Q' : 'Câu '}${qNum}</strong></td>${cells}</tr>`;
      })
      .join('');

    sectionsHtml += `<div class="ak-section">
      <div class="ak-sec-title">${isEnglish ? 'Part III — Matching 4×6' : 'Phần III — Ghép nối 4×6'}</div>
      <table class="ak-table">
        <thead><tr><th>Câu</th><th>1</th><th>2</th><th>3</th><th>4</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
  }

  // Part 4 key
  if (Array.isArray(parts.part4) && parts.part4.length > 0) {
    const p4 = parts.part4[0];
    if (isLiterature && p4.type === 'essay') {
      const rubric = p4.rubric || {};
      const criteria = Array.isArray(rubric.criteria) ? rubric.criteria : [];
      const outline = Array.isArray(rubric.sampleOutlineVi) ? rubric.sampleOutlineVi : [];
      const keyNote = rubric.keyNotesVi || rubric.focusRequirement || p4.explanationVi || '';

      sectionsHtml += `<div class="ak-section">
        <div class="ak-sec-title">Phần IV — Gợi ý chấm Câu ${p4.number ?? 21} (Nghị luận xã hội • Tối đa ${rubric.maxScore || 30}đ)</div>
        <div class="ak-rubric-box">
          ${keyNote ? `<p><strong>Trọng tâm:</strong> ${ctx.renderRichText(keyNote)}</p>` : ''}
          ${
            criteria.length > 0
              ? `<p><strong>Thang điểm 4 tiêu chí:</strong> ${criteria
                  .map((c) => `${escapeHtml(c.name)} (${c.maxPoints}đ)`)
                  .join(' • ')}</p>`
              : ''
          }
          ${
            outline.length > 0
              ? `<div><strong>Dàn ý tham khảo:</strong>
                  <ul class="ak-rubric-list">
                    ${outline.map((step) => `<li>${ctx.renderRichText(step)}</li>`).join('')}
                  </ul>
                </div>`
              : ''
          }
        </div>
      </div>`;
    } else if (Array.isArray(p4.blanks) && p4.blanks.length > 0) {
      const rows = p4.blanks
        .map((b, idx) => {
          const qNum = b.number ?? 21 + idx;
          const ansText = b.correctAnswer ?? b.answer ?? '—';
          const unitStr = b.unit ? ` ${ctx.renderRichText(b.unit)}` : '';
          return `<tr>
            <td style="width:90px"><strong>${isEnglish ? 'Q' : 'Câu '}${qNum}</strong></td>
            <td class="ak-left"><strong>${ctx.renderRichText(String(ansText))}</strong>${unitStr}</td>
          </tr>`;
        })
        .join('');

      sectionsHtml += `<div class="ak-section">
        <div class="ak-sec-title">${isEnglish ? 'Part IV — Open Cloze' : 'Phần IV — Trả lời ngắn'}</div>
        <table class="ak-table">
          <thead><tr><th>Câu</th><th class="ak-left">Đáp án chuẩn</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
    }
  }

  return `<section class="answer-key-page">
    <div class="ak-header">
      <div class="ak-title">BẢNG ĐÁP ÁN THAM KHẢO</div>
      <div class="ak-meta">Môn ${escapeHtml(subject.name)} • ${escapeHtml(fileStem)}</div>
    </div>
    ${sectionsHtml}
  </section>`;
}

function verifyPdfFile(pdfPath) {
  if (!fs.existsSync(pdfPath)) return false;
  const stat = fs.statSync(pdfPath);
  if (stat.size < 500) return false;
  const fd = fs.openSync(pdfPath, 'r');
  try {
    const buf = Buffer.alloc(5);
    fs.readSync(fd, buf, 0, 5, 0);
    return buf.toString('ascii') === '%PDF-';
  } finally {
    fs.closeSync(fd);
  }
}

export async function generateAllExamPdfs({
  rootDir = process.cwd(),
  subject: filterSubject = null,
  limit = null,
  force = false,
  concurrency = 5,
  chrome = null,
} = {}) {
  const targetSlugs = filterSubject ? [filterSubject] : ACTIVE_PDF_SUBJECT_SLUGS;
  for (const slug of targetSlugs) {
    if (!ACTIVE_PDF_SUBJECT_SLUGS.includes(slug)) {
      throw new Error(
        `Môn "${slug}" không hợp lệ. Các môn hỗ trợ: ${ACTIVE_PDF_SUBJECT_SLUGS.join(', ')}`
      );
    }
  }

  const executablePath = findChromeExecutable(chrome);
  console.log(`[generate-pdfs] Browser: ${executablePath}`);

  const jobs = [];
  for (const slug of targetSlugs) {
    const subject = SUBJECTS.find((s) => (s.slug || s.examFolder) === slug);
    if (!subject) throw new Error(`Không tìm thấy cấu hình môn cho slug "${slug}".`);

    const subjectDir = path.join(rootDir, 'public', 'exams', slug);
    const pdfDir = path.join(subjectDir, 'pdf');
    fs.mkdirSync(pdfDir, { recursive: true });

    let jsonFiles = naturalSortFileNames(
      fs.readdirSync(subjectDir).filter((name) => /\.json$/i.test(name))
    );

    // Clean orphan PDFs inside pdf/ when running full subject without --limit
    if (!limit) {
      const validPdfNames = new Set(jsonFiles.map((f) => f.replace(/\.json$/i, '.pdf')));
      for (const existingPdf of fs.readdirSync(pdfDir)) {
        if (/\.pdf$/i.test(existingPdf) && !validPdfNames.has(existingPdf)) {
          fs.unlinkSync(path.join(pdfDir, existingPdf));
        }
      }
    } else {
      jsonFiles = jsonFiles.slice(0, limit);
    }

    for (const fileName of jsonFiles) {
      const jsonPath = path.join(subjectDir, fileName);
      const pdfFileName = fileName.replace(/\.json$/i, '.pdf');
      const pdfPath = path.join(pdfDir, pdfFileName);
      jobs.push({ slug, subject, fileName, jsonPath, pdfPath });
    }
  }

  if (jobs.length === 0) {
    console.log('[generate-pdfs] Không có đề JSON nào cần xuất.');
    return;
  }

  const { server, katexCss } = await startAssetServer(rootDir);
  const browser = await puppeteer.launch({
    executablePath,
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--font-render-hinting=none',
    ],
  });

  const errors = [];
  const generatedStats = [];
  let skippedCount = 0;

  try {
    const poolSize = Math.min(concurrency, jobs.length);
    const pages = await Promise.all(
      Array.from({ length: poolSize }, async () => {
        const page = await browser.newPage();
        await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 1 });
        return page;
      })
    );

    let cursor = 0;

    async function runWorker(page) {
      while (cursor < jobs.length) {
        const job = jobs[cursor++];
        const { slug, subject, fileName, jsonPath, pdfPath } = job;

        if (!force && verifyPdfFile(pdfPath)) {
          const jsonMtime = fs.statSync(jsonPath).mtimeMs;
          const pdfMtime = fs.statSync(pdfPath).mtimeMs;
          if (pdfMtime >= jsonMtime) {
            skippedCount += 1;
            const sizeBytes = fs.statSync(pdfPath).size;
            generatedStats.push({ slug, fileName, sizeBytes, svgCount: 0, skipped: true });
            continue;
          }
        }

        try {
          const exam = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
          const { html, stats } = buildExamHtml(exam, { fileName, subject, rootDir, katexCss });

          if (stats.katexErrors.length > 0) {
            throw new Error(
              `KaTeX error (${stats.katexErrors.length}): ${stats.katexErrors[0].message} [${stats.katexErrors[0].expr}]`
            );
          }
          if (stats.englishFalseMath.length > 0) {
            throw new Error(
              `English false math detection: ${JSON.stringify(stats.englishFalseMath)}`
            );
          }
          if (stats.missingSvgs.length > 0) {
            throw new Error(`Missing SVG(s): ${stats.missingSvgs.join(', ')}`);
          }

          await page.setContent(html, { waitUntil: 'load' });
          await page.evaluate(() => document.fonts.ready);

          await page.pdf({
            path: pdfPath,
            format: 'A4',
            printBackground: true,
            preferCSSPageSize: true,
            displayHeaderFooter: false,
            tagged: false,
            outline: false,
          });

          if (!verifyPdfFile(pdfPath)) {
            throw new Error(`Generated PDF failed verification: ${pdfPath}`);
          }

          const sizeBytes = fs.statSync(pdfPath).size;
          generatedStats.push({
            slug,
            fileName,
            sizeBytes,
            svgCount: stats.svgCount,
            skipped: false,
          });
        } catch (err) {
          errors.push({ slug, fileName, message: err?.message || String(err) });
        }
      }
    }

    await Promise.all(pages.map((p) => runWorker(p)));
  } finally {
    await browser.close().catch(() => {});
    await new Promise((resolve) => server.close(resolve));
  }

  // Summary report
  const bySubject = new Map();
  for (const item of generatedStats) {
    if (!bySubject.has(item.slug)) bySubject.set(item.slug, []);
    bySubject.get(item.slug).push(item);
  }

  let grandTotalBytes = 0;
  let grandCount = 0;

  for (const slug of targetSlugs) {
    const items = bySubject.get(slug) || [];
    const totalBytes = items.reduce((sum, it) => sum + it.sizeBytes, 0);
    const avgKb = items.length ? totalBytes / items.length / 1024 : 0;
    const minKb = items.length ? Math.min(...items.map((x) => x.sizeBytes)) / 1024 : 0;
    const maxKb = items.length ? Math.max(...items.map((x) => x.sizeBytes)) / 1024 : 0;
    const svgs = items.reduce((sum, it) => sum + (it.svgCount || 0), 0);
    grandTotalBytes += totalBytes;
    grandCount += items.length;
    console.log(
      `[generate-pdfs] ${slug}: ${items.length} PDF(s) | avg ${avgKb.toFixed(1)} KB (min ${minKb.toFixed(
        1
      )} / max ${maxKb.toFixed(1)} KB) | total ${(totalBytes / 1024 / 1024).toFixed(2)} MB | inline SVGs: ${svgs}`
    );
  }

  console.log(
    `[generate-pdfs] TOTAL: ${grandCount} PDF(s) (${skippedCount} skipped) | ${(
      grandTotalBytes /
      1024 /
      1024
    ).toFixed(2)} MB`
  );

  if (errors.length > 0) {
    console.error(`[generate-pdfs] FAILED (${errors.length}):`);
    for (const e of errors) {
      console.error(`  - ${e.slug}/${e.fileName}: ${e.message}`);
    }
    throw new Error(`[generate-pdfs] ${errors.length} exam(s) failed.`);
  }
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  const opts = parseCliArgs();
  generateAllExamPdfs(opts).catch((err) => {
    console.error('[generate-pdfs] Fatal error:', err?.message || err);
    process.exitCode = 1;
  });
}
