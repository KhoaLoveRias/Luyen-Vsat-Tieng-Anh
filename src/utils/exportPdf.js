function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMultiline(text) {
  return escapeHtml(text).replace(/\n/g, '<br/>');
}

function renderMcqQuestionHtml(q, displayNum) {
  const opts = q.options || {};
  const entries = Object.entries(opts);

  return `
    <div class="q-block avoid-break">
      <div class="q-prompt">
        <span class="q-num">Câu ${displayNum}.</span> ${formatMultiline(q.prompt || '')}
      </div>
      ${q.passage ? `<div class="q-passage">${formatMultiline(q.passage)}</div>` : ''}
      <div class="mcq-grid">
        ${entries
          .map(
            ([key, val]) => `
          <div class="mcq-opt">
            <span class="mcq-key">${escapeHtml(key)}.</span>
            <span>${formatMultiline(val)}</span>
          </div>`
          )
          .join('')}
      </div>
    </div>`;
}

function renderTfQuestionHtml(q, displayNum) {
  const statements = Array.isArray(q.statements) ? q.statements : [];
  const rows = statements
    .map(
      (st, idx) => `
      <tr>
        <td class="tf-label">${escapeHtml(st.label || String.fromCharCode(97 + idx))})</td>
        <td class="tf-text">${formatMultiline(st.text || '')}</td>
        <td class="tf-box"></td>
        <td class="tf-box"></td>
      </tr>`
    )
    .join('');

  return `
    <div class="q-block avoid-break">
      <div class="q-prompt">
        <span class="q-num">Câu ${displayNum}.</span> ${formatMultiline(q.prompt || '')}
      </div>
      ${q.passage ? `<div class="q-passage">${formatMultiline(q.passage)}</div>` : ''}
      ${
        statements.length > 0
          ? `
        <table class="vsat-table tf-table">
          <thead>
            <tr>
              <th style="width: 30px;">Ý</th>
              <th>Mệnh đề / Nhận định</th>
              <th style="width: 52px; text-align: center;">Đúng</th>
              <th style="width: 52px; text-align: center;">Sai</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>`
          : ''
      }
    </div>`;
}

function renderMatchingQuestionHtml(q, displayNum) {
  const leftItems = Array.isArray(q.leftItems) ? q.leftItems : [];
  const rightEntries = Object.entries(q.rightOptions || {});
  const maxRows = Math.max(leftItems.length, rightEntries.length);

  let rowsHtml = '';
  for (let i = 0; i < maxRows; i += 1) {
    const left = leftItems[i];
    const right = rightEntries[i];
    rowsHtml += `
      <tr>
        <td>${left ? `<strong>${escapeHtml(left.id ?? i + 1)}.</strong> ${formatMultiline(left.text || '')}` : ''}</td>
        <td>${right ? `<strong>${escapeHtml(right[0])}.</strong> ${formatMultiline(right[1] || '')}` : ''}</td>
      </tr>`;
  }

  const answerBlanks = leftItems
    .map((item, idx) => `<strong>${escapeHtml(item.id ?? idx + 1)}</strong> – ____`)
    .join('&nbsp;&nbsp;&nbsp;&nbsp;');

  return `
    <div class="q-block avoid-break">
      <div class="q-prompt">
        <span class="q-num">Câu ${displayNum}.</span> ${formatMultiline(q.prompt || '')}
      </div>
      ${q.passage ? `<div class="q-passage">${formatMultiline(q.passage)}</div>` : ''}
      <table class="vsat-table matching-table">
        <thead>
          <tr>
            <th style="width: 50%;">Cột A</th>
            <th style="width: 50%;">Cột B</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      ${
        answerBlanks
          ? `<div class="short-answer-line">Trả lời ghép nối: ${answerBlanks}</div>`
          : ''
      }
    </div>`;
}

function renderShortQuestionHtml(q, displayNum) {
  return `
    <div class="q-block avoid-break">
      <div class="q-prompt">
        <span class="q-num">Câu ${displayNum}.</span> ${formatMultiline(q.prompt || '')}
      </div>
      ${q.passage ? `<div class="q-passage">${formatMultiline(q.passage)}</div>` : ''}
      <div class="short-answer-line">
        Đáp án của thí sinh: ....................................................................................
      </div>
    </div>`;
}

