import { createGeneralVsatParser } from './generalVsatParser.mjs';
import { parseNguVanExamText } from './nguvanParser.mjs';
import { parseTiengAnhExamText } from './tienganhParser.mjs';

export const SUBJECT_PARSERS = {
  'tieng-anh': parseTiengAnhExamText,
  'ngu-van': parseNguVanExamText,
  toan: createGeneralVsatParser({
    subjectId: 'math',
    subjectSlug: 'toan',
    subjectName: 'Toán học',
    codePrefix: 'toan',
    durationSeconds: 90 * 60,
  }),
  'vat-li': createGeneralVsatParser({
    subjectId: 'physics',
    subjectSlug: 'vat-li',
    subjectName: 'Vật lí',
    codePrefix: 'vatli',
    durationSeconds: 60 * 60,
  }),
  'hoa-hoc': createGeneralVsatParser({
    subjectId: 'chemistry',
    subjectSlug: 'hoa-hoc',
    subjectName: 'Hóa học',
    codePrefix: 'hoahoc',
    durationSeconds: 60 * 60,
  }),
  'sinh-hoc': createGeneralVsatParser({
    subjectId: 'biology',
    subjectSlug: 'sinh-hoc',
    subjectName: 'Sinh học',
    codePrefix: 'sinhhoc',
    durationSeconds: 60 * 60,
  }),
  'lich-su': createGeneralVsatParser({
    subjectId: 'history',
    subjectSlug: 'lich-su',
    subjectName: 'Lịch sử',
    codePrefix: 'lichsu',
    durationSeconds: 60 * 60,
  }),
  'dia-li': createGeneralVsatParser({
    subjectId: 'geography',
    subjectSlug: 'dia-li',
    subjectName: 'Địa lí',
    codePrefix: 'diali',
    durationSeconds: 60 * 60,
  }),
};

export function getParserForSubject(subject) {
  const key = subject?.parserKey || subject?.slug || subject?.examFolder;
  if (!key) return null;
  return SUBJECT_PARSERS[key] || null;
}
