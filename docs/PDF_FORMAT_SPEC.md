# Chuẩn Định Dạng PDF Đề Thi V-SAT (8 Môn)

Tài liệu này mô tả chính xác cấu trúc văn bản trong file PDF đầu vào để hệ thống đồng bộ (`npm run sync-exams`) bóc tách sạch 100%, kiểm định chặt chẽ (`scripts/validateExams.mjs`) và phân phối đồng nhất cho cả 3 chế độ: **Kho đề (tải PDF gốc)**, **Luyện theo Part** và **Thi thử**.

---

## 1. Cấu trúc thư mục nạp PDF (Drop-in Pipeline)

Thả file `.pdf` vào đúng thư mục slug của môn học trong `public/exams/<subject-slug>/`:

| Môn học | Thư mục PDF gốc | Parser |
| :--- | :--- | :--- |
| Toán học | `public/exams/toan/` | `generalVsatParser` (`toan`) |
| Vật lí | `public/exams/vat-li/` | `generalVsatParser` (`vat-li`) |
| Hóa học | `public/exams/hoa-hoc/` | `generalVsatParser` (`hoa-hoc`) |
| Sinh học | `public/exams/sinh-hoc/` | `generalVsatParser` (`sinh-hoc`) |
| Tiếng Anh | `public/exams/tieng-anh/` | `tienganhParser` (`tieng-anh`) |
| Lịch sử | `public/exams/lich-su/` | `generalVsatParser` (`lich-su`) |
| Địa lí | `public/exams/dia-li/` | `generalVsatParser` (`dia-li`) |
| Ngữ văn | `public/exams/ngu-van/` | `nguvanParser` (`ngu-van`) |

Sau khi thả hoặc xóa file PDF, chạy lệnh:

```bash
npm run sync-exams
```

- Nếu thư mục môn nào đang trống, hệ thống xuất JSON rỗng hợp lệ (`examCount: 0, exams: []`), web hiển thị empty state gọn gàng.
- Nếu xóa PDF khỏi thư mục rồi chạy `npm run sync-exams`, đề đó tự động biến mất khỏi cả **Kho đề**, **Luyện theo Part** và **Thi thử**.

---

## 2. Quy tắc cấu trúc văn bản PDF chuẩn

### A. Tiêu đề các phần (Bắt buộc đủ 4 Part)
Mỗi đề thi phải có đủ 4 tiêu đề phần ở đầu dòng:
- **Tiếng Anh:** `PART 1`, `PART 2`, `PART 3`, `PART 4`
- **Các môn Tiếng Việt:** `PHẦN I` (hoặc `PHẦN 1`), `PHẦN II` (`PHẦN 2`), `PHẦN III` (`PHẦN 3`), `PHẦN IV` (`PHẦN 4`)

### B. Đánh số câu hỏi
- Sử dụng `Câu 1.` / `Câu 01.` / `Question 1` ở đầu dòng.
- **Ý con Đúng/Sai (4 ý):** đánh nhãn `1.` `2.` `3.` `4.` hoặc `a)` `b)` `c)` `d)` ở đầu dòng.
- **Trắc nghiệm 4 lựa chọn:** đánh nhãn `A.` `B.` `C.` `D.` (hoặc `A)` `B)` `C)` `D)`).
- **Ghép nối 4×6:** cột trái `1.` `2.` `3.` `4.`, cột phải `A.` `B.` `C.` `D.` `E.` `F.`.

### C. Khối Đáp án & Giải thích chi tiết (Tiếng Việt)
Bắt đầu bằng một trong các tiêu đề ở đầu dòng:
- `ĐÁP ÁN VÀ GIẢI THÍCH CHI TIẾT`
- `ĐÁP ÁN & HƯỚNG DẪN GIẢI`
- `ANSWER KEY`

Quy tắc ghi đáp án & lời giải cho từng dạng:

