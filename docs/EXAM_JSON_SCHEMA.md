# Chuẩn Schema JSON Đề Thi V-SAT (JSON-First • Schema v2.0)

Tài liệu này quy định cấu trúc file `.json` gốc cho **toàn bộ 8 môn V-SAT** trong dự án. Hệ thống `npm run sync-exams` đọc trực tiếp các file `*.json` trong `public/exams/<subject-slug>/`, kiểm định chặt chẽ qua `scripts/validateExams.mjs` (đồng bộ với `scripts/examSchema.mjs`), và xuất dữ liệu tổng hợp sang `public/generated/exams/<subjectId>.json`.

> **Lưu ý:** File `.pdf` gốc (nếu có) vẫn được giữ nguyên trong `public/exams/<subject-slug>/` để phục vụ nút **Tải PDF** ở Kho đề; pipeline `sync-exams` và `build` **không** còn chạy PDF Regex parser.

---

## 1. Quy ước thư mục & tên file

Đặt file `.json` vào đúng thư mục slug của môn học trong `public/exams/<subject-slug>/`:

| `subjectId` | `subjectSlug` (Thư mục) | Quy ước tên file | Số câu chuẩn | Thời lượng |
| :--- | :--- | :--- | :---: | :---: |
| `english` | `tieng-anh` | `DE_VSAT_TIENG_ANH_001.json` | 25 | 60 phút (`3600s`) |
| `literature` | `ngu-van` | `DE_VSAT_NGU_VAN_001.json` | 21 | 90 phút (`5400s`) |
| `math` | `toan` | `DE_VSAT_TOAN_001.json` | 25 | 90 phút (`5400s`) |
| `physics` | `vat-li` | `DE_VSAT_VAT_LI_001.json` | 25 | 60 phút (`3600s`) |
| `chemistry` | `hoa-hoc` | `DE_VSAT_HOA_HOC_001.json` | 25 | 60 phút (`3600s`) |
| `biology` | `sinh-hoc` | `DE_VSAT_SINH_HOC_001.json` | 25 | 60 phút (`3600s`) |
| `history` | `lich-su` | `DE_VSAT_LICH_SU_001.json` | 25 | 60 phút (`3600s`) |
| `geography` | `dia-li` | `DE_VSAT_DIA_LI_001.json` | 25 | 60 phút (`3600s`) |

Nếu trong thư mục có file `.pdf` trùng tên gốc (ví dụ `DE_VSAT_TIENG_ANH_001.pdf`) và JSON chưa khai báo `pdfUrl`, `sync-exams` tự động gắn `pdfUrl` và `fileName` tương ứng.

---

## 2. Cấu trúc cấp đề (Root Object)

```jsonc
{
  "schemaVersion": "2.0",              // Tùy chọn
  "id": "ngu-van-001",                 // BẮT BUỘC: duy nhất trong toàn môn
  "subjectId": "literature",           // Khuyến nghị: id môn trong src/config/subjects.js
  "subjectSlug": "ngu-van",            // BẮT BUỘC khớp thư mục môn (hoặc dùng "subject")
  "examNumber": 1,                     // Số thứ tự đề (mặc định suy từ tên file)
  "code": "Đề 001",                    // Nhãn ngắn hiển thị ở Kho đề
  "title": "Đề thi V-SAT Ngữ văn 001", // BẮT BUỘC: tên đề hiển thị
  "duration": "90 phút • 150 điểm",    // Chuỗi mô tả thời lượng
  "durationSeconds": 5400,             // Thời gian làm bài (giây)
  "totalQuestions": 21,                // Tổng số câu của đề
  "fileName": "DE_VSAT_NGU_VAN_001.pdf",
  "pdfUrl": "/exams/ngu-van/DE_VSAT_NGU_VAN_001.pdf",
  "parts": {
    "part1": [ /* ... */ ],
    "part2": [ /* ... */ ],
    "part3": [ /* ... */ ],
    "part4": [ /* ... */ ]
  }
}
```

---

## 3. Chi tiết cấu trúc 4 Part

### Part 1 — Câu hỏi Đúng / Sai (4 ý/câu)

