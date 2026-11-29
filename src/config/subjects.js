import englishBank from '../data/vsatBank.json';
import literatureBank from '../data/literature/bank.json';

export const DEFAULT_SUBJECT_ID = 'english';

export const SUBJECTS = [
  {
    id: 'english',
    name: 'Tiếng Anh',
    shortName: 'Tiếng Anh',
    locked: false,
    brandTitle: 'V-SAT English',
    subtitle: 'Thông báo T/F, Đọc hiểu, Nối câu 4×6 & Điền từ Open Cloze',
    badgeLabel: '4 phần • 150 điểm',
    iconName: 'Languages',
    storagePrefix: 'vsat_english',
    hasDailyTask: true,
    dailyTaskMeta: {
      subtitle: 'Nhiệm vụ hằng ngày • Tiếng Anh',
      promptTitle: 'Ghim 10 Từ Vựng hoặc 5 Phrasal Verb ngẫu nhiên mỗi ngày',
      navSubtitle: 'Ghim 10 từ vựng hoặc 5 cụm động từ ngẫu nhiên mỗi ngày',
      options: [
        {
          type: 'vocab',
          title: 'Từ Vựng',
          count: 10,
          countLabel: '10 từ vựng ngẫu nhiên',
          listHeading: 'Danh sách Từ Vựng hôm nay',
          confirmText: 'Bạn có muốn chọn Từ vựng để ghim vào daily task?',
          toastText: 'Đã ghim Daily Task: Từ Vựng (10 từ)!',
          statLabel: 'Từ vựng đã học',
          statUnit: 'từ',
          statPill: 'Từ vựng V-SAT',
        },
        {
          type: 'phrasal',
          title: 'Phrasal Verb',
          count: 5,
          countLabel: '5 cụm động từ ngẫu nhiên',
          listHeading: 'Danh sách Phrasal Verb hôm nay',
          confirmText: 'Bạn có muốn chọn Phrasal verb để ghim vào daily task?',
          toastText: 'Đã ghim Daily Task: Phrasal Verb (5 cụm)!',
          statLabel: 'Phrasal verb đã học',
          statUnit: 'cụm',
          statPill: 'Cụm động từ',
        },
      ],
    },
    bank: englishBank,
    accent: {
      stripeColor: '#1CB0F6',
      canvasClass: 'bg-study-english',
      headerGlow: 'from-[#1CB0F6] via-[#06B6D4] to-[#10B981]',
      headerBorder: 'border-b-[#BAE6FD]',
      titleAccent: 'bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#059669] bg-clip-text text-transparent',
      heroBorder: 'border-[#BAE6FD] border-b-[#7DD3FC]',
      cardBorderHover: 'hover:border-[#1CB0F6]',
      iconBox: 'border-[#7DD3FC] border-b-[#38BDF8] bg-gradient-to-br from-[#E0F2FE] to-[#D1FAE5] text-[#0284C7] dark:border-[#0284C7]/60 dark:border-b-[#0369A1] dark:from-[#0c4a6e] dark:to-[#064e3b] dark:text-[#7dd3fc]',
      badge: 'border-[#6EE7B7] bg-gradient-to-r from-[#E0F2FE] to-[#ECFDF5] text-[#047857] dark:border-[#10b981]/40 dark:from-[#0c4a6e]/60 dark:to-[#064e3b]/60 dark:text-[#6ee7b7]',
      progressBar: 'bg-[#1CB0F6]',
      buttonClass: 'btn-3d-blue',
      brandHover: 'hover:text-[#0284C7]',
      hubBtnIdle: 'btn-3d-white text-[#0284C7]',
      switcherActive: 'border-[#1899D6] bg-[#1CB0F6] text-white',
      switcherIdle: 'border-[#E5E5E5] bg-white text-[#3C3C3C] hover:border-[#84D8FF] hover:bg-[#EAF7FF]',
    },
    tfLabels: {
      T: 'True',
      F: 'False',
      TUpper: 'TRUE',
      FUpper: 'FALSE',
    },
    partMeta: {
      part1: {
        shortTitle: 'Part 1',
        label: 'Part 1: Thông báo',
        subtitle: 'Đọc thông báo ngắn & chọn True / False',
        instruction:
          'Read the notice/message/advertisement and decide if the statements (1–4) are TRUE or FALSE.',
        filterLabel: 'Part 1 (tf)',
        shortBadge: 'Part 1 • Thông báo',
        mockTitle: 'PART 1 – Câu 1–7: Đọc thông báo / tin nhắn (True / False)',
        mockSub: 'Thang điểm: 1 ý = 1đ, 2 ý = 2đ, 3 ý = 3đ, 4 ý = 6đ (tối đa 42đ).',
        waitingTitle: '7 bài Thông báo',
      },
      part2: {
        shortTitle: 'Part 2',
        label: 'Part 2: Đọc hiểu',
        subtitle: 'Bài đọc học thuật (T/F & 6 câu A/B/C/D)',
        instruction:
          'Read the passage carefully and answer the True/False and Multiple Choice questions on the right.',
        filterLabel: 'Part 2 (rd)',
        shortBadge: 'Part 2 • Đọc hiểu',
        mockTitle: 'PART 2 – Câu 8–15: Đọc hiểu học thuật (T/F & Trắc nghiệm A/B/C/D)',
        mockSub: 'Câu 8–9 theo thang 1/2/3/6đ; Câu 10–15 mỗi câu 6đ (tối đa 48đ).',
        waitingTitle: 'Đọc hiểu 8 câu',
      },
      part3: {
        shortTitle: 'Part 3',
        label: 'Part 3: Nối câu',
        subtitle: 'Ghép 4 vế mở đầu với 6 lựa chọn A–F',
        filterLabel: 'Part 3 (af)',
        shortBadge: 'Part 3 • Nối câu',
        mockTitle: 'PART 3 – Câu 16–20: Nối cột Matching 4×6',
        mockSub: 'Mỗi cặp ghép đúng = 1.5đ, tối đa 6đ/câu (tổng 30đ).',
        waitingTitle: '5 bảng Nối câu',
      },
      part4: {
        shortTitle: 'Part 4',
        label: 'Part 4: Điền từ',
        subtitle: 'Điền 1 từ (ONE word) vào mỗi chỗ trống',
        badge: 'Open Cloze • 5 ô',
        placeholder: 'Nhập 1 từ...',
        filterLabel: 'Part 4 (wrt)',
        shortBadge: 'Part 4 • Điền từ',
        mockTitle: 'PART 4 – Câu 21–25: Điền từ đoạn văn Open Cloze (ONE word)',
        mockSub: 'Mỗi ô đúng = 6đ (tổng 30đ).',
        waitingTitle: 'Điền từ 5 ô',
      },
    },
  },
  {
    id: 'literature',
    name: 'Ngữ văn',
    shortName: 'Ngữ văn',
    locked: true,
    brandTitle: 'V-SAT Literature',
    subtitle: 'Đọc hiểu ngữ liệu văn học, thông tin, ghép nối & điền từ',
    badgeLabel: '4 phần • 150 điểm',
    iconName: 'ScrollText',
    storagePrefix: 'vsat_literature',
    hasDailyTask: true,
    dailyTaskMeta: {
      subtitle: 'Nhiệm vụ hằng ngày • Ngữ Văn',
      promptTitle: 'Ghi nhớ 5 Thuật ngữ / Nhận định văn học mỗi ngày',
      navSubtitle: 'Ghi nhớ 5 thuật ngữ tu từ hoặc nhận định văn học mỗi ngày',
      options: [
        {
          type: 'lit_rhetoric',
          title: 'Tu từ & Thuật ngữ',
          count: 5,
          countLabel: '5 biện pháp tu từ / thuật ngữ ngẫu nhiên',
          listHeading: 'Danh sách Tu từ & Thuật ngữ hôm nay',
          confirmText: 'Bạn có muốn chọn Tu từ & Thuật ngữ để ghim vào daily task?',
          toastText: 'Đã ghim Daily Task: Tu từ & Thuật ngữ (5 thẻ)!',
          statLabel: 'Thuật ngữ đã học',
          statUnit: 'thẻ',
          statPill: 'Tu từ & Lý luận',
        },
        {
          type: 'lit_quotes',
          title: 'Nhận định văn học',
          count: 5,
          countLabel: '5 nhận định văn học ngẫu nhiên',
          listHeading: 'Danh sách Nhận định văn học hôm nay',
          confirmText: 'Bạn có muốn chọn Nhận định văn học để ghim vào daily task?',
          toastText: 'Đã ghim Daily Task: Nhận định văn học (5 thẻ)!',
          statLabel: 'Nhận định đã học',
          statUnit: 'thẻ',
          statPill: 'Lý luận văn học',
        },
      ],
    },
    bank: literatureBank,
    accent: {
      stripeColor: '#A55EEA',
      canvasClass: 'bg-study-literature',
      headerGlow: 'from-[#8B5CF6] via-[#A855F7] to-[#F97316]',
      headerBorder: 'border-b-[#DDD6FE]',
      titleAccent: 'bg-gradient-to-r from-[#7C3AED] via-[#9333EA] to-[#EA580C] bg-clip-text text-transparent',
      heroBorder: 'border-[#DDD6FE] border-b-[#C4B5FD]',
      cardBorderHover: 'hover:border-[#A55EEA]',
      iconBox: 'border-[#D8B4FE] border-b-[#C084FC] bg-gradient-to-br from-[#F3E8FF] to-[#FFEDD5] text-[#7C3AED] dark:border-[#9333EA]/60 dark:border-b-[#7E22CE] dark:from-[#3b0764] dark:to-[#431407] dark:text-[#d8b4fe]',
      badge: 'border-[#FDBA74] bg-gradient-to-r from-[#F3E8FF] to-[#FFF7ED] text-[#9A3412] dark:border-[#f97316]/40 dark:from-[#3b0764]/60 dark:to-[#431407]/60 dark:text-[#fdba74]',
      progressBar: 'bg-[#A55EEA]',
      buttonClass: 'btn-3d-purple',
      brandHover: 'hover:text-[#7C3AED]',
      hubBtnIdle: 'btn-3d-white text-[#7C3AED]',
      switcherActive: 'border-[#8854D0] bg-[#A55EEA] text-white',
      switcherIdle: 'border-[#E5E5E5] bg-white text-[#3C3C3C] hover:border-[#CE82FF] hover:bg-[#F9F4FF]',
    },
    tfLabels: {
      T: 'Đúng',
      F: 'Sai',
      TUpper: 'ĐÚNG',
      FUpper: 'SAI',
    },
    partMeta: {
      part1: {
        shortTitle: 'Part 1',
        label: 'Part 1: Ngữ liệu ngắn',
        subtitle: 'Đọc trích đoạn thơ / văn & chọn Đúng / Sai',
        instruction:
          'Đọc kỹ trích đoạn ngữ liệu bên dưới và xác định mỗi nhận định (1–4) là ĐÚNG hay SAI.',
        filterLabel: 'Part 1 (vtf)',
        shortBadge: 'Part 1 • Ngữ liệu ngắn',
        mockTitle: 'PHẦN 1 – Câu 1–7: Đọc ngữ liệu ngắn (Đúng / Sai)',
        mockSub: 'Thang điểm: 1 ý = 1đ, 2 ý = 2đ, 3 ý = 3đ, 4 ý = 6đ (tối đa 42đ).',
        waitingTitle: '7 ngữ liệu Đúng/Sai',
      },
      part2: {
        shortTitle: 'Part 2',
        label: 'Part 2: Đọc hiểu văn bản',
        subtitle: 'Văn bản dài (Đúng/Sai & 6 câu A/B/C/D)',
        instruction:
          'Đọc kỹ văn bản bên dưới và trả lời các câu hỏi Đúng/Sai cùng trắc nghiệm A/B/C/D ở cột bên phải.',
        filterLabel: 'Part 2 (vrd)',
        shortBadge: 'Part 2 • Đọc hiểu',
        mockTitle: 'PHẦN 2 – Câu 8–15: Đọc hiểu văn bản dài (Đúng/Sai & Trắc nghiệm)',
        mockSub: 'Câu 8–9 theo thang 1/2/3/6đ; Câu 10–15 mỗi câu 6đ (tối đa 48đ).',
        waitingTitle: 'Đọc hiểu 8 câu',
      },
      part3: {
        shortTitle: 'Part 3',
        label: 'Part 3: Ghép nối',
        subtitle: 'Nối 4 mục kiến thức với 6 phương án A–F',
        filterLabel: 'Part 3 (vaf)',
        shortBadge: 'Part 3 • Ghép nối',
        mockTitle: 'PHẦN 3 – Câu 16–20: Ghép nối kiến thức 4×6',
        mockSub: 'Mỗi cặp ghép đúng = 1.5đ, tối đa 6đ/câu (tổng 30đ).',
        waitingTitle: '5 bảng Ghép nối',
      },
      part4: {
        shortTitle: 'Part 4',
        label: 'Part 4: Điền từ ngữ cảnh',
        subtitle: 'Điền từ / cụm từ phù hợp vào đoạn phân tích',
        badge: 'Điền từ • 5 ô',
        placeholder: 'Nhập đáp án...',
        filterLabel: 'Part 4 (vwrt)',
        shortBadge: 'Part 4 • Điền từ',
        mockTitle: 'PHẦN 4 – Câu 21–25: Điền từ đoạn phân tích (5 ô)',
        mockSub: 'Mỗi ô đúng = 6đ (tổng 30đ).',
        waitingTitle: 'Điền từ 5 ô',
      },
    },
  },
  {
    id: 'math',
    name: 'Toán học',
    shortName: 'Toán học',
    locked: true,
    subtitle: 'Đại số, Giải tích & Hình học không gian',
    iconName: 'Calculator',
    storagePrefix: 'vsat_math',
    hasDailyTask: false,
    bank: null,
    accent: {
      stripeColor: '#3B82F6',
      headerGlow: 'from-[#3B82F6] via-[#6366F1] to-[#8B5CF6]',
      iconBox:
        'border-[#93C5FD] border-b-[#60A5FA] bg-gradient-to-br from-[#DBEAFE] to-[#E0E7FF] text-[#2563EB] dark:border-[#3B82F6]/60 dark:border-b-[#2563EB] dark:from-[#1e3a8a] dark:to-[#312e81] dark:text-[#93c5fd]',
    },
  },
  {
    id: 'physics',
    name: 'Vật lí',
    shortName: 'Vật lí',
    locked: true,
    subtitle: 'Cơ học, Điện từ, Quang học & Vật lí hạt nhân',
    iconName: 'Atom',
    storagePrefix: 'vsat_physics',
    hasDailyTask: false,
    bank: null,
    accent: {
      stripeColor: '#06B6D4',
      headerGlow: 'from-[#06B6D4] via-[#0EA5E9] to-[#3B82F6]',
      iconBox:
        'border-[#67E8F9] border-b-[#22D3EE] bg-gradient-to-br from-[#CFFAFE] to-[#E0F2FE] text-[#0891B2] dark:border-[#06B6D4]/60 dark:border-b-[#0891B2] dark:from-[#164e63] dark:to-[#0c4a6e] dark:text-[#67e8f9]',
    },
  },
  {
    id: 'chemistry',
    name: 'Hóa học',
    shortName: 'Hóa học',
    locked: true,
    subtitle: 'Hóa học vô cơ, Hữu cơ & Thực nghiệm',
    iconName: 'FlaskConical',
    storagePrefix: 'vsat_chemistry',
    hasDailyTask: false,
    bank: null,
    accent: {
      stripeColor: '#10B981',
      headerGlow: 'from-[#10B981] via-[#14B8A6] to-[#06B6D4]',
      iconBox:
        'border-[#6EE7B7] border-b-[#34D399] bg-gradient-to-br from-[#D1FAE5] to-[#CCFBF1] text-[#059669] dark:border-[#10B981]/60 dark:border-b-[#059669] dark:from-[#064e3b] dark:to-[#134e4a] dark:text-[#6ee7b7]',
    },
  },
  {
    id: 'biology',
    name: 'Sinh học',
    shortName: 'Sinh học',
    locked: true,
    subtitle: 'Di truyền, Tiến hóa & Sinh thái học',
    iconName: 'Dna',
    storagePrefix: 'vsat_biology',
    hasDailyTask: false,
    bank: null,
    accent: {
      stripeColor: '#84CC16',
      headerGlow: 'from-[#84CC16] via-[#22C55E] to-[#10B981]',
      iconBox:
        'border-[#BEF264] border-b-[#A3E635] bg-gradient-to-br from-[#ECFCCB] to-[#DCFCE7] text-[#4D7C0F] dark:border-[#84CC16]/60 dark:border-b-[#65A30D] dark:from-[#365314] dark:to-[#14532d] dark:text-[#bef264]',
    },
  },
  {
    id: 'history',
    name: 'Lịch sử',
    shortName: 'Lịch sử',
    locked: true,
    subtitle: 'Lịch sử Việt Nam & Thế giới hiện đại',
    iconName: 'Landmark',
    storagePrefix: 'vsat_history',
    hasDailyTask: false,
    bank: null,
    accent: {
      stripeColor: '#F59E0B',
      headerGlow: 'from-[#F59E0B] via-[#F97316] to-[#EF4444]',
      iconBox:
        'border-[#FCD34D] border-b-[#FBBF24] bg-gradient-to-br from-[#FEF3C7] to-[#FFEDD5] text-[#B45309] dark:border-[#F59E0B]/60 dark:border-b-[#D97706] dark:from-[#78350f] dark:to-[#7c2d12] dark:text-[#fcd34d]',
    },
  },
  {
    id: 'geography',
    name: 'Địa lí',
    shortName: 'Địa lí',
    locked: true,
    subtitle: 'Địa lí tự nhiên, Kinh tế & Xã hội',
    iconName: 'Globe2',
    storagePrefix: 'vsat_geography',
    hasDailyTask: false,
    bank: null,
    accent: {
      stripeColor: '#EC4899',
      headerGlow: 'from-[#EC4899] via-[#F43F5E] to-[#F97316]',
      iconBox:
        'border-[#F9A8D4] border-b-[#F472B6] bg-gradient-to-br from-[#FCE7F3] to-[#FFE4E6] text-[#BE185D] dark:border-[#EC4899]/60 dark:border-b-[#DB2777] dark:from-[#831843] dark:to-[#881337] dark:text-[#f9a8d4]',
    },
  },
];

export const SYNCABLE_SUBJECTS = SUBJECTS.filter((s) => Boolean(s.bank));

export const SUBJECT_MAP = Object.fromEntries(SUBJECTS.map((s) => [s.id, s]));

export function getSubjectById(subjectId) {
  return SUBJECT_MAP[subjectId] || SUBJECT_MAP[DEFAULT_SUBJECT_ID];
}

export function getSubjectTotalCount(subject) {
  const counts = subject?.bank?.meta?.counts;
  if (counts) {
    return (
      (counts.part1 || 0) + (counts.part2 || 0) + (counts.part3 || 0) + (counts.part4 || 0)
    );
  }
  const bank = subject?.bank || {};
  return (
    (bank.part1?.length || 0) +
    (bank.part2?.length || 0) +
    (bank.part3?.length || 0) +
    (bank.part4?.length || 0)
  );
}