1. **Dạng Đúng/Sai nhiều ý (4 ý):**
   - **Hỗ trợ cả 2 định dạng:**
     - **Dạng bảng/pipe + gạch đầu dòng:**
       ```text
       Question 1: 1. T | 2. F | 3. F | 4. T
       • Ý 1 — TRUE (T): Giải thích chi tiết bằng tiếng Việt cho ý 1...
       • Ý 2 — FALSE (F): Giải thích chi tiết bằng tiếng Việt cho ý 2...
       • Ý 3 — FALSE (F): Giải thích chi tiết bằng tiếng Việt cho ý 3...
       • Ý 4 — TRUE (T): Giải thích chi tiết bằng tiếng Việt cho ý 4...
       ```
     - **Dạng từng dòng (a/b/c/d hoặc 1/2/3/4):**
       ```text
       Câu 01.
       a) Đúng — Giải thích chi tiết bằng tiếng Việt cho ý a...
       b) Sai — Giải thích chi tiết bằng tiếng Việt cho ý b...
       c) Sai — Giải thích chi tiết bằng tiếng Việt cho ý c...
       d) Đúng — Giải thích chi tiết bằng tiếng Việt cho ý d...
       ```
   - **Lưu ý quan trọng:** Nhãn đáp án trong `Ý 1..4` (ví dụ `TRUE (T)` / `FALSE (F)` / `Đúng` / `Sai`) **bắt buộc khớp 100%** với bảng đáp án `1. T | 2. F ...`. Bộ kiểm định `validateExams.mjs` sẽ báo lỗi và chặn xuất dữ liệu nếu phát hiện lệch đáp án.

2. **Dạng Trắc nghiệm 1 lựa chọn (A/B/C/D):**
   ```text
   Câu 10 — Đáp án B: Giải thích chi tiết bằng tiếng Việt vì sao chọn B và loại A, C, D.
   ```

3. **Dạng Ghép nối 4×6:**
   ```text
   Câu 16: 1-D | 2-E | 3-C | 4-A
   • 1 → D: Giải thích chi tiết cặp 1-D bằng tiếng Việt.
   • 2 → E: Giải thích chi tiết cặp 2-E bằng tiếng Việt.
   • 3 → C: Giải thích chi tiết cặp 3-C bằng tiếng Việt.
   • 4 → A: Giải thích chi tiết cặp 4-A bằng tiếng Việt.
   ```

4. **Dạng Trả lời ngắn / Open Cloze:**
   ```text
   Câu 21 — Đáp án: 12.5 (hoặc 12,5) — Giải thích chi tiết cách tính / cấu trúc ngữ pháp bằng tiếng Việt.
   ```

