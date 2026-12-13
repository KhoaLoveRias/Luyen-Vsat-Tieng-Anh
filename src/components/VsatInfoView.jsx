import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Building2,
  CalendarClock,
  CheckCircle2,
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
  getUniversityCutoffByCode,
  stripVietnameseAccents,
} from '../data/vsatUniversityCutoffs';
import {
  DEFAULT_VSAT_ROUNDS,
  getUpcomingVsatSchedule,
} from '../utils/vsatSchedule';
const UniversityCutoffModal = lazy(() => import('./UniversityCutoffModal'));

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
    accent: 'border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-400',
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
    accent: 'border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-400',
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
    accent: 'border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-400',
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
    accent: 'border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-400',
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
    iconBox: 'border-blue-100 bg-blue-50 text-blue-600 dark:border-blue-900/60 dark:bg-blue-950/60 dark:text-blue-400',
    badge: '5 bước chi tiết',
    badgeClass: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300',
  },
  {
    key: 'universities',
    title: 'Các Trường có xét V-SAT',
    subtitle: 'Tra cứu 16+ trường đại học xét tuyển theo khu vực Nam, Bắc, Trung',
    icon: GraduationCap,
    iconBox: 'border-indigo-100 bg-indigo-50 text-indigo-600 dark:border-indigo-900/60 dark:bg-indigo-950/60 dark:text-indigo-400',
    badge: 'Tìm kiếm & Lọc',
    badgeClass: 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-300',
  },
  {
    key: 'venues',
    title: 'Địa điểm thi V-SAT',
    subtitle: 'Danh sách 4 cụm thi trên máy tính kèm địa chỉ & thông tin phòng thi',
    icon: MapPin,
    iconBox: 'border-amber-100 bg-amber-50 text-amber-600 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-400',
    badge: '4 cụm thi lớn',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300',
  },
];

const REGION_FILTERS = ['Tất cả', 'Miền Nam', 'Miền Bắc', 'Miền Trung'];

const ROUND_STATUS_BADGE_STYLES = {
  reg_open:
    'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300',
  reg_upcoming:
    'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300',
  exam_ongoing:
    'border-blue-200/80 bg-blue-50 text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300',
  exam_upcoming:
    'border-blue-200/80 bg-blue-50 text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300',
  ended:
    'border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400',
};

