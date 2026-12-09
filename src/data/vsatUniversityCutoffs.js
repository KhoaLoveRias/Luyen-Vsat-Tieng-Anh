export const CUTOFF_YEARS = [2024, 2025, 2026];

export const CUTOFF_DISCLAIMER_TEXT =
  'Dữ liệu tổng hợp tham khảo theo các kỳ tuyển sinh gần nhất; thí sinh đối chiếu lại Đề án tuyển sinh chính thức của từng trường.';

const SCALE_450_NOTE = 'Thang 450 điểm (tổng điểm 3 môn V-SAT × 150 điểm)';
const SCALE_UEH_NOTE =
  'Thang 30 điểm (quy đổi từ tổng điểm 3 môn V-SAT theo bảng tương đương tuyển sinh của trường)';

export const VSAT_UNIVERSITY_CUTOFFS = {
  HUB: {
    code: 'HUB',
    scaleNote: SCALE_450_NOTE,
    years: CUTOFF_YEARS,
    majors: [
      {
        code: '7340201',
        name: 'Tài chính - Ngân hàng',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 345, 2025: 352, 2026: 358 },
      },
      {
        code: '7340101',
        name: 'Quản trị kinh doanh',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 340, 2025: 348, 2026: 354 },
      },
      {
        code: '7310101',
        name: 'Kinh tế quốc tế',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 350, 2025: 356, 2026: 363 },
      },
      {
        code: '7340301',
        name: 'Kế toán',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 332, 2025: 339, 2026: 344 },
      },
      {
        code: '7380107',
        name: 'Luật kinh tế',
        combinations: ['Toán - Văn - Anh', 'Văn - Sử - Anh'],
        scores: { 2024: 336, 2025: 342, 2026: 348 },
      },
      {
        code: '7480201',
        name: 'Công nghệ tài chính (Fintech)',
        combinations: ['Toán - Lý - Anh', 'Toán - Hóa - Anh'],
        scores: { 2024: null, 2025: 354, 2026: 362 },
      },
      {
        code: '7340122',
        name: 'Thương mại điện tử',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 342, 2025: 349, 2026: 355 },
      },
      {
        code: '7220201',
        name: 'Ngôn ngữ Anh',
        combinations: ['Toán - Văn - Anh', 'Văn - Sử - Anh'],
        scores: { 2024: 338, 2025: 344, 2026: 347 },
      },
      {
        code: '7480104',
        name: 'Hệ thống thông tin quản lý',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 330, 2025: 338, 2026: 345 },
      },
    ],
  },
  CTU: {
    code: 'CTU',
    scaleNote: SCALE_450_NOTE,
    years: CUTOFF_YEARS,
    majors: [
      {
        code: '7480201',
        name: 'Công nghệ thông tin',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: 315, 2025: 325, 2026: 332 },
      },
      {
        code: '7480103',
        name: 'Kỹ thuật phần mềm',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: 318, 2025: 327, 2026: 335 },
      },
      {
        code: '7340101',
        name: 'Quản trị kinh doanh',
        combinations: ['Toán - Văn - Anh', 'Toán - Lý - Anh'],
        scores: { 2024: 295, 2025: 304, 2026: 310 },
      },
      {
        code: '7340115',
        name: 'Marketing',
        combinations: ['Toán - Văn - Anh', 'Toán - Lý - Anh'],
        scores: { 2024: 305, 2025: 314, 2026: 322 },
      },
      {
        code: '7340201',
        name: 'Tài chính - Ngân hàng',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 298, 2025: 306, 2026: 312 },
      },
      {
        code: '7380101',
        name: 'Luật',
        combinations: ['Văn - Sử - Địa', 'Toán - Văn - Anh'],
        scores: { 2024: 300, 2025: 308, 2026: 315 },
      },
      {
        code: '7220201',
        name: 'Ngôn ngữ Anh',
        combinations: ['Toán - Văn - Anh', 'Văn - Sử - Anh'],
        scores: { 2024: 302, 2025: 310, 2026: 316 },
      },
      {
        code: '7510605',
        name: 'Logistics và Quản lý chuỗi cung ứng',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: null, 2025: 316, 2026: 324 },
      },
      {
        code: '7540101',
        name: 'Công nghệ thực phẩm',
        combinations: ['Toán - Hóa - Sinh', 'Toán - Lý - Hóa'],
        scores: { 2024: 278, 2025: 285, 2026: 292 },
      },
    ],
  },
  UFM: {
    code: 'UFM',
    scaleNote: SCALE_450_NOTE,
    years: CUTOFF_YEARS,
    majors: [
      {
        code: '7340115',
        name: 'Marketing',
        combinations: ['Toán - Văn - Anh', 'Toán - Lý - Anh'],
        scores: { 2024: 342, 2025: 350, 2026: 356 },
      },
      {
        code: '7340120',
        name: 'Kinh doanh quốc tế',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 338, 2025: 346, 2026: 352 },
      },
      {
        code: '7340201',
        name: 'Tài chính - Ngân hàng',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 330, 2025: 336, 2026: 342 },
      },
      {
        code: '7340101',
        name: 'Quản trị kinh doanh',
        combinations: ['Toán - Văn - Anh', 'Toán - Lý - Anh'],
        scores: { 2024: 328, 2025: 335, 2026: 341 },
      },
      {
        code: '7340301',
        name: 'Kế toán',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 322, 2025: 329, 2026: 334 },
      },
      {
        code: '7340122',
        name: 'Thương mại điện tử',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 334, 2025: 342, 2026: 349 },
      },
      {
        code: '7810103',
        name: 'Quản trị dịch vụ du lịch và lữ hành',
        combinations: ['Văn - Sử - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 315, 2025: 322, 2026: 328 },
      },
      {
        code: '7380107',
        name: 'Luật kinh tế',
        combinations: ['Toán - Văn - Anh', 'Văn - Sử - Anh'],
        scores: { 2024: 324, 2025: 331, 2026: 337 },
      },
    ],
  },
  UEH: {
    code: 'UEH',
    scaleNote: SCALE_UEH_NOTE,
    years: CUTOFF_YEARS,
    majors: [
      {
        code: '7340120',
        name: 'Kinh doanh quốc tế',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: null, 2025: 26.8, 2026: 27.1 },
      },
      {
        code: '7340115',
        name: 'Marketing',
        combinations: ['Toán - Văn - Anh', 'Toán - Lý - Anh'],
        scores: { 2024: null, 2025: 26.9, 2026: 27.3 },
      },
      {
        code: '7510605',
        name: 'Logistics và Quản lý chuỗi cung ứng',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: null, 2025: 27.0, 2026: 27.4 },
      },
      {
        code: '7340201',
        name: 'Tài chính - Ngân hàng',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: null, 2025: 26.2, 2026: 26.5 },
      },
      {
        code: '7340101',
        name: 'Quản trị kinh doanh',
        combinations: ['Toán - Văn - Anh', 'Toán - Lý - Anh'],
        scores: { 2024: null, 2025: 26.0, 2026: 26.4 },
      },
      {
        code: '7340301',
        name: 'Kế toán',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: null, 2025: 25.6, 2026: 25.9 },
      },
      {
        code: '7310101',
        name: 'Kinh tế học',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: null, 2025: 25.8, 2026: 26.1 },
      },
      {
        code: '7480107',
        name: 'Khoa học dữ liệu',
        combinations: ['Toán - Lý - Anh', 'Toán - Hóa - Anh'],
        scores: { 2024: null, 2025: 26.1, 2026: 26.6 },
      },
      {
        code: '7340122',
        name: 'Thương mại điện tử',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: null, 2025: 26.5, 2026: 26.9 },
      },
    ],
  },
  SGU: {
    code: 'SGU',
    scaleNote: SCALE_450_NOTE,
    years: CUTOFF_YEARS,
    majors: [
      {
        code: '7480201',
        name: 'Công nghệ thông tin',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: 322, 2025: 330, 2026: 338 },
      },
      {
        code: '7480103',
        name: 'Kỹ thuật phần mềm',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: 325, 2025: 334, 2026: 342 },
      },
      {
        code: '7340101',
        name: 'Quản trị kinh doanh',
        combinations: ['Toán - Văn - Anh', 'Toán - Lý - Anh'],
        scores: { 2024: 312, 2025: 320, 2026: 326 },
      },
      {
        code: '7340201',
        name: 'Tài chính - Ngân hàng',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 310, 2025: 318, 2026: 324 },
      },
      {
        code: '7340301',
        name: 'Kế toán',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 306, 2025: 314, 2026: 320 },
      },
      {
        code: '7220201',
        name: 'Ngôn ngữ Anh',
        combinations: ['Toán - Văn - Anh', 'Văn - Sử - Anh'],
        scores: { 2024: 318, 2025: 325, 2026: 331 },
      },
      {
        code: '7380101',
        name: 'Luật',
        combinations: ['Văn - Sử - Địa', 'Toán - Văn - Anh'],
        scores: { 2024: 315, 2025: 322, 2026: 328 },
      },
      {
        code: '7520207',
        name: 'Kỹ thuật điện tử - viễn thông',
        combinations: ['Toán - Lý - Hóa', 'Toán - Lý - Anh'],
        scores: { 2024: 295, 2025: 304, 2026: 312 },
      },
    ],
  },
  OU: {
    code: 'OU',
    scaleNote: SCALE_450_NOTE,
    years: CUTOFF_YEARS,
    majors: [
      {
        code: '7340115',
        name: 'Marketing',
        combinations: ['Toán - Văn - Anh', 'Toán - Lý - Anh'],
        scores: { 2024: null, 2025: 326, 2026: 332 },
      },
      {
        code: '7340101',
        name: 'Quản trị kinh doanh',
        combinations: ['Toán - Văn - Anh', 'Toán - Lý - Anh'],
        scores: { 2024: null, 2025: 318, 2026: 324 },
      },
      {
        code: '7480201',
        name: 'Công nghệ thông tin',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: null, 2025: 322, 2026: 330 },
      },
      {
        code: '7480101',
        name: 'Khoa học máy tính',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: null, 2025: 324, 2026: 333 },
      },
      {
        code: '7340201',
        name: 'Tài chính - Ngân hàng',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: null, 2025: 315, 2026: 321 },
      },
      {
        code: '7380107',
        name: 'Luật kinh tế',
        combinations: ['Toán - Văn - Anh', 'Văn - Sử - Anh'],
        scores: { 2024: null, 2025: 316, 2026: 322 },
      },
      {
        code: '7220201',
        name: 'Ngôn ngữ Anh',
        combinations: ['Toán - Văn - Anh', 'Văn - Sử - Anh'],
        scores: { 2024: null, 2025: 320, 2026: 326 },
      },
      {
        code: '7420201',
        name: 'Công nghệ sinh học',
        combinations: ['Toán - Hóa - Sinh', 'Toán - Lý - Sinh'],
        scores: { 2024: null, 2025: 288, 2026: 295 },
      },
    ],
  },
  HCMUTE: {
    code: 'HCMUTE',
    scaleNote: SCALE_450_NOTE,
    years: CUTOFF_YEARS,
    majors: [
      {
        code: '7480201',
        name: 'Công nghệ thông tin',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: null, 2025: 360, 2026: 368 },
      },
      {
        code: '7480107',
        name: 'Trí tuệ nhân tạo & Khoa học dữ liệu',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: null, 2025: 364, 2026: 374 },
      },
      {
        code: '7520207',
        name: 'Công nghệ kỹ thuật vi mạch bán dẫn',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: null, 2025: 358, 2026: 366 },
      },
      {
        code: '7520216',
        name: 'Công nghệ kỹ thuật điều khiển và tự động hóa',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: null, 2025: 352, 2026: 358 },
      },
      {
        code: '7510205',
        name: 'Công nghệ kỹ thuật ô tô',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: null, 2025: 348, 2026: 354 },
      },
      {
        code: '7510203',
        name: 'Công nghệ kỹ thuật cơ điện tử',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: null, 2025: 344, 2026: 350 },
      },
      {
        code: '7510605',
        name: 'Logistics và Quản lý chuỗi cung ứng',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: null, 2025: 350, 2026: 356 },
      },
      {
        code: '7340122',
        name: 'Thương mại điện tử',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: null, 2025: 342, 2026: 347 },
      },
      {
        code: '7220201',
        name: 'Ngôn ngữ Anh',
        combinations: ['Toán - Văn - Anh', 'Văn - Sử - Anh'],
        scores: { 2024: null, 2025: 336, 2026: 340 },
      },
    ],
  },
  UEF: {
    code: 'UEF',
    scaleNote: SCALE_450_NOTE,
    years: CUTOFF_YEARS,
    majors: [
      {
        code: '7340115',
        name: 'Marketing',
        combinations: ['Toán - Văn - Anh', 'Toán - Lý - Anh'],
        scores: { 2024: 265, 2025: 272, 2026: 278 },
      },
      {
        code: '7340120',
        name: 'Kinh doanh quốc tế',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 262, 2025: 270, 2026: 275 },
      },
      {
        code: '7320108',
        name: 'Quan hệ công chúng',
        combinations: ['Văn - Sử - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 264, 2025: 272, 2026: 276 },
      },
      {
        code: '7340201',
        name: 'Tài chính - Ngân hàng',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 255, 2025: 262, 2026: 268 },
      },
      {
        code: '7340101',
        name: 'Quản trị kinh doanh',
        combinations: ['Toán - Văn - Anh', 'Toán - Lý - Anh'],
        scores: { 2024: 258, 2025: 265, 2026: 270 },
      },
      {
        code: '7510605',
        name: 'Logistics và Quản lý chuỗi cung ứng',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 260, 2025: 268, 2026: 274 },
      },
      {
        code: '7480201',
        name: 'Công nghệ thông tin',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: 255, 2025: 264, 2026: 270 },
      },
      {
        code: '7220201',
        name: 'Ngôn ngữ Anh',
        combinations: ['Toán - Văn - Anh', 'Văn - Sử - Anh'],
        scores: { 2024: 260, 2025: 268, 2026: 272 },
      },
    ],
  },
  VLU: {
    code: 'VLU',
    scaleNote: SCALE_450_NOTE,
    years: CUTOFF_YEARS,
    majors: [
      {
        code: '7320108',
        name: 'Quan hệ công chúng',
        combinations: ['Văn - Sử - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 275, 2025: 282, 2026: 288 },
      },
      {
        code: '7320104',
        name: 'Truyền thông đa phương tiện',
        combinations: ['Văn - Sử - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 278, 2025: 285, 2026: 292 },
      },
      {
        code: '7340115',
        name: 'Marketing',
        combinations: ['Toán - Văn - Anh', 'Toán - Lý - Anh'],
        scores: { 2024: 270, 2025: 278, 2026: 284 },
      },
      {
        code: '7480201',
        name: 'Công nghệ thông tin',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: 265, 2025: 274, 2026: 280 },
      },
      {
        code: '7340101',
        name: 'Quản trị kinh doanh',
        combinations: ['Toán - Văn - Anh', 'Toán - Lý - Anh'],
        scores: { 2024: 262, 2025: 268, 2026: 274 },
      },
      {
        code: '7220201',
        name: 'Ngôn ngữ Anh',
        combinations: ['Toán - Văn - Anh', 'Văn - Sử - Anh'],
        scores: { 2024: 266, 2025: 272, 2026: 278 },
      },
      {
        code: '7380107',
        name: 'Luật kinh tế',
        combinations: ['Toán - Văn - Anh', 'Văn - Sử - Địa'],
        scores: { 2024: 264, 2025: 270, 2026: 276 },
      },
      {
        code: '7720501',
        name: 'Răng - Hàm - Mặt',
        combinations: ['Toán - Hóa - Sinh', 'Toán - Lý - Hóa'],
        scores: { 2024: 345, 2025: 350, 2026: 355 },
      },
    ],
  },
  HUIT: {
    code: 'HUIT',
    scaleNote: SCALE_450_NOTE,
    years: CUTOFF_YEARS,
    majors: [
      {
        code: '7540101',
        name: 'Công nghệ thực phẩm',
        combinations: ['Toán - Hóa - Sinh', 'Toán - Lý - Hóa'],
        scores: { 2024: 300, 2025: 310, 2026: 318 },
      },
      {
        code: '7480201',
        name: 'Công nghệ thông tin',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: 308, 2025: 318, 2026: 326 },
      },
      {
        code: '7340115',
        name: 'Marketing',
        combinations: ['Toán - Văn - Anh', 'Toán - Lý - Anh'],
        scores: { 2024: 310, 2025: 320, 2026: 328 },
      },
      {
        code: '7510605',
        name: 'Logistics và Quản lý chuỗi cung ứng',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: null, 2025: 316, 2026: 325 },
      },
      {
        code: '7340101',
        name: 'Quản trị kinh doanh',
        combinations: ['Toán - Văn - Anh', 'Toán - Lý - Anh'],
        scores: { 2024: 298, 2025: 306, 2026: 314 },
      },
      {
        code: '7340301',
        name: 'Kế toán',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 292, 2025: 300, 2026: 308 },
      },
      {
        code: '7510401',
        name: 'Công nghệ kỹ thuật hóa học',
        combinations: ['Toán - Lý - Hóa', 'Toán - Hóa - Sinh'],
        scores: { 2024: 280, 2025: 288, 2026: 295 },
      },
      {
        code: '7220201',
        name: 'Ngôn ngữ Anh',
        combinations: ['Toán - Văn - Anh', 'Văn - Sử - Anh'],
        scores: { 2024: 302, 2025: 310, 2026: 315 },
      },
    ],
  },
  TVU: {
    code: 'TVU',
    scaleNote: SCALE_450_NOTE,
    years: CUTOFF_YEARS,
    majors: [
      {
        code: '7720101',
        name: 'Y khoa',
        combinations: ['Toán - Hóa - Sinh', 'Toán - Lý - Sinh'],
        scores: { 2024: 335, 2025: 340, 2026: 344 },
      },
      {
        code: '7720201',
        name: 'Dược học',
        combinations: ['Toán - Hóa - Sinh', 'Toán - Lý - Hóa'],
        scores: { 2024: 318, 2025: 324, 2026: 328 },
      },
      {
        code: '7480201',
        name: 'Công nghệ thông tin',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: 258, 2025: 266, 2026: 274 },
      },
      {
        code: '7340101',
        name: 'Quản trị kinh doanh',
        combinations: ['Toán - Văn - Anh', 'Toán - Lý - Anh'],
        scores: { 2024: 248, 2025: 256, 2026: 262 },
      },
      {
        code: '7340301',
        name: 'Kế toán',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 245, 2025: 252, 2026: 258 },
      },
      {
        code: '7380101',
        name: 'Luật',
        combinations: ['Văn - Sử - Địa', 'Toán - Văn - Anh'],
        scores: { 2024: 252, 2025: 260, 2026: 265 },
      },
      {
        code: '7220201',
        name: 'Ngôn ngữ Anh',
        combinations: ['Toán - Văn - Anh', 'Văn - Sử - Anh'],
        scores: { 2024: 254, 2025: 262, 2026: 268 },
      },
      {
        code: '7510205',
        name: 'Công nghệ kỹ thuật ô tô',
        combinations: ['Toán - Lý - Hóa', 'Toán - Lý - Anh'],
        scores: { 2024: 250, 2025: 258, 2026: 264 },
      },
    ],
  },
  DThU: {
    code: 'DThU',
    scaleNote: SCALE_450_NOTE,
    years: CUTOFF_YEARS,
    majors: [
      {
        code: '7140209',
        name: 'Sư phạm Toán học',
        combinations: ['Toán - Lý - Hóa', 'Toán - Lý - Anh'],
        scores: { 2024: 342, 2025: 348, 2026: 354 },
      },
      {
        code: '7140217',
        name: 'Sư phạm Ngữ văn',
        combinations: ['Văn - Sử - Địa', 'Văn - Sử - Anh'],
        scores: { 2024: 340, 2025: 346, 2026: 352 },
      },
      {
        code: '7140231',
        name: 'Sư phạm Tiếng Anh',
        combinations: ['Toán - Văn - Anh', 'Văn - Sử - Anh'],
        scores: { 2024: 336, 2025: 344, 2026: 349 },
      },
      {
        code: '7480201',
        name: 'Công nghệ thông tin',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: 255, 2025: 264, 2026: 272 },
      },
      {
        code: '7340101',
        name: 'Quản trị kinh doanh',
        combinations: ['Toán - Văn - Anh', 'Toán - Lý - Anh'],
        scores: { 2024: 248, 2025: 255, 2026: 262 },
      },
      {
        code: '7340201',
        name: 'Tài chính - Ngân hàng',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 246, 2025: 254, 2026: 260 },
      },
      {
        code: '7220201',
        name: 'Ngôn ngữ Anh',
        combinations: ['Toán - Văn - Anh', 'Văn - Sử - Anh'],
        scores: { 2024: 252, 2025: 260, 2026: 266 },
      },
      {
        code: '7810101',
        name: 'Du lịch',
        combinations: ['Văn - Sử - Địa', 'Toán - Văn - Anh'],
        scores: { 2024: 242, 2025: 250, 2026: 256 },
      },
    ],
  },
  HVNH: {
    code: 'HVNH',
    scaleNote: SCALE_450_NOTE,
    years: CUTOFF_YEARS,
    majors: [
      {
        code: '7340201',
        name: 'Tài chính - Ngân hàng',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 356, 2025: 362, 2026: 368 },
      },
      {
        code: '7310106',
        name: 'Kinh tế quốc tế',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 362, 2025: 368, 2026: 374 },
      },
      {
        code: '7340205',
        name: 'Công nghệ tài chính (Fintech)',
        combinations: ['Toán - Lý - Anh', 'Toán - Hóa - Anh'],
        scores: { 2024: null, 2025: 364, 2026: 372 },
      },
      {
        code: '7340301',
        name: 'Kế toán',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 350, 2025: 356, 2026: 362 },
      },
      {
        code: '7340302',
        name: 'Kiểm toán',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 354, 2025: 360, 2026: 365 },
      },
      {
        code: '7340101',
        name: 'Quản trị kinh doanh',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 352, 2025: 358, 2026: 364 },
      },
      {
        code: '7380107',
        name: 'Luật kinh tế',
        combinations: ['Toán - Văn - Anh', 'Văn - Sử - Anh'],
        scores: { 2024: 348, 2025: 355, 2026: 360 },
      },
      {
        code: '7480104',
        name: 'Hệ thống thông tin quản lý',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: 346, 2025: 352, 2026: 358 },
      },
      {
        code: '7220201',
        name: 'Ngôn ngữ Anh',
        combinations: ['Toán - Văn - Anh', 'Văn - Sử - Anh'],
        scores: { 2024: 350, 2025: 356, 2026: 360 },
      },
    ],
  },
  TNU: {
    code: 'TNU',
    scaleNote: SCALE_450_NOTE,
    years: CUTOFF_YEARS,
    majors: [
      {
        code: '7720101',
        name: 'Y khoa (ĐH Y - Dược TNU)',
        combinations: ['Toán - Hóa - Sinh', 'Toán - Lý - Sinh'],
        scores: { 2024: 355, 2025: 360, 2026: 366 },
      },
      {
        code: '7720201',
        name: 'Dược học (ĐH Y - Dược TNU)',
        combinations: ['Toán - Hóa - Sinh', 'Toán - Lý - Hóa'],
        scores: { 2024: 332, 2025: 338, 2026: 344 },
      },
      {
        code: '7480201',
        name: 'Công nghệ thông tin (ĐH CNTT & TT)',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: 278, 2025: 288, 2026: 296 },
      },
      {
        code: '7480103',
        name: 'Kỹ thuật phần mềm (ĐH CNTT & TT)',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: 282, 2025: 292, 2026: 300 },
      },
      {
        code: '7340101',
        name: 'Quản trị kinh doanh (ĐH Kinh tế & QTKD)',
        combinations: ['Toán - Văn - Anh', 'Toán - Lý - Anh'],
        scores: { 2024: 268, 2025: 276, 2026: 284 },
      },
      {
        code: '7340201',
        name: 'Tài chính - Ngân hàng (ĐH Kinh tế & QTKD)',
        combinations: ['Toán - Lý - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 264, 2025: 272, 2026: 280 },
      },
      {
        code: '7140231',
        name: 'Sư phạm Tiếng Anh (ĐH Sư phạm TNU)',
        combinations: ['Toán - Văn - Anh', 'Văn - Sử - Anh'],
        scores: { 2024: 346, 2025: 354, 2026: 360 },
      },
      {
        code: '7510205',
        name: 'Công nghệ kỹ thuật ô tô (ĐH Kỹ thuật Công nghiệp)',
        combinations: ['Toán - Lý - Hóa', 'Toán - Lý - Anh'],
        scores: { 2024: 272, 2025: 280, 2026: 288 },
      },
    ],
  },
  DTU: {
    code: 'DTU',
    scaleNote: SCALE_450_NOTE,
    years: CUTOFF_YEARS,
    majors: [
      {
        code: '7480201',
        name: 'Công nghệ thông tin',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: 265, 2025: 275, 2026: 282 },
      },
      {
        code: '7480103',
        name: 'Kỹ thuật phần mềm',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: 270, 2025: 278, 2026: 286 },
      },
      {
        code: '7480202',
        name: 'An toàn thông tin',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: 268, 2025: 276, 2026: 284 },
      },
      {
        code: '7340115',
        name: 'Marketing',
        combinations: ['Toán - Văn - Anh', 'Toán - Lý - Anh'],
        scores: { 2024: 256, 2025: 264, 2026: 270 },
      },
      {
        code: '7340101',
        name: 'Quản trị kinh doanh',
        combinations: ['Toán - Văn - Anh', 'Toán - Lý - Anh'],
        scores: { 2024: 250, 2025: 258, 2026: 265 },
      },
      {
        code: '7220201',
        name: 'Ngôn ngữ Anh',
        combinations: ['Toán - Văn - Anh', 'Văn - Sử - Anh'],
        scores: { 2024: 258, 2025: 266, 2026: 272 },
      },
      {
        code: '7810103',
        name: 'Quản trị dịch vụ du lịch và lữ hành',
        combinations: ['Văn - Sử - Anh', 'Toán - Văn - Anh'],
        scores: { 2024: 248, 2025: 256, 2026: 262 },
      },
      {
        code: '7720101',
        name: 'Y khoa',
        combinations: ['Toán - Hóa - Sinh', 'Toán - Lý - Sinh'],
        scores: { 2024: 342, 2025: 348, 2026: 352 },
      },
    ],
  },
  UED: {
    code: 'UED',
    scaleNote: SCALE_450_NOTE,
    years: CUTOFF_YEARS,
    majors: [
      {
        code: '7140209',
        name: 'Sư phạm Toán học',
        combinations: ['Toán - Lý - Hóa', 'Toán - Lý - Anh'],
        scores: { 2024: null, 2025: 358, 2026: 365 },
      },
      {
        code: '7140217',
        name: 'Sư phạm Ngữ văn',
        combinations: ['Văn - Sử - Địa', 'Văn - Sử - Anh'],
        scores: { 2024: null, 2025: 356, 2026: 362 },
      },
      {
        code: '7140218',
        name: 'Sư phạm Lịch sử',
        combinations: ['Văn - Sử - Địa', 'Văn - Sử - Anh'],
        scores: { 2024: null, 2025: 352, 2026: 358 },
      },
      {
        code: '7140211',
        name: 'Sư phạm Vật lí',
        combinations: ['Toán - Lý - Hóa', 'Toán - Lý - Anh'],
        scores: { 2024: null, 2025: 344, 2026: 350 },
      },
      {
        code: '7140212',
        name: 'Sư phạm Hóa học',
        combinations: ['Toán - Lý - Hóa', 'Toán - Hóa - Sinh'],
        scores: { 2024: null, 2025: 342, 2026: 348 },
      },
      {
        code: '7140202',
        name: 'Giáo dục Tiểu học',
        combinations: ['Toán - Văn - Anh', 'Văn - Sử - Địa'],
        scores: { 2024: null, 2025: 354, 2026: 360 },
      },
      {
        code: '7480201',
        name: 'Công nghệ thông tin',
        combinations: ['Toán - Lý - Anh', 'Toán - Lý - Hóa'],
        scores: { 2024: null, 2025: 308, 2026: 316 },
      },
      {
        code: '7310401',
        name: 'Tâm lý học',
        combinations: ['Văn - Sử - Địa', 'Toán - Văn - Anh'],
        scores: { 2024: null, 2025: 320, 2026: 328 },
      },
    ],
  },
};

