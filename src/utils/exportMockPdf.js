import { formatScore } from './mockExam';

const PDF_FILENAME = 'VSAT_Tieng_Anh_De_Thi_Thu.pdf';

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

export function buildMockExamPdfHtml({ exam, answers, result, elapsedSeconds = 0 }) {
  if (!exam || !result) {
    throw new Error('Thiếu dữ liệu đề thi hoặc kết quả để xuất PDF.');
  }

  const exportedAt = new Date().toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  // 1. PART 1 HTML (Questions 1-7)
  const part1Html = exam.part1Items
    .map((item, idx) => {
      const qNum = idx + 1;
      const statementRows = item.statements
        .map(
          (st) => `
          <tr>
            <td class="st-text">${st.id}. ${escapeHtml(st.text)}</td>
            <td class="tf-col"></td>
            <td class="tf-col"></td>
          </tr>`
        )
        .join('');

      return `
      <div class="pdf-avoid-break part1-wrap">
        <table class="vsat-table">
          <thead>
            <tr>
              <th style="width: 44%;">Messages/Notices/Advertisement</th>
              <th style="width: 56%;">Statements</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="notice-cell">
                <div class="q-label">Question ${qNum}</div>
                <div class="notice-box">
                  <div class="notice-title">${escapeHtml(item.title)}</div>
                  <div class="notice-body">${escapeHtml(item.text).replace(/\n/g, '<br/>')}</div>
                </div>
              </td>
              <td class="statements-cell">
                <table class="inner-tf-table">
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
    })
    .join('');

  // 2. PART 2 HTML (Questions 8-15)
  const paragraphsHtml = (exam.part2Item.paragraphs || [])
    .map((para) => `<p class="passage-p">${formatParagraphMarkersForPdf(para)}</p>`)
    .join('');

  const part2TfHtml = (exam.part2Item.tfGroups || [])
    .map((grp) => {
      const rows = grp.statements
        .map(
          (st) => `
          <tr>
            <td>${st.id}. ${escapeHtml(st.text)}</td>
            <td class="tf-col"></td>
            <td class="tf-col"></td>
          </tr>`
        )
        .join('');

      return `
      <div class="pdf-avoid-break part2-tf-wrap">
        <p class="sub-prompt"><strong>Question ${grp.number}</strong> is based on the information in paragraph ${grp.paragraph}.</p>
        <table class="vsat-table">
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

  const part2McqHtml = (exam.part2Item.mcq || [])
    .map(
      (q) => `
      <div class="pdf-avoid-break mcq-block">
        <p class="mcq-q"><strong>Question ${q.number}.</strong> ${escapeHtml(q.question)}</p>
        <div class="mcq-opts">
          <div><strong>A.</strong> ${escapeHtml(q.options?.A)}</div>
          <div><strong>B.</strong> ${escapeHtml(q.options?.B)}</div>
          <div><strong>C.</strong> ${escapeHtml(q.options?.C)}</div>
          <div><strong>D.</strong> ${escapeHtml(q.options?.D)}</div>
        </div>
      </div>`
    )
    .join('');

  // 3. PART 3 HTML (Questions 16-20)
  const optionKeys = ['A', 'B', 'C', 'D', 'E', 'F'];
  const part3Html = (exam.part3Items || [])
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
          <tr>
            <td style="width: 48%;">${leftText}</td>
            <td style="width: 52%;">${rightText}</td>
          </tr>`;
        })
        .join('');

      return `
      <div class="pdf-avoid-break part3-wrap">
        <p class="part3-q"><strong>Question ${qNum}.</strong> ${escapeHtml(item.instruction)}</p>
        <table class="vsat-table">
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
      </div>`;
    })
    .join('');

  // 4. PART 4 HTML (Questions 21-25)
  const part4Html = `
    <div class="pdf-avoid-break part4-wrap">
      <p class="section-instruction">Read the text and fill in <strong>ONE word</strong> which best fits each gap.</p>
      <div class="cloze-box">
        <div class="cloze-title">${escapeHtml(exam.part4Item.title)}</div>
        <p class="passage-p">${formatPart4TextForPdf(exam.part4Item.text, 21)}</p>
      </div>
    </div>`;

  // 5. ANSWER KEY TABLE (25 questions)
  const answerRows = [];

  exam.part1Items.forEach((item, idx) => {
    const qNum = idx + 1;
    const uAns = answers?.part1?.[idx] || {};
    const stdKey = item.statements.map((st) => `${st.id}:${st.answer}`).join('  ');
    const userKey = item.statements.map((st) => `${st.id}:${uAns[st.id] || '–'}`).join('  ');
    const pts = result.questionScores?.[qNum] ?? 0;
    const status = getStatusLabel(pts);
    answerRows.push({
      qNum,
      part: `Part 1 (${item.code || 'tf'})`,
      stdKey,
      userKey,
      status,
    });
  });

  (exam.part2Item.tfGroups || []).forEach((grp) => {
    const uAns = answers?.part2?.tf?.[grp.id] || {};
    const stdKey = grp.statements.map((st) => `${st.id}:${st.answer}`).join('  ');
    const userKey = grp.statements.map((st) => `${st.id}:${uAns[st.id] || '–'}`).join('  ');
    const pts = result.questionScores?.[grp.number] ?? 0;
    const status = getStatusLabel(pts);
    answerRows.push({
      qNum: grp.number,
      part: `Part 2 (${exam.part2Item.code || 'rd'})`,
      stdKey,
      userKey,
      status,
    });
  });

  (exam.part2Item.mcq || []).forEach((q) => {
    const chosen = answers?.part2?.mcq?.[q.id] || '(Bỏ trống)';
    const pts = result.questionScores?.[q.number] ?? 0;
    const status = getStatusLabel(pts);
    answerRows.push({
      qNum: q.number,
      part: `Part 2 (${exam.part2Item.code || 'rd'})`,
      stdKey: q.answer,
      userKey: chosen,
      status,
    });
  });

  (exam.part3Items || []).forEach((item, idx) => {
    const qNum = 16 + idx;
    const uAns = answers?.part3?.[idx] || {};
    const stdKey = item.prompts.map((p) => `${p.id}→${p.answer}`).join('  ');
    const userKey = item.prompts.map((p) => `${p.id}→${uAns[p.id] || '–'}`).join('  ');
    const pts = result.questionScores?.[qNum] ?? 0;
    const status = getStatusLabel(pts);
    answerRows.push({
      qNum,
      part: `Part 3 (${item.code || 'af'})`,
      stdKey,
      userKey,
      status,
    });
  });

  (exam.part4Item.blanks || []).forEach((b) => {
    const qNum = 20 + b.id;
    const rawUser = (answers?.part4?.[b.id] || '').trim();
    const pts = result.questionScores?.[qNum] ?? 0;
    const status = getStatusLabel(pts);
    answerRows.push({
      qNum,
      part: `Part 4 (${exam.part4Item.code || 'wrt'})`,
      stdKey: b.answer,
      userKey: rawUser || '(Bỏ trống)',
      status,
    });
  });

  const answerTableRowsHtml = answerRows
    .map(
      (r) => `
      <tr>
        <td style="text-align: center; font-weight: bold;">${r.qNum}</td>
        <td>${escapeHtml(r.part)}</td>
        <td style="font-weight: bold; color: #065f46;">${escapeHtml(r.stdKey)}</td>
        <td>${escapeHtml(r.userKey)}</td>
        <td><span class="${r.status.cls}">${escapeHtml(r.status.text)}</span></td>
      </tr>`
    )
    .join('');

  // 6. CONCISE VIETNAMESE EXPLANATIONS (25 questions)
  const p1ExplanationsHtml = exam.part1Items
    .map((item, idx) => {
      const qNum = idx + 1;
      const lines = item.statements
        .map(
          (st) =>
            `<li><strong>Ý ${st.id} (${st.answer === 'T' ? 'TRUE' : 'FALSE'}):</strong> ${escapeHtml(st.explanation)}</li>`
        )
        .join('');
      return `
        <div class="pdf-avoid-break exp-card">
          <div class="exp-title">Câu ${qNum} — ${escapeHtml(item.title)} (${escapeHtml(item.code || '')})</div>
          <ul class="exp-list">${lines}</ul>
        </div>`;
    })
    .join('');

  const p2TfExpHtml = (exam.part2Item.tfGroups || [])
    .map((grp) => {
      const lines = grp.statements
        .map(
          (st) =>
            `<li><strong>Ý ${st.id} (${st.answer === 'T' ? 'TRUE' : 'FALSE'}):</strong> ${escapeHtml(st.explanation)}</li>`
        )
        .join('');
      return `
        <div class="pdf-avoid-break exp-card">
          <div class="exp-title">Câu ${grp.number} (Đoạn ${grp.paragraph})</div>
          <ul class="exp-list">${lines}</ul>
        </div>`;
    })
    .join('');

  const p2McqExpHtml = (exam.part2Item.mcq || [])
    .map(
      (q) => `
        <div class="pdf-avoid-break exp-card">
          <div class="exp-title">Câu ${q.number} — Đáp án ${escapeHtml(q.answer)}</div>
          <p class="exp-p">${escapeHtml(q.explanation)}</p>
        </div>`
    )
    .join('');

  const p3ExpHtml = (exam.part3Items || [])
    .map((item, idx) => {
      const qNum = 16 + idx;
      const lines = item.prompts
        .map(
          (p) =>
            `<li><strong>${p.id} → ${escapeHtml(p.answer)}:</strong> ${escapeHtml(p.explanation)}</li>`
        )
        .join('');
      return `
        <div class="pdf-avoid-break exp-card">
          <div class="exp-title">Câu ${qNum} (${escapeHtml(item.code || '')})</div>
          <ul class="exp-list">${lines}</ul>
          ${
            item.distractors
              ? `<p class="exp-p"><strong>Phương án nhiễu:</strong> ${escapeHtml(item.distractors)}</p>`
              : ''
          }
        </div>`;
    })
    .join('');

  const p4ExpHtml = (exam.part4Item.blanks || [])
    .map((b) => {
      const qNum = 20 + b.id;
      return `
        <div class="pdf-avoid-break exp-card">
          <div class="exp-title">Câu ${qNum} — Đáp án: ${escapeHtml(b.answer)} (${escapeHtml(b.focus || 'Open Cloze')})</div>
          <p class="exp-p">${escapeHtml(b.explanation)}</p>
        </div>`;
    })
    .join('');

  const partSummaryRowsHtml = (result.partBreakdown || [])
    .map(
      (part) => `
      <tr>
        <td>${escapeHtml(part.title)}</td>
        <td style="text-align: center; font-weight: bold;">${formatScore(part.score)} / ${part.maxScore}</td>
        <td style="text-align: center;">${part.pct}% (${escapeHtml(part.label)})</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <style data-pdf-style="true">
    * {
      box-sizing: border-box;
    }
    .pdf-root {
      width: 100%;
      background-color: #ffffff;
      color: #0f172a;
      font-family: "Times New Roman", "Liberation Serif", Georgia, serif;
      font-size: 11.5pt;
      line-height: 1.42;
      margin: 0;
      padding: 0;
    }
    .pdf-header {
      border-bottom: 2px solid #1e3a8a;
      padding-bottom: 8px;
      margin-bottom: 12px;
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
      margin: 14px 0 4px 0;
      text-transform: uppercase;
      border-left: 3.5px solid #1d4ed8;
      padding-left: 8px;
    }
    .section-instruction {
      font-weight: bold;
      margin: 2px 0 8px 0;
      font-size: 10.5pt;
    }
    .sub-prompt {
      margin: 8px 0 4px 0;
      font-size: 10.5pt;
    }
    .part1-wrap,
    .part2-tf-wrap,
    .part3-wrap,
    .part4-wrap {
      margin-bottom: 10px;
    }
    .vsat-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10pt;
      margin-bottom: 6px;
    }
    .vsat-table th,
    .vsat-table td {
      border: 1px solid #1e293b;
      padding: 5px 7px;
      vertical-align: top;
      text-align: left;
    }
    .vsat-table th {
      background-color: #f1f5f9;
      font-weight: bold;
      text-align: center;
      font-size: 9.5pt;
    }
    .notice-cell {
      padding: 6px 8px;
    }
    .q-label {
      font-weight: bold;
      margin-bottom: 5px;
      font-size: 10.5pt;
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
      font-size: 10.5pt;
    }
    .notice-body {
      font-size: 10pt;
      line-height: 1.38;
    }
    .statements-cell {
      padding: 0 !important;
    }
    .inner-tf-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10pt;
    }
    .inner-tf-table th,
    .inner-tf-table td {
      border-bottom: 1px solid #1e293b;
      border-right: 1px solid #1e293b;
      padding: 5px 6px;
      vertical-align: middle;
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
      margin: 0 0 7px 0;
      font-size: 10.8pt;
      line-height: 1.45;
    }
    .mcq-block {
      margin: 6px 0 8px 0;
      font-size: 10.5pt;
    }
    .mcq-q {
      margin: 0 0 3px 0;
    }
    .mcq-opts {
      padding-left: 12px;
      line-height: 1.38;
    }
    .part3-q {
      margin: 4px 0 5px 0;
      font-size: 10.5pt;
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
      font-size: 11.5pt;
    }
    .cloze-blank {
      font-weight: bold;
      white-space: nowrap;
    }
    .pdf-page-break {
      page-break-before: always;
      break-before: page;
    }
    .pdf-avoid-break {
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .answer-banner {
      border-bottom: 2px solid #047857;
      padding-bottom: 6px;
      margin-bottom: 10px;
      text-align: center;
    }
    .answer-banner h2 {
      font-size: 14pt;
      margin: 0;
      color: #065f46;
      text-transform: uppercase;
    }
    .answer-table {
      width: 100%;
      border-collapse: collapse;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 8.8pt;
      margin-bottom: 12px;
    }
    .answer-table th,
    .answer-table td {
      border: 1px solid #94a3b8;
      padding: 4px 6px;
      vertical-align: middle;
      text-align: left;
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
      font-size: 10.5pt;
      font-weight: bold;
      color: #1e3a8a;
      margin: 12px 0 6px 0;
      border-bottom: 1px solid #cbd5e1;
      padding-bottom: 2px;
    }
    .exp-card {
      border: 1px solid #e2e8f0;
      background-color: #f8fafc;
      border-radius: 4px;
      padding: 6px 8px;
      margin-bottom: 6px;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 8.8pt;
      line-height: 1.42;
    }
    .exp-title {
      font-weight: bold;
      color: #0f172a;
      margin-bottom: 3px;
    }
    .exp-list {
      margin: 2px 0 0 16px;
      padding: 0;
    }
    .exp-list li {
      margin-bottom: 2px;
    }
    .exp-p {
      margin: 2px 0 0 0;
      color: #334155;
    }
  </style>
</head>
<body>
  <div class="pdf-root">
    <!-- EXAM HEADER -->
    <div class="pdf-header">
      <div class="pdf-header-brand">V-SAT English Practice • Đề Thi Tổng Hợp Chuẩn Ma Trận</div>
      <h1 class="pdf-header-title">Đề Thi Thử Kỳ Thi V-SAT — Môn Tiếng Anh</h1>
      <p class="pdf-header-sub">Thời gian làm bài: 55 phút • Số lượng: 25 câu • Thang điểm tối đa: 150 điểm</p>
      <div class="pdf-meta-strip">
        <span><strong>Mã đề:</strong> ${escapeHtml(exam.id)}</span>
        <span><strong>Ngày xuất:</strong> ${escapeHtml(exportedAt)}</span>
        <span><strong>Thời gian làm:</strong> ${escapeHtml(formatDurationPdf(elapsedSeconds))}</span>
        <span><strong>Điểm đạt được:</strong> ${formatScore(result.totalScore)} / 150 (${result.overallPct}%)</span>
      </div>
    </div>

    <!-- PART 1 -->
    <div class="section-heading">PART 1 – Questions 1–7</div>
    <p class="section-instruction">
      Read the notices/messages/advertisements and decide if the statements that follow each question are TRUE or FALSE. Write X in the corresponding column (T or F) to the right of each statement.
    </p>
    ${part1Html}

    <!-- PART 2 -->
    <div class="section-heading">PART 2 – Questions 8–15</div>
    <p class="section-instruction">Read the passage and answer questions 8–15.</p>
    <div class="passage-title">${escapeHtml(exam.part2Item.title)}</div>
    ${paragraphsHtml}
    <p class="sub-prompt"><strong>For questions 8 and 9, decide if the statements are TRUE or FALSE.</strong></p>
    ${part2TfHtml}
    <p class="sub-prompt"><strong>For questions 10–15, choose the correct answer A, B, C, or D.</strong></p>
    ${part2McqHtml}

    <!-- PART 3 -->
    <div class="section-heading">PART 3 – Questions 16–20</div>
    ${part3Html}

    <!-- PART 4 -->
    <div class="section-heading">PART 4 – Questions 21–25</div>
    ${part4Html}

    <!-- ANSWER KEY & VIETNAMESE EXPLANATIONS -->
    <div class="pdf-page-break"></div>
    <div class="answer-banner">
      <h2>Đáp Án Chuẩn &amp; Giải Thích Chi Tiết (25 Câu)</h2>
    </div>

    <table class="answer-table">
      <thead>
        <tr>
          <th>Phần thi</th>
          <th style="width: 110px; text-align: center;">Điểm số</th>
          <th style="width: 120px; text-align: center;">Đánh giá</th>
        </tr>
      </thead>
      <tbody>
        ${partSummaryRowsHtml}
        <tr>
          <td style="font-weight: bold; background-color: #ecfdf5;">TỔNG ĐIỂM THÔ V-SAT</td>
          <td style="text-align: center; font-weight: bold; background-color: #ecfdf5;">${formatScore(result.totalScore)} / 150</td>
          <td style="text-align: center; font-weight: bold; background-color: #ecfdf5;">${result.overallPct}%</td>
        </tr>
      </tbody>
    </table>

    <table class="answer-table">
      <thead>
        <tr>
          <th style="width: 42px; text-align: center;">Câu</th>
          <th style="width: 105px;">Phần (Mã)</th>
          <th style="width: 175px;">Đáp án chuẩn</th>
          <th style="width: 165px;">Bài làm của bạn</th>
          <th>Kết quả</th>
        </tr>
      </thead>
      <tbody>
        ${answerTableRowsHtml}
      </tbody>
    </table>

    <div class="exp-group-heading">Giải thích chi tiết — Part 1 (Câu 1–7)</div>
    ${p1ExplanationsHtml}

    <div class="exp-group-heading">Giải thích chi tiết — Part 2 (Câu 8–15)</div>
    ${p2TfExpHtml}
    ${p2McqExpHtml}

    <div class="exp-group-heading">Giải thích chi tiết — Part 3 (Câu 16–20)</div>
    ${p3ExpHtml}

    <div class="exp-group-heading">Giải thích chi tiết — Part 4 (Câu 21–25)</div>
    ${p4ExpHtml}
  </div>
</body>
</html>`;
}

export async function exportMockExamToPdf({ exam, answers, result, elapsedSeconds = 0 }) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error('Tính năng xuất PDF chỉ hoạt động trên trình duyệt.');
  }

  const htmlString = buildMockExamPdfHtml({ exam, answers, result, elapsedSeconds });
  const parsed = new DOMParser().parseFromString(htmlString, 'text/html');
  const styleEl = parsed.querySelector('style[data-pdf-style]');
  const rootEl = parsed.querySelector('.pdf-root');

  if (!rootEl) {
    throw new Error('Không thể khởi tạo nội dung tài liệu PDF.');
  }

  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '-10000px';
  host.style.top = '0';
  host.style.width = '718px';
  host.style.backgroundColor = '#ffffff';
  host.style.color = '#0f172a';
  host.style.zIndex = '-1';
  host.style.pointerEvents = 'none';

  if (styleEl) {
    host.appendChild(styleEl.cloneNode(true));
  }
  host.appendChild(rootEl.cloneNode(true));
  document.body.appendChild(host);

  try {
    const html2pdfModule = await import('html2pdf.js');
    const html2pdf = html2pdfModule.default || html2pdfModule;

    const options = {
      margin: [10, 10, 12, 10],
      filename: PDF_FILENAME,
      image: { type: 'jpeg', quality: 0.95 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        onclone: (clonedDoc) => {
          // Strip Tailwind v4 stylesheets containing oklch(...) that break html2canvas
          clonedDoc
            .querySelectorAll('link[rel="stylesheet"], style:not([data-pdf-style])')
            .forEach((el) => el.remove());
        },
      },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: {
        mode: ['css', 'legacy'],
        before: '.pdf-page-break',
        avoid: '.pdf-avoid-break',
      },
    };

    const target = host.querySelector('.pdf-root') || host;
    await html2pdf().set(options).from(target).save();
    return PDF_FILENAME;
  } finally {
    if (host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }
}