- **Tiếng Anh:** 7 câu (`1–7`). **Ngữ văn / Tự nhiên / Xã hội:** 9 câu (`1–9`).
- Chuẩn hóa tách riêng các trường ngữ liệu (áp dụng thống nhất cho mọi môn; giữ tương thích ngược với `text` ở các đề cũ):
  - `instruction` *(tùy chọn)*: Câu dẫn đề bài (ví dụ: `"Đọc đoạn trích sau:"`).
  - `title` *(tùy chọn)*: Tựa đề riêng của văn bản, bài thơ, bài báo hoặc tiêu đề chủ đề câu hỏi (ví dụ: `"Nhật ký Đặng Thùy Trâm"`, `"Trong lời mẹ hát"`).
  - `intro` *(tùy chọn)*: Lời giới thiệu bối cảnh tác phẩm trước đoạn trích (nếu có).
  - `content`: Thuần nội dung chính của đoạn văn/bài thơ/thông báo (giữ nguyên `\n` xuống dòng và tách khổ; không gộp tựa đề, câu dẫn hay trích nguồn). Đề cũ có thể dùng `text`.
  - `source` *(tùy chọn)*: Dòng trích nguồn/tác giả ở cuối văn bản.
  - `notes` *(tùy chọn)*: `string | string[]` — Khối `Chú thích:` giải nghĩa từ ngữ hoặc thông tin tác giả/tác phẩm.
- Hỗ trợ thêm các trường tùy chọn: `images` (`[{ url, alt?, caption? }]`), `latex` (`string`).

```jsonc
{
  "code": "vtf_001_01",
  "id": "ngu-van-001-p1-q1",
  "examId": "ngu-van-001",
  "number": 1,
  "kind": "poem",                      // notice | poem | prose | essay | folklore | informational | problem | statement
  "instruction": "Đọc đoạn thơ sau:",
  "title": "Sóng",
  "intro": "Bài thơ được sáng tác năm 1967 tại vùng biển Diêm Điền (Thái Bình).",
  "content": "Sóng bắt đầu từ gió\nGió bắt đầu từ đâu?\nEm cũng không biết nữa\nKhi nào ta yêu nhau.",
  "source": "Xuân Quỳnh, Hoa dọc chiến hào",
  "notes": "Chú thích: (1) Từ khó...", // Tùy chọn: string hoặc string[]
  "images": [],                        // Tùy chọn cho Tự nhiên / Xã hội
  "latex": "",                         // Tùy chọn cho Toán / Lý / Hóa
  "statements": [
    {
      "id": 1,                         // 1..4 (duy nhất trong câu)
      "index": 1,
      "label": "a",                    // "a" | "b" | "c" | "d"
      "text": "Nội dung nhận định a...",
      "correctAnswer": "TRUE",         // BẮT BUỘC: "TRUE" | "FALSE"
      "explanationVi": "Giải thích chi tiết bằng tiếng Việt..."
    }
  ]
}
```

### Part 2 — Đọc hiểu / Trắc nghiệm 4 lựa chọn (`A–D`)

- Là mảng các **cụm ngữ liệu** (`clusters`). Tiếng Anh thường có 1 cụm (gồm `tfGroups` + `mcq`), Ngữ văn có 2 cụm (`Cụm 1` câu `10–12`, `Cụm 2` câu `13–15`), Tự nhiên/Xã hội có thể để 1 cụm có `paragraphs: []` và `mcq: [Câu 10..15]`.
- Chuẩn hóa tách riêng các trường ngữ liệu trên mỗi cụm (tương thích ngược với `paragraphs[]`):
  - `instruction` *(tùy chọn)*: Câu dẫn đề bài (ví dụ: `"Đọc đoạn trích sau và trả lời các câu hỏi từ 10 đến 12:"`).
  - `title` *(tùy chọn)*: Tựa đề riêng của văn bản/bài đọc.
  - `intro` *(tùy chọn)*: Lời giới thiệu bối cảnh tác phẩm trước đoạn trích.
  - `content` *(hoặc `paragraphs[]`)*: Thuần nội dung chính của văn bản, giữ nguyên `\n` cho thơ hoặc đoạn văn; **không** chứa dòng rác `Cụm ngữ liệu X`, câu dẫn hay trích nguồn.
  - `source` *(tùy chọn)*: Dòng trích nguồn/tác giả ở cuối văn bản.
  - `notes` *(tùy chọn)*: `string | string[]`.
