import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  GraduationCap,
  Info,
  MapPin,
  Monitor,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  DEFAULT_VSAT_ROUNDS,
  getUpcomingVsatSchedule,
  padTwo,
} from '../utils/vsatSchedule';

const REGISTRATION_STEPS = [
  {
    step: 1,
    title: 'Tạo tài khoản trên cổng đăng ký trực tuyến V-SAT',
    description:
      'Truy cập cổng thi V-SAT của cụm trường/đơn vị tổ chức bạn muốn dự thi (hoặc cổng V-SAT quốc gia do Trung tâm Khảo thí phối hợp), đăng ký tài khoản bằng số CCCD/CMND chính chủ và email/SĐT đang sử dụng.',
    tip: 'Lưu kỹ tên đăng nhập và mật khẩu để tra cứu giấy báo dự thi & bảng điểm sau này.',
  },
  {
    step: 2,
    title: 'Khai báo thông tin cá nhân, tải ảnh chân dung & CCCD',
    description:
      'Điền đầy đủ họ tên, ngày sinh, trường THPT, đối tượng ưu tiên (nếu có). Tải lên ảnh chân dung 4x6 nền trắng rõ mặt cùng ảnh chụp hai mặt thẻ CCCD/CMND còn hiệu lực.',
    tip: 'Ảnh không đeo kính râm, không chỉnh sửa quá đà để tránh bị từ chối khi đối chiếu vào phòng thi.',
  },
  {
    step: 3,
    title: 'Chọn đợt thi, cụm thi & đăng ký từng môn thi độc lập',
    description:
      'Chọn đợt thi phù hợp trong 7 đợt (từ 12/2026 đến 06/2027), chọn điểm thi thuận tiện và tích chọn từng môn thi độc lập theo tổ hợp xét tuyển mục tiêu (Toán, Ngữ văn, Tiếng Anh, Vật lý, Hóa học, Sinh học, Lịch sử, Địa lý).',
    tip: 'Thí sinh có thể thi nhiều đợt và dùng điểm cao nhất của từng môn để ghép tổ hợp xét tuyển.',
  },
  {
    step: 4,
    title: 'Nộp lệ phí trực tuyến & theo dõi giấy báo dự thi',
    description:
      'Thanh toán lệ phí theo từng môn đã đăng ký qua chuyển khoản QR/VNPay/MoMo trong thời hạn quy định. Trước ngày thi 5–7 ngày, đăng nhập lại hệ thống để tải và kiểm tra Giấy báo dự thi (phòng máy, ca thi, số báo danh).',
    tip: 'Kiểm tra kỹ trạng thái "Đã xác nhận thanh toán" trước khi hết hạn đóng lệ phí đợt thi.',
  },
  {
    step: 5,
    title: 'Lưu ý quy chế làm bài thi trắc nghiệm trên máy tính',
    description:
      'Có mặt tại điểm thi trước giờ gọi vào phòng ít nhất 30 phút, mang theo CCCD bản gốc và Giấy báo dự thi. Bài thi V-SAT gồm 4 dạng câu hỏi (Đúng/Sai, Trắc nghiệm 4 lựa chọn, Ghép nối, Điền khuyết/Trả lời ngắn) thực hiện hoàn toàn trên máy tính.',
    tip: 'Tuyệt đối không mang điện thoại, đồng hồ thông minh hay tài liệu vào khu vực phòng máy.',
  },
];

