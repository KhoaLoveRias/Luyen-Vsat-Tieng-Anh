const PIPE_ANSWER_LEAK_RE =
  /(?:\|\s*[a-dA-D1-4]\s*[).:\-–]\s*(?:True|False|T|F|Đúng|Sai|Đ|S)\b)|(?:[a-dA-D1-4]\s*[).:\-–]\s*(?:True|False|T|F|Đúng|Sai|Đ|S)\b\s*\|)|(?:\|\s*[1-4]\s*(?:[-–:]|→)\s*[A-F]\b)/i;

const TABLE_HEADER_LEAK_RE =
  /(?:^|\n)\s*(?:Messages\s*\/\s*Notices\s*\/\s*Advertisements?|Statements(?:\s+(?:T\s+F|Đúng\s+Sai))?|Sentence\s+beginnings|Possible\s+endings)\s*(?:\n|$)/i;

const CONTROL_CHAR_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

const MULTI_BULLET_TF_LEAK_RE = /(?:^|\n|\s)[•\-*]?\s*Ý\s*[234]\s*(?:[-–—:(]|\s+(?:TRUE|FALSE|ĐÚNG|SAI))/i;
const MULTI_BULLET_MATCH_LEAK_RE = /(?:^|\n)\s*[•\-*]?\s*[234]\s*(?:[-–—→>]|\s)+\s*[A-F]\s*:/i;

const GENERIC_FALLBACK_RE =
  /^(?:Đáp án chuẩn:\s*(?:TRUE|FALSE|ĐÚNG|SAI)|Đáp án đúng là\s+[A-D]|Ghép\s+[1-4]\s*[–-]\s*[A-F]|Nhận định\s+[1-4]\s+của\s+Câu)\b/i;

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

function checkTextCleanliness(errors, value, location, fieldName, { checkMultiTf = false, checkMultiMatch = false } = {}) {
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

  if (st?.correctAnswer !== 'TRUE' && st?.correctAnswer !== 'FALSE') {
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
        message: 'Giải thích đang dùng chuỗi fallback mặc định thay vì lời giải thật từ PDF.',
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

export function validateExamRecord(exam, { fileName = 'unknown.pdf', subjectSlug = '' } = {}) {
  const errors = [];
  const warnings = [];

  if (!exam || typeof exam !== 'object' || !exam.parts) {
    return {
      valid: false,
      fileName,
      subjectSlug,
      errors: [{ rule: 'INVALID_RECORD', location: fileName, message: 'Bản ghi đề thi không hợp lệ.' }],
      warnings,
    };
  }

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
  part1.forEach((item, idx) => {
    const qLabel = `Part 1 Câu ${item?.number ?? idx + 1}`;
    checkTextCleanliness(errors, item?.text, qLabel, 'Ngữ liệu');
    const stmts = Array.isArray(item?.statements) ? item.statements : [];
    if (stmts.length === 0) {
      errors.push({ rule: 'EMPTY_STATEMENTS', location: qLabel, message: 'Không có ý con (statements).' });
    }
    stmts.forEach((st, sIdx) => validateTfStatement(errors, st, qLabel, sIdx));
  });

  // 3. Validate Part 2 (T/F groups + MCQ)
  let part2QuestionCount = 0;
  part2.forEach((cluster, cIdx) => {
    const cLabel = part2.length > 1 ? `Part 2 Cụm ${cIdx + 1}` : 'Part 2';
    (cluster?.tfGroups || []).forEach((grp) => {
      part2QuestionCount += 1;
      const gLabel = `${cLabel} Câu ${grp.number}`;
      (grp.statements || []).forEach((st, sIdx) => validateTfStatement(errors, st, gLabel, sIdx));
    });

    (cluster?.mcq || []).forEach((q, qIdx) => {
      part2QuestionCount += 1;
      const qLabel = `${cLabel} Câu ${q?.number ?? qIdx + 1}`;
      checkTextCleanliness(errors, q?.question, qLabel, 'Câu hỏi');
      if (!['A', 'B', 'C', 'D'].includes(q?.correctAnswer)) {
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

  if (part2.length > 0 && part2QuestionCount === 0) {
    errors.push({
      rule: 'EMPTY_PART2_QUESTIONS',
      location: 'Part 2',
      message: 'Part 2 không có câu hỏi T/F hay MCQ nào.',
    });
  }

  // 4. Validate Part 3 (Matching 4x6)
  part3.forEach((item, idx) => {
    const qLabel = `Part 3 Câu ${item?.number ?? 16 + idx}`;
    const prompts = Array.isArray(item?.prompts) ? item.prompts : [];
    if (prompts.length === 0) {
      errors.push({ rule: 'EMPTY_MATCHING', location: qLabel, message: 'Không có cặp ghép nối.' });
    }
    prompts.forEach((p, pIdx) => {
      const pLoc = `${qLabel} • Cặp ${p?.index ?? pIdx + 1}`;
      checkTextCleanliness(errors, p?.text, pLoc, 'Vế trái');
      if (!['A', 'B', 'C', 'D', 'E', 'F'].includes(p?.correctAnswer)) {
        errors.push({
          rule: 'INVALID_MATCHING_ANSWER',
          location: pLoc,
          message: `Đáp án ghép nối không hợp lệ ("${p?.correctAnswer ?? ''}").`,
        });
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
  });

  // 5. Validate Part 4 (Cloze / Short Answer / Literature Essay + Rubric)
  part4.forEach((p4) => {
    if (p4?.type === 'essay') {
      const eLabel = `Part 4 Câu ${p4?.number ?? 21} (Viết văn)`;
      if (!p4?.prompt || !String(p4.prompt).trim()) {
        errors.push({
          rule: 'MISSING_ESSAY_PROMPT',
          location: eLabel,
          message: 'Thiếu đề bài viết văn.',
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
        const clozeText = String(p4?.text || '');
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
      blanks.forEach((b, bIdx) => {
        const bLoc = `Part 4 Câu ${b?.number ?? bIdx + 1}`;
        if (!b?.correctAnswer || !String(b.correctAnswer).trim()) {
          errors.push({
            rule: 'MISSING_SHORT_ANSWER',
            location: bLoc,
            message: 'Thiếu đáp án chuẩn (correctAnswer).',
          });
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

  if (subjectSlug === 'ngu-van' && !part4.some((p4) => p4?.type === 'essay')) {
    errors.push({
      rule: 'MISSING_ESSAY_PART4',
      location: 'Part 4',
      message: 'Đề Ngữ văn thiếu câu viết văn (type: "essay") ở Part 4.',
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