- `mcq[].question`: hỗ trợ nhiều đoạn `\n` (ví dụ câu hỏi so sánh liên văn bản lồng đoạn trích) và tùy chọn `instruction`, `title`, `intro`, `content` / `passage` / `quote`, `source`, `notes`, `images`, `latex`.

```jsonc
{
  "code": "vrd_001_01",
  "id": "ngu-van-001-p2-c1",
  "examId": "ngu-van-001",
  "instruction": "Đọc đoạn trích sau và trả lời các câu hỏi từ 10 đến 12:",
  "title": "Điện Biên Phủ – Điểm hẹn lịch sử",
  "intro": "Đoạn trích ghi lại cuộc gặp gỡ giữa Đại tướng Võ Nguyên Giáp và các nhà văn, nhà báo quốc tế.",
  "content": "Đoạn văn hoặc khổ thơ 1...\nDòng tiếp theo...",
  "source": "Trích Điện Biên Phủ - Điểm hẹn lịch sử, Võ Nguyên Giáp",
  "notes": ["Chú thích 1...", "Chú thích 2..."], // Tùy chọn
  "images": [],                                   // Tùy chọn
  "tfGroups": [],                                 // Tùy chọn (Tiếng Anh dùng cho Câu 8–9)
  "mcq": [
    {
      "id": "ngu-van-001-p2-q10",
      "number": 10,
      "type": "detail",
      "question": "Đọc đoạn trích sau và trả lời câu hỏi:\n\"Đoạn trích so sánh...\"\nNhận xét nào đúng?",
      "passage": "",                              // Tùy chọn: đoạn trích riêng cho câu hỏi
      "notes": "",                                // Tùy chọn
      "images": [],                               // Tùy chọn
      "latex": "",                                // Tùy chọn
      "options": {
        "A": "Phương án A",
        "B": "Phương án B",
        "C": "Phương án C",
        "D": "Phương án D"
      },
      "correctAnswer": "A",                       // BẮT BUỘC: "A" | "B" | "C" | "D"
      "explanationVi": "Giải thích chi tiết..."
    }
  ]
}
```

### Part 3 — Ghép nối cột 4×6 (`1–4` với `A–F`)

- Mỗi đề có 5 câu (`16–20`).
- Hỗ trợ tùy chọn `content` (hoặc `passage`) cho ngữ liệu dài/thơ đi kèm câu ghép nối — UI sẽ tự chuyển sang bố cục 2 cột với ngữ liệu cuộn độc lập bên trái và bảng ghép 4×6 bên phải — cùng `title` / `passageTitle`, `intro`, `notes`, `source`, `images`, `latex`.

```jsonc
{
  "code": "vaf_001_01",
  "id": "ngu-van-001-p3-q16",
  "examId": "ngu-van-001",
  "number": 16,
  "category": "reading-match",
  "instruction": "Đọc đoạn thơ và ghép mỗi hình ảnh (1–4) với ý nghĩa tương ứng (A–F).",
  "passageTitle": "Tên ngữ liệu (tùy chọn)",
  "intro": "Lời giới thiệu bối cảnh (tùy chọn)",
  "content": "Khổ thơ 1...\nKhổ thơ 2...", // Tùy chọn (hoặc dùng "passage"): nếu có, UI hiển thị bố cục 2 cột
  "notes": "Chú thích (tùy chọn)",
  "source": "Nguồn (tùy chọn)",
  "images": [],
  "latex": "",
  "prompts": [
    {
      "id": 1,
      "index": 1,
      "text": "Mục cột trái 1",
      "correctAnswer": "C", // BẮT BUỘC: "A" | "B" | "C" | "D" | "E" | "F"
      "explanationVi": "Giải thích cặp 1 → C..."
    }
  ],
  "options": {
    "A": "Lựa chọn A",
    "B": "Lựa chọn B",
    "C": "Lựa chọn C",
    "D": "Lựa chọn D",
    "E": "Lựa chọn E",
    "F": "Lựa chọn F"
  },
  "distractors": "Mô tả 2 phương án nhiễu..."
}
```

### Part 4 — Hỗ trợ 3 dạng theo môn