5. **Khối Rubric chấm bài riêng cho Ngữ văn (`ngu-van`):**
   Đặt ở cuối phần Đáp án với tiêu đề `IV. RUBRIC CHẤM ĐIỂM TỰ LUẬN (CÂU 21 — Tối đa 30 điểm)` (hoặc `RUBRIC CHẤM ĐIỂM TỰ LUẬN`). Cơ chế chấm là **100% AI chấm theo Rubric riêng của từng đề**, gồm đầy đủ các trường đặc tả sau:
   ```text
   IV. RUBRIC CHẤM ĐIỂM TỰ LUẬN (CÂU 21 — Tối đa 30 điểm)
   - Dạng đề: [giải pháp | hậu quả | nguyên nhân | ý nghĩa - vai trò | trách nhiệm | biểu hiện | những việc cần làm | bàn luận câu nói/câu hỏi]
   - Trọng tâm bắt buộc (chống lệch dạng): [Mô tả ngắn yêu cầu cốt lõi của đề; nếu viết sang dạng khác như hỏi giải pháp lại kể ý nghĩa thì tính là lệch dạng]
   - Phản đề: [Bắt buộc | Không bắt buộc (tùy đề)]
   - Giới hạn dung lượng: Tối đa 200 chữ (từ chữ thứ 201 bắt đầu trừ điểm)

   1. Hình thức và diễn đạt (4.5đ)
   - Yêu cầu: Đảm bảo cấu trúc 01 đoạn văn hoàn chỉnh (mở đoạn – thân đoạn – kết đoạn liền mạch, không tách xuống dòng thành nhiều đoạn); dung lượng khoảng 200 chữ (từ 201 chữ trở lên bắt đầu trừ điểm); không mắc lỗi chính tả, dùng từ chính xác, câu văn liên kết mạch lạc.
   - Quy tắc chấm:
     + Tốt (3.5–4.5đ): Đúng 01 đoạn văn liền mạch đủ 3 phần mở–thân–kết, ≤ 200 chữ (tối ưu 150–200 chữ), không lỗi chính tả, diễn đạt mạch lạc.
     + Khá (2.0–3.0đ): Đúng 01 đoạn văn nhưng mắc 2–3 lỗi chính tả/dùng từ nhỏ hoặc hơi ngắn (<140 chữ) / vượt nhẹ mốc 200 chữ.
     + Chưa đạt (0–1.5đ): Tách nhiều đoạn văn, thiếu mở/kết đoạn, vượt quá 200 chữ nhiều, quá ngắn (<100 chữ) hoặc nhiều lỗi chính tả, diễn đạt lủng củng.

   2. Xác định đúng vấn đề nghị luận & đúng dạng đề (4.5đ)
   - Yêu cầu: Nêu trúng trọng tâm yêu cầu của đề ngay từ câu mở đoạn; xác định đúng dạng đề, tuyệt đối không lệch dạng.
   - Quy tắc chấm:
     + Tốt (3.5–4.5đ): Câu mở đoạn nêu trực tiếp, trúng trọng tâm vấn đề và đúng dạng đề yêu cầu.
     + Khá (2.0–3.0đ): Đúng vấn đề và đúng dạng nhưng mở đoạn còn vòng vo, nêu trọng tâm chưa sắc nét.
     + Lệch dạng / Chưa đạt (0–1.5đ): Xác định sai trọng tâm hoặc mắc lỗi lệch dạng (ví dụ đề hỏi giải pháp/hậu quả nhưng bài viết lại thiên về giải thích chung chung/ý nghĩa).

   3. Triển khai vấn đề nghị luận (15đ)
   - Các ý bắt buộc của riêng đề này:
     * Giải thích (2.5đ): [Cụ thể khái niệm/vấn đề của đề này]
     * Bàn luận & phân tích sâu (6.5đ): [2–3 luận điểm cốt lõi bám sát đúng dạng đề]
     * Dẫn chứng thực tế (3.5đ): [Yêu cầu dẫn chứng xác thực, gắn trực tiếp với luận điểm]
     * Liên hệ bản thân & Phản đề (2.5đ): [Ghi rõ: nếu "Phản đề: Bắt buộc" thì phải có cả phản đề + liên hệ; nếu "Phản đề: Không bắt buộc" thì chỉ cần liên hệ thiết thực, không trừ điểm khi thiếu phản đề]
   - Quy tắc chấm:
     + Tốt (12.0–15.0đ): Triển khai đầy đủ các ý trọng tâm đúng dạng đề, phân tích sâu sắc, dẫn chứng thực tế cụ thể và thuyết phục.
     + Khá (8.0–11.5đ): Đủ khung ý cơ bản, đúng dạng nhưng phân tích còn mỏng hoặc dẫn chứng nêu lướt.
     + Trung bình (4.0–7.5đ): Sơ sài, thiếu dẫn chứng thực tế hoặc sa đà kể lể, chưa xoáy sâu đúng dạng đề.
     + Chưa đạt (0–3.5đ): Rời rạc, thiếu hụt đa số ý trọng tâm hoặc lạc đề/lệch dạng nặng.

   4. Sáng tạo — điểm thưởng (6đ)
   - Yêu cầu: Chấm điểm sáng tạo theo cơ chế linh hoạt (đạt một hoặc kết hợp các biểu hiện sau vẫn được cộng điểm tương xứng, không bắt buộc gộp tất cả):
     + Diễn đạt giàu hình ảnh, có câu văn đắt giá, tư duy sắc sảo.
     + Có phản đề hoặc mở rộng vấn đề sâu sắc (chỉ cần 1 trong 2, không nhất thiết phải có cả hai).
     + Nêu được tác dụng, giải pháp hoặc hậu quả thiết thực dài từ 2–3 câu trở lên, gắn chặt với vấn đề nghị luận.
   - Quy tắc chấm:
     + Tốt (4.5–6.0đ): Có ít nhất 2 yếu tố sáng tạo nổi bật hoặc 1 yếu tố thể hiện thật sự ấn tượng, tự nhiên.
     + Khá (2.5–4.0đ): Có nét diễn đạt sáng hoặc nêu được 2–3 câu giải pháp/tác dụng/hậu quả rõ ràng, hoặc có ý mở rộng/phản đề hợp lý.
     + Chưa đạt (0–2.0đ): Văn viết công thức, rập khuôn, không có điểm nhấn sáng tạo.

   Dàn ý tham khảo:
   - Mở đoạn: ...
   - Thân đoạn: ...
   - Kết đoạn: ...

   Gợi ý dẫn chứng tiêu biểu:
   - ...
   - ...

   Quy tắc trừ điểm bắt buộc:
   - Vượt quá 200 chữ (từ chữ thứ 201 trở lên): Bắt đầu trừ điểm ở tiêu chí Hình thức (201–220 chữ trừ 0.5–1.0đ; 221–250 chữ trừ 1.5–2.0đ; >250 chữ trừ 2.5–3.5đ).
   - Tách từ 2 đoạn văn trở lên: Khống chế điểm Hình thức tối đa 1.5/4.5đ.
   - Mắc lỗi lệch dạng: Trừ nặng ở tiêu chí Xác định vấn đề (tối đa 1.5/4.5đ) và khống chế điểm Triển khai vấn đề tối đa 7.5/15đ.
   - Sai chính tả, lỗi dùng từ, câu thiếu liên kết: Trừ 0.25–0.5đ theo mức độ vào tiêu chí Hình thức.
   ```

