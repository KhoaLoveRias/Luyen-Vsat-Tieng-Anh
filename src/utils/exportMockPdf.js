import katex from 'katex';
import 'katex/contrib/mhchem';
import { SUBJECT_MAP } from '../config/subjects';
import { parseMathSegments } from './mathParser';
import { formatScore } from './mockExam';
import { cleanPart2Paragraphs, getExplanationVi, getStatementAnswer } from './examStore';
import { countParagraphs, countVietnameseWords } from './essayGrader';

export function getMockPdfFilename(exam) {
  if (exam?.subjectId === 'literature') return 'VSAT_Ngu_Van_De_Thi_Thu.pdf';
  if (exam?.subjectId === 'english') return 'VSAT_Tieng_Anh_De_Thi_Thu.pdf';
  if (exam?.subjectId === 'physics') return 'VSAT_Vat_Ly_De_Thi_Thu.pdf';
  if (exam?.subjectId === 'math') return 'VSAT_Toan_Hoc_De_Thi_Thu.pdf';
  return 'VSAT_De_Thi_Thu.pdf';
}

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;
const MARGIN_TOP_PX = 36;
const MARGIN_BOTTOM_PX = 44; // Reserves space for footer "Trang X / Y"
const PAGE_BOTTOM_PX = A4_HEIGHT_PX - MARGIN_BOTTOM_PX;
const MAX_UNIT_HEIGHT_PX = PAGE_BOTTOM_PX - MARGIN_TOP_PX;

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDurationPdf(seconds) {
  const s = Math.max(0, Math.round(seconds || 0));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins} phút ${String(secs).padStart(2, '0')} giây`;
}

function renderMathHtml(value, { preserveNewlines = false } = {}) {
  const segments = parseMathSegments(value ?? '');
  return segments
    .map((seg) => {
      if (seg.type === 'text') {
        const escaped = escapeHtml(seg.content);
        return preserveNewlines ? escaped.replace(/\n/g, '<br/>') : escaped;
      }
      try {
        const html = katex.renderToString(seg.content, {
          displayMode: seg.type === 'display',
          throwOnError: false,
          strict: 'ignore',
          trust: false,
        });
        return seg.type === 'display' ? `<div style="margin:6px 0;text-align:center;">${html}</div>` : html;
      } catch {
        return escapeHtml(seg.type === 'display' ? `$$${seg.content}$$` : `$${seg.content}$`);
      }
    })
    .join('');
}

function renderMediaHtml(item) {
  if (!item || typeof item !== 'object') return '';
  const parts = [];
  const seen = new Set();
  const imgs = [];
  if (typeof item.image === 'string' && item.image.trim()) {
    seen.add(item.image.trim());
    imgs.push({ url: item.image.trim(), caption: item.imageCaption || '' });
  }
  if (Array.isArray(item.images)) {
    for (const img of item.images) {
      const url = typeof img === 'string' ? img.trim() : String(img?.url || '').trim();
      if (url && !seen.has(url)) {
        seen.add(url);
        imgs.push({ url, caption: typeof img === 'object' ? img?.caption || '' : '' });
      }
    }
  }
  for (const img of imgs) {
    parts.push(
      `<div style="margin:8px 0;text-align:center;background:#fff;border:1px solid #cbd5e1;border-radius:6px;padding:6px;">
        <img src="${escapeHtml(img.url)}" alt="${escapeHtml(img.caption || 'Hình minh họa')}" style="max-width:100%;max-height:240px;height:auto;display:inline-block;" />
        ${img.caption ? `<div style="margin-top:4px;font-size:10px;font-style:italic;color:#475569;">${renderMathHtml(img.caption)}</div>` : ''}
      </div>`
    );
  }
  if (Array.isArray(item.tables)) {
    for (const tbl of item.tables) {
      if (!tbl || !Array.isArray(tbl.headers) || tbl.headers.length === 0) continue;
      const headHtml = tbl.headers
        .map((h) => `<th style="text-align:center;">${renderMathHtml(h)}</th>`)
        .join('');
      const rowsHtml = (Array.isArray(tbl.rows) ? tbl.rows : [])
        .map(
          (row) =>
            `<tr class="avoid-break">${(Array.isArray(row) ? row : [])
              .map((cell) => `<td style="text-align:center;">${renderMathHtml(cell)}</td>`)
              .join('')}</tr>`
        )
        .join('');
      parts.push(
        `<div style="margin:8px 0;">
          ${tbl.title ? `<div style="font-size:11px;font-weight:bold;margin-bottom:4px;color:#1e293b;">${renderMathHtml(tbl.title)}</div>` : ''}
          <table class="vsat-table"><thead><tr>${headHtml}</tr></thead><tbody>${rowsHtml}</tbody></table>
        </div>`
      );
    }
  }
  return parts.join('');
}

function formatParagraphMarkersForPdf(text) {
  const parts = String(text ?? '').split(/(\[(?:I|II|III|IV)\])/g);
  return parts
    .map((seg) => (/^\[(?:I|II|III|IV)\]$/.test(seg) ? `<strong>${seg}</strong>` : renderMathHtml(seg, { preserveNewlines: true })))
    .join('');
}

function formatPart4TextForPdf(text, startNum = 21) {
  return escapeHtml(text).replace(/\{\{(\d+)\}\}/g, (_, numStr) => {
    const qNum = startNum + Number(numStr) - 1;
    return `<span class="cloze-blank">(${qNum}) ___________</span>`;
  });
}

function getStatusLabel(pts, maxPts = 6) {
  const safePts = Number(pts) || 0;
  if (maxPts > 6) {
    if (safePts >= maxPts * 0.8) {
      return { text: `Tốt (+${formatScore(safePts)}/${maxPts}đ)`, cls: 'badge-good' };
    }
    if (safePts >= maxPts * 0.5) {
      return { text: `Khá (+${formatScore(safePts)}/${maxPts}đ)`, cls: 'badge-fair' };
    }
    if (safePts > 0) {
      return { text: `Cần cải thiện (+${formatScore(safePts)}/${maxPts}đ)`, cls: 'badge-fair' };
    }
    return { text: `Chưa đạt (+0/${maxPts}đ)`, cls: 'badge-bad' };
  }
  if (safePts === 6) return { text: 'Đúng (+6/6đ)', cls: 'badge-good' };
  if (safePts > 0) return { text: `Một phần (+${formatScore(safePts)}/6đ)`, cls: 'badge-fair' };
  return { text: 'Sai (+0/6đ)', cls: 'badge-bad' };
}

function renderNotesBoxHtml(notes) {
  const list = Array.isArray(notes)
    ? notes.map((n) => String(n || '').trim()).filter(Boolean)
    : typeof notes === 'string' && notes.trim()
      ? [notes.trim()]
      : [];
  if (list.length === 0) return '';
  return `<div class="notes-box">${list.map((n) => `<div>• ${renderMathHtml(n)}</div>`).join('')}</div>`;
}

function splitPassageParagraphs(text) {
  const clean = String(text || '').trim();
  if (!clean) return [];
  const doubleSplit = clean.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  if (doubleSplit.length > 1) return doubleSplit;
  return clean.split(/\n+/).map((p) => p.trim()).filter(Boolean);
}

function renderPart1BlockHtml(item, qNum, { isVietnamese = false, isLiterature = false } = {}) {
  const statementRows = (item?.statements || [])
    .map(
      (st) => `
      <tr class="avoid-break">
        <td class="st-text">${escapeHtml(st.id)}. ${renderMathHtml(st.text)}</td>
        <td class="tf-col"></td>
        <td class="tf-col"></td>
      </tr>`
    )
    .join('');

  const leftColHead = isLiterature
    ? 'Ngữ liệu đọc hiểu'
    : isVietnamese
      ? 'Nội dung / Dữ kiện'
      : 'Messages/Notices/Advertisement';
  const rightColHead = isVietnamese ? 'Nhận định' : 'Statements';
  const colTrue = isVietnamese ? 'Đ' : 'T';
  const colFalse = isVietnamese ? 'S' : 'F';
  const qLabel = isVietnamese ? `Câu ${qNum}` : `Question ${qNum}`;

  return `
    <div class="part1-wrap avoid-break">
      <table class="vsat-table">
        <colgroup>
          <col style="width: 44%;" />
          <col style="width: 56%;" />
        </colgroup>
        <thead>
          <tr>
            <th>${leftColHead}</th>
            <th>${rightColHead}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="notice-cell">
              <div class="q-label">${qLabel}</div>
              <div class="notice-box">
                <div class="notice-title">${renderMathHtml(item?.title || '')}</div>
                <div class="notice-body">${renderMathHtml(item?.content ?? item?.text ?? '', { preserveNewlines: true })}</div>
                ${renderMediaHtml(item)}
              </div>
              ${renderNotesBoxHtml(item?.notes)}
            </td>
            <td class="statements-cell">
              <table class="inner-tf-table">
                <colgroup>
                  <col style="width: auto;" />
                  <col style="width: 32px;" />
                  <col style="width: 32px;" />
                </colgroup>
                <thead>
                  <tr>
                    <th></th>
                    <th class="tf-col">${colTrue}</th>
                    <th class="tf-col">${colFalse}</th>
                  </tr>
                </thead>
                <tbody>
                  ${statementRows}
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>
    </div>`;
}

export function buildMockExamPdfHtml({ exam, answers, result, elapsedSeconds = 0 }) {
  if (!exam || !result) {
    throw new Error('Thiếu dữ liệu đề thi hoặc kết quả để xuất PDF.');
  }

  const isLiterature = exam.subjectId === 'literature';
  const isVietnamese = exam.subjectId !== 'english';
  const subjectName = SUBJECT_MAP[exam.subjectId]?.name || exam.subjectTitle || exam.id;
  const p4Item = exam.part4Item || { title: 'Part 4', text: '', blanks: [] };
  const isEssayPart4 = p4Item.type === 'essay';
  const isShortAnswerPart4 = p4Item.type === 'short-answer';

  const exportedAt = new Date().toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const pdfMinutes = Math.round((exam.durationSeconds || 3600) / 60);
  const part1Items = exam.part1Items || [];
  const hasClusters = Array.isArray(exam.part2Clusters) && exam.part2Clusters.length > 0;
  const part2List = hasClusters
    ? exam.part2Clusters
    : exam.part2Item
      ? [exam.part2Item]
      : [];
  const part3Items = exam.part3Items || [];

  const p2TotalQCount = part2List.reduce(
    (sum, c) => sum + (c?.tfGroups?.length || 0) + (c?.mcq?.length || 0),
    0
  );
  const p4TotalQCount = isEssayPart4 ? 1 : (p4Item.blanks || []).length;
  const pdfQuestions =
    exam.totalQuestions || part1Items.length + p2TotalQCount + part3Items.length + p4TotalQCount;

  const brandLabel = isLiterature
    ? 'V-SAT Ngữ văn Practice • Đề Thi Tổng Hợp Chuẩn Ma Trận'
    : exam.subjectId === 'english'
      ? 'V-SAT English Practice • Đề Thi Tổng Hợp Chuẩn Ma Trận'
      : `V-SAT ${subjectName} Practice • Đề Thi Tổng Hợp Chuẩn Ma Trận`;
  const docTitle = isLiterature
    ? 'Đề Thi Thử Kỳ Thi V-SAT — Môn Ngữ văn'
    : exam.subjectId === 'english'
      ? 'Đề Thi Thử Kỳ Thi V-SAT — Môn Tiếng Anh'
      : `Đề Thi Thử Kỳ Thi V-SAT — Môn ${subjectName}`;

  // 1. PART 1 UNITS
  const p1Range = part1Items.length > 0 ? `1–${part1Items.length}` : '1';
  const firstPart1Item = part1Items[0];
  const firstPart1QNum = firstPart1Item?.number ?? 1;
  const part1FirstUnit = `
    <div class="pdf-unit avoid-break">
      <div class="pdf-header">
        <div class="pdf-header-brand">${escapeHtml(brandLabel)}</div>
        <h1 class="pdf-header-title">${escapeHtml(docTitle)}</h1>
        <p class="pdf-header-sub">Thời gian làm bài: ${pdfMinutes} phút – ${pdfQuestions} câu – 150 điểm</p>
        <div class="pdf-meta-strip">
          <span><strong>Mã đề:</strong> ${escapeHtml(exam.id)}</span>
          <span><strong>Ngày xuất:</strong> ${escapeHtml(exportedAt)}</span>
          <span><strong>Thời gian làm:</strong> ${escapeHtml(formatDurationPdf(elapsedSeconds))}</span>
          <span><strong>Điểm đạt được:</strong> ${formatScore(result.totalScore)} / 150 (${result.overallPct}%)</span>
        </div>
      </div>

      <div class="section-heading">${isVietnamese ? `PHẦN 1 – Câu ${p1Range}` : `PART 1 – Questions ${p1Range}`}</div>
      <p class="section-instruction">
        ${
          isVietnamese
            ? 'Đọc các ngữ liệu / dữ kiện sau và xác định mỗi nhận định là Đúng (Đ) hay Sai (S).'
            : 'Read the notices/messages/advertisements and decide if the statements that follow each question are TRUE or FALSE. Write X in the corresponding column (T or F) to the right of each statement.'
        }
      </p>
      ${firstPart1Item ? renderPart1BlockHtml(firstPart1Item, firstPart1QNum, { isVietnamese, isLiterature }) : ''}
    </div>`;

  const part1RestUnits = part1Items
    .slice(1)
    .map((item, idx) => {
      const qNum = item?.number ?? idx + 2;
      return `<div class="pdf-unit avoid-break">${renderPart1BlockHtml(item, qNum, { isVietnamese, isLiterature })}</div>`;
    })
    .join('');

  // 2. PART 2 UNITS (supports both multi-cluster and single passage)
  const p2QNums = [];
  part2List.forEach((c) => {
    (c?.tfGroups || []).forEach((g) => {
      if (Number.isFinite(Number(g?.number))) p2QNums.push(Number(g.number));
    });
    (c?.mcq || []).forEach((q) => {
      if (Number.isFinite(Number(q?.number))) p2QNums.push(Number(q.number));
    });
  });
  const p2Start = p2QNums.length > 0 ? Math.min(...p2QNums) : part1Items.length + 1;
  const p2End = p2QNums.length > 0 ? Math.max(...p2QNums) : p2Start + Math.max(0, p2TotalQCount - 1);
  const p2Range = `${p2Start}–${p2End}`;

  const part2Units = part2List
    .map((cluster, cIdx) => {
      const paragraphs = cleanPart2Paragraphs(cluster?.paragraphs, cluster?.content);
      const firstParagraphHtml = paragraphs[0]
        ? `<p class="passage-p avoid-break">${formatParagraphMarkersForPdf(paragraphs[0])}</p>`
        : '';
      const clusterLabel =
        hasClusters && part2List.length > 1
          ? `Ngữ liệu ${cIdx + 1}: ${cluster?.title || `Cụm ${cIdx + 1}`}`
          : cluster?.title || `Part 2`;
      const introHtml = cluster?.intro
        ? `<p class="section-instruction">${escapeHtml(cluster.intro)}</p>`
        : '';

      const introUnit = `
        <div class="pdf-unit avoid-break">
          ${
            cIdx === 0
              ? `<div class="section-heading">${isVietnamese ? `PHẦN 2 – Câu ${p2Range}` : `PART 2 – Questions ${p2Range}`}</div>
                 <p class="section-instruction">${
                   isVietnamese
                     ? `Đọc các ngữ liệu và trả lời các câu hỏi ${p2Range}.`
                     : `Read the passage and answer questions ${p2Range}.`
                 }</p>`
              : ''
          }
          <div class="passage-title">${renderMathHtml(clusterLabel)}</div>
          ${introHtml}
          ${firstParagraphHtml}
          ${paragraphs.length <= 1 ? renderMediaHtml(cluster) : ''}
          ${paragraphs.length <= 1 ? renderNotesBoxHtml(cluster?.notes) : ''}
        </div>`;

      const remainingParagraphUnits = paragraphs
        .slice(1)
        .map(
          (para, pIdx) => `
          <div class="pdf-unit avoid-break">
            <p class="passage-p avoid-break">${formatParagraphMarkersForPdf(para)}</p>
            ${pIdx === paragraphs.length - 2 ? renderMediaHtml(cluster) : ''}
            ${pIdx === paragraphs.length - 2 ? renderNotesBoxHtml(cluster?.notes) : ''}
          </div>`
        )
        .join('');

      const tfUnits = (cluster?.tfGroups || [])
        .map((grp, grpIdx) => {
          const rows = (grp?.statements || [])
            .map(
              (st) => `
              <tr class="avoid-break">
                <td>${escapeHtml(st.id)}. ${escapeHtml(st.text)}</td>
                <td class="tf-col"></td>
                <td class="tf-col"></td>
              </tr>`
            )
            .join('');

          const lead =
            grpIdx === 0
              ? `<p class="sub-prompt"><strong>${
                  isLiterature
                    ? 'Xác định các nhận định sau là Đúng (Đ) hay Sai (S).'
                    : 'For questions 8 and 9, decide if the statements are TRUE or FALSE.'
                }</strong></p>`
              : '';

          return `
          <div class="pdf-unit avoid-break">
            ${lead}
            <p class="sub-prompt"><strong>${isLiterature ? `Câu ${grp.number}` : `Question ${grp.number}`}</strong>${grp.paragraph ? ` (Đoạn ${escapeHtml(grp.paragraph)})` : ''}</p>
            <table class="vsat-table">
              <colgroup>
                <col style="width: auto;" />
                <col style="width: 34px;" />
                <col style="width: 34px;" />
              </colgroup>
              <thead>
                <tr>
                  <th>${isLiterature ? 'Nhận định' : 'Statements'}</th>
                  <th class="tf-col">${isLiterature ? 'Đ' : 'T'}</th>
                  <th class="tf-col">${isLiterature ? 'S' : 'F'}</th>
                </tr>
              </thead>
              <tbody>
                ${rows}
              </tbody>
            </table>
          </div>`;
        })
        .join('');

      const clusterMcqs = cluster?.mcq || [];
      const mcqStart = clusterMcqs[0]?.number ?? p2Start;
      const mcqEnd = clusterMcqs[clusterMcqs.length - 1]?.number ?? p2End;
      const mcqUnits = clusterMcqs
        .map((q, qIdx) => {
          const lead =
            qIdx === 0
              ? `<p class="sub-prompt"><strong>${
                  isVietnamese
                    ? `Chọn đáp án đúng nhất A, B, C hoặc D cho các câu ${mcqStart}–${mcqEnd}:`
                    : `For questions ${mcqStart}–${mcqEnd}, choose the correct answer A, B, C, or D.`
                }</strong></p>`
              : '';
          return `
          <div class="pdf-unit avoid-break">
            ${lead}
            <div class="question-block avoid-break">
              <p class="mcq-q avoid-break"><strong>${isVietnamese ? `Câu ${q.number}.` : `Question ${q.number}.`}</strong> ${renderMathHtml(q.question, { preserveNewlines: true })}</p>
              ${renderMediaHtml(q)}
              <div class="mcq-opts">
                <div class="mcq-opt avoid-break"><strong>A.</strong> ${renderMathHtml(q.options?.A)}</div>
                <div class="mcq-opt avoid-break"><strong>B.</strong> ${renderMathHtml(q.options?.B)}</div>
                <div class="mcq-opt avoid-break"><strong>C.</strong> ${renderMathHtml(q.options?.C)}</div>
                <div class="mcq-opt avoid-break"><strong>D.</strong> ${renderMathHtml(q.options?.D)}</div>
              </div>
            </div>
          </div>`;
        })
        .join('');

      return introUnit + remainingParagraphUnits + tfUnits + mcqUnits;
    })
    .join('');

  // 3. PART 3 MATCHING UNITS (with passage support)
  const p3Base = part1Items.length + p2TotalQCount + 1;
  const p3Start = part3Items[0]?.number ?? p3Base;
  const p3End = part3Items[part3Items.length - 1]?.number ?? p3Start + Math.max(0, part3Items.length - 1);
  const p3Range = `${p3Start}–${p3End}`;
  const optionKeys = ['A', 'B', 'C', 'D', 'E', 'F'];

  const part3Units = part3Items
    .map((item, idx) => {
      const qNum = item?.number ?? p3Start + idx;
      const isSocial = item?.category === 'social';
      const leftHead = isVietnamese
        ? 'Cột I (1–4)'
        : isSocial
          ? 'Sentence (1–4)'
          : 'Sentence beginnings';
      const rightHead = isVietnamese
        ? 'Cột II (A–F)'
        : isSocial
          ? 'Response (A–F)'
          : 'Sentence endings (A–F)';

      const heading =
        idx === 0
          ? `<div class="section-heading">${isVietnamese ? `PHẦN 3 – Câu ${p3Range}` : `PART 3 – Questions ${p3Range}`}</div>`
          : '';

      const rawPassage = item?.content ?? item?.passage ?? '';
      const passageParas = splitPassageParagraphs(rawPassage);
      const passageUnits =
        item?.passageTitle || passageParas.length > 0
          ? (() => {
              const firstParaHtml = passageParas[0]
                ? `<p class="passage-p avoid-break">${escapeHtml(passageParas[0])}</p>`
                : '';
              const firstUnit = `
                <div class="pdf-unit avoid-break">
                  ${heading}
                  <div class="p3-passage-box avoid-break">
                    <div class="passage-title">${escapeHtml(item?.passageTitle || `Ngữ liệu Câu ${qNum}`)}</div>
                    ${item?.intro ? `<p class="section-instruction">${escapeHtml(item.intro)}</p>` : ''}
                    ${firstParaHtml}
                    ${passageParas.length <= 1 ? renderNotesBoxHtml(item?.notes) : ''}
                  </div>
                </div>`;
              const restUnits = passageParas
                .slice(1)
                .map(
                  (para, pIdx) => `
                  <div class="pdf-unit avoid-break">
                    <div class="p3-passage-box avoid-break">
                      <p class="passage-p avoid-break">${escapeHtml(para)}</p>
                      ${pIdx === passageParas.length - 2 ? renderNotesBoxHtml(item?.notes) : ''}
                    </div>
                  </div>`
                )
                .join('');
              return firstUnit + restUnits;
            })()
          : '';

      const prompts = item?.prompts || [];
      const rows = optionKeys
        .map((letter, rowIdx) => {
          const prompt = prompts[rowIdx];
          const leftText = prompt ? `${escapeHtml(prompt.id)}. ${renderMathHtml(prompt.text)}` : '';
          const rightText = `<strong>${letter}.</strong> ${renderMathHtml(item?.options?.[letter] || '')}`;
          return `
          <tr class="avoid-break">
            <td>${leftText}</td>
            <td>${rightText}</td>
          </tr>`;
        })
        .join('');

      const tableUnit = `
      <div class="pdf-unit avoid-break">
        ${!passageUnits ? heading : ''}
        <div class="part3-wrap avoid-break">
          <p class="part3-q"><strong>${isVietnamese ? `Câu ${qNum}.` : `Question ${qNum}.`}</strong> ${renderMathHtml(item?.instruction || '')}</p>
          ${!passageUnits ? renderMediaHtml(item) : ''}
          <table class="vsat-table">
            <colgroup>
              <col style="width: 48%;" />
              <col style="width: 52%;" />
            </colgroup>
            <thead>
              <tr>
                <th>${leftHead}</th>
                <th>${rightHead}</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
            </tbody>
          </table>
        </div>
      </div>`;

      return passageUnits + tableUnit;
    })
    .join('');

  // 4. PART 4 UNIT (Essay 30pt OR Open Cloze)
  const p4StartNum = p4Item?.number ?? part1Items.length + p2TotalQCount + part3Items.length + 1;
  const essayText = isEssayPart4 ? String(answers?.part4?.text || '').trim() : '';
  const essayWordCount = isEssayPart4 ? countVietnameseWords(essayText) : 0;
  const essayParagraphCount = isEssayPart4 ? countParagraphs(essayText) : 0;
  const p4Grade = isEssayPart4 ? result.part4Grade || null : null;

  let part4Unit = '';
  if (isEssayPart4) {
    const leadQuoteHtml = p4Item.leadInQuote
      ? `<div class="lead-quote-box">“${escapeHtml(p4Item.leadInQuote)}”</div>`
      : '';
    const promptBodyHtml = escapeHtml(p4Item.prompt || p4Item.text || '').replace(/\n/g, '<br/>');
    const essayParas = splitPassageParagraphs(essayText);

    const promptUnit = `
      <div class="pdf-unit avoid-break">
        <div class="part4-wrap avoid-break">
          <div class="section-heading">PHẦN 4 – Câu ${p4StartNum} (Tự luận — 30 điểm)</div>
          <p class="section-instruction">Viết đoạn văn nghị luận (khoảng ${p4Item.maxWords || 200} chữ) theo yêu cầu đề bài.</p>
          <div class="cloze-box avoid-break">
            <div class="cloze-title">${escapeHtml(p4Item.title || `Câu ${p4StartNum}`)}</div>
            ${leadQuoteHtml}
            <p class="passage-p avoid-break">${promptBodyHtml}</p>
            ${renderNotesBoxHtml(p4Item.notes)}
          </div>
        </div>
      </div>`;

    const firstEssayPara = essayParas[0]
      ? `<p class="passage-p avoid-break">${escapeHtml(essayParas[0])}</p>`
      : '<p class="passage-p avoid-break" style="color:#64748b;font-style:italic;">(Thí sinh bỏ trống bài tự luận)</p>';

    const studentEssayHeadUnit = `
      <div class="pdf-unit avoid-break">
        <div class="essay-box avoid-break">
          <div class="essay-header-row">
            <span class="cloze-title" style="margin-bottom:0;">Bài làm của thí sinh</span>
            <span class="essay-meta-pill">${essayWordCount} chữ • ${essayParagraphCount} đoạn</span>
          </div>
          ${firstEssayPara}
        </div>
      </div>`;

    const studentEssayRestUnits = essayParas
      .slice(1)
      .map(
        (para) => `
        <div class="pdf-unit avoid-break">
          <div class="essay-box avoid-break">
            <p class="passage-p avoid-break">${escapeHtml(para)}</p>
          </div>
        </div>`
      )
      .join('');

    part4Unit = promptUnit + studentEssayHeadUnit + studentEssayRestUnits;
  } else if (isShortAnswerPart4) {
    const p4Blanks = p4Item.blanks || [];
    const p4EndNum = p4StartNum + Math.max(0, p4Blanks.length - 1);
    const p4Range = p4Blanks.length > 1 ? `${p4StartNum}–${p4EndNum}` : `${p4StartNum}`;
    part4Unit = p4Blanks
      .map((b, idx) => {
        const qNum = b.number ?? p4StartNum + idx;
        const unitHtml = b.unit ? ` (${renderMathHtml(b.unit)})` : '';
        const heading =
          idx === 0
            ? `<div class="section-heading">PHẦN 4 – Câu ${p4Range} (Trả lời ngắn)</div>
               <p class="section-instruction">Tính toán và ghi kết quả số chính xác vào chỗ trống.</p>`
            : '';
        return `
          <div class="pdf-unit avoid-break">
            ${heading}
            <div class="question-block avoid-break">
              <p class="mcq-q avoid-break"><strong>Câu ${qNum}.</strong> ${renderMathHtml(b.prompt || '', { preserveNewlines: true })}</p>
              ${renderMediaHtml(b)}
              ${renderNotesBoxHtml(b.notes)}
              <p class="passage-p" style="margin-top:6px;"><strong>Trả lời:</strong> _______________________${unitHtml}</p>
            </div>
          </div>`;
      })
      .join('');
  } else {
    const p4Blanks = p4Item.blanks || [];
    const p4EndNum = p4StartNum + Math.max(0, p4Blanks.length - 1);
    const p4Range = p4Blanks.length > 1 ? `${p4StartNum}–${p4EndNum}` : `${p4StartNum}`;
    part4Unit = `
      <div class="pdf-unit avoid-break">
        <div class="part4-wrap avoid-break">
          <div class="section-heading">PART 4 – Questions ${p4Range}</div>
          <p class="section-instruction">Read the text and fill in the missing answer.</p>
          <div class="cloze-box avoid-break">
            <div class="cloze-title">${escapeHtml(p4Item.title)}</div>
            <p class="passage-p avoid-break">${formatPart4TextForPdf(p4Item.text || p4Item.prompt || '', p4StartNum)}</p>
          </div>
        </div>
      </div>`;
  }

  // 5. ANSWER KEY DATA
  const answerRows = [];

  part1Items.forEach((item, idx) => {
    const qNum = item?.number ?? idx + 1;
    const uAns = answers?.part1?.[idx] || {};
    const statements = item?.statements || [];
    const stdKey = statements.map((st) => `${st.id}:${getStatementAnswer(st)}`).join('  ');
    const userKey = statements.map((st) => `${st.id}:${uAns[st.id] || '–'}`).join('  ');
    const pts = result.questionScores?.[qNum] ?? 0;
    answerRows.push({
      qNum,
      part: `Part 1 (${item?.code || 'tf'})`,
      stdKey,
      userKey,
      status: getStatusLabel(pts, 6),
    });
  });

  part2List.forEach((cluster, cIdx) => {
    const cAns = hasClusters
      ? answers?.part2Clusters?.[cIdx] || { tf: {}, mcq: {} }
      : answers?.part2 || { tf: {}, mcq: {} };

    (cluster?.tfGroups || []).forEach((grp) => {
      const uAns = cAns?.tf?.[grp.id] || {};
      const statements = grp?.statements || [];
      const stdKey = statements.map((st) => `${st.id}:${getStatementAnswer(st)}`).join('  ');
      const userKey = statements.map((st) => `${st.id}:${uAns[st.id] || '–'}`).join('  ');
      const pts = result.questionScores?.[grp.number] ?? 0;
      answerRows.push({
        qNum: grp.number,
        part: `Part 2 (${cluster?.code || 'rd'})`,
        stdKey,
        userKey,
        status: getStatusLabel(pts, 6),
      });
    });

    (cluster?.mcq || []).forEach((q) => {
      const chosen = cAns?.mcq?.[q.id] || '(Bỏ trống)';
      const pts = result.questionScores?.[q.number] ?? 0;
      answerRows.push({
        qNum: q.number,
        part: `Part 2 (${cluster?.code || 'rd'})`,
        stdKey: q.correctAnswer ?? q.answer ?? '',
        userKey: chosen,
        status: getStatusLabel(pts, 6),
      });
    });
  });

  part3Items.forEach((item, idx) => {
    const qNum = item?.number ?? p3Start + idx;
    const uAns = answers?.part3?.[idx] || {};
    const prompts = item?.prompts || [];
    const stdKey = prompts.map((p) => `${p.id}→${p.correctAnswer ?? p.answer ?? ''}`).join('  ');
    const userKey = prompts.map((p) => `${p.id}→${uAns[p.id] || '–'}`).join('  ');
    const pts = result.questionScores?.[qNum] ?? 0;
    answerRows.push({
      qNum,
      part: `Part 3 (${item?.code || 'af'})`,
      stdKey,
      userKey,
      status: getStatusLabel(pts, 6),
    });
  });

  if (isEssayPart4) {
    const pts = result.questionScores?.[p4StartNum] ?? result.part4Score ?? 0;
    answerRows.push({
      qNum: p4StartNum,
      part: `Part 4 (${p4Item.code || 'vwrt'})`,
      stdKey: `Nghị luận 1 đoạn (≤ ${p4Item.maxWords || 200} chữ)`,
      userKey: essayText ? `${essayWordCount} chữ • ${essayParagraphCount} đoạn` : '(Bỏ trống)',
      status: getStatusLabel(pts, 30),
    });
  } else {
    (p4Item.blanks || []).forEach((b, idx) => {
      const qNum = b.number ?? p4StartNum + idx;
      const rawUser = String(answers?.part4?.[b.id] ?? '').trim();
      const pts = result.questionScores?.[qNum] ?? 0;
      const stdBase =
        b.correctAnswer !== undefined && b.correctAnswer !== null
          ? String(b.correctAnswer)
          : b.answer ?? '';
      const stdWithUnit = b.unit ? `${stdBase} ${b.unit}` : stdBase;
      answerRows.push({
        qNum,
        part: `Part 4 (${p4Item.code || (isShortAnswerPart4 ? 'sa' : 'wrt')})`,
        stdKey: stdWithUnit,
        userKey: rawUser || '(Bỏ trống)',
        status: getStatusLabel(pts, 6),
      });
    });
  }

  const answerColgroup = `
    <colgroup>
      <col style="width: 42px;" />
      <col style="width: 104px;" />
      <col style="width: 168px;" />
      <col style="width: 164px;" />
      <col style="width: 228px;" />
    </colgroup>`;

  const renderAnswerRowHtml = (r) => `
    <tr class="avoid-break">
      <td style="text-align: center; font-weight: bold;">${escapeHtml(r.qNum)}</td>
      <td>${escapeHtml(r.part)}</td>
      <td style="font-weight: bold; color: #065f46;">${escapeHtml(r.stdKey)}</td>
      <td>${escapeHtml(r.userKey)}</td>
      <td><span class="${r.status.cls}">${escapeHtml(r.status.text)}</span></td>
    </tr>`;

  const partSummaryRowsHtml = (result.partBreakdown || [])
    .map(
      (part) => `
      <tr class="avoid-break">
        <td>${escapeHtml(part.title)}</td>
        <td style="text-align: center; font-weight: bold;">${formatScore(part.score)} / ${part.maxScore}</td>
        <td style="text-align: center;">${part.pct}% (${escapeHtml(part.label)})</td>
      </tr>`
    )
    .join('');

  const answerSummaryUnit = `
    <div class="pdf-unit avoid-break" data-page-break="true">
      <div class="answer-banner">
        <h2>Đáp Án Chuẩn &amp; Giải Thích Chi Tiết (${pdfQuestions} Câu)</h2>
      </div>
      <table class="answer-table">
        <colgroup>
          <col style="width: 476px;" />
          <col style="width: 110px;" />
          <col style="width: 120px;" />
        </colgroup>
        <thead>
          <tr>
            <th>Phần thi</th>
            <th style="text-align: center;">Điểm số</th>
            <th style="text-align: center;">Đánh giá</th>
          </tr>
        </thead>
        <tbody>
          ${partSummaryRowsHtml}
          <tr class="avoid-break">
            <td style="font-weight: bold; background-color: #ecfdf5;">TỔNG ĐIỂM THÔ V-SAT</td>
            <td style="text-align: center; font-weight: bold; background-color: #ecfdf5;">${formatScore(result.totalScore)} / 150</td>
            <td style="text-align: center; font-weight: bold; background-color: #ecfdf5;">${result.overallPct}%</td>
          </tr>
        </tbody>
      </table>
      <table class="answer-table answer-table-head">
        ${answerColgroup}
        <thead>
          <tr>
            <th style="text-align: center;">Câu</th>
            <th>Phần (Mã)</th>
            <th>Đáp án chuẩn</th>
            <th>Bài làm của bạn</th>
            <th>Kết quả</th>
          </tr>
        </thead>
        <tbody>
          ${answerRows[0] ? renderAnswerRowHtml(answerRows[0]) : ''}
        </tbody>
      </table>
    </div>`;

  // Render rows 2..N individually so no table row is ever cut at a page break
  const answerRowUnits = answerRows
    .slice(1)
    .map(
      (r) => `
      <div class="pdf-unit avoid-break answer-row-unit">
        <table class="answer-table answer-row-table">
          ${answerColgroup}
          <tbody>
            ${renderAnswerRowHtml(r)}
          </tbody>
        </table>
      </div>`
    )
    .join('');

  // 6. FINE-GRAINED VIETNAMESE EXPLANATION UNITS
  const p1ExpUnits = part1Items
    .map((item, idx) => {
      const qNum = item?.number ?? idx + 1;
      const groupHeading =
        idx === 0
          ? `<div class="exp-group-heading">Giải thích chi tiết — Part 1 (Câu ${p1Range})</div>`
          : '';
      return (item?.statements || [])
        .map((st, stIdx) => {
          const itemTitle =
            stIdx === 0
              ? `<div class="exp-title">Câu ${qNum} — ${escapeHtml(item?.title || '')} (${escapeHtml(item?.code || '')})</div>`
              : '';
          return `
            <div class="pdf-unit avoid-break">
              ${stIdx === 0 ? groupHeading : ''}
              <div class="exp-item avoid-break">
                ${itemTitle}
                <p class="exp-p avoid-break"><strong>Ý ${escapeHtml(st.id)} (${getStatementAnswer(st) === 'T' ? (isVietnamese ? 'ĐÚNG' : 'TRUE') : (isVietnamese ? 'SAI' : 'FALSE')}):</strong> ${renderMathHtml(getExplanationVi(st))}</p>
              </div>
            </div>`;
        })
        .join('');
    })
    .join('');

  let p2ExpHeadingRendered = false;
  const takeP2ExpHeading = () => {
    if (p2ExpHeadingRendered) return '';
    p2ExpHeadingRendered = true;
    return `<div class="exp-group-heading">Giải thích chi tiết — Part 2 (Câu ${p2Range})</div>`;
  };

  const p2ExpUnits = part2List
    .map((cluster, cIdx) => {
      const tfUnits = (cluster?.tfGroups || [])
        .map((grp) =>
          (grp?.statements || [])
            .map((st, stIdx) => {
              const heading = takeP2ExpHeading();
              const itemTitle =
                stIdx === 0
                  ? `<div class="exp-title">Câu ${grp.number}${grp.paragraph ? ` (Đoạn ${escapeHtml(grp.paragraph)})` : ''}</div>`
                  : '';
              return `
                <div class="pdf-unit avoid-break">
                  ${heading}
                  <div class="exp-item avoid-break">
                    ${itemTitle}
                    <p class="exp-p avoid-break"><strong>Ý ${escapeHtml(st.id)} (${getStatementAnswer(st) === 'T' ? (isVietnamese ? 'ĐÚNG' : 'TRUE') : (isVietnamese ? 'SAI' : 'FALSE')}):</strong> ${renderMathHtml(getExplanationVi(st))}</p>
                  </div>
                </div>`;
            })
            .join('')
        )
        .join('');

      const mcqUnits = (cluster?.mcq || [])
        .map((q) => {
          const heading = takeP2ExpHeading();
          const clusterTag =
            hasClusters && part2List.length > 1
              ? ` (${escapeHtml(cluster?.code || `Cụm ${cIdx + 1}`)})`
              : '';
          return `
            <div class="pdf-unit avoid-break">
              ${heading}
              <div class="exp-item avoid-break">
                <div class="exp-title">Câu ${q.number}${clusterTag} — Đáp án ${escapeHtml(q.correctAnswer ?? q.answer ?? '')}</div>
                <p class="exp-p avoid-break">${renderMathHtml(getExplanationVi(q))}</p>
              </div>
            </div>`;
        })
        .join('');

      return tfUnits + mcqUnits;
    })
    .join('');

  const p3ExpUnits = part3Items
    .map((item, idx) => {
      const qNum = item?.number ?? p3Start + idx;
      const groupHeading =
        idx === 0
          ? `<div class="exp-group-heading">Giải thích chi tiết — Part 3 (Câu ${p3Range})</div>`
          : '';

      const promptUnits = (item?.prompts || [])
        .map((p, pIdx) => {
          const itemTitle =
            pIdx === 0
              ? `<div class="exp-title">Câu ${qNum} (${escapeHtml(item?.code || '')})</div>`
              : '';
          return `
            <div class="pdf-unit avoid-break">
              ${pIdx === 0 ? groupHeading : ''}
              <div class="exp-item avoid-break">
                ${itemTitle}
                <p class="exp-p avoid-break"><strong>${escapeHtml(p.id)} → ${escapeHtml(p.correctAnswer ?? p.answer ?? '')}:</strong> ${renderMathHtml(getExplanationVi(p))}</p>
              </div>
            </div>`;
        })
        .join('');

      const distractorUnit = item?.distractors
        ? `
          <div class="pdf-unit avoid-break">
            <div class="exp-item exp-distractor avoid-break">
              <p class="exp-p avoid-break"><strong>Phương án nhiễu (Câu ${qNum}):</strong> ${escapeHtml(item.distractors)}</p>
            </div>
          </div>`
        : '';

      return promptUnits + distractorUnit;
    })
    .join('');

  let p4ExpUnits = '';
  if (isEssayPart4) {
    const p4Pts = result.questionScores?.[p4StartNum] ?? result.part4Score ?? 0;
    const criteria = Array.isArray(p4Grade?.criteria) ? p4Grade.criteria : [];
    const penalties = Array.isArray(p4Grade?.penaltiesApplied) ? p4Grade.penaltiesApplied : [];
    const strengths = Array.isArray(p4Grade?.strengths) ? p4Grade.strengths : [];
    const improvements = Array.isArray(p4Grade?.improvements) ? p4Grade.improvements : [];
    const overallComment = p4Grade?.overallComment || p4Grade?.comment || '';

    const headUnit = `
      <div class="pdf-unit avoid-break">
        <div class="exp-group-heading">Đánh giá &amp; Chấm điểm chi tiết — Part 4 (Câu ${p4StartNum} — ${formatScore(p4Pts)}/30đ)</div>
        ${
          overallComment
            ? `<div class="exp-item avoid-break">
                 <div class="exp-title">Nhận xét tổng quan</div>
                 <p class="exp-p avoid-break">${escapeHtml(overallComment)}</p>
               </div>`
            : ''
        }
      </div>`;

    const criteriaUnits = criteria
      .map(
        (c) => `
        <div class="pdf-unit avoid-break">
          <div class="scorecard-item avoid-break">
            <div class="scorecard-head">
              <span>${escapeHtml(c.name || c.label || c.key || 'Tiêu chí')}</span>
              <span>${formatScore(c.score)} / ${formatScore(c.maxPoints ?? c.maxScore ?? 0)}đ</span>
            </div>
            ${c.comment ? `<p class="exp-p avoid-break">${escapeHtml(c.comment)}</p>` : ''}
          </div>
        </div>`
      )
      .join('');

    const penaltyUnit =
      penalties.length > 0
        ? `
        <div class="pdf-unit avoid-break">
          <div class="penalty-box avoid-break">
            <div class="exp-title" style="color:#9f1239;">Lỗi trừ điểm đã áp dụng</div>
            ${penalties.map((p) => `<p class="exp-p avoid-break">• ${escapeHtml(p)}</p>`).join('')}
          </div>
        </div>`
        : '';

    const feedbackUnit =
      strengths.length > 0 || improvements.length > 0
        ? `
        <div class="pdf-unit avoid-break">
          <div class="exp-item avoid-break">
            ${
              strengths.length > 0
                ? `<div class="exp-title" style="color:#065f46;">Điểm mạnh</div>
                   ${strengths.map((s) => `<p class="exp-p avoid-break">• ${escapeHtml(s)}</p>`).join('')}`
                : ''
            }
            ${
              improvements.length > 0
                ? `<div class="exp-title" style="color:#92400e; margin-top:4px;">Gợi ý cải thiện</div>
                   ${improvements.map((im) => `<p class="exp-p avoid-break">• ${escapeHtml(im)}</p>`).join('')}`
                : ''
            }
          </div>
        </div>`
        : '';

    const sampleOutline = Array.isArray(p4Item.rubric?.sampleOutlineVi)
      ? p4Item.rubric.sampleOutlineVi
      : [];
    const outlineUnit =
      p4Item.explanationVi || sampleOutline.length > 0
        ? `
        <div class="pdf-unit avoid-break">
          <div class="exp-item exp-distractor avoid-break">
            <div class="exp-title">Định hướng &amp; Dàn ý tham khảo (Câu ${p4StartNum})</div>
            ${p4Item.explanationVi ? `<p class="exp-p avoid-break">${escapeHtml(p4Item.explanationVi)}</p>` : ''}
            ${sampleOutline.map((line) => `<p class="exp-p avoid-break">• ${escapeHtml(line)}</p>`).join('')}
          </div>
        </div>`
        : '';

    p4ExpUnits = headUnit + criteriaUnits + penaltyUnit + feedbackUnit + outlineUnit;
  } else {
    const p4Blanks = p4Item.blanks || [];
    const p4EndNum = p4StartNum + Math.max(0, p4Blanks.length - 1);
    const p4Range = p4Blanks.length > 1 ? `${p4StartNum}–${p4EndNum}` : `${p4StartNum}`;
    p4ExpUnits = p4Blanks
      .map((b, idx) => {
        const qNum = b.number ?? p4StartNum + idx;
        const heading =
          idx === 0
            ? `<div class="exp-group-heading">Giải thích chi tiết — Part 4 (Câu ${p4Range})</div>`
            : '';
      return `
          <div class="pdf-unit avoid-break">
            ${heading}
            <div class="exp-item avoid-break">
              <div class="exp-title">Câu ${qNum} — Đáp án: ${escapeHtml(b.correctAnswer ?? b.answer ?? '')}${b.unit ? ` ${renderMathHtml(b.unit)}` : ''}${b.focus ? ` (${escapeHtml(b.focus)})` : isShortAnswerPart4 ? ' (Trả lời ngắn)' : ' (Open Cloze)'}</div>
              <p class="exp-p avoid-break">${renderMathHtml(getExplanationVi(b))}</p>
            </div>
          </div>`;
      })
      .join('');
  }

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=794, initial-scale=1.0" />
  <style data-pdf-style="true">
    *,
    *::before,
    *::after {
      box-sizing: border-box;
    }
    html,
    body {
      margin: 0;
      padding: 0;
      width: 794px;
      min-width: 794px;
      max-width: 794px;
      background-color: #ffffff;
      color: #0f172a;
      font-family: "Times New Roman", "Liberation Serif", Georgia, serif;
      -webkit-text-size-adjust: 100%;
    }
    p,
    div,
    span,
    li,
    td,
    th {
      overflow-wrap: break-word;
      word-wrap: break-word;
      max-width: 100%;
    }
    table {
      width: 100%;
      max-width: 100%;
      table-layout: fixed;
      border-collapse: collapse;
    }
    .avoid-break {
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .pdf-root {
      width: 794px;
      max-width: 794px;
      margin: 0;
      padding: 0;
      background-color: #ffffff;
      color: #0f172a;
      font-family: "Times New Roman", "Liberation Serif", Georgia, serif;
      font-size: 11.2pt;
      line-height: 1.42;
    }
    .pdf-unit {
      width: 794px;
      max-width: 794px;
      padding: 0 44px 5px 44px;
      margin: 0;
      background-color: #ffffff;
    }
    .pdf-unit.answer-row-unit {
      padding-bottom: 0;
    }
    .pdf-header {
      border-bottom: 2px solid #1e3a8a;
      padding-bottom: 8px;
      margin-bottom: 10px;
      text-align: center;
    }
    .pdf-header-brand {
      font-family: Arial, Helvetica, sans-serif;
      font-size: 9pt;
      font-weight: bold;
      color: #1d4ed8;
      letter-spacing: 0.6px;
      text-transform: uppercase;
      margin-bottom: 3px;
    }
    .pdf-header-title {
      font-size: 15pt;
      font-weight: bold;
      color: #0f172a;
      margin: 0;
      text-transform: uppercase;
    }
    .pdf-header-sub {
      font-family: Arial, Helvetica, sans-serif;
      font-size: 9.5pt;
      color: #334155;
      margin: 4px 0 0 0;
    }
    .pdf-meta-strip {
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 8px;
      padding: 6px 10px;
      background-color: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 9pt;
      color: #1e293b;
      text-align: left;
    }
    .section-heading {
      font-size: 12pt;
      font-weight: bold;
      color: #0f172a;
      margin: 8px 0 4px 0;
      text-transform: uppercase;
      border-left: 3.5px solid #1d4ed8;
      padding-left: 8px;
    }
    .section-instruction {
      font-weight: bold;
      margin: 2px 0 7px 0;
      font-size: 10.3pt;
    }
    .sub-prompt {
      margin: 4px 0 4px 0;
      font-size: 10.3pt;
    }
    .part1-wrap,
    .part3-wrap,
    .part4-wrap {
      margin-bottom: 4px;
    }
    .vsat-table th,
    .vsat-table td {
      border: 1px solid #1e293b;
      padding: 5px 7px;
      vertical-align: top;
      text-align: left;
      font-size: 9.8pt;
    }
    .vsat-table th {
      background-color: #f1f5f9;
      font-weight: bold;
      text-align: center;
      font-size: 9.3pt;
    }
    .notice-cell {
      padding: 6px 8px;
    }
    .q-label {
      font-weight: bold;
      margin-bottom: 5px;
      font-size: 10.2pt;
    }
    .notice-box {
      border: 1px solid #334155;
      padding: 7px 9px;
      background-color: #ffffff;
    }
    .notice-title {
      font-weight: bold;
      text-align: center;
      margin-bottom: 4px;
      font-size: 10.2pt;
    }
    .notice-body {
      font-size: 9.8pt;
      line-height: 1.38;
    }
    .statements-cell {
      padding: 0 !important;
    }
    .inner-tf-table th,
    .inner-tf-table td {
      border-bottom: 1px solid #1e293b;
      border-right: 1px solid #1e293b;
      padding: 5px 6px;
      vertical-align: middle;
      font-size: 9.8pt;
    }
    .inner-tf-table tr:last-child td {
      border-bottom: none;
    }
    .inner-tf-table th:last-child,
    .inner-tf-table td:last-child {
      border-right: none;
    }
    .inner-tf-table th {
      background-color: #f8fafc;
      font-weight: bold;
      text-align: center;
    }
    .tf-col {
      width: 34px;
      text-align: center !important;
    }
    .passage-title {
      font-size: 12pt;
      font-weight: bold;
      text-align: center;
      margin: 6px 0 8px 0;
    }
    .passage-p {
      text-align: justify;
      text-indent: 20px;
      margin: 0 0 5px 0;
      font-size: 10.6pt;
      line-height: 1.44;
    }
    .question-block {
      margin: 2px 0 4px 0;
      font-size: 10.3pt;
    }
    .mcq-q {
      margin: 0 0 3px 0;
    }
    .mcq-opts {
      padding-left: 12px;
      line-height: 1.38;
    }
    .mcq-opt {
      margin-bottom: 1.5px;
    }
    .part3-q {
      margin: 2px 0 5px 0;
      font-size: 10.3pt;
    }
    .cloze-box {
      border: 1px solid #cbd5e1;
      background-color: #fafafa;
      padding: 10px 12px;
      border-radius: 4px;
    }
    .cloze-title {
      font-weight: bold;
      text-align: center;
      margin-bottom: 6px;
      font-size: 11.2pt;
    }
    .cloze-blank {
      font-weight: bold;
      white-space: nowrap;
    }
    .answer-banner {
      border-bottom: 2px solid #047857;
      padding-bottom: 6px;
      margin-bottom: 10px;
      text-align: center;
    }
    .answer-banner h2 {
      font-size: 13.5pt;
      margin: 0;
      color: #065f46;
      text-transform: uppercase;
    }
    .answer-table {
      font-family: Arial, Helvetica, sans-serif;
      font-size: 8.6pt;
      margin-bottom: 8px;
    }
    .answer-table.answer-table-head {
      margin-bottom: 0;
    }
    .answer-table.answer-row-table {
      margin-bottom: 0;
    }
    .answer-table th,
    .answer-table td {
      border: 1px solid #94a3b8;
      padding: 4px 6px;
      vertical-align: middle;
      text-align: left;
    }
    .answer-table.answer-row-table td {
      border-top: none;
    }
    .answer-table th {
      background-color: #ecfdf5;
      color: #065f46;
      font-weight: bold;
    }
    .badge-good {
      color: #047857;
      font-weight: bold;
    }
    .badge-fair {
      color: #b45309;
      font-weight: bold;
    }
    .badge-bad {
      color: #be123c;
      font-weight: bold;
    }
    .exp-group-heading {
      font-family: Arial, Helvetica, sans-serif;
      font-size: 10.3pt;
      font-weight: bold;
      color: #1e3a8a;
      margin: 10px 0 4px 0;
      border-bottom: 1px solid #cbd5e1;
      padding-bottom: 2px;
    }
    .exp-item {
      border: 1px solid #e2e8f0;
      background-color: #f8fafc;
      border-radius: 4px;
      padding: 5px 8px;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 8.7pt;
      line-height: 1.4;
    }
    .exp-item.exp-distractor {
      background-color: #fffbeb;
      border-color: #fde68a;
    }
    .exp-title {
      font-weight: bold;
      color: #0f172a;
      margin-bottom: 2px;
    }
    .exp-p {
      margin: 0;
      color: #334155;
    }
    .lead-quote-box {
      margin: 4px 0 8px 0;
      padding: 6px 10px;
      border-left: 3px solid #6366f1;
      background-color: #eef2ff;
      font-style: italic;
      font-size: 9.8pt;
      color: #1e293b;
    }
    .p3-passage-box {
      border: 1px solid #cbd5e1;
      background-color: #f8fafc;
      border-radius: 5px;
      padding: 8px 10px;
      margin-bottom: 4px;
    }
    .notes-box {
      margin-top: 6px;
      padding: 5px 8px;
      border: 1px dashed #cbd5e1;
      background-color: #fffbeb;
      border-radius: 4px;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 8.2pt;
      color: #475569;
      line-height: 1.38;
    }
    .essay-box {
      border: 1px solid #86efac;
      background-color: #f0fdf4;
      border-radius: 5px;
      padding: 8px 10px;
    }
    .essay-header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 6px;
    }
    .essay-meta-pill {
      font-family: Arial, Helvetica, sans-serif;
      font-size: 8.2pt;
      font-weight: bold;
      color: #065f46;
      background-color: #d1fae5;
      padding: 2px 7px;
      border-radius: 999px;
    }
    .scorecard-item {
      border: 1px solid #cbd5e1;
      background-color: #ffffff;
      border-radius: 4px;
      padding: 5px 8px;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 8.7pt;
      line-height: 1.4;
    }
    .scorecard-head {
      display: flex;
      justify-content: space-between;
      font-weight: bold;
      color: #0f172a;
      margin-bottom: 2px;
    }
    .penalty-box {
      border: 1px solid #fecdd3;
      background-color: #fff1f2;
      border-radius: 4px;
      padding: 5px 8px;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 8.6pt;
      line-height: 1.4;
    }
  </style>
</head>
<body>
  <div class="pdf-root">
    ${part1FirstUnit}
    ${part1RestUnits}
    ${part2Units}
    ${part3Units}
    ${part4Unit}
    ${answerSummaryUnit}
    ${answerRowUnits}
    ${p1ExpUnits}
    ${p2ExpUnits}
    ${p3ExpUnits}
    ${p4ExpUnits}
  </div>
</body>
</html>`;
}