1. **`type: "cloze"` (Tiếng Anh — Open Cloze 5 ô):**
   - `instruction`, `title`, `intro`, `source`, `notes`: tùy chọn.
   - `content` (hoặc `text`): đoạn văn có đủ placeholder `{{1}}` .. `{{5}}`.
   - `blanks[]`: mỗi blank gồm `id`, `index`, `number`, `correctAnswer`, `accept[]`, `focus`, `explanationVi`.
2. **`type: "essay"` (Ngữ văn — Tự luận NLXH 200 chữ, 30 điểm):**
   - `prompt`: câu lệnh đề bài (tuyệt đối không chứa `RUBRIC` hay `ĐÁP ÁN`).
   - `instruction`, `title`, `intro`, `content` (hoặc `leadInQuote` / `passage`), `source` (hoặc `leadInSource`), `notes`: tùy chọn đoạn trích dẫn nhập hiển thị trước câu lệnh đề bài.
   - `maxWords`: `200`.
   - `rubric`: object chấm ngầm 30 điểm (không hiển thị ra UI người dùng, chỉ truyền ngầm cho `/api/grade-essay` và bộ chấm dự phòng):
     - `maxScore: 30`, `maxWords: 200`, `essayType`, `focusRequirement`, `counterArgumentRequired` (`boolean`), `criteria` (đủ 4 tiêu chí tổng `maxPoints === 30`), `sampleOutlineVi[]`, `evidenceExamplesVi[]`, `penaltiesVi[]`.
3. **`type: "short-answer"` (Toán, Lý, Hóa, Sinh, Sử, Địa — Câu 21–25):**
   - `blanks[]`: mỗi phần tử là 1 câu trả lời ngắn (`id`, `index`, `number`, `prompt`, `correctAnswer`, `accept[]`, `unit?`, `images?`, `latex?`, `explanationVi`).

---

## 4. Ví dụ JSON đầy đủ

### Ví dụ A — Tiếng Anh (`tieng-anh`)

```json
{
  "schemaVersion": "2.0",
  "id": "tieng-anh-001",
  "subjectId": "english",
  "subjectSlug": "tieng-anh",
  "examNumber": 1,
  "code": "Đề 001",
  "title": "Đề thi V-SAT Tiếng Anh 001",
  "duration": "60 phút • 150 điểm",
  "durationSeconds": 3600,
  "totalQuestions": 25,
  "fileName": "DE_VSAT_TIENG_ANH_001.pdf",
  "pdfUrl": "/exams/tieng-anh/DE_VSAT_TIENG_ANH_001.pdf",
  "parts": {
    "part1": [
      {
        "code": "tf_e001_01",
        "id": "tieng-anh-001-p1-q1",
        "examId": "tieng-anh-001",
        "source": "Đề thi V-SAT Tiếng Anh 001",
        "kind": "notice",
        "number": 1,
        "title": "Question 1 (Đề 001)",
        "text": "METRO LINE B SERVICE NOTICE\nMetro Line B operates daily from 5:30 a.m. to 11:30 p.m.",
        "statements": [
          { "id": 1, "index": 1, "label": "a", "text": "Metro Line B starts at 5:30 a.m.", "correctAnswer": "TRUE", "explanationVi": "Thông báo ghi rõ tàu chạy từ 5:30 sáng." },
          { "id": 2, "index": 2, "label": "b", "text": "Trains stop at 10:00 p.m.", "correctAnswer": "FALSE", "explanationVi": "Tàu hoạt động đến 11:30 tối." },
          { "id": 3, "index": 3, "label": "c", "text": "Metro Line B operates daily.", "correctAnswer": "TRUE", "explanationVi": "Có chữ 'daily' nghĩa là hằng ngày." },
          { "id": 4, "index": 4, "label": "d", "text": "Service is closed on Sundays.", "correctAnswer": "FALSE", "explanationVi": "Chạy hằng ngày nên Chủ nhật vẫn hoạt động." }
        ]
      }
    ],
    "part2": [
      {
        "code": "rd_e001_01",
        "id": "tieng-anh-001-p2",
        "examId": "tieng-anh-001",
        "title": "Reading Passage (Đề 001)",
        "paragraphs": ["Vertical farming grows crops in stacked layers indoors."],
        "tfGroups": [],
        "mcq": [
          {
            "id": "tieng-anh-001-p2-q10",
            "number": 10,
            "type": "detail",
            "question": "Where are crops grown in vertical farming?",
            "options": { "A": "Indoors", "B": "Underground", "C": "In deserts", "D": "On ships" },
            "correctAnswer": "A",
            "explanationVi": "Đoạn văn nêu rõ 'indoors'."
          }
        ]
      }
    ],
    "part3": [
      {
        "code": "af_e001_01",
        "id": "tieng-anh-001-p3-q16",
        "examId": "tieng-anh-001",
        "number": 16,
        "category": "social",
        "instruction": "Match each sentence (1–4) with a suitable response (A–F).",
        "prompts": [
          { "id": 1, "index": 1, "text": "Shall I help you?", "correctAnswer": "F", "explanationVi": "Đáp lại lời đề nghị giúp đỡ." },
          { "id": 2, "index": 2, "text": "Great presentation!", "correctAnswer": "D", "explanationVi": "Cảm ơn lời khen." },
          { "id": 3, "index": 3, "text": "I feel nervous.", "correctAnswer": "A", "explanationVi": "Lời động viên." },
          { "id": 4, "index": 4, "text": "Where is the bank?", "correctAnswer": "B", "explanationVi": "Câu chỉ đường." }
        ],
        "options": {
          "A": "Relax, you'll do great.",
          "B": "Turn right at the corner.",
          "C": "It costs twenty dollars.",
          "D": "Thank you very much!",
          "E": "I haven't seen it yet.",
          "F": "That's very kind of you."
        }
      }
    ],
    "part4": [
      {
        "code": "wrt_e001_01",
        "id": "tieng-anh-001-p4",
        "examId": "tieng-anh-001",
        "type": "cloze",
        "title": "Open Cloze (Đề 001)",
        "text": "Good sleep is vital {{1}} health.",
        "blanks": [
          { "id": 1, "index": 1, "number": 21, "correctAnswer": "for", "accept": ["for"], "focus": "Preposition", "explanationVi": "Cụm 'vital for + N'." }
        ]
      }
    ]
  }
}
```