---

## 3. Ví dụ mẫu hoàn chỉnh cho 3 nhóm môn

### Mẫu 1: Nhóm môn Khoa học tự nhiên & Xã hội (`toan`, `vat-li`, `hoa-hoc`, `sinh-hoc`, `lich-su`, `dia-li`)

```text
PHẦN I. ĐÚNG / SAI
Câu 1. Một vật dao động điều hòa với phương trình x = 4cos(2πt) (cm).
a) Biên độ dao động của vật là 4 cm.
b) Chu kì dao động của vật là 2 s.
c) Tần số góc của dao động là 2π rad/s.
d) Tại t = 0, vật đang ở vị trí cân bằng.

PHẦN II. TRẮC NGHIỆM 4 LỰA CHỌN
Câu 10. Đơn vị đo cường độ dòng điện trong hệ SI là gì?
A. Vôn (V)
B. Ampe (A)
C. Ôm (Ω)
D. Oát (W)

PHẦN III. GHÉP NỐI CỘT 4×6
Câu 16. Ghép mỗi đại lượng (1–4) với đơn vị phù hợp (A–F).
1. Công cơ học
2. Công suất
3. Động lượng
4. Gia tốc
A. m/s²
B. kg.m/s
C. Jun (J)
D. Oát (W)
E. Niu-tơn (N)
F. Héc (Hz)

PHẦN IV. TRẢ LỜI NGẮN
Câu 21. Tính động năng của vật khối lượng 2 kg chuyển động với tốc độ 3 m/s (đơn vị J).

ĐÁP ÁN VÀ GIẢI THÍCH CHI TIẾT
Câu 1: 1. T | 2. F | 3. T | 4. F
• Ý 1 — ĐÚNG (T): Từ phương trình x = 4cos(2πt), biên độ A = 4 cm.
• Ý 2 — SAI (F): Chu kì T = 2π / ω = 2π / (2π) = 1 s, không phải 2 s.
• Ý 3 — ĐÚNG (T): Hệ số trước t là ω = 2π rad/s.
• Ý 4 — SAI (F): Tại t = 0, x = 4cos(0) = 4 cm nên vật ở biên dương.
Câu 10 — Đáp án B: Trong hệ SI, đơn vị cường độ dòng điện là Ampe (ký hiệu A).
Câu 16: 1-C | 2-D | 3-B | 4-A
• 1 → C: Công cơ học đo bằng Jun (J).
• 2 → D: Công suất đo bằng Oát (W).
• 3 → B: Động lượng p = m.v có đơn vị kg.m/s.
• 4 → A: Gia tốc có đơn vị m/s².
Câu 21 — Đáp án: 9 — Động năng Wđ = 1/2 * m * v² = 0.5 * 2 * 3² = 9 J.
```