function addCanvasSlicedToPdf(pdf, canvas, cursorYRef) {
  if (!canvas || canvas.width === 0 || canvas.height === 0) return;

  const pxScale = canvas.width / A4_WIDTH_PX;
  const maxSliceCanvasPx = Math.max(100, Math.floor(MAX_UNIT_HEIGHT_PX * pxScale));

  let offsetY = 0;
  while (offsetY < canvas.height) {
    const sliceHeightCanvasPx = Math.min(maxSliceCanvasPx, canvas.height - offsetY);
    const sliceCanvas = document.createElement('canvas');
    sliceCanvas.width = canvas.width;
    sliceCanvas.height = sliceHeightCanvasPx;

    const ctx = sliceCanvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
    ctx.drawImage(
      canvas,
      0,
      offsetY,
      canvas.width,
      sliceHeightCanvasPx,
      0,
      0,
      canvas.width,
      sliceHeightCanvasPx
    );

    const sliceHeightPdfPx = sliceHeightCanvasPx / pxScale;
    if (cursorYRef.value + sliceHeightPdfPx > PAGE_BOTTOM_PX && cursorYRef.value > MARGIN_TOP_PX) {
      pdf.addPage();
      cursorYRef.value = MARGIN_TOP_PX;
    }

    const imgData = sliceCanvas.toDataURL('image/jpeg', 0.94);
    pdf.addImage(
      imgData,
      'JPEG',
      0,
      cursorYRef.value,
      A4_WIDTH_PX,
      sliceHeightPdfPx,
      undefined,
      'FAST'
    );
    cursorYRef.value += sliceHeightPdfPx;

    sliceCanvas.width = 0;
    sliceCanvas.height = 0;
    offsetY += sliceHeightCanvasPx;
  }
}