const VSAT_UNIVERSITIES = [
  {
    code: 'HUB',
    name: 'Đại học Ngân hàng TP.HCM',
    region: 'Miền Nam',
    note: 'Xét tuyển đa ngành Tài chính - Ngân hàng, Kinh tế, Luật, Ngôn ngữ Anh, CNTT.',
  },
  {
    code: 'CTU',
    name: 'Đại học Cần Thơ',
    region: 'Miền Nam',
    note: 'Đơn vị tiên phong đồng tổ chức kỳ thi V-SAT tại ĐBSCL, xét hầu hết các ngành.',
  },
  {
    code: 'UFM',
    name: 'Đại học Tài chính - Marketing',
    region: 'Miền Nam',
    note: 'Xét tuyển điểm V-SAT các tổ hợp khối kinh tế, marketing, quản trị, du lịch.',
  },
  {
    code: 'UEH',
    name: 'Đại học Kinh tế TP.HCM',
    region: 'Miền Nam',
    note: 'Sử dụng kết quả V-SAT theo phương thức xét tuyển kết hợp và quy đổi điểm môn.',
  },
  {
    code: 'SGU',
    name: 'Đại học Sài Gòn',
    region: 'Miền Nam',
    note: 'Xét điểm thi V-SAT cho các ngành ngoài sư phạm và khối kỹ thuật - kinh tế.',
  },
  {
    code: 'OU',
    name: 'Đại học Mở TP.HCM',
    region: 'Miền Nam',
    note: 'Chấp nhận kết quả V-SAT cho cả chương trình chuẩn và chất lượng cao.',
  },
  {
    code: 'HCMUTE',
    name: 'Đại học Sư phạm Kỹ thuật TP.HCM',
    region: 'Miền Nam',
    note: 'Xét tuyển nhiều ngành kỹ thuật, công nghệ thông tin và kinh tế công nghiệp.',
  },
  {
    code: 'UEF',
    name: 'Đại học Kinh tế - Tài chính TP.HCM',
    region: 'Miền Nam',
    note: 'Xét tuyển linh hoạt theo tổ hợp 3 môn thi V-SAT đạt ngưỡng điểm chuẩn.',
  },
  {
    code: 'VLU',
    name: 'Đại học Văn Lang',
    region: 'Miền Nam',
    note: 'Áp dụng xét điểm V-SAT cho nhiều ngành kinh doanh, công nghệ, ngôn ngữ.',
  },
  {
    code: 'HUIT',
    name: 'Đại học Công Thương TP.HCM',
    region: 'Miền Nam',
    note: 'Xét tuyển kết quả kỳ thi đánh giá đầu vào V-SAT trên diện rộng.',
  },
  {
    code: 'TVU',
    name: 'Đại học Trà Vinh',
    region: 'Miền Nam',
    note: 'Tổ chức thi và xét tuyển V-SAT cho thí sinh khu vực Đồng bằng Sông Cửu Long.',
  },
  {
    code: 'DThU',
    name: 'Đại học Đồng Tháp',
    region: 'Miền Nam',
    note: 'Phối hợp tổ chức cụm thi và xét tuyển điểm V-SAT nhiều chuyên ngành.',
  },
  {
    code: 'HVNH',
    name: 'Học viện Ngân hàng',
    region: 'Miền Bắc',
    note: 'Đơn vị chủ trì cụm thi phía Bắc, xét tuyển V-SAT ở tất cả các phân viện.',
  },
  {
    code: 'TNU',
    name: 'Đại học Thái Nguyên',
    region: 'Miền Bắc',
    note: 'Tổ chức thi V-SAT cho thí sinh trung du miền núi phía Bắc và xét tuyển liên trường.',
  },
  {
    code: 'DTU',
    name: 'Đại học Duy Tân',
    region: 'Miền Trung',
    note: 'Tổ chức điểm thi V-SAT tại Đà Nẵng và xét tuyển các khối công nghệ, kinh tế.',
  },
  {
    code: 'UED',
    name: 'Đại học Sư phạm - ĐH Đà Nẵng',
    region: 'Miền Trung',
    note: 'Tham gia sử dụng và quy đổi kết quả thi đánh giá đầu vào V-SAT khu vực Miền Trung.',
  },
];

