import {
  VALID_MATCHING_ANSWERS,
  VALID_MCQ_ANSWERS,
  VALID_SUBJECT_SLUGS,
  VALID_TF_ANSWERS,
} from './examSchema.mjs';
import {
  gradeShortAnswer,
  parseShortAnswerNumber,
} from '../src/utils/shortAnswerGrader.js';

const PIPE_ANSWER_LEAK_RE =
  /(?:\|\s*[a-dA-D1-4]\s*[).:\-–]\s*(?:True|False|T|F|Đúng|Sai|Đ|S)\b)|(?:[a-dA-D1-4]\s*[).:\-–]\s*(?:True|False|T|F|Đúng|Sai|Đ|S)\b\s*\|)|(?:\|\s*[1-4]\s*(?:[-–:]|→)\s*[A-F]\b)/i;

const TABLE_HEADER_LEAK_RE =
  /(?:^|\n)\s*(?:Messages\s*\/\s*Notices\s*\/\s*Advertisements?|Statements(?:\s+(?:T\s+F|Đúng\s+Sai))?|Sentence\s+beginnings|Possible\s+endings)\s*(?:\n|$)/i;

const CONTROL_CHAR_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

const MULTI_BULLET_TF_LEAK_RE = /(?:^|\n|\s)[•\-*]?\s*Ý\s*[234]\s*(?:[-–—:(]|\s+(?:TRUE|FALSE|ĐÚNG|SAI))/i;
const MULTI_BULLET_MATCH_LEAK_RE = /(?:^|\n)\s*[•\-*]?\s*[234]\s*(?:[-–—→>]|\s)+\s*[A-F]\s*:/i;

const GENERIC_FALLBACK_RE =
  /^(?:Đáp án chuẩn:\s*(?:TRUE|FALSE|ĐÚNG|SAI)|Đáp án đúng là\s+[A-D]|Ghép\s+[1-4]\s*[–-]\s*[A-F]|Nhận định\s+[1-4]\s+của\s+Câu)\b/i;

const EMPTY_LEAD_IN_RE =
  /^\s*Đọc\s+(?:đoạn\s+trích|văn\s+bản|nhận\s+định|ngữ\s+liệu|bài\s+thơ|đoạn\s+thơ|đoạn\s+văn)[^\n:]{0,120}:\s*/i;

function detectExplicitTfInExplanation(exp = '') {
  const clean = String(exp || '').trim();
  if (!clean) return null;
  const m = clean.match(
    /^\s*(?:[-•*]\s*)?(?:Ý\s*[1-4]\s*[—–\-:]\s*)?(?:\*\*)?(TRUE|FALSE|ĐÚNG|SAI)\b(?:\s*\([TFĐS]\))?/i
  );
  if (!m) return null;
  const tok = m[1].toLowerCase();
  if (tok === 'true' || tok === 'đúng') return 'TRUE';
  if (tok === 'false' || tok === 'sai') return 'FALSE';
  return null;
}

function detectExplicitMcqInExplanation(exp = '') {
  const clean = String(exp || '').trim();
  if (!clean) return null;
  const m = clean.match(/^\s*(?:Đáp án(?:\s*đúng)?|Answer)\s*[:\-–—]?\s*([A-D])\b/i);
  return m ? m[1].toUpperCase() : null;
}

function checkTextCleanliness(
  errors,
  value,
  location,
  fieldName,
  { checkMultiTf = false, checkMultiMatch = false } = {}
) {
  const str = String(value || '');
  if (!str.trim()) return;

  if (CONTROL_CHAR_RE.test(str)) {
    errors.push({
      rule: 'CONTROL_CHAR_LEAK',
      location,
      message: `${fieldName} chứa ký tự điều khiển bị lỗi (control character).`,
    });
  }
  if (PIPE_ANSWER_LEAK_RE.test(str)) {
    errors.push({
      rule: 'PIPE_ANSWER_LEAK',
      location,
      message: `${fieldName} bị rò rỉ chuỗi bảng đáp án dạng pipe ("| 2. F ...").`,
    });
  }
  if (TABLE_HEADER_LEAK_RE.test(str)) {
    errors.push({
      rule: 'TABLE_HEADER_LEAK',
      location,
      message: `${fieldName} còn chứa tiêu đề bảng rác ("Statements" / "T F").`,
    });
  }
  if (checkMultiTf && MULTI_BULLET_TF_LEAK_RE.test(str)) {
    errors.push({
      rule: 'MULTI_EXPLANATION_DUMP',
      location,
      message: `${fieldName} bị dồn nhãn giải thích của nhiều ý (chứa "Ý 2/3/4").`,
    });
  }
  if (checkMultiMatch && MULTI_BULLET_MATCH_LEAK_RE.test(str)) {
    errors.push({
      rule: 'MULTI_MATCH_DUMP',
      location,
      message: `${fieldName} bị dồn lời giải của nhiều cặp ghép.`,
    });
  }
}

function validateOptionalTextField(errors, value, location, fieldLabel) {
  if (value === undefined || value === null) return;
  if (typeof value !== 'string') {
    errors.push({
      rule: 'INVALID_TEXT_FIELD',
      location,
      message: `Trường ${fieldLabel} phải là chuỗi văn bản.`,
    });
    return;
  }
  checkTextCleanliness(errors, value, location, fieldLabel);
}

function validateOptionalPassageMeta(errors, obj, location) {
  if (!obj || typeof obj !== 'object') return;
  validateOptionalTextField(errors, obj.instruction, location, 'instruction');
  validateOptionalTextField(errors, obj.title, location, 'title');
  validateOptionalTextField(errors, obj.passageTitle, location, 'passageTitle');
  validateOptionalTextField(errors, obj.intro, location, 'intro');
  validateOptionalTextField(errors, obj.source, location, 'source');
}

function validateOptionalMediaAndNotes(errors, obj, location) {
  if (!obj || typeof obj !== 'object') return;
  if (obj.notes !== undefined && obj.notes !== null) {
    const isValidString = typeof obj.notes === 'string';
    const isValidArray =
      Array.isArray(obj.notes) && obj.notes.every((n) => typeof n === 'string');
    if (!isValidString && !isValidArray) {
      errors.push({
        rule: 'INVALID_NOTES_FORMAT',
        location,
        message: 'Trường notes phải là chuỗi hoặc mảng chuỗi.',
      });
    } else {
      const joined = Array.isArray(obj.notes) ? obj.notes.join('\n') : obj.notes;
      checkTextCleanliness(errors, joined, location, 'notes');
    }
  }

  if (obj.image !== undefined && obj.image !== null) {
    if (typeof obj.image !== 'string' || !obj.image.trim()) {
      errors.push({
        rule: 'INVALID_IMAGE_FORMAT',
        location,
        message: 'Trường image phải là đường dẫn chuỗi hợp lệ.',
      });
    }
  }

  if (obj.imageCaption !== undefined && obj.imageCaption !== null) {
    if (typeof obj.imageCaption !== 'string') {
      errors.push({
        rule: 'INVALID_IMAGE_CAPTION_FORMAT',
        location,
        message: 'Trường imageCaption phải là chuỗi văn bản.',
      });
    } else {
      checkTextCleanliness(errors, obj.imageCaption, location, 'imageCaption');
    }
  }

  if (obj.images !== undefined && obj.images !== null) {
    const validImages =
      Array.isArray(obj.images) &&
      obj.images.every(
        (img) =>
          img && typeof img === 'object' && typeof img.url === 'string' && img.url.trim().length > 0
      );
    if (!validImages) {
      errors.push({
        rule: 'INVALID_IMAGES_FORMAT',
        location,
        message: 'Trường images phải là mảng các object chứa url hợp lệ.',
      });
    }
  }

  if (obj.tables !== undefined && obj.tables !== null) {
    if (!Array.isArray(obj.tables)) {
      errors.push({
        rule: 'INVALID_TABLES_FORMAT',
        location,
        message: 'Trường tables phải là mảng các bảng số liệu.',
      });
    } else {
      obj.tables.forEach((tbl, tIdx) => {
        const tLoc = `${location} • Bảng ${tIdx + 1}`;
        const validHeaders =
          Array.isArray(tbl?.headers) &&
          tbl.headers.length > 0 &&
          tbl.headers.every((h) => typeof h === 'string' || typeof h === 'number');
        const validRows =
          Array.isArray(tbl?.rows) &&
          tbl.rows.every(
            (row) =>
              Array.isArray(row) &&
              row.every((cell) => typeof cell === 'string' || typeof cell === 'number')
          );
        if (!tbl || typeof tbl !== 'object' || !validHeaders || !validRows) {
          errors.push({
            rule: 'INVALID_TABLES_FORMAT',
            location: tLoc,
            message: 'Bảng số liệu phải có headers (mảng không rỗng) và rows (mảng 2 chiều).',
          });
        } else {
          if (tbl.title !== undefined && tbl.title !== null) {
            validateOptionalTextField(errors, tbl.title, tLoc, 'tables.title');
          }
          tbl.headers.forEach((h) => checkTextCleanliness(errors, String(h), tLoc, 'tables.headers'));
          tbl.rows.forEach((row) =>
            row.forEach((cell) => checkTextCleanliness(errors, String(cell), tLoc, 'tables.rows'))
          );
        }
      });
    }
  }
}

function trackQuestionId(errors, seenIds, id, location) {
  if (id === undefined || id === null || !String(id).trim()) return;
  const key = String(id).trim();
  if (seenIds.has(key)) {
    errors.push({
      rule: 'DUPLICATE_QUESTION_ID',
      location,
      message: `Trùng ID câu hỏi "${key}" (đã xuất hiện ở ${seenIds.get(key)}).`,
    });
  } else {
    seenIds.set(key, location);
  }
}

function trackSubitemId(errors, seenSubIds, id, location) {
  if (id === undefined || id === null || id === '') return;
  const key = String(id);
  if (seenSubIds.has(key)) {
    errors.push({
      rule: 'DUPLICATE_SUBITEM_ID',
      location,
      message: `Trùng ID mục con "${key}" trong cùng câu hỏi.`,
    });
  } else {
    seenSubIds.add(key);
  }
}

function validateTfStatement(errors, st, qLabel, stIdx, { checkMultiTf = true } = {}) {
  const loc = `${qLabel} • Ý ${st?.index ?? stIdx + 1}`;
  if (!st?.text || !String(st.text).trim()) {
    errors.push({
      rule: 'EMPTY_STATEMENT_TEXT',
      location: loc,
      message: 'Thiếu nội dung nhận định.',
    });
  } else {
    checkTextCleanliness(errors, st.text, loc, 'Nội dung nhận định');
  }

  if (!VALID_TF_ANSWERS.includes(st?.correctAnswer)) {
    errors.push({
      rule: 'INVALID_TF_ANSWER',
      location: loc,
      message: `Đáp án chuẩn không hợp lệ ("${st?.correctAnswer ?? ''}"), phải là TRUE hoặc FALSE.`,
    });
  }

  if (st?._answerConflict) {
    errors.push({
      rule: 'ANSWER_EXPLANATION_MISMATCH',
      location: loc,
      message: `Lệch đáp án: bảng đáp án ghi ${st._answerConflict.summaryAnswer} nhưng lời giải ghi ${st._answerConflict.explanationAnswer}.`,
    });
  }

  const exp = String(st?.explanationVi || '').trim();
  if (!exp) {
    errors.push({
      rule: 'MISSING_EXPLANATION_VI',
      location: loc,
      message: 'Thiếu giải thích chi tiết bằng tiếng Việt (explanationVi).',
    });
  } else {
    if (GENERIC_FALLBACK_RE.test(exp)) {
      errors.push({
        rule: 'GENERIC_EXPLANATION_FALLBACK',
        location: loc,
        message: 'Giải thích đang dùng chuỗi fallback mặc định thay vì lời giải thật.',
      });
    }
    checkTextCleanliness(errors, exp, loc, 'explanationVi', {
      checkMultiTf: checkMultiTf && (st?.index ?? stIdx + 1) === 1,
    });

    const explicitInExp = detectExplicitTfInExplanation(exp);
    if (explicitInExp && st?.correctAnswer && explicitInExp !== st.correctAnswer) {
      errors.push({
        rule: 'ANSWER_EXPLANATION_MISMATCH',
        location: loc,
        message: `Lệch đáp án: correctAnswer="${st.correctAnswer}" nhưng explanationVi ghi "${explicitInExp}".`,
      });
    }
  }
}

export function validateExamRecord(exam, { fileName = 'unknown.json', subjectSlug = '' } = {}) {
  const errors = [];
  const warnings = [];

  if (!exam || typeof exam !== 'object' || Array.isArray(exam) || !exam.parts) {
    return {
      valid: false,
      fileName,
      subjectSlug,
      errors: [{ rule: 'INVALID_RECORD', location: fileName, message: 'Bản ghi đề thi không hợp lệ.' }],
      warnings,
    };
  }

  // 0. Check exam metadata & subject consistency
  if (!exam.id || !String(exam.id).trim()) {
    errors.push({
      rule: 'MISSING_EXAM_METADATA',
      location: fileName,
      message: 'Thiếu trường "id" của đề thi.',
    });
  }
  if (!exam.title || !String(exam.title).trim()) {
    errors.push({
      rule: 'MISSING_EXAM_METADATA',
      location: fileName,
      message: 'Thiếu trường "title" của đề thi.',
    });
  }

  const declaredSubject = exam.subjectSlug || exam.subject || '';
  if (declaredSubject) {
    if (!VALID_SUBJECT_SLUGS.includes(declaredSubject)) {
      errors.push({
        rule: 'INVALID_EXAM_SUBJECT',
        location: fileName,
        message: `Mã môn "${declaredSubject}" không thuộc danh sách môn hợp lệ (${VALID_SUBJECT_SLUGS.join(', ')}).`,
      });
    } else if (subjectSlug && declaredSubject !== subjectSlug) {
      errors.push({
        rule: 'INVALID_EXAM_SUBJECT',
        location: fileName,
        message: `Đề ghi môn "${declaredSubject}" nhưng đang nằm trong thư mục "${subjectSlug}".`,
      });
    }
  }

  const seenQuestionIds = new Map();
  const { part1 = [], part2 = [], part3 = [], part4 = [] } = exam.parts;

  // 1. Check all 4 Parts present
  if (!Array.isArray(part1) || part1.length === 0) {
    errors.push({ rule: 'MISSING_PART', location: 'Part 1', message: 'Thiếu dữ liệu Part 1.' });
  }
  if (!Array.isArray(part2) || part2.length === 0) {
    errors.push({ rule: 'MISSING_PART', location: 'Part 2', message: 'Thiếu dữ liệu Part 2.' });
  }
  if (!Array.isArray(part3) || part3.length === 0) {
    errors.push({ rule: 'MISSING_PART', location: 'Part 3', message: 'Thiếu dữ liệu Part 3.' });
  }
  if (!Array.isArray(part4) || part4.length === 0) {
    errors.push({ rule: 'MISSING_PART', location: 'Part 4', message: 'Thiếu dữ liệu Part 4.' });
  }

  // 2. Validate Part 1 (T/F statements)
  const isNguVan = subjectSlug === 'ngu-van';
  const isStemScience =
    subjectSlug === 'vat-ly' ||
    subjectSlug === 'toan' ||
    subjectSlug === 'hoa-hoc' ||
    subjectSlug === 'sinh-hoc';
  (Array.isArray(part1) ? part1 : []).forEach((item, idx) => {
    const qLabel = `Part 1 Câu ${item?.number ?? idx + 1}`;
    trackQuestionId(errors, seenQuestionIds, item?.id, qLabel);
    validateOptionalMediaAndNotes(errors, item, qLabel);
    validateOptionalPassageMeta(errors, item, qLabel);

    const rawText = String(item?.content ?? item?.text ?? '').trim();
    if (!rawText) {
      errors.push({
        rule: 'EMPTY_PART1_TEXT',
        location: qLabel,
        message: 'Thiếu nội dung ngữ liệu/câu dẫn Part 1.',
      });
    } else {
      checkTextCleanliness(errors, rawText, qLabel, 'Ngữ liệu');
      if (isNguVan) {
        const hasEmptyLeadIn = EMPTY_LEAD_IN_RE.test(rawText);
        const strippedPassage = rawText.replace(EMPTY_LEAD_IN_RE, '').trim();
        const minLen = hasEmptyLeadIn ? 20 : 10;
        if (strippedPassage.length < minLen) {
          errors.push({
            rule: 'PART1_PASSAGE_TOO_SHORT',
            location: qLabel,
            message: `Ngữ liệu Part 1 quá ngắn (${strippedPassage.length} ký tự, yêu cầu >= ${minLen} ký tự).`,
          });
        }
      }
    }

    const stmts = Array.isArray(item?.statements) ? item.statements : [];
    if (stmts.length === 0) {
      errors.push({ rule: 'EMPTY_STATEMENTS', location: qLabel, message: 'Không có ý con (statements).' });
    } else if ((isNguVan || isStemScience) && stmts.length !== 4) {
      errors.push({
        rule: 'INVALID_STATEMENT_COUNT',
        location: qLabel,
        message: `Part 1 phải có đúng 4 nhận định (hiện tại: ${stmts.length}).`,
      });
    }

    const seenStmtIds = new Set();
    stmts.forEach((st, sIdx) => {
      trackSubitemId(errors, seenStmtIds, st?.id, `${qLabel} • Ý ${sIdx + 1}`);
      validateTfStatement(errors, st, qLabel, sIdx);
      if (isNguVan && st?.text) {
        const stLoc = `${qLabel} • Ý ${st?.index ?? sIdx + 1}`;
        const stText = String(st.text);
        if (/\(Trích\b/i.test(stText)) {
          errors.push({
            rule: 'STATEMENT_CONTAINS_CITATION',
            location: stLoc,
            message: 'Nhận định bị dính phần trích nguồn "(Trích ...)" từ đoạn trích.',
          });
        }
        if (stText.length > 350) {
          errors.push({
            rule: 'STATEMENT_TOO_LONG',
            location: stLoc,
            message: `Nhận định quá dài (${stText.length} > 350 ký tự), có thể bị dính đoạn trích.`,
          });
        }
        if (/(?:^|\s)[a-d]\)\s|\n\s*[a-d][).]\s/i.test(stText)) {
          errors.push({
            rule: 'STATEMENT_MARKER_LEAK',
            location: stLoc,
            message: 'Nhận định còn dính ký hiệu a)/b)/c)/d) bên trong.',
          });
        }
      }
    });
  });

  // 3. Validate Part 2 (T/F groups + MCQ)
  let part2QuestionCount = 0;
  (Array.isArray(part2) ? part2 : []).forEach((cluster, cIdx) => {
    const cLabel = part2.length > 1 ? `Part 2 Cụm ${cIdx + 1}` : 'Part 2';
    trackQuestionId(errors, seenQuestionIds, cluster?.id, cLabel);
    validateOptionalMediaAndNotes(errors, cluster, cLabel);
    validateOptionalPassageMeta(errors, cluster, cLabel);

    if (cluster?.content !== undefined && cluster?.content !== null) {
      validateOptionalTextField(errors, cluster.content, cLabel, 'Ngữ liệu Part 2 (content)');
    }

    if (isNguVan) {
      const paras = Array.isArray(cluster?.paragraphs) ? cluster.paragraphs : [];
      const contentStr = typeof cluster?.content === 'string' ? cluster.content.trim() : '';
      const hasClusterText = Boolean(contentStr) || paras.length > 0;
      if (!hasClusterText) {
        errors.push({
          rule: 'EMPTY_PART2_PASSAGE',
          location: cLabel,
          message: 'Cụm ngữ liệu Part 2 không có nội dung đoạn trích.',
        });
      } else {
        const segmentsToCheck = contentStr ? [contentStr] : paras;
        segmentsToCheck.forEach((para, pIdx) => {
          const pStr = String(para || '').trim();
          if (
            /Cụm\s*ngữ\s*liệu\s*\d+/i.test(pStr) ||
            /Đọc\s+đoạn\s+trích\s+sau\s+và\s+trả\s+lời\s+các\s+câu\s+hỏi/i.test(pStr) ||
            /^\s*(?:Cụm\s*(?:ngữ\s*liệu\s*)?\d+|Ngữ\s*liệu\s*\d+)\s*[.:–—-]*\s*$/i.test(pStr)
          ) {
            errors.push({
              rule: 'PART2_CLUSTER_LABEL_LEAK',
              location: `${cLabel} • Đoạn ${pIdx + 1}`,
              message: 'Ngữ liệu Part 2 còn dính nhãn cụm hoặc câu dẫn hướng dẫn.',
            });
          } else {
            checkTextCleanliness(errors, pStr, `${cLabel} • Đoạn ${pIdx + 1}`, 'Ngữ liệu Part 2');
          }
        });
      }
      if (!Array.isArray(cluster?.mcq) || cluster.mcq.length === 0) {
        errors.push({
          rule: 'EMPTY_PART2_CLUSTER_MCQ',
          location: cLabel,
          message: 'Cụm ngữ liệu Part 2 không có câu hỏi trắc nghiệm nào.',
        });
      }
    }

    (cluster?.tfGroups || []).forEach((grp) => {
      part2QuestionCount += 1;
      const gLabel = `${cLabel} Câu ${grp.number}`;
      trackQuestionId(errors, seenQuestionIds, grp?.id, gLabel);
      const seenGrpStmtIds = new Set();
      (grp.statements || []).forEach((st, sIdx) => {
        trackSubitemId(errors, seenGrpStmtIds, st?.id, `${gLabel} • Ý ${sIdx + 1}`);
        validateTfStatement(errors, st, gLabel, sIdx);
      });
    });

    (cluster?.mcq || []).forEach((q, qIdx) => {
      part2QuestionCount += 1;
      const qLabel = `${cLabel} Câu ${q?.number ?? qIdx + 1}`;
      trackQuestionId(errors, seenQuestionIds, q?.id, qLabel);
      validateOptionalMediaAndNotes(errors, q, qLabel);
      validateOptionalPassageMeta(errors, q, qLabel);

      if (!q?.question || !String(q.question).trim()) {
        errors.push({
          rule: 'EMPTY_MCQ_QUESTION',
          location: qLabel,
          message: 'Thiếu nội dung câu hỏi trắc nghiệm.',
        });
      } else {
        checkTextCleanliness(errors, q.question, qLabel, 'Câu hỏi');
      }

      if (q?.content) {
        checkTextCleanliness(errors, q.content, qLabel, 'Đoạn trích câu hỏi (content)');
      }
      if (q?.passage) {
        checkTextCleanliness(errors, q.passage, qLabel, 'Đoạn trích câu hỏi');
      }
      if (q?.quote) {
        checkTextCleanliness(errors, q.quote, qLabel, 'Trích dẫn câu hỏi');
      }

      for (const optKey of VALID_MCQ_ANSWERS) {
        const optVal = String(q?.options?.[optKey] || '').trim();
        if (!optVal) {
          errors.push({
            rule: 'EMPTY_MCQ_OPTION',
            location: `${qLabel} • Phương án ${optKey}`,
            message: `Thiếu nội dung phương án ${optKey}.`,
          });
        } else {
          checkTextCleanliness(errors, optVal, `${qLabel} • Phương án ${optKey}`, `Phương án ${optKey}`);
          if (isNguVan && /(?:^|\s)(?:Câu\s*\d+|PHẦN\s*(?:III|IV|3|4))\b/i.test(optVal)) {
            errors.push({
              rule: 'MCQ_OPTION_LEAK',
              location: `${qLabel} • Phương án ${optKey}`,
              message: `Phương án ${optKey} bị dính tiêu đề câu hỏi hoặc phần tiếp theo.`,
            });
          }
        }
      }

      if (!VALID_MCQ_ANSWERS.includes(q?.correctAnswer)) {
        errors.push({
          rule: 'INVALID_MCQ_ANSWER',
          location: qLabel,
          message: `Đáp án trắc nghiệm không hợp lệ ("${q?.correctAnswer ?? ''}").`,
        });
      }

      const exp = String(q?.explanationVi || '').trim();
      if (!exp) {
        errors.push({
          rule: 'MISSING_EXPLANATION_VI',
          location: qLabel,
          message: 'Thiếu giải thích chi tiết bằng tiếng Việt (explanationVi).',
        });
      } else {
        checkTextCleanliness(errors, exp, qLabel, 'explanationVi');
        const explicitMcq = detectExplicitMcqInExplanation(exp);
        if (explicitMcq && q?.correctAnswer && explicitMcq !== q.correctAnswer) {
          errors.push({
            rule: 'ANSWER_EXPLANATION_MISMATCH',
            location: qLabel,
            message: `Lệch đáp án: correctAnswer="${q.correctAnswer}" nhưng explanationVi ghi "${explicitMcq}".`,
          });
        }
      }
    });
  });

  if (Array.isArray(part2) && part2.length > 0 && part2QuestionCount === 0) {
    errors.push({
      rule: 'EMPTY_PART2_QUESTIONS',
      location: 'Part 2',
      message: 'Part 2 không có câu hỏi T/F hay MCQ nào.',
    });
  }

  // 4. Validate Part 3 (Matching 4x6)
  (Array.isArray(part3) ? part3 : []).forEach((item, idx) => {
    const qLabel = `Part 3 Câu ${item?.number ?? 16 + idx}`;
    trackQuestionId(errors, seenQuestionIds, item?.id, qLabel);
    validateOptionalMediaAndNotes(errors, item, qLabel);
    validateOptionalPassageMeta(errors, item, qLabel);

    if (isNguVan && (!item?.instruction || !String(item.instruction).trim())) {
      errors.push({
        rule: 'EMPTY_MATCHING_INSTRUCTION',
        location: qLabel,
        message: 'Thiếu đề dẫn câu hỏi ghép nối Part 3.',
      });
    }

    const part3Passage = item?.content ?? item?.passage;
    if (part3Passage !== undefined && part3Passage !== null) {
      if (typeof part3Passage !== 'string') {
        errors.push({
          rule: 'INVALID_PART3_PASSAGE',
          location: qLabel,
          message: 'Trường content/passage của Part 3 phải là chuỗi văn bản.',
        });
      } else {
        checkTextCleanliness(errors, part3Passage, qLabel, 'Ngữ liệu Part 3');
      }
    }

    const prompts = Array.isArray(item?.prompts) ? item.prompts : [];
    if (prompts.length === 0) {
      errors.push({ rule: 'EMPTY_MATCHING', location: qLabel, message: 'Không có cặp ghép nối.' });
    } else if ((isNguVan || isStemScience) && prompts.length !== 4) {
      errors.push({
        rule: 'INVALID_MATCHING_PROMPT_COUNT',
        location: qLabel,
        message: `Part 3 phải có đúng 4 mục cột trái (hiện tại: ${prompts.length}).`,
      });
    }

    const usedMatchAnswers = new Set();
    const seenPromptIds = new Set();
    prompts.forEach((p, pIdx) => {
      const pLoc = `${qLabel} • Cặp ${p?.index ?? pIdx + 1}`;
      trackSubitemId(errors, seenPromptIds, p?.id, pLoc);

      const pText = String(p?.text || '').trim();
      if (!pText) {
        errors.push({
          rule: 'EMPTY_MATCHING_PROMPT',
          location: pLoc,
          message: 'Thiếu nội dung mục cột trái.',
        });
      } else {
        checkTextCleanliness(errors, pText, pLoc, 'Vế trái');
        if (isNguVan && /(?:^|\s)(?:Câu\s*\d+\b|PHẦN\s*(?:I{1,3}|IV|[1-4])\b)/i.test(pText)) {
          errors.push({
            rule: 'MATCHING_HEADER_LEAK',
            location: pLoc,
            message: 'Mục cột trái bị dính tiêu đề Câu hoặc PHẦN tiếp theo.',
          });
        }
      }

      if (!VALID_MATCHING_ANSWERS.includes(p?.correctAnswer)) {
        errors.push({
          rule: 'INVALID_MATCHING_ANSWER',
          location: pLoc,
          message: `Đáp án ghép nối không hợp lệ ("${p?.correctAnswer ?? ''}").`,
        });
      } else if (isNguVan || isStemScience) {
        if (usedMatchAnswers.has(p.correctAnswer)) {
          errors.push({
            rule: 'DUPLICATE_MATCHING_ANSWER',
            location: pLoc,
            message: `Đáp án ghép nối bị trùng lặp ("${p.correctAnswer}").`,
          });
        }
        usedMatchAnswers.add(p.correctAnswer);
      }

      const exp = String(p?.explanationVi || '').trim();
      if (!exp) {
        errors.push({
          rule: 'MISSING_EXPLANATION_VI',
          location: pLoc,
          message: 'Thiếu giải thích chi tiết bằng tiếng Việt (explanationVi).',
        });
      } else {
        checkTextCleanliness(errors, exp, pLoc, 'explanationVi', {
          checkMultiMatch: (p?.index ?? pIdx + 1) === 1,
        });
      }
    });

    for (const optKey of VALID_MATCHING_ANSWERS) {
      const optVal = String(item?.options?.[optKey] || '').trim();
      const optLoc = `${qLabel} • Cột phải ${optKey}`;
      if (!optVal) {
        errors.push({
          rule: 'EMPTY_MATCHING_OPTION',
          location: optLoc,
          message: `Thiếu nội dung lựa chọn cột phải ${optKey}.`,
        });
      } else {
        checkTextCleanliness(errors, optVal, optLoc, `Cột phải ${optKey}`);
        if (isNguVan && /(?:^|\s)(?:Câu\s*\d+\b|PHẦN\s*(?:I{1,3}|IV|[1-4])\b)/i.test(optVal)) {
          errors.push({
            rule: 'MATCHING_HEADER_LEAK',
            location: optLoc,
            message: `Lựa chọn cột phải ${optKey} bị dính tiêu đề Câu hoặc PHẦN tiếp theo.`,
          });
        }
      }
    }
  });

  // 5. Validate Part 4 (Cloze / Short Answer / Literature Essay + Rubric)
  (Array.isArray(part4) ? part4 : []).forEach((p4, p4Idx) => {
    const p4Label = p4?.type === 'essay' ? `Part 4 Câu ${p4?.number ?? 21} (Viết văn)` : `Part 4 (${p4Idx + 1})`;
    trackQuestionId(errors, seenQuestionIds, p4?.id, p4Label);
    validateOptionalMediaAndNotes(errors, p4, p4Label);
    validateOptionalPassageMeta(errors, p4, p4Label);

    if (p4?.type === 'essay') {
      const eLabel = `Part 4 Câu ${p4?.number ?? 21} (Viết văn)`;
      if (p4?.content) {
        checkTextCleanliness(errors, p4.content, eLabel, 'Ngữ liệu dẫn nhập (content)');
      }
      if (p4?.leadInQuote) {
        checkTextCleanliness(errors, p4.leadInQuote, eLabel, 'Đoạn trích dẫn nhập');
      }
      if (p4?.passage) {
        checkTextCleanliness(errors, p4.passage, eLabel, 'Ngữ liệu dẫn nhập');
      }

      if (!p4?.prompt || !String(p4.prompt).trim()) {
        errors.push({
          rule: 'MISSING_ESSAY_PROMPT',
          location: eLabel,
          message: 'Thiếu đề bài viết văn.',
        });
      } else if (isNguVan && /\b(?:RUBRIC|ĐÁP\s+ÁN)\b/i.test(String(p4.prompt))) {
        errors.push({
          rule: 'ESSAY_PROMPT_LEAK',
          location: eLabel,
          message: 'Đề bài Câu 21 bị dính nội dung ĐÁP ÁN hoặc RUBRIC.',
        });
      }

      const rubric = p4?.rubric;
      if (
        !rubric ||
        typeof rubric !== 'object' ||
        !Number.isFinite(Number(rubric.maxScore)) ||
        Number(rubric.maxScore) <= 0 ||
        !Array.isArray(rubric.criteria) ||
        rubric.criteria.length !== 4
      ) {
        errors.push({
          rule: 'MISSING_LITERATURE_RUBRIC',
          location: eLabel,
          message: 'Đề Ngữ văn thiếu cấu trúc Rubric chấm bài hợp lệ (cần maxScore và đủ 4 tiêu chí).',
        });
      } else {
        if (subjectSlug === 'ngu-van' && Number(rubric.maxScore) !== 30) {
          errors.push({
            rule: 'INVALID_RUBRIC_MAX_SCORE',
            location: eLabel,
            message: `Rubric Ngữ văn phải có thang điểm tối đa 30đ (hiện tại: ${rubric.maxScore}).`,
          });
        }

        let criteriaSum = 0;
        rubric.criteria.forEach((c, cIdx) => {
          if (!c?.name || !Number.isFinite(Number(c?.maxPoints)) || Number(c.maxPoints) <= 0) {
            errors.push({
              rule: 'INVALID_RUBRIC_CRITERION',
              location: `${eLabel} • Tiêu chí ${cIdx + 1}`,
              message: 'Tiêu chí Rubric thiếu tên hoặc mức điểm tối đa hợp lệ.',
            });
          } else {
            criteriaSum += Number(c.maxPoints);
          }
        });

        if (Math.abs(criteriaSum - Number(rubric.maxScore)) > 0.01) {
          errors.push({
            rule: 'INVALID_RUBRIC_SCORE_SUM',
            location: eLabel,
            message: `Tổng điểm 4 tiêu chí (${criteriaSum}đ) không khớp maxScore (${rubric.maxScore}đ).`,
          });
        }

        if (!rubric.essayType || !String(rubric.essayType).trim()) {
          errors.push({
            rule: 'MISSING_RUBRIC_ESSAY_TYPE',
            location: eLabel,
            message: 'Rubric thiếu trường "- Dạng đề:" để chống lệch dạng.',
          });
        }

        if (!rubric.focusRequirement || !String(rubric.focusRequirement).trim()) {
          errors.push({
            rule: 'MISSING_RUBRIC_FOCUS_REQUIREMENT',
            location: eLabel,
            message: 'Rubric thiếu trường "- Trọng tâm bắt buộc (chống lệch dạng):".',
          });
        }

        if (typeof rubric.counterArgumentRequired !== 'boolean') {
          errors.push({
            rule: 'MISSING_RUBRIC_COUNTER_ARGUMENT_POLICY',
            location: eLabel,
            message: 'Rubric thiếu trường "- Phản đề: [Bắt buộc | Không bắt buộc]".',
          });
        }

        const contentCriterion = rubric.criteria.find((c) => c?.key === 'content') || rubric.criteria[2];
        if (!Array.isArray(contentCriterion?.requiredPoints) || contentCriterion.requiredPoints.length === 0) {
          warnings.push({
            rule: 'EMPTY_RUBRIC_REQUIRED_POINTS',
            location: eLabel,
            message: 'Tiêu chí 3 (Triển khai vấn đề) chưa có mục "- Các ý bắt buộc của riêng đề này:".',
          });
        }

        if (!Array.isArray(rubric.sampleOutlineVi) || rubric.sampleOutlineVi.length === 0) {
          warnings.push({
            rule: 'EMPTY_RUBRIC_OUTLINE',
            location: eLabel,
            message: 'Rubric chưa có dàn ý tham khảo (sampleOutlineVi).',
          });
        }

        if (!Array.isArray(rubric.evidenceExamplesVi) || rubric.evidenceExamplesVi.length === 0) {
          warnings.push({
            rule: 'EMPTY_RUBRIC_EVIDENCE_EXAMPLES',
            location: eLabel,
            message: 'Rubric chưa có gợi ý dẫn chứng tiêu biểu (evidenceExamplesVi).',
          });
        }

        if (!Array.isArray(rubric.penaltiesVi) || rubric.penaltiesVi.length === 0) {
          warnings.push({
            rule: 'EMPTY_RUBRIC_PENALTIES',
            location: eLabel,
            message: 'Rubric chưa có mục "Quy tắc trừ điểm bắt buộc:" (penaltiesVi).',
          });
        }
      }
    } else {
      const blanks = Array.isArray(p4?.blanks) ? p4.blanks : [];
      if (blanks.length === 0) {
        errors.push({
          rule: 'EMPTY_PART4_BLANKS',
          location: 'Part 4',
          message: 'Part 4 không có ô trống / câu trả lời ngắn nào.',
        });
      }
      if (p4?.type === 'cloze') {
        const clozeText = String(p4?.content ?? p4?.text ?? '');
        if (!clozeText.trim()) {
          errors.push({
            rule: 'EMPTY_CLOZE_TEXT',
            location: 'Part 4',
            message: 'Đoạn văn Part 4 (cloze) bị rỗng.',
          });
        }
        if (clozeText.includes('\t|\t')) {
          errors.push({
            rule: 'CLOZE_TAB_PIPE_LEAK',
            location: 'Part 4',
            message: 'Đoạn văn Part 4 còn chứa ký tự phân tách cột bảng (\\t|\\t).',
          });
        }
        for (let bIdx = 1; bIdx <= blanks.length; bIdx += 1) {
          if (!clozeText.includes(`{{${bIdx}}}`)) {
            errors.push({
              rule: 'MISSING_CLOZE_PLACEHOLDER',
              location: `Part 4 Ô ${bIdx}`,
              message: `Đoạn văn Part 4 thiếu vị trí chỗ trống {{${bIdx}}}.`,
            });
          }
        }
      }

      const seenBlankIds = new Set();
      blanks.forEach((b, bIdx) => {
        const bLoc = `Part 4 Câu ${b?.number ?? bIdx + 1}`;
        trackSubitemId(errors, seenBlankIds, b?.id, bLoc);
        validateOptionalMediaAndNotes(errors, b, bLoc);

        if (p4?.type === 'short-answer') {
          if (!b?.prompt || !String(b.prompt).trim()) {
            errors.push({
              rule: 'EMPTY_SHORT_ANSWER_PROMPT',
              location: bLoc,
              message: 'Thiếu nội dung câu hỏi trả lời ngắn (prompt).',
            });
          } else {
            checkTextCleanliness(errors, b.prompt, bLoc, 'prompt');
          }
          if (b?.unit !== undefined && b?.unit !== null && typeof b.unit !== 'string') {
            errors.push({
              rule: 'INVALID_SHORT_ANSWER_UNIT',
              location: bLoc,
              message: 'Trường unit phải là chuỗi văn bản.',
            });
          }
          if (b?.tolerance !== undefined && b?.tolerance !== null) {
            const tol = Number(b.tolerance);
            if (!Number.isFinite(tol) || tol < 0) {
              errors.push({
                rule: 'INVALID_SHORT_ANSWER_TOLERANCE',
                location: bLoc,
                message: 'Trường tolerance phải là số không âm hợp lệ.',
              });
            }
          }
          if (b?.acceptedAnswers !== undefined && b?.acceptedAnswers !== null) {
            const okAcc =
              Array.isArray(b.acceptedAnswers) &&
              b.acceptedAnswers.every(
                (v) => (typeof v === 'string' && v.trim().length > 0) || (typeof v === 'number' && Number.isFinite(v))
              );
            if (!okAcc) {
              errors.push({
                rule: 'INVALID_ACCEPTED_ANSWERS',
                location: bLoc,
                message: 'Trường acceptedAnswers phải là mảng chuỗi hoặc số hợp lệ.',
              });
            }
          }
        }
        if (
          b?.correctAnswer === undefined ||
          b?.correctAnswer === null ||
          !String(b.correctAnswer).trim()
        ) {
          errors.push({
            rule: 'MISSING_SHORT_ANSWER',
            location: bLoc,
            message: 'Thiếu đáp án chuẩn (correctAnswer).',
          });
        } else if (p4?.type === 'short-answer') {
          const canonStr = String(b.correctAnswer).trim();
          const parsedNum = parseShortAnswerNumber(canonStr);
          if (parsedNum === null) {
            errors.push({
              rule: 'NON_NUMERIC_SHORT_ANSWER',
              location: bLoc,
              message: `Đáp án trả lời ngắn "${canonStr}" không phải số hợp lệ với shortAnswerGrader.`,
            });
          } else {
            const dotCheck = gradeShortAnswer(canonStr, b);
            const commaCheck = gradeShortAnswer(canonStr.replace('.', ','), b);
            if (!dotCheck.isCorrect || !commaCheck.isCorrect) {
              errors.push({
                rule: 'SHORT_ANSWER_GRADER_MISMATCH',
                location: bLoc,
                message: `Đáp án "${canonStr}" không vượt qua kiểm định chéo với shortAnswerGrader.js.`,
              });
            }
          }
        }
        const exp = String(b?.explanationVi || '').trim();
        if (!exp) {
          errors.push({
            rule: 'MISSING_EXPLANATION_VI',
            location: bLoc,
            message: 'Thiếu giải thích chi tiết bằng tiếng Việt (explanationVi).',
          });
        } else {
          checkTextCleanliness(errors, exp, bLoc, 'explanationVi');
        }
      });
    }
  });

  if (subjectSlug === 'ngu-van' && Array.isArray(part4) && !part4.some((p4) => p4?.type === 'essay')) {
    errors.push({
      rule: 'MISSING_ESSAY_PART4',
      location: 'Part 4',
      message: 'Đề Ngữ văn thiếu câu viết văn (type: "essay") ở Part 4.',
    });
  }

  if (
    (subjectSlug === 'vat-ly' ||
      subjectSlug === 'toan' ||
      subjectSlug === 'hoa-hoc' ||
      subjectSlug === 'sinh-hoc') &&
    Array.isArray(part4) &&
    !part4.some((p4) => p4?.type === 'short-answer')
  ) {
    const subjLabel =
      subjectSlug === 'toan'
        ? 'Toán học'
        : subjectSlug === 'hoa-hoc'
          ? 'Hóa học'
          : subjectSlug === 'sinh-hoc'
            ? 'Sinh học'
            : 'Vật lí';
    errors.push({
      rule: 'MISSING_SHORT_ANSWER_PART4',
      location: 'Part 4',
      message: `Đề ${subjLabel} thiếu phần Trả lời ngắn (type: "short-answer") ở Part 4.`,
    });
  }

  return {
    valid: errors.length === 0,
    fileName,
    subjectSlug,
    errors,
    warnings,
  };
}