export async function exportMockExamToPdf({ exam, answers, result, elapsedSeconds = 0 }) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error('Tính năng xuất PDF chỉ hoạt động trên trình duyệt.');
  }

  const htmlString = buildMockExamPdfHtml({ exam, answers, result, elapsedSeconds });

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.left = '-10000px';
  iframe.style.top = '0';
  iframe.style.width = `${A4_WIDTH_PX}px`;
  iframe.style.minWidth = `${A4_WIDTH_PX}px`;
  iframe.style.maxWidth = 'none';
  iframe.style.height = `${A4_HEIGHT_PX}px`;
  iframe.style.border = 'none';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  document.body.appendChild(iframe);

  try {
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!iframeDoc) {
      throw new Error('Không thể khởi tạo khung dựng PDF.');
    }

    iframeDoc.open();
    iframeDoc.write(htmlString);
    iframeDoc.close();

    // Clone KaTeX styles from main document so math formulas render cleanly in PDF
    if (iframeDoc.head) {
      document.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
        const text = node.textContent || '';
        const href = node.getAttribute?.('href') || '';
        if (href.includes('katex') || text.includes('.katex') || href.includes('/assets/index')) {
          iframeDoc.head.appendChild(node.cloneNode(true));
        }
      });
    }

    // Wait for embedded images (SVG/PNG) inside PDF units to finish loading
    const imgs = Array.from(iframeDoc.querySelectorAll('img'));
    if (imgs.length > 0) {
      await Promise.all(
        imgs.map(
          (img) =>
            img.complete
              ? Promise.resolve()
              : new Promise((resolve) => {
                  img.addEventListener('load', resolve, { once: true });
                  img.addEventListener('error', resolve, { once: true });
                })
        )
      );
    }

    if (iframeDoc.fonts?.ready) {
      await iframeDoc.fonts.ready;
    }
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    const units = Array.from(iframeDoc.querySelectorAll('.pdf-unit'));
    if (units.length === 0) {
      throw new Error('Không tìm thấy nội dung câu hỏi để xuất PDF.');
    }

    const [{ jsPDF }, { default: html2canvas }] = await Promise.all([
      import('jspdf'),
      import('html2canvas'),
    ]);

    const pdf = new jsPDF({
      unit: 'px',
      format: [A4_WIDTH_PX, A4_HEIGHT_PX],
      orientation: 'portrait',
      hotfixes: ['px_scaling'],
      compress: true,
    });

    const cursorYRef = { value: MARGIN_TOP_PX };

    for (const unit of units) {
      const wantsPageBreak = unit.dataset?.pageBreak === 'true';
      if (wantsPageBreak && cursorYRef.value > MARGIN_TOP_PX + 2) {
        pdf.addPage();
        cursorYRef.value = MARGIN_TOP_PX;
      }

      const canvas = await html2canvas(unit, {
        scale: 2,
        width: A4_WIDTH_PX,
        windowWidth: A4_WIDTH_PX,
        scrollX: 0,
        scrollY: 0,
        backgroundColor: '#ffffff',
        useCORS: true,
        logging: false,
      });

      if (!canvas || canvas.width === 0 || canvas.height === 0) {
        continue;
      }

      const imgHeightPx = (canvas.height / canvas.width) * A4_WIDTH_PX;

      if (imgHeightPx <= MAX_UNIT_HEIGHT_PX) {
        if (cursorYRef.value + imgHeightPx > PAGE_BOTTOM_PX && cursorYRef.value > MARGIN_TOP_PX + 2) {
          pdf.addPage();
          cursorYRef.value = MARGIN_TOP_PX;
        }
        const imgData = canvas.toDataURL('image/jpeg', 0.94);
        pdf.addImage(
          imgData,
          'JPEG',
          0,
          cursorYRef.value,
          A4_WIDTH_PX,
          imgHeightPx,
          undefined,
          'FAST'
        );
        cursorYRef.value += imgHeightPx;
      } else {
        addCanvasSlicedToPdf(pdf, canvas, cursorYRef);
      }

      canvas.width = 0;
      canvas.height = 0;
    }

    const totalPages = pdf.getNumberOfPages();
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(11);
    pdf.setTextColor(100, 116, 139);
    for (let pageIdx = 1; pageIdx <= totalPages; pageIdx += 1) {
      pdf.setPage(pageIdx);
      pdf.text(`Trang ${pageIdx} / ${totalPages}`, A4_WIDTH_PX / 2, A4_HEIGHT_PX - 20, {
        align: 'center',
      });
    }

    const filename = getMockPdfFilename(exam);
    pdf.save(filename);
    return filename;
  } finally {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  }
}
