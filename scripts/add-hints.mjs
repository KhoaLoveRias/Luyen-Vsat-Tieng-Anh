import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const CHUNKS_DIR = path.join(ROOT, 'src', 'data', 'chunks');

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'can', 'could',
  'may', 'might', 'must', 'shall', 'should', 'to', 'of', 'in', 'on', 'at',
  'by', 'for', 'with', 'from', 'into', 'about', 'as', 'that', 'this', 'these',
  'those', 'they', 'them', 'their', 'it', 'its', 'he', 'she', 'his', 'her',
  'we', 'our', 'you', 'your', 'and', 'or', 'but', 'if', 'when', 'where',
  'which', 'who', 'whom', 'whose', 'what', 'how', 'than', 'more', 'most',
  'there', 'here', 'not', 'no', 'also', 'even', 'very', 'just', 'still',
  'only', 'all', 'every', 'always', 'never', 'rarely', 'some', 'many',
  'people', 'students', 'following', 'passage', 'paragraph', 'statement',
]);

function extractKeywords(text, limit = 3) {
  const words = text
    .replace(/[“”"'().,!?;:—–-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w.toLowerCase()));

  const unique = [];
  const seen = new Set();
  for (const w of words) {
    const low = w.toLowerCase();
    if (!seen.has(low)) {
      seen.add(low);
      unique.push(w);
    }
    if (unique.length >= limit) break;
  }
  return unique;
}

function detectTrapSignals(text) {
  const traps = [];
  const low = text.toLowerCase();
  if (/\b(a\.?m\.?|p\.?m\.?|morning|afternoon|evening|midnight|noon|hour|hours|minute|minutes|o'clock)\b/.test(low)) {
    traps.push('khung giờ / thời lượng (a.m. hay p.m.)');
  }
  if (/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekday|weekdays|weekend|weekends|january|february|march|april|may|june|july|august|september|october|november|december|day|days|week|weeks|month|months|year)\b/.test(low)) {
    traps.push('ngày/thứ/khoảng thời gian áp dụng');
  }
  if (/[\$£€]|\b(price|cost|costs|pay|fee|discount|cheaper|free|bill|bills|rent|refund|ticket|tickets)\b/.test(low)) {
    traps.push('mức giá, ưu đãi và khoản đã bao gồm/chưa bao gồm');
  }
  if (/\b(all|every|always|never|rarely|only|solely|without|must|forbidden|not allowed|prohibited|cannot)\b/.test(low)) {
    traps.push('từ khóa giới hạn hoặc khẳng định tuyệt đối (như only/every/never/without)');
  }
  return traps;
}

function generatePart1Hint(item, st) {
  const traps = detectTrapSignals(st.text);
  const kws = extractKeywords(st.text, 3);
  const kwText = kws.length ? `từ khóa “${kws.join('”, “')}”` : 'chi tiết tương ứng';

  if (traps.length > 0) {
    return `Đối chiếu kỹ ${kwText} trong văn bản và kiểm tra cẩn thận ${traps[0]}.`;
  }
  if (item.kind === 'email') {
    return `Đọc kỹ nội dung email để kiểm tra ${kwText} (chú ý người gửi/nhận và các phương án thay thế).`;
  }
  return `Tìm ${kwText} trong ${item.title} và kiểm tra xem câu nhận định có diễn đạt lại đúng ý gốc hay bị đổi nghĩa.`;
}

function generatePart2TfHint(group, st) {
  const traps = detectTrapSignals(st.text);
  const kws = extractKeywords(st.text, 3);
  const kwText = kws.length ? `ý liên quan đến “${kws.join('”, “')}”` : 'thông tin tương ứng';

  if (traps.length > 0) {
    return `Đọc kỹ Đoạn ${group.paragraph}, tìm ${kwText} và chú ý bẫy về ${traps[0]}.`;
  }
  return `Quét nhanh Đoạn ${group.paragraph} để tìm ${kwText}, sau đó so sánh xem chi tiết có khớp hoàn toàn với bài đọc không.`;
}

function generatePart2McqHint(item, q) {
  const paraMatch = q.question.match(/paragraph\s+(\d+)/i);
  const paraNum = paraMatch ? paraMatch[1] : null;
  const quoted = q.question.match(/[“"]([^”"]+)[”"]/);
  const targetWord = quoted ? quoted[1] : null;

  switch (q.type) {
    case 'vocabulary': {
      const isOpp = /opposite/i.test(q.question);
      const mode = isOpp ? 'từ TRÁI nghĩa (OPPOSITE)' : 'từ ĐỒNG nghĩa (CLOSEST)';
      const loc = paraNum ? `Đoạn ${paraNum}` : 'đoạn văn chứa từ';
      const wLabel = targetWord ? `“${targetWord}”` : 'từ được hỏi';
      return `Quay lại câu chứa ${wLabel} trong ${loc}, dựa vào ngữ cảnh xung quanh để xác định sắc thái nghĩa trước khi chọn ${mode}.`;
    }
    case 'reference': {
      const loc = paraNum ? `Đoạn ${paraNum}` : 'đoạn văn được chỉ định';
      const wLabel = targetWord ? `“${targetWord}”` : 'từ quy chiếu';
      return `Đọc câu chứa ${wLabel} và câu liền trước trong ${loc}; kiểm tra danh từ số ít/số nhiều hoặc cụm danh từ mà đại từ này thay thế.`;
    }
    case 'insertion': {
      const insQuote = targetWord || '';
      const cues = [];
      if (/^(this|these|such|those|that)\b/i.test(insQuote)) {
        cues.push('cụm chỉ định ở đầu câu (“This/These/Such…”) phải nối tiếp trực tiếp danh từ/ý vừa nêu ngay trước đó');
      }
      if (/^(however|although|despite|nevertheless|instead|worse still|in response|meanwhile|in addition|furthermore|together|in fact|because|in this way)/i.test(insQuote)) {
        cues.push('từ nối mở đầu câu để xác định quan hệ bổ sung, tương phản hay ví dụ với câu trước và câu sau');
      }
      const cueText = cues.length
        ? `Chú ý ${cues.join(' và ')}.`
        : 'Đọc liền mạch các câu trước và sau từng vị trí [I]–[IV] để kiểm tra sự liên kết ý và từ khóa lặp lại.';
      return `${paraNum ? `Xét mạch logic trong Đoạn ${paraNum}. ` : ''}${cueText}`;
    }
    case 'detail': {
      const kws = extractKeywords(q.question, 3);
      return `${paraNum ? `Tìm thông tin chi tiết ở Đoạn ${paraNum}` : 'Quét bài đọc'} với các từ khóa ${kws.length ? `“${kws.join('”, “')}”` : 'trong câu hỏi'}, loại trừ các phương án bóp méo hoặc suy diễn quá đà.`;
    }
    case 'not-mentioned': {
      return `${paraNum ? `Rà soát toàn bộ các ý được liệt kê trong Đoạn ${paraNum}` : 'Đối chiếu lần lượt từng lựa chọn với bài đọc'}; gạch bỏ 3 chi tiết có xuất hiện (dù được diễn đạt bằng từ đồng nghĩa) để tìm chi tiết không hề có.`;
    }
    case 'paragraph-summary': {
      return `${paraNum ? `Đọc câu chủ đề và các ý chính của Đoạn ${paraNum}` : 'Xác định các ý bao trùm của đoạn'}; chọn phương án nêu đủ ý cốt lõi thay vì chỉ nhắc một ví dụ phụ hoặc thêm chi tiết sai.`;
    }
    case 'inference': {
      return `${paraNum ? `Dựa vào dữ kiện trong Đoạn ${paraNum}` : 'Kết nối các dữ kiện thực tế trong bài'} để rút ra hệ quả hợp lý nhất; tránh các lựa chọn chứa từ cực đoan (“only”, “never”, “all”, “completely”).`;
    }
    case 'passage-summary': {
      return 'Đọc lướt lại câu mở đầu mỗi đoạn để nắm trọn bức tranh chung của cả bài (thực trạng – tác động – giải pháp/thách thức), loại bỏ phương án quá hẹp hoặc sai thông tin.';
    }
    default:
      return 'Đọc kỹ đoạn văn liên quan và đối chiếu từng lựa chọn với bằng chứng trực tiếp trong bài.';
  }
}

function generatePart3Hint(item, p) {
  const txt = p.text;
  const low = txt.toLowerCase();

  if (item.category === 'social') {
    if (/\bsorry\b|\bapolog/i.test(low)) {
      return 'Đây là lời xin lỗi — hãy tìm câu đáp lại mang tính thông cảm, xí xóa (“Don’t worry / Never mind”) hoặc hướng dẫn xử lý lịch sự.';
    }
    if (/\bthank/i.test(low)) {
      return 'Đây là lời cảm ơn — tìm lời đáp khiêm tốn, vui vẻ chấp nhận (“You’re welcome…”).';
    }
    if (/\bwould you mind\b|\bdo you mind\b|\bcould you\b/i.test(low)) {
      return 'Đây là câu nhờ vả hoặc xin phép lịch sự — chú ý cách đáp đồng ý phù hợp ngữ cảnh (không nhầm sang câu hỏi thông tin).';
    }
    if (/\bwould you like\b|\bshall we\b|\bwould you prefer\b/i.test(low)) {
      return 'Đây là lời mời, gợi ý hoặc hỏi lựa chọn — chọn phản hồi chấp nhận/từ chối khéo hoặc nêu rõ món/phương án mình chọn.';
    }
    if (/\bpassed\b|\benjoyed\b/i.test(low)) {
      return 'Đây là lời chia sẻ tin vui hoặc lời khen — tìm câu chúc mừng hoặc cảm ơn chân thành.';
    }
    return 'Xác định mục đích giao tiếp của câu nói (hỏi thông tin, cảm thông hay trấn an) rồi tìm phản hồi tự nhiên nhất về ngữ cảnh.';
  }

  if (item.category === 'cause-effect') {
    const kws = extractKeywords(txt, 2);
    return `Chú ý sự hòa hợp chủ–vị (số ít hay số nhiều) của cụm chủ ngữ ${kws.length ? `(liên quan “${kws.join('”, “')}”)` : ''} và tìm hệ quả logic khớp nhất về ngữ nghĩa.`;
  }

  if (item.category === 'inversion-conditional') {
    if (/\bno sooner\b/i.test(low)) {
      return 'Cấu trúc cố định: “No sooner + had + S + PII” phải đi với liên từ “than + S + V(quá khứ)” (tránh nhầm sang “when”).';
    }
    if (/\bhardly\b|\bscarcely\b/i.test(low)) {
      return 'Cấu trúc cố định: “Hardly / Scarcely + had + S + PII” phải đi với liên từ “when + S + V(quá khứ)” (không dùng “than”).';
    }
    if (/\bonly when\b|\bonly after\b|\bnot until\b|\bat no time\b|\blittle\b/i.test(low)) {
      return 'Cụm từ giới hạn/phủ định đứng đầu câu bắt buộc MỆNH ĐỀ CHÍNH phải đảo trợ động từ/động từ to-be lên trước chủ ngữ.';
    }
    if (/\bhad it not been for\b/i.test(low)) {
      return 'Đảo ngữ điều kiện loại 3 (“Had it not been for + N”): vế chính cần dùng “S + would/could (not) + have + PII”.';
    }
    if (/\bwere it not for\b|\bbut for\b/i.test(low)) {
      return 'Câu điều kiện giả định ẩn (“Were it not for / But for”): kiểm tra thì quá khứ hay hiện tại để chọn “would + V” hoặc “would have + PII”.';
    }
    if (/\bhad\b/i.test(low)) {
      return 'Đảo ngữ điều kiện loại 3 (“Had + S + PII”): vế chính thường có “S + would/might (not) + have + PII” hoặc câu điều kiện trộn với “today/now”.';
    }
    if (/\bwere\b/i.test(low)) {
      return 'Đảo ngữ điều kiện loại 2 (“Were + S + to V”): vế chính cần dạng “S + would + V nguyên thể”.';
    }
    if (/\bshould\b/i.test(low)) {
      return 'Đảo ngữ điều kiện loại 1 (“Should + S + V nguyên thể”): vế chính diễn tả kết quả có thể xảy ra ở hiện tại/tương lai hoặc câu mệnh lệnh.';
    }
    return 'Kiểm tra công thức đảo ngữ hoặc thì của câu điều kiện để loại trừ vế thiếu đảo ngữ hoặc sai thì.';
  }

  if (item.category === 'relative-clause') {
    return 'Kiểm tra danh từ đứng trước dấu phẩy/chỗ trống là CHỈ NGƯỜI hay CHỈ VẬT, số ít hay số nhiều, hoặc mối quan hệ sở hữu/kết quả (nhớ: sau dấu phẩy không dùng “that”).';
  }

  if (item.category === 'cleft') {
    if (/^\s*it (is|was)\b/i.test(low)) {
      return 'Cấu trúc câu chẻ nhấn mạnh “It is/was + thành phần nhấn mạnh + that/who + V…” (chú ý chọn “who” cho người, “that” cho vật/thời gian/cụm giới từ).';
    }
    if (/^\s*(what|all)\b/i.test(low)) {
      return 'Câu chẻ giả (“What / All (that) + mệnh đề”) đóng vai trò chủ ngữ số ít — kiểm tra động từ chính chia số ít (“is/was”) khớp nghĩa.';
    }
    return 'Kiểm tra vế sau để chọn đúng cấu trúc chỉ cách thức (“like + N + would”, “as”, “the way”) hoặc mệnh đề quan hệ không xác định.';
  }

  return 'Kiểm tra cấu trúc ngữ pháp và sự liên kết nghĩa giữa hai vế.';
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeContext(snippet, acceptWords) {
  let out = snippet;
  for (const w of acceptWords) {
    if (!w) continue;
    const re = new RegExp(`\\b${escapeRegExp(w)}\\b`, 'gi');
    out = out.replace(re, '...');
  }
  return out.replace(/\s+/g, ' ').trim();
}

function getBlankContext(text, blankId, acceptWords) {
  const marker = `{{${blankId}}}`;
  const idx = text.indexOf(marker);
  if (idx === -1) return '';
  const before = text.slice(0, idx).trim().split(/\s+/).slice(-3).join(' ');
  const after = text.slice(idx + marker.length).trim().split(/\s+/).slice(0, 3).join(' ');
  const cleanBefore = sanitizeContext(before, acceptWords);
  const cleanAfter = sanitizeContext(after, acceptWords);
  return `“…${cleanBefore} [___] ${cleanAfter}…”`;
}

function generatePart4Hint(item, blank) {
  const acceptWords = (blank.accept || [blank.answer]).map((w) => w.toLowerCase().trim());
  const ctx = getBlankContext(item.text, blank.id, acceptWords);
  const focus = blank.focus || '';

  let advice = 'Xét loại từ và nghĩa của câu để điền duy nhất 1 từ phù hợp.';
  switch (focus) {
    case 'Cụm động từ':
      advice = 'Cần 1 tiểu từ (giới từ/trạng từ) hoặc động từ để hoàn thành cụm động từ (phrasal verb) quen thuộc.';
      break;
    case 'Giới từ':
      advice = 'Cần 1 giới từ phù hợp đi kèm với động từ, danh từ hoặc tính từ liền trước/sau chỗ trống.';
      break;
    case 'Liên từ':
      advice = 'Xác định quan hệ logic giữa hai vế (tương phản, nguyên nhân, mục đích, điều kiện hay kết quả) để chọn 1 liên từ thích hợp.';
      break;
    case 'So sánh':
      advice = 'Kiểm tra dấu hiệu cấu trúc so sánh (so sánh hơn, so sánh kém hơn, so sánh bằng hoặc so sánh nhất) ở ngay trước/sau ô trống.';
      break;
    case 'Thành ngữ':
      advice = 'Đây là một thành ngữ/cụm cố định tiếng Anh — đọc cả cụm trước và sau ô trống để nhớ từ còn thiếu.';
      break;
    case 'Collocation':
      advice = 'Cần 1 từ tạo thành cụm kết hợp từ tự nhiên (collocation) thường dùng trong tiếng Anh.';
      break;
    case 'Mạo từ':
      advice = 'Xem xét danh từ đếm được số ít/số nhiều phía sau là xác định hay chưa xác định để chọn mạo từ đúng.';
      break;
    case 'Đại từ':
      advice = 'Tìm danh từ đứng trước mà chỗ trống cần thay thế hoặc sở hữu để chọn đại từ/tính từ sở hữu khớp ngôi và số.';
      break;
    default:
      break;
  }

  let hint = `Ngữ cảnh ${ctx}: ${advice}`;

  // Final safety check: never leak any accepted answer word inside hint
  for (const w of acceptWords) {
    if (!w) continue;
    const re = new RegExp(`\\b${escapeRegExp(w)}\\b`, 'i');
    if (re.test(hint)) {
      hint = `Trọng tâm (${focus}): ${advice}`;
      break;
    }
  }
  return hint;
}

function processChunk(fileName) {
  const filePath = path.join(CHUNKS_DIR, fileName);
  const items = JSON.parse(fs.readFileSync(filePath, 'utf8'));

  if (fileName.startsWith('p1_')) {
    for (const item of items) {
      for (const st of item.statements) {
        if (!st.hint || !st.hint.trim()) st.hint = generatePart1Hint(item, st);
      }
    }
  } else if (fileName.startsWith('p2_')) {
    for (const item of items) {
      for (const grp of item.tfGroups) {
        for (const st of grp.statements) {
          if (!st.hint || !st.hint.trim()) st.hint = generatePart2TfHint(grp, st);
        }
      }
      for (const q of item.mcq) {
        if (!q.hint || !q.hint.trim()) q.hint = generatePart2McqHint(item, q);
      }
    }
  } else if (fileName.startsWith('p3_')) {
    for (const item of items) {
      for (const p of item.prompts) {
        if (!p.hint || !p.hint.trim()) p.hint = generatePart3Hint(item, p);
      }
    }
  } else if (fileName.startsWith('p4_')) {
    for (const item of items) {
      for (const b of item.blanks) {
        if (!b.hint || !b.hint.trim()) b.hint = generatePart4Hint(item, b);
      }
    }
  }

  fs.writeFileSync(filePath, JSON.stringify(items, null, 2) + '\n', 'utf8');
  return items.length;
}

function main() {
  const chunkFiles = fs
    .readdirSync(CHUNKS_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort();

  let totalItems = 0;
  for (const f of chunkFiles) {
    const count = processChunk(f);
    totalItems += count;
    console.log(`Updated hints in ${f} (${count} items)`);
  }

  console.log(`Total items updated with hints: ${totalItems}`);
  console.log('Rebuilding src/data/vsatBank.json...');
  execFileSync(process.execPath, [path.join(__dirname, 'build-bank.mjs')], {
    stdio: 'inherit',
  });
}

main();