const VSAT_VENUES = [
  {
    cluster: 'Cụm thi TP.HCM',
    region: 'Miền Nam',
    accent: 'border-[#84D8FF] bg-[#EAF7FF] text-[#1899D6]',
    locations: [
      {
        school: 'Trường ĐH Ngân hàng TP.HCM (HUB)',
        address: 'Số 56 Hoàng Diệu 2, P. Linh Chiểu, TP. Thủ Đức, TP.HCM',
        note: 'Phòng máy khảo thí tập trung chuẩn V-SAT, trang bị màn hình chống nhìn trộm.',
      },
      {
        school: 'Trường ĐH Sài Gòn (SGU)',
        address: 'Số 273 An Dương Vương, P. 3, Q. 5, TP.HCM',
        note: 'Hệ thống phòng máy tầng trệt & khu thực hành trung tâm, di chuyển thuận tiện.',
      },
      {
        school: 'Trường ĐH Tài chính - Marketing (UFM)',
        address: 'Số 778 Nguyễn Kiệm, P. 4, Q. Phú Nhuận & cơ sở TP. Thủ Đức',
        note: 'Tổ chức nhiều ca thi trong ngày theo từng môn độc lập.',
      },
      {
        school: 'Trường ĐH Văn Lang (VLU) & ĐH Công Thương (HUIT)',
        address: '69/68 Đặng Thùy Trâm, Q. Bình Thạnh & 140 Lê Trọng Tấn, Q. Tân Phú',
        note: 'Phòng máy hiện đại công suất lớn phục vụ thí sinh khu vực nội thành.',
      },
    ],
  },
  {
    cluster: 'Cụm thi Cần Thơ & ĐBSCL',
    region: 'Miền Nam',
    accent: 'border-[#89E219] bg-[#D7FFB8] text-[#46A302]',
    locations: [
      {
        school: 'Trường ĐH Cần Thơ (CTU - Khu II)',
        address: 'Đường 3/2, P. Xuân Khánh, Q. Ninh Kiều, TP. Cần Thơ',
        note: 'Cụm phòng máy Trung tâm Học liệu & Khoa CNTT - Truyền thông quy mô lớn nhất ĐBSCL.',
      },
      {
        school: 'Trường ĐH Đồng Tháp',
        address: 'Số 783 Phạm Hữu Lầu, P. 6, TP. Cao Lãnh, Đồng Tháp',
        note: 'Phục vụ thí sinh các tỉnh Đồng Tháp, An Giang, Tiền Giang.',
      },
      {
        school: 'Trường ĐH Trà Vinh',
        address: 'Số 126 Nguyễn Thiện Thành, Khóm 4, P. 5, TP. Trà Vinh',
        note: 'Phòng thi máy tính đạt chuẩn kết nối trực tiếp hệ thống chấm điểm tự động.',
      },
    ],
  },
  {
    cluster: 'Cụm thi Hà Nội & Miền Bắc',
    region: 'Miền Bắc',
    accent: 'border-[#CE82FF] bg-[#F0DEFF] text-[#7D43C7]',
    locations: [
      {
        school: 'Học viện Ngân hàng (HVNH)',
        address: 'Số 12 Chùa Bộc, P. Quang Trung, Q. Đống Đa, Hà Nội',
        note: 'Điểm thi trung tâm tại Hà Nội với hệ thống phòng máy tách biệt, có chỗ gửi đồ.',
      },
      {
        school: 'Đại học Thái Nguyên (Trung tâm Khảo thí)',
        address: 'P. Tân Thịnh, TP. Thái Nguyên, Tỉnh Thái Nguyên',
        note: 'Thuận tiện cho thí sinh các tỉnh Thái Nguyên, Bắc Giang, Phú Thọ, Lạng Sơn.',
      },
    ],
  },
  {
    cluster: 'Cụm thi Đà Nẵng & Miền Trung',
    region: 'Miền Trung',
    accent: 'border-[#FFC800] bg-[#FFF0CC] text-[#CC7700]',
    locations: [
      {
        school: 'Trường ĐH Duy Tân (DTU)',
        address: 'Số 254 Nguyễn Văn Linh & 03 Quang Trung, Q. Hải Châu, TP. Đà Nẵng',
        note: 'Phòng máy cấu hình cao, điều hòa ổn định, hỗ trợ kiểm tra thiết bị trước giờ thi.',
      },
      {
        school: 'Trường ĐH Sư phạm - ĐH Đà Nẵng',
        address: 'Số 459 Tôn Đức Thắng, Q. Liên Chiểu, TP. Đà Nẵng',
        note: 'Tổ chức các ca thi cuối tuần cho thí sinh khu vực Đà Nẵng, Huế, Quảng Nam.',
      },
    ],
  },
];