export function stripVietnameseAccents(value) {
  return String(value || '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function getUniversityCutoffByCode(code) {
  if (!code || typeof code !== 'string') return null;
  return VSAT_UNIVERSITY_CUTOFFS[code] || null;
}

export function getUniversityCombinations(majors = []) {
  const set = new Set();
  for (const m of Array.isArray(majors) ? majors : []) {
    for (const c of Array.isArray(m?.combinations) ? m.combinations : []) {
      if (typeof c === 'string' && c.trim()) {
        set.add(c.trim());
      }
    }
  }
  return [...set].sort((a, b) => a.localeCompare(b, 'vi'));
}

function isNumericScore(val) {
  return typeof val === 'number' && Number.isFinite(val);
}

export function getMajorTrend(scores = {}, years = CUTOFF_YEARS) {
  const orderedYears = Array.isArray(years) && years.length > 0 ? years : CUTOFF_YEARS;
  const available = [];
  for (const y of orderedYears) {
    const val = scores?.[y];
    if (isNumericScore(val)) {
      available.push({ year: y, score: val });
    }
  }
  if (available.length === 0) {
    return {
      latestYear: null,
      latestScore: null,
      prevYear: null,
      prevScore: null,
      delta: null,
      direction: 'none',
    };
  }
  const latest = available[available.length - 1];
  if (available.length < 2) {
    return {
      latestYear: latest.year,
      latestScore: latest.score,
      prevYear: null,
      prevScore: null,
      delta: null,
      direction: 'none',
    };
  }
  const prev = available[available.length - 2];
  const delta = Math.round((latest.score - prev.score) * 100) / 100;
  return {
    latestYear: latest.year,
    latestScore: latest.score,
    prevYear: prev.year,
    prevScore: prev.score,
    delta,
    direction: delta > 0 ? 'up' : delta < 0 ? 'down' : 'same',
  };
}

function getLatestScoreForSort(scores = {}, years = CUTOFF_YEARS) {
  const orderedYears = Array.isArray(years) && years.length > 0 ? years : CUTOFF_YEARS;
  for (let i = orderedYears.length - 1; i >= 0; i -= 1) {
    const val = scores?.[orderedYears[i]];
    if (isNumericScore(val)) return val;
  }
  return null;
}

export function filterAndSortUniversityMajors(
  majors = [],
  { query = '', combination = 'Tất cả', sortBy = 'default', years = CUTOFF_YEARS } = {}
) {
  const list = Array.isArray(majors) ? majors : [];
  const normQuery = stripVietnameseAccents(query);
  const filterCombo =
    typeof combination === 'string' && combination !== 'Tất cả' ? combination.trim() : '';

  const filtered = list.filter((major) => {
    if (!major) return false;
    if (filterCombo) {
      const combos = Array.isArray(major.combinations) ? major.combinations : [];
      if (!combos.includes(filterCombo)) return false;
    }
    if (!normQuery) return true;

    const haystack = stripVietnameseAccents(
      `${major.code || ''} ${major.name || ''} ${(major.combinations || []).join(' ')}`
    );
    return haystack.includes(normQuery);
  });

  if (sortBy !== 'score-desc' && sortBy !== 'score-asc') {
    return filtered;
  }

  return [...filtered].sort((a, b) => {
    const sa = getLatestScoreForSort(a.scores, years);
    const sb = getLatestScoreForSort(b.scores, years);
    if (sa === null && sb === null) return 0;
    if (sa === null) return 1;
    if (sb === null) return -1;
    return sortBy === 'score-desc' ? sb - sa : sa - sb;
  });
}