### Mẫu 2: Môn Tiếng Anh (`tieng-anh`)

```text
PART 1
Question 1
LIBRARY NOTICE
Open Monday to Friday from 8:00 a.m. to 6:00 p.m. Weekend hours are 9:00 a.m. to 1:00 p.m.
1. The library opens earlier on weekdays than on weekends.
2. Students can visit the library until 6:00 p.m. on Sunday.
3. The library is closed on Saturdays.
4. On weekdays, the library stays open for ten hours.

PART 2
Climate change affects coastal cities worldwide...
Question 8
1. Coastal cities are experiencing rising sea levels.
2. Sea walls alone can solve all flooding problems permanently.
3. Heavy rainfall worsens urban drainage issues.
4. Relocation is never considered by city planners.
Question 10. What is the main idea of the passage?
A. Tourism growth
B. Coastal flood challenges
C. Mountain ecosystems
D. Desert agriculture

PART 3
Question 16. Match each sentence beginning (1–4) with a suitable ending (A–F).
1. Hardly had she arrived
2. Had he studied harder,
3. It was the manager
4. The book, most of which
A. he would have passed the exam.
B. when the meeting started.
C. who approved the budget.
D. was written in French, became a bestseller.
E. than it began to rain.
F. that she forgot her keys.

PART 4
Technology has changed (21) _____ way people communicate...

ANSWER KEY
Question 1: 1. T | 2. F | 3. F | 4. T
• Ý 1 — TRUE (T): Ngày thường mở từ 8:00 sáng, sớm hơn cuối tuần (9:00 sáng).
• Ý 2 — FALSE (F): Cuối tuần thư viện chỉ mở đến 1:00 chiều, không phải 6:00 tối.
• Ý 3 — FALSE (F): Thư viện vẫn mở cửa cuối tuần từ 9:00 đến 13:00.
• Ý 4 — TRUE (T): Từ 8:00 sáng đến 6:00 chiều là đúng 10 tiếng.
Question 8: 1. T | 2. F | 3. T | 4. F
• Ý 1 — TRUE (T): Đoạn văn xác nhận mực nước biển đang dâng tại các đô thị ven biển.
• Ý 2 — FALSE (F): Tường chắn biển chỉ là giải pháp tạm thời.
• Ý 3 — TRUE (T): Mưa lớn làm hệ thống thoát nước quá tải.
• Ý 4 — FALSE (F): Một số thành phố đã tính đến phương án di dời dân cư.
Question 10 — Đáp án B: Toàn bài tập trung phân tích thách thức ngập lụt ở các thành phố ven biển.
Question 16: 1-B | 2-A | 3-C | 4-D
• 1 → B: Cấu trúc đảo ngữ "Hardly had + S + V3 + when + S + V2".
• 2 → A: Đảo ngữ điều kiện loại 3 "Had + S + V3, S + would have + V3".
• 3 → C: Câu chẻ nhấn mạnh chủ ngữ chỉ người dùng "who".
• 4 → D: Mệnh đề quan hệ không xác định chỉ vật dùng "most of which".
Question 21 — Đáp án: the — Cụm cố định "the way + S + V".
```

### Mẫu 3: Môn Ngữ văn (`ngu-van`)