### Ví dụ B — Ngữ văn (`ngu-van`) với thơ `\n`, tách riêng `instruction` / `title` / `intro` / `content` / `source` / `notes`, Part 3 có `content`, Part 4 có `leadInQuote` + `rubric`

```json
{
  "schemaVersion": "2.0",
  "id": "ngu-van-004",
  "subjectId": "literature",
  "subjectSlug": "ngu-van",
  "examNumber": 4,
  "code": "Đề 004",
  "title": "Đề thi V-SAT Ngữ văn 004",
  "duration": "90 phút • 150 điểm",
  "durationSeconds": 5400,
  "totalQuestions": 21,
  "parts": {
    "part1": [
      {
        "id": "ngu-van-004-p1-q1",
        "number": 1,
        "kind": "poem",
        "instruction": "Đọc đoạn thơ sau:",
        "title": "Sóng",
        "intro": "Sáng tác năm 1967 tại vùng biển Diêm Điền (Thái Bình).",
        "content": "Sóng bắt đầu từ gió\nGió bắt đầu từ đâu?\nEm cũng không biết nữa\nKhi nào ta yêu nhau.",
        "source": "Xuân Quỳnh, Hoa dọc chiến hào",
        "notes": "Chú thích: Trích bài thơ Sóng (1967) của Xuân Quỳnh.",
        "statements": [
          { "id": 1, "index": 1, "label": "a", "text": "Đoạn thơ sử dụng thể thơ năm chữ.", "correctAnswer": "TRUE", "explanationVi": "Mỗi dòng thơ có 5 tiếng." },
          { "id": 2, "index": 2, "label": "b", "text": "Câu hỏi tu từ bộc lộ sự tự vấn hồn nhiên.", "correctAnswer": "TRUE", "explanationVi": "Câu hỏi 'Gió bắt đầu từ đâu?' diễn tả sự băn khoăn." },
          { "id": 3, "index": 3, "label": "c", "text": "Hình tượng sóng tượng trưng cho thiên nhiên thuần túy.", "correctAnswer": "FALSE", "explanationVi": "Sóng ẩn dụ cho tâm trạng người phụ nữ đang yêu." },
          { "id": 4, "index": 4, "label": "d", "text": "Đoạn thơ mang giọng điệu bi lụy.", "correctAnswer": "FALSE", "explanationVi": "Giọng thơ tha thiết, hồn nhiên." }
        ]
      }
    ],
    "part2": [
      {
        "id": "ngu-van-004-p2-c1",
        "instruction": "Đọc đoạn trích sau và trả lời các câu hỏi từ 10 đến 12:",
        "title": "Tên văn bản ngữ liệu",
        "content": "Văn bản ngữ liệu sạch không chứa nhãn Cụm ngữ liệu, câu dẫn hay trích nguồn...",
        "source": "Tác giả, Tác phẩm",
        "mcq": [
          {
            "id": "ngu-van-004-p2-q10",
            "number": 10,
            "type": "detail",
            "question": "Đọc thêm nhận định sau để so sánh:\n\"Văn học là nhân học.\"\nĐiểm gặp gỡ giữa hai văn bản là gì?",
            "options": { "A": "Phương án A", "B": "Phương án B", "C": "Phương án C", "D": "Phương án D" },
            "correctAnswer": "A",
            "explanationVi": "Giải thích chi tiết..."
          }
        ]
      }
    ],
    "part3": [
      {
        "id": "ngu-van-004-p3-q16",
        "number": 16,
        "category": "reading-match",
        "instruction": "Đọc đoạn thơ bên trái và ghép mỗi câu thơ (1–4) với biện pháp tu từ tương ứng (A–F).",
        "passageTitle": "Đoạn thơ trích",
        "content": "Dòng thơ 1...\nDòng thơ 2...\nDòng thơ 3...\nDòng thơ 4...",
        "source": "Nguồn (tùy chọn)",
        "notes": "Chú thích từ ngữ...",
        "prompts": [
          { "id": 1, "index": 1, "text": "Câu thơ 1", "correctAnswer": "A", "explanationVi": "Giải thích 1..." },
          { "id": 2, "index": 2, "text": "Câu thơ 2", "correctAnswer": "B", "explanationVi": "Giải thích 2..." },
          { "id": 3, "index": 3, "text": "Câu thơ 3", "correctAnswer": "C", "explanationVi": "Giải thích 3..." },
          { "id": 4, "index": 4, "text": "Câu thơ 4", "correctAnswer": "D", "explanationVi": "Giải thích 4..." }
        ],
        "options": { "A": "Ẩn dụ", "B": "Hoán dụ", "C": "Nhân hóa", "D": "Điệp ngữ", "E": "Nói quá", "F": "Chơi chữ" }
      }
    ],
    "part4": [
      {
        "id": "ngu-van-004-p4-q21",
        "number": 21,
        "type": "essay",
        "title": "Câu 21 — Tự luận Nghị luận xã hội (Đề 004)",
        "leadInQuote": "\"Hạnh phúc không phải là điểm đến mà là hành trình.\"",
        "leadInSource": "Trích dẫn gợi mở",
        "prompt": "Viết đoạn văn nghị luận xã hội (khoảng 200 chữ) trình bày suy nghĩ của anh/chị về ý nghĩa của việc trân trọng hiện tại.",
        "maxWords": 200,
        "rubric": {
          "maxScore": 30,
          "maxWords": 200,
          "essayType": "ý nghĩa - vai trò",
          "focusRequirement": "Phân tích ý nghĩa của việc trân trọng hiện tại.",
          "counterArgumentRequired": false,
          "criteria": [
            { "key": "form", "name": "Hình thức và diễn đạt", "maxPoints": 4.5 },
            { "key": "topic", "name": "Xác định đúng vấn đề & đúng dạng đề", "maxPoints": 4.5 },
            { "key": "content", "name": "Triển khai vấn đề nghị luận", "maxPoints": 15, "requiredPoints": ["Giải thích", "Phân tích ý nghĩa", "Dẫn chứng", "Liên hệ"] },
            { "key": "creativity", "name": "Sáng tạo — điểm thưởng", "maxPoints": 6 }
          ],
          "sampleOutlineVi": ["Mở đoạn...", "Thân đoạn...", "Kết đoạn..."],
          "evidenceExamplesVi": ["Dẫn chứng thực tế..."],
          "penaltiesVi": ["Vượt quá 200 chữ trừ điểm."]
        }
      }
    ]
  }
}
```

