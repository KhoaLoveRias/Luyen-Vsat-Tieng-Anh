import { formatScore } from './mockExam';
import { cleanPart2Paragraphs, getExplanationVi, getStatementAnswer } from './examStore';

const PDF_FILENAME = 'VSAT_Tieng_Anh_De_Thi_Thu.pdf';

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

function formatParagraphMarkersForPdf(text) {
  return escapeHtml(text).replace(
    /(\[(?:I|II|III|IV)\])/g,
    '<strong>$1</strong>'
  );
}

function formatPart4TextForPdf(text, startNum = 21) {
  return escapeHtml(text).replace(/\{\{(\d+)\}\}/g, (_, numStr) => {
    const qNum = startNum + Number(numStr) - 1;
    return `<span class="cloze-blank">(${qNum}) ___________</span>`;
  });
}

function getStatusLabel(pts) {
  if (pts === 6) return { text: 'Đúng (+6/6đ)', cls: 'badge-good' };
  if (pts > 0) return { text: `Một phần (+${formatScore(pts)}/6đ)`, cls: 'badge-fair' };
  return { text: 'Sai (+0/6đ)', cls: 'badge-bad' };
}

function renderPart1BlockHtml(item, qNum) {
  const statementRows = item.statements
    .map(
      (st) => `
      <tr class="avoid-break">
        <td class="st-text">${st.id}. ${escapeHtml(st.text)}</td>
        <td class="tf-col"></td>
        <td class="tf-col"></td>
      </tr>`
    )
    .join('');

  return `
    <div class="part1-wrap avoid-break">
      <table class="vsat-table">
        <colgroup>
          <col style="width: 44%;" />
          <col style="width: 56%;" />
        </colgroup>
        <thead>
          <tr>
            <th>Messages/Notices/Advertisement</th>
            <th>Statements</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="notice-cell">
              <div class="q-label">Question ${qNum}</div>
              <div class="notice-box">
                <div class="notice-title">${escapeHtml(item.title)}</div>
                <div class="notice-body">${escapeHtml(item.content ?? item.text ?? '').replace(/\n/g, '<br/>')}</div>
              </div>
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
                    <th class="tf-col">T</th>
                    <th class="tf-col">F</th>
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

  const exportedAt = new Date().toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const pdfMinutes = Math.round((exam.durationSeconds || 3600) / 60);
  const pdfQuestions = exam.totalQuestions || 25;

  // 1. PART 1 UNITS (Header + Q1, then Q2..Q7 individually)
  const firstPart1Item = exam.part1Items[0];
  const part1FirstUnit = `
    <div class="pdf-unit avoid-break">
      <div class="pdf-header">
        <div class="pdf-header-brand">V-SAT English Practice • Đề Thi Tổng Hợp Chuẩn Ma Trận</div>
        <h1 class="pdf-header-title">Đề Thi Thử Kỳ Thi V-SAT — Môn Tiếng Anh</h1>
        <p class="pdf-header-sub">Thời gian làm bài: ${pdfMinutes} phút – ${pdfQuestions} câu – 150 điểm</p>
        <div class="pdf-meta-strip">
          <span><strong>Mã đề:</strong> ${escapeHtml(exam.id)}</span>
          <span><strong>Ngày xuất:</strong> ${escapeHtml(exportedAt)}</span>
          <span><strong>Thời gian làm:</strong> ${escapeHtml(formatDurationPdf(elapsedSeconds))}</span>
          <span><strong>Điểm đạt được:</strong> ${formatScore(result.totalScore)} / 150 (${result.overallPct}%)</span>
        </div>
      </div>

      <div class="section-heading">PART 1 – Questions 1–7</div>
      <p class="section-instruction">
        Read the notices/messages/advertisements and decide if the statements that follow each question are TRUE or FALSE. Write X in the corresponding column (T or F) to the right of each statement.
      </p>
      ${firstPart1Item ? renderPart1BlockHtml(firstPart1Item, 1) : ''}
    </div>`;

  const part1RestUnits = exam.part1Items
    .slice(1)
    .map(
      (item, idx) =>
        `<div class="pdf-unit avoid-break">${renderPart1BlockHtml(item, idx + 2)}</div>`
    )
    .join('');

  // 2. PART 2 PASSAGE UNITS (Each paragraph is its own .pdf-unit.avoid-break so no line ever gets sliced!)
  const part2Item = exam.part2Item || exam.part2Clusters?.[0] || { title: 'Part 2', paragraphs: [], tfGroups: [], mcq: [] };
  const paragraphs = cleanPart2Paragraphs(part2Item.paragraphs, part2Item.content);
  const firstParagraphHtml = paragraphs[0]
    ? `<p class="passage-p avoid-break">${formatParagraphMarkersForPdf(paragraphs[0])}</p>`
    : '';

  const part2IntroUnit = `
    <div class="pdf-unit avoid-break">
      <div class="section-heading">PART 2 – Questions 8–15</div>
      <p class="section-instruction">Read the passage and answer questions 8–15.</p>
      <div class="passage-title">${escapeHtml(part2Item.title)}</div>
      ${firstParagraphHtml}
    </div>`;

  const part2RemainingParagraphUnits = paragraphs
    .slice(1)
    .map(
      (para) => `
      <div class="pdf-unit avoid-break">
        <p class="passage-p avoid-break">${formatParagraphMarkersForPdf(para)}</p>
      </div>`
    )
    .join('');

  // PART 2 T/F (Questions 8 & 9)
  const part2TfUnits = (part2Item.tfGroups || [])
    .map((grp, grpIdx) => {
      const rows = grp.statements
        .map(
          (st) => `
          <tr class="avoid-break">
            <td>${st.id}. ${escapeHtml(st.text)}</td>
            <td class="tf-col"></td>
            <td class="tf-col"></td>
          </tr>`
        )
        .join('');

      const lead =
        grpIdx === 0
          ? '<p class="sub-prompt"><strong>For questions 8 and 9, decide if the statements are TRUE or FALSE.</strong></p>'
          : '';

      return `
      <div class="pdf-unit avoid-break">
        ${lead}
        <p class="sub-prompt"><strong>Question ${grp.number}</strong> is based on the information in paragraph ${grp.paragraph}.</p>
        <table class="vsat-table">
          <colgroup>
            <col style="width: auto;" />
            <col style="width: 34px;" />
            <col style="width: 34px;" />
          </colgroup>
          <thead>
            <tr>
              <th>Statements</th>
              <th class="tf-col">T</th>
              <th class="tf-col">F</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>`;
    })
    .join('');

  // PART 2 MCQ (Questions 10-15)
  const part2McqUnits = (part2Item.mcq || [])
    .map((q, qIdx) => {
      const lead =
        qIdx === 0
          ? '<p class="sub-prompt"><strong>For questions 10–15, choose the correct answer A, B, C, or D.</strong></p>'
          : '';
      return `
      <div class="pdf-unit avoid-break">
        ${lead}
        <div class="question-block avoid-break">
          <p class="mcq-q avoid-break"><strong>Question ${q.number}.</strong> ${escapeHtml(q.question)}</p>
          <div class="mcq-opts">
            <div class="mcq-opt avoid-break"><strong>A.</strong> ${escapeHtml(q.options?.A)}</div>
            <div class="mcq-opt avoid-break"><strong>B.</strong> ${escapeHtml(q.options?.B)}</div>
            <div class="mcq-opt avoid-break"><strong>C.</strong> ${escapeHtml(q.options?.C)}</div>
            <div class="mcq-opt avoid-break"><strong>D.</strong> ${escapeHtml(q.options?.D)}</div>
          </div>
        </div>
      </div>`;
    })
    .join('');

  // 3. PART 3 MATCHING UNITS (Questions 16-20)
  const optionKeys = ['A', 'B', 'C', 'D', 'E', 'F'];
  const part3Units = (exam.part3Items || [])
    .map((item, idx) => {
      const qNum = 16 + idx;
      const isSocial = item.category === 'social';
      const leftHead = isSocial ? 'Sentence (1–4)' : 'Sentence beginnings';
      const rightHead = isSocial ? 'Response (A–F)' : 'Sentence endings (A–F)';

      const rows = optionKeys
        .map((letter, rowIdx) => {
          const prompt = item.prompts[rowIdx];
          const leftText = prompt ? `${prompt.id}. ${escapeHtml(prompt.text)}` : '';
          const rightText = `<strong>${letter}.</strong> ${escapeHtml(item.options?.[letter])}`;
          return `
          <tr class="avoid-break">
            <td>${leftText}</td>
            <td>${rightText}</td>
          </tr>`;
        })
        .join('');

      const heading = idx === 0 ? '<div class="section-heading">PART 3 – Questions 16–20</div>' : '';

      return `
      <div class="pdf-unit avoid-break">
        ${heading}
        <div class="part3-wrap avoid-break">
          <p class="part3-q"><strong>Question ${qNum}.</strong> ${escapeHtml(item.instruction)}</p>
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
    })
    .join('');

  // 4. PART 4 OPEN CLOZE UNIT (Questions 21-25)
  const p4Item = exam.part4Item || { title: 'Part 4', text: '', blanks: [] };
  const part4Unit = `
    <div class="pdf-unit avoid-break">
      <div class="part4-wrap avoid-break">
        <div class="section-heading">PART 4 – Questions 21–25</div>
        <p class="section-instruction">${p4Item.type === 'essay' ? 'Viết bài tự luận theo yêu cầu.' : 'Read the text and fill in the missing answer.'}</p>
        <div class="cloze-box avoid-break">
          <div class="cloze-title">${escapeHtml(p4Item.title)}</div>
          <p class="passage-p avoid-break">${formatPart4TextForPdf(p4Item.text || p4Item.prompt || '', 21)}</p>
        </div>
      </div>
    </div>`;

  // 5. ANSWER KEY DATA (25 Questions)
  const answerRows = [];

  exam.part1Items.forEach((item, idx) => {
    const qNum = idx + 1;
    const uAns = answers?.part1?.[idx] || {};
    const stdKey = item.statements.map((st) => `${st.id}:${getStatementAnswer(st)}`).join('  ');
    const userKey = item.statements.map((st) => `${st.id}:${uAns[st.id] || '–'}`).join('  ');
    const pts = result.questionScores?.[qNum] ?? 0;
    answerRows.push({
      qNum,
      part: `Part 1 (${item.code || 'tf'})`,
      stdKey,
      userKey,
      status: getStatusLabel(pts),
    });
  });

  (part2Item.tfGroups || []).forEach((grp) => {
    const uAns = answers?.part2?.tf?.[grp.id] || {};
    const stdKey = grp.statements.map((st) => `${st.id}:${getStatementAnswer(st)}`).join('  ');
    const userKey = grp.statements.map((st) => `${st.id}:${uAns[st.id] || '–'}`).join('  ');
    const pts = result.questionScores?.[grp.number] ?? 0;
    answerRows.push({
      qNum: grp.number,
      part: `Part 2 (${part2Item.code || 'rd'})`,
      stdKey,
      userKey,
      status: getStatusLabel(pts),
    });
  });

  (part2Item.mcq || []).forEach((q) => {
    const chosen = answers?.part2?.mcq?.[q.id] || '(Bỏ trống)';
    const pts = result.questionScores?.[q.number] ?? 0;
    answerRows.push({
      qNum: q.number,
      part: `Part 2 (${part2Item.code || 'rd'})`,
      stdKey: q.correctAnswer ?? q.answer,
      userKey: chosen,
      status: getStatusLabel(pts),
    });
  });

  (exam.part3Items || []).forEach((item, idx) => {
    const qNum = 16 + idx;
    const uAns = answers?.part3?.[idx] || {};
    const stdKey = item.prompts.map((p) => `${p.id}→${p.correctAnswer ?? p.answer}`).join('  ');
    const userKey = item.prompts.map((p) => `${p.id}→${uAns[p.id] || '–'}`).join('  ');
    const pts = result.questionScores?.[qNum] ?? 0;
    answerRows.push({
      qNum,
      part: `Part 3 (${item.code || 'af'})`,
      stdKey,
      userKey,
      status: getStatusLabel(pts),
    });
  });

  (p4Item.blanks || []).forEach((b) => {
    const qNum = 20 + b.id;
    const rawUser = (answers?.part4?.[b.id] || '').trim();
    const pts = result.questionScores?.[qNum] ?? 0;
    answerRows.push({
      qNum,
      part: `Part 4 (${p4Item.code || 'wrt'})`,
      stdKey: b.correctAnswer ?? b.answer,
      userKey: rawUser || '(Bỏ trống)',
      status: getStatusLabel(pts),
    });
  });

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
      <td style="text-align: center; font-weight: bold;">${r.qNum}</td>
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
        <h2>Đáp Án Chuẩn &amp; Giải Thích Chi Tiết (25 Câu)</h2>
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

  // Render rows 2..25 individually so no table row is ever cut at a page break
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

  // 6. FINE-GRAINED VIETNAMESE EXPLANATION UNITS (Each individual Ý 1..4 / Câu is its own small .pdf-unit.avoid-break!)
  const p1ExpUnits = exam.part1Items
    .map((item, idx) => {
      const qNum = idx + 1;
      const groupHeading =
        idx === 0
          ? '<div class="exp-group-heading">Giải thích chi tiết — Part 1 (Câu 1–7)</div>'
          : '';
      return item.statements
        .map((st, stIdx) => {
          const itemTitle =
            stIdx === 0
              ? `<div class="exp-title">Câu ${qNum} — ${escapeHtml(item.title)} (${escapeHtml(item.code || '')})</div>`
              : '';
          return `
            <div class="pdf-unit avoid-break">
              ${stIdx === 0 ? groupHeading : ''}
              <div class="exp-item avoid-break">
                ${itemTitle}
                <p class="exp-p avoid-break"><strong>Ý ${st.id} (${getStatementAnswer(st) === 'T' ? 'TRUE' : 'FALSE'}):</strong> ${escapeHtml(getExplanationVi(st))}</p>
              </div>
            </div>`;
        })
        .join('');
    })
    .join('');

  const p2TfExpUnits = (part2Item.tfGroups || [])
    .map((grp, grpIdx) => {
      const groupHeading =
        grpIdx === 0
          ? '<div class="exp-group-heading">Giải thích chi tiết — Part 2 (Câu 8–15)</div>'
          : '';
      return grp.statements
        .map((st, stIdx) => {
          const itemTitle =
            stIdx === 0
              ? `<div class="exp-title">Câu ${grp.number} (Đoạn ${grp.paragraph})</div>`
              : '';
          return `
            <div class="pdf-unit avoid-break">
              ${stIdx === 0 ? groupHeading : ''}
              <div class="exp-item avoid-break">
                ${itemTitle}
                <p class="exp-p avoid-break"><strong>Ý ${st.id} (${getStatementAnswer(st) === 'T' ? 'TRUE' : 'FALSE'}):</strong> ${escapeHtml(getExplanationVi(st))}</p>
              </div>
            </div>`;
        })
        .join('');
    })
    .join('');

  const p2McqExpUnits = (part2Item.mcq || [])
    .map(
      (q) => `
      <div class="pdf-unit avoid-break">
        <div class="exp-item avoid-break">
          <div class="exp-title">Câu ${q.number} — Đáp án ${escapeHtml(q.correctAnswer ?? q.answer)}</div>
          <p class="exp-p avoid-break">${escapeHtml(getExplanationVi(q))}</p>
        </div>
      </div>`
    )
    .join('');

  const p3ExpUnits = (exam.part3Items || [])
    .map((item, idx) => {
      const qNum = 16 + idx;
      const groupHeading =
        idx === 0
          ? '<div class="exp-group-heading">Giải thích chi tiết — Part 3 (Câu 16–20)</div>'
          : '';

      const promptUnits = item.prompts
        .map((p, pIdx) => {
          const itemTitle =
            pIdx === 0
              ? `<div class="exp-title">Câu ${qNum} (${escapeHtml(item.code || '')})</div>`
              : '';
          return `
            <div class="pdf-unit avoid-break">
              ${pIdx === 0 ? groupHeading : ''}
              <div class="exp-item avoid-break">
                ${itemTitle}
                <p class="exp-p avoid-break"><strong>${p.id} → ${escapeHtml(p.correctAnswer ?? p.answer)}:</strong> ${escapeHtml(getExplanationVi(p))}</p>
              </div>
            </div>`;
        })
        .join('');

      const distractorUnit = item.distractors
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

  const p4ExpUnits = (p4Item.blanks || [])
    .map((b, idx) => {
      const qNum = 20 + b.id;
      const heading =
        idx === 0
          ? '<div class="exp-group-heading">Giải thích chi tiết — Part 4 (Câu 21–25)</div>'
          : '';
      return `
        <div class="pdf-unit avoid-break">
          ${heading}
          <div class="exp-item avoid-break">
            <div class="exp-title">Câu ${qNum} — Đáp án: ${escapeHtml(b.correctAnswer ?? b.answer)} (${escapeHtml(b.focus || 'Open Cloze')})</div>
            <p class="exp-p avoid-break">${escapeHtml(getExplanationVi(b))}</p>
          </div>
        </div>`;
    })
    .join('');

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
  </style>
</head>
<body>
  <div class="pdf-root">
    ${part1FirstUnit}
    ${part1RestUnits}
    ${part2IntroUnit}
    ${part2RemainingParagraphUnits}
    ${part2TfUnits}
    ${part2McqUnits}
    ${part3Units}
    ${part4Unit}
    ${answerSummaryUnit}
    ${answerRowUnits}
    ${p1ExpUnits}
    ${p2TfExpUnits}
    ${p2McqExpUnits}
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

    pdf.save(PDF_FILENAME);
    return PDF_FILENAME;
  } finally {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  }
}