```text
PHẦN I. ĐỌC HIỂU ĐÚNG / SAI
Câu 01. Đọc đoạn trích sau: "Tri thức chỉ thực sự có giá trị khi đi cùng lòng nhân ái..."
a) Đoạn trích khẳng định tri thức cần gắn với lòng nhân ái.
b) Tác giả cho rằng tri thức không cần thiết trong xã hội hiện đại.
c) Lòng nhân ái giúp định hướng việc sử dụng tri thức đúng đắn.
d) Văn bản thuộc phong cách ngôn ngữ hành chính.

PHẦN II. TRẮC NGHIỆM 4 LỰA CHỌN
Cụm ngữ liệu 1
Đọc văn bản: "Mùa xuân nho nhỏ..."
Câu 10. Hình ảnh "mùa xuân nho nhỏ" mang ý nghĩa gì?
A. Khát vọng cống hiến khiêm nhường
B. Nỗi buồn chia ly
C. Cảnh sắc mùa đông
D. Sự phô trương cá nhân

PHẦN III. GHÉP NỐI CỘT 4×6
Câu 16. Ghép thao tác lập luận (1–4) với đặc điểm (A–F).
1. Giải thích
2. Phân tích
3. Chứng minh
4. Bác bỏ
A. Dùng lý lẽ và dẫn chứng xác thực để khẳng định tính đúng đắn
B. Chia tách đối tượng thành các yếu tố để xem xét thấu đáo
C. Cắt nghĩa, làm rõ bản chất của khái niệm hoặc vấn đề
D. Dùng lý lẽ chỉ ra chỗ sai lầm của một quan điểm
E. Bộc lộ cảm xúc trực tiếp
F. Kể lại diễn biến sự kiện theo trình tự thời gian

PHẦN IV. TỰ LUẬN
Câu 21. Viết đoạn văn nghị luận xã hội (khoảng 200 chữ) bàn về giá trị của sự tử tế trong đời sống hiện đại.

ĐÁP ÁN & HƯỚNG DẪN GIẢI CHI TIẾT
Câu 01.
a) Đúng — Câu văn nêu trực tiếp mối quan hệ giữa tri thức và lòng nhân ái.
b) Sai — Đoạn trích không phủ nhận vai trò của tri thức mà nhấn mạnh giá trị khi gắn với nhân ái.
c) Đúng — Nhân ái là nền tảng định hướng cách vận dụng tri thức.
d) Sai — Đoạn trích mang tính nghị luận triết lý, không phải văn bản hành chính.
Câu 10 — Đáp án A: "Mùa xuân nho nhỏ" biểu tượng cho ước nguyện cống hiến lặng lẽ, khiêm nhường cho cuộc đời chung.
Câu 16: 1-C | 2-B | 3-A | 4-D
• 1 → C: Giải thích là cắt nghĩa làm rõ bản chất khái niệm.
• 2 → B: Phân tích là chia nhỏ đối tượng để xem xét sâu sắc.
• 3 → A: Chứng minh dùng dẫn chứng xác thực để làm sáng tỏ luận điểm.
• 4 → D: Bác bỏ dùng lý lẽ chỉ ra điểm chưa đúng của quan điểm sai lệch.
IV. RUBRIC CHẤM ĐIỂM TỰ LUẬN (CÂU 21 — Tối đa 30 điểm)
- Dạng đề: ý nghĩa - vai trò
- Trọng tâm bắt buộc (chống lệch dạng): Phân tích giá trị, ý nghĩa thiết thực của sự tử tế trong đời sống hiện đại; nếu viết lan man sang kể chuyện hoặc chỉ liệt kê giải pháp chung chung mà không làm rõ giá trị/vai trò thì tính là lệch dạng.
- Phản đề: Không bắt buộc
- Giới hạn dung lượng: Tối đa 200 chữ (từ chữ thứ 201 bắt đầu trừ điểm)

1. Hình thức và diễn đạt (4.5đ)
- Yêu cầu: Đảm bảo cấu trúc 01 đoạn văn hoàn chỉnh (mở đoạn – thân đoạn – kết đoạn liền mạch, không tách xuống dòng thành nhiều đoạn); dung lượng khoảng 200 chữ (từ 201 chữ trở lên bắt đầu trừ điểm); không mắc lỗi chính tả, dùng từ chính xác, câu văn liên kết mạch lạc.
- Quy tắc chấm:
  + Tốt (3.5–4.5đ): Đúng 01 đoạn văn liền mạch đủ 3 phần mở–thân–kết, ≤ 200 chữ (tối ưu 150–200 chữ), không lỗi chính tả, diễn đạt mạch lạc.
  + Khá (2.0–3.0đ): Đúng 01 đoạn văn nhưng mắc 2–3 lỗi chính tả/dùng từ nhỏ hoặc hơi ngắn (<140 chữ) / vượt nhẹ mốc 200 chữ.
  + Chưa đạt (0–1.5đ): Tách nhiều đoạn văn, thiếu mở/kết đoạn, vượt quá 200 chữ nhiều, quá ngắn (<100 chữ) hoặc nhiều lỗi chính tả, diễn đạt lủng củng.

2. Xác định đúng vấn đề nghị luận & đúng dạng đề (4.5đ)
- Yêu cầu: Nêu trúng trọng tâm giá trị của sự tử tế trong đời sống hiện đại ngay từ câu mở đoạn; xác định đúng dạng đề ý nghĩa - vai trò, tuyệt đối không lệch dạng.
- Quy tắc chấm:
  + Tốt (3.5–4.5đ): Câu mở đoạn nêu trực tiếp, trúng trọng tâm giá trị của sự tử tế và đúng dạng đề.
  + Khá (2.0–3.0đ): Đúng vấn đề và đúng dạng nhưng mở đoạn còn vòng vo, nêu trọng tâm chưa sắc nét.
  + Lệch dạng / Chưa đạt (0–1.5đ): Xác định sai trọng tâm hoặc mắc lỗi lệch dạng (ví dụ chỉ kể biểu hiện chung chung hoặc lạc sang bàn giải pháp đơn thuần).

3. Triển khai vấn đề nghị luận (15đ)
- Các ý bắt buộc của riêng đề này:
  * Giải thích (2.5đ): Sự tử tế là thái độ sống chân thành, biết tôn trọng, sẻ chia và hành động vì điều tốt đẹp cho người khác mà không vụ lợi.
  * Bàn luận & phân tích sâu (6.5đ): Làm rõ sự tử tế giúp gắn kết con người giữa nhịp sống vội vã, xoa dịu tổn thương tinh thần và lan tỏa niềm tin tích cực trong cộng đồng.
  * Dẫn chứng thực tế (3.5đ): Nêu 1 dẫn chứng xác thực, ngắn gọn (ví dụ các bếp ăn 0 đồng, những người cứu hộ thầm lặng trong thiên tai) gắn trực tiếp với luận điểm.
  * Liên hệ bản thân & Phản đề (2.5đ): Phản đề: Không bắt buộc (không trừ điểm nếu thiếu phản đề); cần rút ra bài học nhận thức và hành động tử tế thiết thực cho bản thân mỗi ngày.
- Quy tắc chấm:
  + Tốt (12.0–15.0đ): Triển khai đầy đủ các ý trọng tâm đúng dạng đề, phân tích sâu sắc giá trị của sự tử tế, dẫn chứng thực tế cụ thể và thuyết phục.
  + Khá (8.0–11.5đ): Đủ khung ý cơ bản, đúng dạng nhưng phân tích còn mỏng hoặc dẫn chứng nêu lướt.
  + Trung bình (4.0–7.5đ): Sơ sài, thiếu dẫn chứng thực tế hoặc sa đà kể lể, chưa xoáy sâu vào giá trị của sự tử tế.
  + Chưa đạt (0–3.5đ): Rời rạc, thiếu hụt đa số ý trọng tâm hoặc lạc đề/lệch dạng nặng.

4. Sáng tạo — điểm thưởng (6đ)
- Yêu cầu: Chấm điểm sáng tạo theo cơ chế linh hoạt (đạt một hoặc kết hợp các biểu hiện sau vẫn được cộng điểm tương xứng, không bắt buộc gộp tất cả):
  + Diễn đạt giàu hình ảnh, có câu văn đắt giá, tư duy sắc sảo.
  + Có phản đề hoặc mở rộng vấn đề sâu sắc (chỉ cần 1 trong 2, không nhất thiết phải có cả hai).
  + Nêu được tác dụng, giải pháp hoặc hậu quả thiết thực dài từ 2–3 câu trở lên, gắn chặt với vấn đề nghị luận.
- Quy tắc chấm:
  + Tốt (4.5–6.0đ): Có ít nhất 2 yếu tố sáng tạo nổi bật hoặc 1 yếu tố thể hiện thật sự ấn tượng, tự nhiên.
  + Khá (2.5–4.0đ): Có nét diễn đạt sáng hoặc nêu được 2–3 câu tác dụng/giải pháp rõ ràng, hoặc có ý mở rộng/phản đề hợp lý.
  + Chưa đạt (0–2.0đ): Văn viết công thức, rập khuôn, không có điểm nhấn sáng tạo.

Dàn ý tham khảo:
- Mở đoạn: Nêu trực tiếp vấn đề giá trị của sự tử tế trong nhịp sống hiện đại.
- Thân đoạn: Giải thích ngắn gọn sự tử tế; phân tích vai trò gắn kết cộng đồng và chữa lành tâm hồn; nêu 1 dẫn chứng thực tế tiêu biểu.
- Kết đoạn: Khẳng định thông điệp và liên hệ hành động tử tế thiết thực của bản thân.

Gợi ý dẫn chứng tiêu biểu:
- Những mô hình "tủ bánh mì 0 đồng", "chuyến xe nghĩa tình" hỗ trợ người lao động nghèo và bệnh nhân khó khăn.
- Lực lượng tình nguyện viên, người dân sẻ chia lương thực và hỗ trợ đồng bào vùng bão lũ.

Quy tắc trừ điểm bắt buộc:
- Vượt quá 200 chữ (từ chữ thứ 201 trở lên): Bắt đầu trừ điểm ở tiêu chí Hình thức (201–220 chữ trừ 0.5–1.0đ; 221–250 chữ trừ 1.5–2.0đ; >250 chữ trừ 2.5–3.5đ).
- Tách từ 2 đoạn văn trở lên: Khống chế điểm Hình thức tối đa 1.5/4.5đ.
- Mắc lỗi lệch dạng: Trừ nặng ở tiêu chí Xác định vấn đề (tối đa 1.5/4.5đ) và khống chế điểm Triển khai vấn đề tối đa 7.5/15đ.
- Sai chính tả, lỗi dùng từ, câu thiếu liên kết: Trừ 0.25–0.5đ theo mức độ vào tiêu chí Hình thức.
```