const MENU_CARDS = [
  {
    key: 'guide',
    title: 'Hướng dẫn đăng ký thi V-SAT',
    subtitle: 'Quy trình 5 bước từ tạo tài khoản, chọn môn đến quy chế phòng máy',
    icon: ClipboardList,
    iconBox: 'border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6]',
    badge: '5 bước chi tiết',
    badgeClass: 'border-[#BAE6FD] bg-[#EAF7FF] text-[#1899D6]',
  },
  {
    key: 'universities',
    title: 'Các Trường có xét V-SAT',
    subtitle: 'Tra cứu 16+ trường đại học xét tuyển theo khu vực Nam, Bắc, Trung',
    icon: GraduationCap,
    iconBox: 'border-[#CE82FF] bg-[#F0DEFF] text-[#7D43C7]',
    badge: 'Tìm kiếm & Lọc',
    badgeClass: 'border-[#DDD6FE] bg-[#F0DEFF] text-[#7D43C7]',
  },
  {
    key: 'venues',
    title: 'Địa điểm thi V-SAT',
    subtitle: 'Danh sách 4 cụm thi trên máy tính kèm địa chỉ & thông tin phòng thi',
    icon: MapPin,
    iconBox: 'border-[#FFC800] bg-[#FFF0CC] text-[#CC7700]',
    badge: '4 cụm thi lớn',
    badgeClass: 'border-[#FFE28A] bg-[#FFF0CC] text-[#CC7700]',
  },
];

const REGION_FILTERS = ['Tất cả', 'Miền Nam', 'Miền Bắc', 'Miền Trung'];