export function stripInternalValidationMeta(exam) {
  if (!exam?.parts) return exam;
  const cleanStatements = (stmts = []) =>
    stmts.map(({ _answerConflict, ...rest }) => rest);

  return {
    ...exam,
    parts: {
      part1: (exam.parts.part1 || []).map((item) => ({
        ...item,
        statements: cleanStatements(item.statements),
      })),
      part2: (exam.parts.part2 || []).map((cluster) => ({
        ...cluster,
        tfGroups: (cluster.tfGroups || []).map((grp) => ({
          ...grp,
          statements: cleanStatements(grp.statements),
        })),
      })),
      part3: exam.parts.part3 || [],
      part4: exam.parts.part4 || [],
    },
  };
}

export function formatValidationReport(reports = []) {
  const lines = [];
  for (const r of reports) {
    const status = r.valid ? 'PASS' : 'FAIL';
    lines.push(`[validate] ${status} ${r.subjectSlug}/${r.fileName} (${r.errors.length} errors, ${r.warnings.length} warnings)`);
    for (const err of r.errors) {
      lines.push(`  [ERROR][${err.rule}] ${err.location}: ${err.message}`);
    }
    for (const warn of r.warnings) {
      lines.push(`  [WARN][${warn.rule}] ${warn.location}: ${warn.message}`);
    }
  }
  return lines.join('\n');
}