export default function VsatInfoView({ onBack, vsatRounds = DEFAULT_VSAT_ROUNDS }) {
  const [now, setNow] = useState(() => new Date());
  const [activeSection, setActiveSection] = useState('hub'); // 'hub' | 'guide' | 'universities' | 'venues'
  const [navDirection, setNavDirection] = useState('forward'); // 'forward' | 'back'
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState('Tất cả');
  const [selectedUniversity, setSelectedUniversity] = useState(null);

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
    const q = stripVietnameseAccents(searchQuery);
    return VSAT_UNIVERSITIES.filter((u) => {
      const matchesRegion = regionFilter === 'Tất cả' || u.region === regionFilter;
      if (!matchesRegion) return false;
      if (!q) return true;
      return stripVietnameseAccents(`${u.name} ${u.code} ${u.note}`).includes(q);
    });
  }, [searchQuery, regionFilter]);

  const {
    activeRound,
    daysRemaining,
    isExamOngoing,
    isAllFinished,
    roundsWithStatus,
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
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:text-sm cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
            <span>Quay lại</span>
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300">
            <span>Chi Tiết Kỳ Thi V-SAT</span>
          </span>
        </div>

        {/* Sub-page Header */}
        <section className="card-3d rounded-2xl p-4 sm:p-5">
          <div className="flex items-center gap-3.5">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border sm:h-12 sm:w-12 ${activeCardMeta.iconBox}`}
            >
              <SectionIcon className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-lg lg:text-xl">
                {activeCardMeta.title}
              </h1>
              <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400 sm:text-sm">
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
                className="card-3d rounded-2xl p-4 sm:p-5"
              >
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-sm font-bold text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300 sm:h-11 sm:w-11 sm:text-base">
                    {item.step}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                      Bước {item.step}: {item.title}
                    </h2>
                    <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                      {item.description}
                    </p>
                    <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-[11px] font-semibold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300 sm:text-xs">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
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
            <div className="card-3d rounded-2xl p-3.5 sm:p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    strokeWidth={2.2}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm nhanh theo tên trường hoặc mã trường (VD: HUB, CTU, UEH)..."
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 text-base font-medium text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 sm:text-sm"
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
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer ${
                          isSelected
                            ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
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
              <div className="card-3d rounded-2xl p-8 text-center">
                <Info className="mx-auto h-8 w-8 text-slate-400" strokeWidth={2.2} />
                <p className="mt-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                  Không tìm thấy trường phù hợp
                </p>
                <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  Thử đổi từ khóa tìm kiếm hoặc chọn bộ lọc khu vực khác nhé.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:gap-4">
                {filteredUniversities.map((uni) => {
                  const cutoff = getUniversityCutoffByCode(uni.code);
                  const majorCount = cutoff?.majors?.length || 0;

                  return (
                    <article
                      key={uni.code}
                      className="card-3d flex flex-col justify-between rounded-2xl p-4 sm:p-5"
                    >
                      <div>
                        <div className="flex items-start gap-2.5">
                          <span className="inline-flex h-10 min-w-[52px] items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 px-2 text-xs font-bold text-indigo-700 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-300">
                            {uni.code}
                          </span>
                          <div>
                            <h2 className="text-sm font-bold leading-snug text-slate-900 dark:text-slate-100 sm:text-[15px]">
                              {uni.name}
                            </h2>
                            <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                              <Building2 className="h-3 w-3" strokeWidth={2.2} />
                              <span>{uni.region}</span>
                            </span>
                          </div>
                        </div>
                        <p className="mt-2.5 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-300 sm:text-[13px]">
                          {uni.note}
                        </p>
                      </div>

                      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                        <span className="text-[11px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                          {majorCount} ngành · 2024–2026
                        </span>
                        <button
                          type="button"
                          data-sound="nav"
                          onClick={() => setSelectedUniversity(uni)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-blue-200/80 bg-blue-50 px-3 text-xs font-semibold text-blue-700 transition-all hover:bg-blue-100 active:scale-[0.98] dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900/60 cursor-pointer"
                        >
                          <BarChart3 className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                          <span>Chi tiết điểm chuẩn</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {selectedUniversity && (
              <Suspense fallback={null}>
                <UniversityCutoffModal
                  university={selectedUniversity}
                  cutoffData={getUniversityCutoffByCode(selectedUniversity.code)}
                  onClose={() => setSelectedUniversity(null)}
                />
              </Suspense>
            )}
          </section>
        )}

        {/* Sub-page 3: Địa điểm thi V-SAT */}
        {activeSection === 'venues' && (
          <section className="space-y-4">
            {VSAT_VENUES.map((group) => (
              <div
                key={group.cluster}
                className="card-3d rounded-2xl p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl border ${group.accent}`}
                    >
                      <MapPin className="h-4 w-4" strokeWidth={2.2} />
                    </span>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                      {group.cluster}
                    </h2>
                  </div>
                  <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {group.region}
                  </span>
                </div>

                <div className="mt-3.5 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {group.locations.map((loc) => (
                    <div
                      key={loc.school}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-700/80 dark:bg-slate-900/60 sm:p-4"
                    >
                      <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm">
                        {loc.school}
                      </h3>
                      <p className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                        <span>{loc.address}</span>
                      </p>
                      <p className="mt-1.5 flex items-start gap-1.5 text-[11px] font-medium leading-relaxed text-slate-600 dark:text-slate-400 sm:text-xs">
                        <Monitor className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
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
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:text-sm cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
          <span>Quay lại Menu môn</span>
        </button>

        <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300">
          <Sparkles className="h-3.5 w-3.5" strokeWidth={2.2} />
          <span>Chi Tiết Kỳ Thi V-SAT</span>
        </span>
      </div>

      {/* 1. Lịch tổ chức kỳ thi V-SAT 2027 (08 đợt thi) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        {/* Schedule Header + Live Countdown */}
        <div className="flex flex-col gap-3 rounded-xl border border-blue-200/80 bg-gradient-to-br from-white to-blue-50/50 p-3.5 dark:border-blue-800/60 dark:from-slate-900 dark:to-blue-950/30 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-400">
              <CalendarClock className="h-5 w-5" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-lg lg:text-xl">
                Lịch tổ chức kỳ thi V-SAT 2027
              </h1>
              <p className="mt-0.5 text-xs font-medium tabular-nums text-slate-600 dark:text-slate-400 sm:text-sm">
                08 đợt thi · Từ tháng 12/2026 đến tháng 07/2027
              </p>
            </div>
          </div>

          <div className="inline-flex shrink-0 flex-wrap items-center gap-2 self-start sm:self-center">
            {isAllFinished ? (
              <span className="rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                Đã hoàn thành 08 đợt thi
              </span>
            ) : isExamOngoing ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200/80 bg-blue-50 px-3 py-1.5 text-xs font-bold tabular-nums text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/70 dark:text-blue-300">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
                <span>
                  Đang thi {activeRound.label} · {activeRound.examRangeLabel}
                </span>
              </span>
            ) : (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center rounded-lg border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-bold tabular-nums text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/70 dark:text-blue-300 sm:text-sm">
                  {daysRemaining} ngày
                </span>
                <div className="text-left leading-tight">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    nữa đến {activeRound.label}
                  </p>
                  <p className="text-[11px] font-medium tabular-nums text-slate-600 dark:text-slate-400">
                    {activeRound.examRangeLabel}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 08 Exam Rounds Grid */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2 sm:gap-3">
          {roundsWithStatus.map((item) => {
            const isEnded = item.roundStatus === 'ended';
            const badgeStyle =
              ROUND_STATUS_BADGE_STYLES[item.roundStatus] || ROUND_STATUS_BADGE_STYLES.reg_upcoming;

            return (
              <article
                key={item.round}
                className={`rounded-xl border p-3.5 transition-colors ${
                  item.isHighlighted
                    ? 'border-blue-200/90 bg-blue-50/35 dark:border-blue-500/60 dark:bg-blue-950/25'
                    : isEnded
                      ? 'border-slate-200 bg-slate-50/70 opacity-65 dark:border-slate-800 dark:bg-slate-900/50'
                      : 'border-slate-200 bg-white dark:border-slate-700/80 dark:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-sm font-bold tabular-nums ${
                      item.isHighlighted
                        ? 'text-blue-700 dark:text-blue-400'
                        : isEnded
                          ? 'text-slate-500 dark:text-slate-400'
                          : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {item.label}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeStyle}`}
                  >
                    {item.roundStatus === 'exam_ongoing' && (
                      <span className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
                    )}
                    <span>{item.roundStatusLabel}</span>
                  </span>
                </div>

                <div className="mt-2.5 space-y-1 text-xs sm:text-[13px]">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-medium text-slate-500 dark:text-slate-400">
                      Ngày thi:
                    </span>
                    <span
                      className={`font-bold tabular-nums ${
                        isEnded
                          ? 'text-slate-500 dark:text-slate-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {item.examRangeLabel}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-medium text-slate-500 dark:text-slate-400">
                      Thời gian đăng ký:
                    </span>
                    <span className="font-medium tabular-nums text-slate-600 dark:text-slate-300">
                      {item.regRangeLabel}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Khối Lưu ý chung */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700/80 dark:bg-slate-800/60 sm:p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm">
            <Info className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" strokeWidth={2.2} />
            <span>Lưu ý chung</span>
          </div>
          <ul className="mt-2 space-y-1.5 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-300">
            <li>
              • Lệ phí thi tham khảo: Ngữ văn{' '}
              <strong className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
                240.000đ / môn / lượt thi
              </strong>
              ; các môn còn lại{' '}
              <strong className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
                170.000đ / môn / lượt thi
              </strong>
              .
            </li>
            <li>
              • Lịch thi cá nhân thường được công bố trước ngày thi đầu tiên 3 ngày; nên đăng ký tối đa 06 môn mỗi đợt.
            </li>
            <li className="italic text-slate-500 dark:text-slate-400">
              • Lịch thi chi tiết và cổng đăng ký có thể khác nhau đôi chút tùy điểm thi/trường đại học tổ chức V-SAT tại từng khu vực — thí sinh nhớ theo dõi thông báo chính thức của điểm thi mình đăng ký.
            </li>
          </ul>
        </div>
      </section>

      {/* 2. Three Large Vertical Menu Cards */}
      <div className="flex flex-col gap-3.5">
        {MENU_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.key}
              type="button"
              data-sound="nav"
              onClick={() => openSection(card.key)}
              className="group card-3d-interactive w-full rounded-2xl p-4 text-left hover:border-blue-300/90 dark:hover:border-blue-700 sm:p-5 lg:p-6 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 ease-out group-hover:scale-105 sm:h-14 sm:w-14 ${card.iconBox}`}
                  >
                    <Icon className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.2} />
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-lg lg:text-xl">
                        {card.title}
                      </h2>
                      <span
                        className={`hidden rounded-full border px-2.5 py-0.5 text-[10px] font-semibold sm:inline-flex ${card.badgeClass}`}
                      >
                        {card.badge}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
                      {card.subtitle}
                    </p>
                  </div>
                </div>

                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 transition-transform duration-200 ease-out group-hover:translate-x-0.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                  <ChevronRight className="h-5 w-5" strokeWidth={2.2} />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