export default function VsatInfoView({ onBack, vsatRounds = DEFAULT_VSAT_ROUNDS }) {
  const [now, setNow] = useState(() => new Date());
  const [activeSection, setActiveSection] = useState('hub'); // 'hub' | 'guide' | 'universities' | 'venues'
  const [navDirection, setNavDirection] = useState('forward'); // 'forward' | 'back'
  const [showSchedule, setShowSchedule] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState('Tất cả');

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 60000);
    return () => window.clearInterval(timer);
  }, []);

  const schedule = useMemo(
    () => getUpcomingVsatSchedule(vsatRounds, now),
    [vsatRounds, now]
  );

  const filteredUniversities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return VSAT_UNIVERSITIES.filter((u) => {
      const matchesRegion = regionFilter === 'Tất cả' || u.region === regionFilter;
      if (!matchesRegion) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.code.toLowerCase().includes(q) ||
        u.note.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, regionFilter]);

  const {
    activeRound,
    totalRounds,
    monthsRemaining,
    isCurrentMonth,
    isAllFinished,
    remainingRounds,
  } = schedule;

  const openSection = (sectionKey) => {
    setNavDirection(sectionKey === 'hub' ? 'back' : 'forward');
    setActiveSection(sectionKey);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Dedicated Sub-pages
  if (activeSection !== 'hub') {
    const activeCardMeta = MENU_CARDS.find((card) => card.key === activeSection) || MENU_CARDS[0];
    const SectionIcon = activeCardMeta.icon;

    return (
      <div
        key={activeSection}
        className={`mx-auto w-full max-w-5xl space-y-4 py-1 sm:space-y-5 sm:py-3 ${
          navDirection === 'back' ? 'animate-page-back' : 'animate-page-forward'
        }`}
      >
        {/* Sub-page Back Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            data-sound="back"
            onClick={() => openSection('hub')}
            className="inline-flex h-10 items-center gap-2 rounded-2xl btn-3d btn-3d-white px-3.5 text-xs sm:text-sm cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2.5} />
            <span>Quay lại</span>
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#BAE6FD] bg-[#EAF7FF] px-3 py-1 text-[11px] font-black text-[#1899D6]">
            <span>Chi Tiết Kỳ Thi V-SAT</span>
          </span>
        </div>

        {/* Sub-page Header */}
        <section className="card-3d rounded-2xl p-4 sm:rounded-3xl sm:p-5">
          <div className="flex items-center gap-3.5">
            <div
              className={`icon-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl sm:h-12 sm:w-12 ${activeCardMeta.iconBox}`}
            >
              <SectionIcon className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-black tracking-tight text-[#3C3C3C] sm:text-lg lg:text-xl">
                {activeCardMeta.title}
              </h1>
              <p className="mt-0.5 text-xs font-bold text-[#777777] sm:text-sm">
                {activeCardMeta.subtitle}
              </p>
            </div>
          </div>
        </section>

        {/* Sub-page 1: Hướng dẫn đăng ký thi V-SAT */}
        {activeSection === 'guide' && (
          <section className="space-y-3 sm:space-y-3.5">
            {REGISTRATION_STEPS.map((item) => (
              <article
                key={item.step}
                className="card-3d rounded-2xl p-4 sm:rounded-3xl sm:p-5"
              >
                <div className="flex items-start gap-3.5">
                  <div className="icon-3d flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-[#84D8FF] bg-[#DDF4FF] text-sm font-black text-[#1899D6] sm:h-11 sm:w-11 sm:text-base">
                    {item.step}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-sm font-black text-[#3C3C3C] sm:text-base">
                      Bước {item.step}: {item.title}
                    </h2>
                    <p className="mt-1.5 text-xs font-semibold leading-relaxed text-[#555555] sm:text-sm">
                      {item.description}
                    </p>
                    <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-[#89E219] bg-[#D7FFB8]/65 px-3 py-2 text-[11px] font-bold text-[#2B6600] sm:text-xs">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
                      <span>{item.tip}</span>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}

        {/* Sub-page 2: Các Trường có xét V-SAT */}
        {activeSection === 'universities' && (
          <section className="space-y-4">
            <div className="card-3d rounded-2xl p-3.5 sm:rounded-3xl sm:p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]"
                    strokeWidth={2.5}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm nhanh theo tên trường hoặc mã trường (VD: HUB, CTU, UEH)..."
                    className="h-11 w-full rounded-2xl border-2 border-[#E2E8F0] bg-[#F8FAFC] pl-10 pr-3.5 text-xs font-bold text-[#3C3C3C] outline-none transition focus:border-[#1CB0F6] focus:bg-white sm:text-sm"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {REGION_FILTERS.map((region) => {
                    const isSelected = regionFilter === region;
                    return (
                      <button
                        key={region}
                        type="button"
                        data-sound="tick"
                        onClick={() => setRegionFilter(region)}
                        className={`rounded-xl border-2 border-b-4 px-3 py-1.5 text-xs font-black transition-all active:translate-y-[1px] active:border-b-2 cursor-pointer ${
                          isSelected
                            ? 'border-[#8854D0] bg-[#A55EEA] text-white'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#555555] hover:border-[#CE82FF]'
                        }`}
                      >
                        {region}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {filteredUniversities.length === 0 ? (
              <div className="card-3d rounded-2xl p-8 text-center sm:rounded-3xl">
                <Info className="mx-auto h-8 w-8 text-[#9CA3AF]" strokeWidth={2.5} />
                <p className="mt-2 text-sm font-black text-[#3C3C3C]">
                  Không tìm thấy trường phù hợp
                </p>
                <p className="mt-1 text-xs font-semibold text-[#777777]">
                  Thử đổi từ khóa tìm kiếm hoặc chọn bộ lọc khu vực khác nhé.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:gap-4">
                {filteredUniversities.map((uni) => (
                  <article
                    key={uni.code}
                    className="card-3d rounded-2xl p-4 sm:rounded-3xl sm:p-5"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="icon-3d inline-flex h-10 min-w-[52px] items-center justify-center rounded-xl border-[#CE82FF] bg-[#F0DEFF] px-2 text-xs font-black text-[#7D43C7]">
                        {uni.code}
                      </span>
                      <div>
                        <h2 className="text-sm font-black leading-snug text-[#3C3C3C] sm:text-[15px]">
                          {uni.name}
                        </h2>
                        <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-extrabold text-[#1899D6]">
                          <Building2 className="h-3 w-3" strokeWidth={2.5} />
                          <span>{uni.region}</span>
                        </span>
                      </div>
                    </div>
                    <p className="mt-2.5 text-xs font-semibold leading-relaxed text-[#555555] sm:text-[13px]">
                      {uni.note}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Sub-page 3: Địa điểm thi V-SAT */}
        {activeSection === 'venues' && (
          <section className="space-y-4">
            {VSAT_VENUES.map((group) => (
              <div
                key={group.cluster}
                className="card-3d rounded-2xl p-4 sm:rounded-3xl sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#E2E8F0] pb-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`icon-3d flex h-9 w-9 items-center justify-center rounded-xl ${group.accent}`}
                    >
                      <MapPin className="h-4 w-4" strokeWidth={2.5} />
                    </span>
                    <h2 className="text-sm font-black text-[#3C3C3C] sm:text-base">
                      {group.cluster}
                    </h2>
                  </div>
                  <span className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-black text-[#555555]">
                    {group.region}
                  </span>
                </div>

                <div className="mt-3.5 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {group.locations.map((loc) => (
                    <div
                      key={loc.school}
                      className="rounded-2xl border-2 border-[#E2E8F0] bg-[#F8FAFC] p-3.5 sm:p-4"
                    >
                      <h3 className="text-xs font-black text-[#3C3C3C] sm:text-sm">
                        {loc.school}
                      </h3>
                      <p className="mt-1.5 flex items-start gap-1.5 text-xs font-bold text-[#1899D6]">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
                        <span>{loc.address}</span>
                      </p>
                      <p className="mt-1.5 flex items-start gap-1.5 text-[11px] font-semibold leading-relaxed text-[#777777] sm:text-xs">
                        <Monitor className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
                        <span>{loc.note}</span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}
      </div>
    );
  }

  // Hub View (Compact Countdown + 3 Large Vertical Cards)
  return (
    <div
      key="hub"
      className={`mx-auto w-full max-w-4xl space-y-4 py-1 sm:space-y-5 sm:py-3 ${
        navDirection === 'back' ? 'animate-page-back' : 'animate-page-forward'
      }`}
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          data-sound="back"
          onClick={onBack}
          className="inline-flex h-10 items-center gap-2 rounded-2xl btn-3d btn-3d-white px-3.5 text-xs sm:text-sm cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2.5} />
          <span>Quay lại Menu môn</span>
        </button>

        <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#FFC800] bg-[#FFF0CC] px-3 py-1 text-[11px] font-black text-[#CC7700]">
          <Sparkles className="h-3.5 w-3.5" strokeWidth={2.5} />
          <span>Chi Tiết Kỳ Thi V-SAT</span>
        </span>
      </div>

      {/* 1. Prominent Gamified 3D Countdown Card */}
      <section className="card-3d relative overflow-hidden rounded-2xl border-2 border-b-4 p-4 sm:rounded-3xl sm:p-6">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#FF9600] via-[#FFC800] to-[#1CB0F6]"
        />

        {/* Header above 3 tiles */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <div className="flex min-w-0 items-center gap-3">
            <div className="icon-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-[#FFC800] bg-[#FFF0CC] text-[#CC7700] sm:h-12 sm:w-12">
              <CalendarClock className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-black tracking-tight text-[#3C3C3C] dark:text-slate-100 sm:text-lg lg:text-xl">
                  {isAllFinished
                    ? 'KỲ THI V-SAT — HOÀN THÀNH 7 ĐỢT'
                    : `KỲ THI V-SAT — ĐỢT ${activeRound.round}`}
                </h1>
                {isAllFinished ? (
                  <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#89E219] bg-[#D7FFB8] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-[#46A302] sm:text-[11px]">
                    ĐÃ HOÀN THÀNH
                  </span>
                ) : isCurrentMonth ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#89E219] bg-[#D7FFB8] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-[#46A302] sm:text-[11px]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#46A302] animate-pulse" />
                    ĐANG DIỄN RA
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#FFCF80] bg-[#FFF0CC] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-[#CC7700] sm:text-[11px]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#FF9600] animate-pulse" />
                    SẮP DIỄN RA
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Center 3 Gamified 3D Stat Tiles */}
        <div className="mt-4 grid grid-cols-3 gap-2.5 sm:mt-5 sm:gap-3">
          {/* Tile 1: Months Remaining (Most prominent accent color) */}
          <div
            style={{ animationDelay: '0ms' }}
            className="animate-hub-stagger flex flex-col items-center justify-center rounded-2xl border-2 border-b-4 border-[#E58600] bg-gradient-to-b from-[#FFA928] to-[#FF9600] px-2 py-3.5 text-center text-white shadow-sm dark:border-[#B45309] dark:from-[#F59E0B] dark:to-[#D97706] sm:rounded-3xl sm:px-4 sm:py-5"
          >
            <span
              className={`font-extrabold leading-none tracking-tight tabular-nums drop-shadow-xs ${
                isCurrentMonth
                  ? 'text-sm sm:text-2xl'
                  : 'text-2xl sm:text-3xl'
              }`}
            >
              {isAllFinished
                ? '00'
                : isCurrentMonth
                  ? 'THÁNG NÀY'
                  : padTwo(monthsRemaining)}
            </span>
            <span className="mt-1.5 text-[10px] font-black uppercase tracking-wider text-white/95 sm:mt-2 sm:text-xs">
              {isAllFinished
                ? 'HOÀN THÀNH'
                : isCurrentMonth
                  ? 'ĐANG DIỄN RA'
                  : 'THÁNG CÒN LẠI'}
            </span>
          </div>

          {/* Tile 2: Estimated Month/Year */}
          <div
            style={{ animationDelay: '55ms' }}
            className="animate-hub-stagger flex flex-col items-center justify-center rounded-2xl border-2 border-b-4 border-[#84D8FF] bg-[#EAF7FF] px-2 py-3.5 text-center dark:border-sky-500/45 dark:bg-sky-950/50 sm:rounded-3xl sm:px-4 sm:py-5"
          >
            <span className="text-base font-extrabold leading-none tracking-tight tabular-nums text-[#0284C7] dark:text-[#38BDF8] sm:text-2xl">
              {activeRound.shortMonthYear}
            </span>
            <span className="mt-1.5 text-[10px] font-black uppercase tracking-wider text-[#1899D6] dark:text-sky-300 sm:mt-2 sm:text-xs">
              THỜI GIAN DỰ KIẾN
            </span>
          </div>

          {/* Tile 3: Round Progress */}
          <div
            style={{ animationDelay: '110ms' }}
            className="animate-hub-stagger flex flex-col items-center justify-center rounded-2xl border-2 border-b-4 border-[#CE82FF] bg-[#F0DEFF] px-2 py-3.5 text-center dark:border-purple-500/45 dark:bg-purple-950/50 sm:rounded-3xl sm:px-4 sm:py-5"
          >
            <span className="text-base font-extrabold leading-none tracking-tight tabular-nums text-[#7D43C7] dark:text-[#D8B4FE] sm:text-2xl">
              ĐỢT {activeRound.round} / {totalRounds}
            </span>
            <span className="mt-1.5 text-[10px] font-black uppercase tracking-wider text-[#7D43C7] dark:text-purple-300 sm:mt-2 sm:text-xs">
              LỘ TRÌNH KỲ THI
            </span>
          </div>
        </div>

        {/* Subtle Note + Compact Schedule Toggle at Bottom */}
        <div className="mt-4 flex flex-col items-center justify-between gap-3 border-t-2 border-[#E2E8F0] pt-3.5 dark:border-slate-700 sm:flex-row">
          <p className="text-center text-[11px] font-bold text-[#777777] dark:text-slate-400 sm:text-left sm:text-xs">
            Lịch dự kiến theo tháng • Ngày thi &amp; giờ thi cụ thể theo thông báo của từng cụm trường
          </p>

          <button
            type="button"
            data-sound="tick"
            aria-expanded={showSchedule}
            onClick={() => setShowSchedule((prev) => !prev)}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border-2 border-b-4 border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-extrabold text-[#555555] transition-all hover:border-[#84D8FF] hover:text-[#1899D6] active:translate-y-[1px] active:border-b-2 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <span>Lịch các đợt còn lại</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                showSchedule ? 'rotate-180' : ''
              }`}
              strokeWidth={2.5}
            />
          </button>
        </div>

        {/* Collapsible Mini List of Remaining Rounds (Month/Year) */}
        <div className="expand-grid" data-open={showSchedule ? 'true' : 'false'}>
          <div className="overflow-hidden">
            <div className="mt-3 border-t-2 border-[#E2E8F0] pt-3 dark:border-slate-700">
              {remainingRounds.length === 0 ? (
                <p className="text-xs font-bold text-[#777777] dark:text-slate-400">
                  {isAllFinished
                    ? 'Đã hoàn thành tất cả 7 đợt thi trong lộ trình.'
                    : 'Đây là đợt thi cuối cùng trong lộ trình 7 đợt.'}
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {remainingRounds.map((item) => (
                    <span
                      key={item.round}
                      className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-extrabold tabular-nums text-[#3C3C3C] dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <span>{item.label}</span>
                      <span className="text-[#94A3B8]">—</span>
                      <span className="text-[#0284C7] dark:text-[#38BDF8]">
                        {item.monthYearLabel}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Three Large Vertical Menu Cards */}
      <div className="flex flex-col gap-4">
        {MENU_CARDS.map((card, idx) => {
          const Icon = card.icon;
          return (
            <button
              key={card.key}
              type="button"
              data-sound="nav"
              onClick={() => openSection(card.key)}
              style={{ animationDelay: `${160 + idx * 55}ms` }}
              className="animate-hub-stagger group card-3d-interactive w-full rounded-2xl border-2 border-b-4 p-4 text-left transition-[transform,border-color,border-bottom-width,box-shadow] duration-150 hover:-translate-y-1 active:translate-y-[3px] active:border-b-2 active:duration-75 sm:rounded-3xl sm:p-5 lg:p-6 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
                  <div
                    className={`icon-3d flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-transform duration-200 ease-out group-hover:scale-110 group-hover:-rotate-3 sm:h-14 sm:w-14 ${card.iconBox}`}
                  >
                    <Icon className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.5} />
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-black tracking-tight text-[#3C3C3C] sm:text-lg lg:text-xl">
                        {card.title}
                      </h2>
                      <span
                        className={`hidden rounded-lg border px-2 py-0.5 text-[10px] font-black sm:inline-flex ${card.badgeClass}`}
                      >
                        {card.badge}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold leading-relaxed text-[#777777] sm:text-sm">
                      {card.subtitle}
                    </p>
                  </div>
                </div>

                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-b-4 border-[#E2E8F0] bg-[#F8FAFC] text-[#555555] transition-transform duration-200 ease-out group-hover:translate-x-1">
                  <ChevronRight className="h-5 w-5" strokeWidth={2.5} />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