function renderQuestionHtml(q, displayNum) {
  switch (q?.type) {
    case 'tf':
      return renderTfQuestionHtml(q, displayNum);
    case 'matching':
      return renderMatchingQuestionHtml(q, displayNum);
    case 'short':
      return renderShortQuestionHtml(q, displayNum);
    case 'mcq':
    default:
      return renderMcqQuestionHtml(q, displayNum);
  }
}

function formatQuestionAnswerText(q) {
  if (!q) return '—';

  if (q.type === 'tf' && Array.isArray(q.statements)) {
    return q.statements
      .map((st, idx) => {
        const label = st.label || String.fromCharCode(97 + idx);
        return `${label}) ${st.answer ? 'Đúng' : 'Sai'}`;
      })
      .join('  |  ');
  }

  if (q.type === 'matching' && q.answer && typeof q.answer === 'object') {
    return Object.entries(q.answer)
      .map(([k, v]) => `${k}-${v}`)
      .join('  |  ');
  }

  if (q.answer !== undefined && q.answer !== null && q.answer !== '') {
    return String(q.answer);
  }

  return '—';
}

export function buildExamPrintHtml(exam, subject = null) {
  if (!exam) {
    throw new Error('Không có dữ liệu đề thi để xuất PDF.');
  }

  const subjectName = subject?.name || exam.subjectName || 'V-SAT';
  const examTitle = exam.title || 'Đề thi V-SAT';
  const examCode = exam.code || '';
  const duration = exam.duration || '';
  const sections = Array.isArray(exam.sections) ? exam.sections : [];

  let runningNum = 0;
  const answerRows = [];

  const sectionsHtml = sections
    .map((section) => {
      const questions = Array.isArray(section.questions) ? section.questions : [];
      const questionsHtml = questions
        .map((q) => {
          runningNum += 1;
          const qNum = q.number ?? runningNum;
          answerRows.push({
            qNum,
            answerText: formatQuestionAnswerText(q),
            explanation: q.explanation || '',
          });
          return renderQuestionHtml(q, qNum);
        })
        .join('');

      return `
        <section class="exam-section">
          ${section.title ? `<h2 class="section-title">${escapeHtml(section.title)}</h2>` : ''}
          ${section.description ? `<p class="section-desc">${formatMultiline(section.description)}</p>` : ''}
          ${section.passage ? `<div class="section-passage">${formatMultiline(section.passage)}</div>` : ''}
          ${questionsHtml}
        </section>`;
    })
    .join('');

  const answerKeyHtml = answerRows.length
    ? `
      <div class="answer-page">
        <div class="answer-header">
          <h2>ĐÁP ÁN CHI TIẾT</h2>
          <p>${escapeHtml(examTitle)}${examCode ? ` • ${escapeHtml(examCode)}` : ''} — Môn ${escapeHtml(subjectName)}</p>
        </div>
        <table class="vsat-table answer-table">
          <thead>
            <tr>
              <th style="width: 72px; text-align: center;">Câu</th>
              <th style="width: 240px;">Đáp án</th>
              <th>Ghi chú / Giải thích</th>
            </tr>
          </thead>
          <tbody>
            ${answerRows
              .map(
                (row) => `
              <tr class="avoid-break">
                <td style="text-align: center; font-weight: 700;">Câu ${escapeHtml(row.qNum)}</td>
                <td style="font-weight: 700;">${escapeHtml(row.answerText)}</td>
                <td>${row.explanation ? formatMultiline(row.explanation) : '—'}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>`
    : '';

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(examTitle)} - ${escapeHtml(subjectName)}</title>
  <style>
    @page {
      size: A4;
      margin: 16mm 15mm 18mm 15mm;
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      padding: 0;
      font-family: "Be Vietnam Pro", "Nunito", "Segoe UI", Arial, sans-serif;
      font-size: 11pt;
      line-height: 1.5;
      color: #111827;
      background: #ffffff;
    }

    .print-header {
      border-bottom: 2px solid #111827;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }

    .header-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      font-size: 9.5pt;
      font-weight: 700;
      text-transform: uppercase;
      color: #374151;
    }

    .exam-title {
      margin: 8px 0 4px;
      font-size: 15pt;
      font-weight: 800;
      text-align: center;
      text-transform: uppercase;
      color: #0f172a;
    }

    .exam-meta {
      text-align: center;
      font-size: 10pt;
      font-weight: 600;
      color: #374151;
    }

    .student-line {
      margin-top: 10px;
      display: flex;
      justify-content: space-between;
      gap: 16px;
      font-size: 10pt;
      color: #1f2937;
    }

    .exam-section {
      margin-top: 14px;
    }

    .section-title {
      margin: 0 0 4px;
      font-size: 11.5pt;
      font-weight: 800;
      color: #0f172a;
      text-transform: uppercase;
      border-left: 4px solid #1cb0f6;
      padding-left: 8px;
    }

    .section-desc {
      margin: 0 0 8px;
      font-size: 10pt;
      font-style: italic;
      color: #4b5563;
    }

    .section-passage,
    .q-passage {
      margin: 8px 0 10px;
      padding: 10px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      background: #f8fafc;
      font-size: 10.5pt;
      line-height: 1.55;
      text-align: justify;
    }

    .q-block {
      margin-bottom: 12px;
    }

    .q-prompt {
      font-size: 10.8pt;
      margin-bottom: 6px;
    }

    .q-num {
      font-weight: 800;
      color: #0f172a;
    }

    .mcq-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px 16px;
      padding-left: 12px;
    }

    .mcq-opt {
      display: flex;
      gap: 5px;
      align-items: baseline;
      font-size: 10.5pt;
    }

    .mcq-key {
      font-weight: 700;
    }

    .vsat-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 6px;
      font-size: 10pt;
    }

    .vsat-table th,
    .vsat-table td {
      border: 1px solid #475569;
      padding: 5px 8px;
      vertical-align: top;
      text-align: left;
    }

    .vsat-table th {
      background: #f1f5f9;
      font-weight: 700;
    }

    .tf-label {
      text-align: center;
      font-weight: 700;
    }

    .tf-box {
      text-align: center;
    }

    .short-answer-line {
      margin-top: 6px;
      padding-left: 12px;
      font-size: 10.2pt;
      color: #374151;
    }

    .empty-notice {
      margin-top: 24px;
      padding: 18px;
      border: 1px dashed #94a3b8;
      border-radius: 8px;
      text-align: center;
      color: #475569;
    }

    .answer-page {
      page-break-before: always;
      break-before: page;
    }

    .answer-header {
      border-bottom: 2px solid #111827;
      padding-bottom: 8px;
      margin-bottom: 12px;
      text-align: center;
    }

    .answer-header h2 {
      margin: 0;
      font-size: 14pt;
      font-weight: 800;
    }

    .answer-header p {
      margin: 4px 0 0;
      font-size: 10pt;
      color: #4b5563;
    }

    .avoid-break {
      page-break-inside: avoid;
      break-inside: avoid;
    }

    @media print {
      .no-print {
        display: none !important;
      }
    }
  </style>
</head>
<body>
  <header class="print-header">
    <div class="header-top">
      <span>KỲ THI ĐÁNH GIÁ ĐẦU VÀO ĐẠI HỌC V-SAT</span>
      <span>MÔN: ${escapeHtml(subjectName)}</span>
    </div>
    <h1 class="exam-title">${escapeHtml(examTitle)}</h1>
    <div class="exam-meta">
      ${[examCode ? `Mã đề: ${escapeHtml(examCode)}` : '', duration ? `Thời gian: ${escapeHtml(duration)}` : '']
        .filter(Boolean)
        .join('  •  ')}
    </div>
    <div class="student-line">
      <span>Họ và tên thí sinh: ................................................................</span>
      <span>Số báo danh: ............................</span>
    </div>
  </header>

  <main>
    ${
      sectionsHtml ||
      '<div class="empty-notice">Đề thi chưa có nội dung câu hỏi chi tiết.</div>'
    }
  </main>

  ${answerKeyHtml}
</body>
</html>`;
}

export function exportExamToPdf(exam, subject = null) {
  const html = buildExamPrintHtml(exam, subject);

  if (typeof document === 'undefined') return false;

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.opacity = '0';

  document.body.appendChild(iframe);

  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 600);
  };

  try {
    const win = iframe.contentWindow;
    const doc = win?.document || iframe.contentDocument;
    if (!doc || !win) {
      cleanup();
      return false;
    }

    doc.open();
    doc.write(html);
    doc.close();

    win.onafterprint = cleanup;
    window.setTimeout(() => {
      try {
        win.focus();
        win.print();
      } finally {
        window.setTimeout(cleanup, 2000);
      }
    }, 150);

    return true;
  } catch {
    cleanup();
    return false;
  }
}
