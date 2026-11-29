/**
 * ============================================================================
 * KHO ĐỀ THI V-SAT (EXAM BANK) — CẤU TRÚC DỮ LIỆU CHUẨN
 * ============================================================================
 * Để thêm đề mới cho bất kỳ môn học nào, hãy thêm object đề thi vào mảng tương ứng
 * trong `EXAM_BANK` bên dưới. Giao diện danh sách dòng đề và xuất PDF khổ A4
 * sẽ tự động nhận diện và hiển thị đầy đủ 4 dạng câu hỏi V-SAT.
 *
 * Cấu trúc chuẩn của 1 object đề thi:
 * {
 *   id: 'math-01',                     // Mã định danh duy nhất (khuyên dùng)
 *   code: 'Đề 01',                     // Nhãn mã đề hiển thị trên dòng đề
 *   title: 'Đề thi thử V-SAT Toán 01', // Tên đề thi
 *   tag: 'Đề chuẩn cấu trúc',          // Nhãn phân loại (tùy chọn)
 *   duration: '90 phút',               // Thời gian làm bài (tùy chọn)
 *   sections: [                        // Các phần / nhóm câu hỏi trong đề
 *     {
 *       title: 'PHẦN I. CÂU HỎI ĐÚNG / SAI',
 *       description: 'Thí sinh chọn Đúng hoặc Sai cho từng ý a, b, c, d.',
 *       passage: 'Đoạn ngữ liệu / bài đọc chung cho cả phần (tùy chọn)...',
 *       questions: [
 *         // Dạng 1: Đúng / Sai 4 ý (a, b, c, d) — type: 'tf'
 *         {
 *           number: 1,
 *           type: 'tf',
 *           prompt: 'Nội dung câu hỏi / ngữ liệu dẫn...',
 *           passage: 'Ngữ liệu riêng của câu (nếu có)...',
 *           statements: [
 *             { label: 'a', text: 'Nhận định ý a...', answer: true },
 *             { label: 'b', text: 'Nhận định ý b...', answer: false },
 *             { label: 'c', text: 'Nhận định ý c...', answer: true },
 *             { label: 'd', text: 'Nhận định ý d...', answer: false },
 *           ],
 *           explanation: 'Giải thích chi tiết (tùy chọn, hiện ở trang Đáp án)...',
 *         },
 *
 *         // Dạng 2: Trắc nghiệm 4 lựa chọn A/B/C/D — type: 'mcq'
 *         {
 *           number: 2,
 *           type: 'mcq',
 *           prompt: 'Nội dung câu hỏi trắc nghiệm...',
 *           options: {
 *             A: 'Phương án A',
 *             B: 'Phương án B',
 *             C: 'Phương án C',
 *             D: 'Phương án D',
 *           },
 *           answer: 'B',
 *           explanation: 'Giải thích đáp án B (tùy chọn)...',
 *         },
 *
 *         // Dạng 3: Ghép nối (Matching 4x6) — type: 'matching'
 *         {
 *           number: 3,
 *           type: 'matching',
 *           prompt: 'Ghép mỗi nội dung ở cột trái với lựa chọn phù hợp ở cột phải:',
 *           leftItems: [
 *             { id: 1, text: 'Mục 1...' },
 *             { id: 2, text: 'Mục 2...' },
 *             { id: 3, text: 'Mục 3...' },
 *             { id: 4, text: 'Mục 4...' },
 *           ],
 *           rightOptions: {
 *             A: 'Lựa chọn A',
 *             B: 'Lựa chọn B',
 *             C: 'Lựa chọn C',
 *             D: 'Lựa chọn D',
 *             E: 'Lựa chọn E',
 *             F: 'Lựa chọn F',
 *           },
 *           answer: { 1: 'B', 2: 'D', 3: 'A', 4: 'F' },
 *           explanation: 'Giải thích ghép nối (tùy chọn)...',
 *         },
 *
 *         // Dạng 4: Trả lời ngắn / Điền từ — type: 'short'
 *         {
 *           number: 4,
 *           type: 'short',
 *           prompt: 'Tính giá trị biểu thức / Điền từ thích hợp vào chỗ trống...',
 *           answer: '42',
 *           explanation: 'Lời giải ngắn gọn (tùy chọn)...',
 *         },
 *       ],
 *     },
 *   ],
 * }
 */

export const EXAM_BANK = {
  english: [],
  literature: [],
  math: [],
  physics: [],
  chemistry: [],
  biology: [],
  history: [],
  geography: [],
};

export function getExamsBySubject(subjectId) {
  const list = EXAM_BANK?.[subjectId];
  return Array.isArray(list) ? list : [];
}