---

## 4. Bộ kiểm định tự động (`scripts/validateExams.mjs`)

Khi chạy `npm run sync-exams`, mọi PDF đều đi qua 5 lớp kiểm định bắt buộc:
1. **Đủ 4 Part:** Thiếu bất kỳ Part nào (`part1..part4`) -> **FAIL**.
2. **Khớp Đáp án vs Lời giải:** Nếu `correctAnswer` mâu thuẫn với nhãn trong `explanationVi` (ví dụ `TRUE` vs `FALSE (F)`) -> **FAIL** kèm tên file + số câu + ý bị lệch.
3. **Không rò rỉ chuỗi rác:** Phát hiện `| 2. F`, `Statements`, `T F`, ký tự điều khiển `\x00`, hoặc nhãn `Ý 2/3/4` bị dồn vào `Ý 1` -> **FAIL**.
4. **Đủ giải thích Tiếng Việt:** Mọi câu hỏi và mọi ý con đều phải có `explanationVi` thật (không dùng fallback mặc định).
5. **Rubric Ngữ văn AI-ready:** Đề `ngu-van` bắt buộc có object `rubric` gồm `maxScore` (30đ), metadata chống lệch dạng (`essayType`, `focusRequirement`, `counterArgumentRequired`), đủ 4 tiêu chí (`criteria` với `key`, `name`, `maxPoints`, `requirements`, `requiredPoints`, `scoringBands` có tổng bằng `maxScore`), cùng các trường tham khảo `sampleOutlineVi`, `evidenceExamplesVi`, `penaltiesVi`.