### Ví dụ C — Môn Tự nhiên (`vat-li` với `latex`, `images`, `short-answer`)

```json
{
  "schemaVersion": "2.0",
  "id": "vat-li-001",
  "subjectId": "physics",
  "subjectSlug": "vat-li",
  "examNumber": 1,
  "code": "Đề 001",
  "title": "Đề thi V-SAT Vật lí 001",
  "duration": "60 phút • 150 điểm",
  "durationSeconds": 3600,
  "totalQuestions": 25,
  "parts": {
    "part1": [
      {
        "id": "vat-li-001-p1-q1",
        "number": 1,
        "kind": "problem",
        "title": "Câu 01 (Đề 001)",
        "text": "Một vật dao động điều hòa với phương trình $x = 4\\cos(2\\pi t)$ (cm).",
        "latex": "x = 4\\cos(2\\pi t)\\text{ (cm)}",
        "images": [{ "url": "/exams/vat-li/assets/hinh-01.png", "caption": "Đồ thị li độ theo thời gian" }],
        "statements": [
          { "id": 1, "index": 1, "label": "a", "text": "Biên độ dao động là 4 cm.", "correctAnswer": "TRUE", "explanationVi": "Từ phương trình suy ra A = 4 cm." },
          { "id": 2, "index": 2, "label": "b", "text": "Chu kì dao động là 2 s.", "correctAnswer": "FALSE", "explanationVi": "T = 2π/ω = 1 s." },
          { "id": 3, "index": 3, "label": "c", "text": "Tần số góc là 2π rad/s.", "correctAnswer": "TRUE", "explanationVi": "Hệ số trước t là 2π." },
          { "id": 4, "index": 4, "label": "d", "text": "Tại t = 0 vật ở vị trí cân bằng.", "correctAnswer": "FALSE", "explanationVi": "Tại t = 0, x = 4 cm (biên dương)." }
        ]
      }
    ],
    "part2": [
      {
        "id": "vat-li-001-p2",
        "title": "Phần II • Câu 10–15",
        "paragraphs": [],
        "mcq": [
          {
            "id": "vat-li-001-p2-q10",
            "number": 10,
            "type": "detail",
            "question": "Đơn vị đo cường độ dòng điện trong hệ SI là gì?",
            "options": { "A": "Vôn (V)", "B": "Ampe (A)", "C": "Ôm (Ω)", "D": "Oát (W)" },
            "correctAnswer": "B",
            "explanationVi": "Đơn vị cường độ dòng điện là Ampe (A)."
          }
        ]
      }
    ],
    "part3": [
      {
        "id": "vat-li-001-p3-q16",
        "number": 16,
        "category": "reading-match",
        "instruction": "Ghép mỗi đại lượng (1–4) với đơn vị phù hợp (A–F).",
        "prompts": [
          { "id": 1, "index": 1, "text": "Công cơ học", "correctAnswer": "C", "explanationVi": "Đơn vị Jun (J)." },
          { "id": 2, "index": 2, "text": "Công suất", "correctAnswer": "D", "explanationVi": "Đơn vị Oát (W)." },
          { "id": 3, "index": 3, "text": "Động lượng", "correctAnswer": "B", "explanationVi": "Đơn vị kg.m/s." },
          { "id": 4, "index": 4, "text": "Gia tốc", "correctAnswer": "A", "explanationVi": "Đơn vị m/s²." }
        ],
        "options": { "A": "m/s²", "B": "kg.m/s", "C": "Jun (J)", "D": "Oát (W)", "E": "Niu-tơn (N)", "F": "Héc (Hz)" }
      }
    ],
    "part4": [
      {
        "id": "vat-li-001-p4",
        "type": "short-answer",
        "title": "Phần IV • Câu 21–25",
        "blanks": [
          {
            "id": 1,
            "index": 1,
            "number": 21,
            "prompt": "Tính động năng của vật khối lượng 2 kg chuyển động với tốc độ 3 m/s (đơn vị J).",
            "correctAnswer": "9",
            "accept": ["9", "9.0"],
            "unit": "J",
            "explanationVi": "Wđ = 1/2 · m · v² = 0.5 · 2 · 9 = 9 J."
          }
        ]
      }
    ]
  }
}
```
