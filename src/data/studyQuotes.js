const LAST_QUOTE_STORAGE_KEY = 'vsat_last_study_quote';

export const GENERAL_STUDY_QUOTES = [
  'Sai lúc luyện là lời, vào phòng thi mới đỡ tiếc.',
  'Xong một đề nhỏ hôm nay là nhẹ đầu hơn một chút.',
  'Không cần giỏi ngay, chỉ cần hôm nay không bỏ ngang.',
  '15 phút tập trung ăn đứt 2 tiếng vừa học vừa lướt.',
  'Mỗi câu sửa kỹ hôm nay là một điểm chắc tay lúc thi.',
  'Chậm một nhịp để hiểu bản chất, lần sau gặp là ăn điểm.',
  'Bắt đầu từ phần dễ nhất để vào guồng trước đã.',
  'Đừng chờ có hứng mới học, làm 5 câu là tự có hứng.',
  'Câu nào hay phân vân thì xem kỹ lại để nhớ lâu hơn.',
  'Làm đều mỗi ngày một ít, sát ngày thi đỡ phải thức trắng.',
  'Hôm nay bớt một lỗi sai ngớ ngẩn là lên tay rồi.',
  'Đọc kỹ đề thêm ba giây, đỡ mất oan cả câu.',
  'Ngại phần nào thì gỡ đúng phần đó trước, nhẹ người hẳn.',
  'Không cần học hết cả biển, chắc từng dạng hay ra là đủ.',
  'Vào phòng thi hơn nhau ở chỗ ai quen tay và bình tĩnh hơn.',
  'Làm xong nhớ đọc lại lời giải, đó mới là lúc lên điểm.',
  'Hôm nay mệt thì làm ít thôi, miễn đừng đứt mạch ôn.',
  'Mỗi lần ôn lại câu sai là bịt thêm một lỗ hổng.',
  'Thử bấm giờ một lượt cho quen nhịp phòng máy nhé.',
  'Vài câu mỗi tối cộng lại tới lúc thi cũng nhiều lắm.',
  'Đừng so tiến độ với ai, hôm nay hơn hôm qua một chút là ổn.',
  'Gặp câu khó đừng hoảng, làm câu chắc ăn trước rồi quay lại.',
  'Cất điện thoại xa tầm tay 20 phút là xong gọn một lượt luyện.',
  'Luyện cho quen mắt dạng đề, vào thi nhìn là ra hướng làm.',
  'Chưa cần điểm cao ngay, giữ nhịp ổn định trước đã.',
  'Học chắc đến đâu nhớ lâu đến đó, không cần chạy đua số lượng.',
];

export const LATE_NIGHT_STUDY_QUOTES = [
  'Cày nốt phần này rồi ngủ sớm giữ sức nhé.',
  'Khuya rồi, ôn nhẹ mấy câu sai rồi nghỉ thôi.',
  'Học đêm nhớ uống ngụm nước, xong lượt này đi ngủ cho tỉnh táo.',
  'Trễ rồi, làm gọn một bài ngắn giữ nhịp rồi nghỉ ngơi nhé.',
  'Ngủ đủ đầu óc mới nhớ bài lâu, đừng cố quá khuya nha.',
];

let lastPickedQuote = null;

function readLastQuote() {
  if (lastPickedQuote) return lastPickedQuote;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const saved = window.sessionStorage.getItem(LAST_QUOTE_STORAGE_KEY);
      if (saved) {
        lastPickedQuote = saved;
        return saved;
      }
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function saveLastQuote(quote) {
  lastPickedQuote = quote;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(LAST_QUOTE_STORAGE_KEY, quote);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function isLateNightStudyHour(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return false;
  const h = d.getHours();
  const m = d.getMinutes();
  return (h === 22 && m >= 30) || h >= 23 || h < 4 || (h === 4 && m <= 30);
}

export function pickRandomStudyQuote(now = new Date()) {
  const useLateNightPool = isLateNightStudyHour(now) && Math.random() < 0.5;
  const primaryPool = useLateNightPool ? LATE_NIGHT_STUDY_QUOTES : GENERAL_STUDY_QUOTES;
  const prev = readLastQuote();

  let candidates = primaryPool.filter((q) => q !== prev);
  if (candidates.length === 0) {
    candidates = GENERAL_STUDY_QUOTES.filter((q) => q !== prev);
  }
  if (candidates.length === 0) {
    candidates = GENERAL_STUDY_QUOTES;
  }

  const picked = candidates[Math.floor(Math.random() * candidates.length)];
  saveLastQuote(picked);
  return picked;
}
