export const MAJOR_GROUPS = [
  {
    id: 'su-pham',
    label: 'Sư phạm & Giáo dục',
    shortLabel: 'Sư phạm',
    keywords: ['su pham', 'giao duc', 'sp'],
  },
  {
    id: 'cntt',
    label: 'Công nghệ thông tin',
    shortLabel: 'CNTT',
    keywords: ['cntt', 'it', 'cong nghe thong tin', 'phan mem', 'khoa hoc may tinh', 'du lieu', 'ai'],
  },
  {
    id: 'kinh-te',
    label: 'Kinh tế – Tài chính – Quản lý',
    shortLabel: 'Kinh tế',
    keywords: [
      'kinh te',
      'tai chinh',
      'quan ly',
      'quan tri',
      'ngan hang',
      'ke toan',
      'kiem toan',
      'marketing',
      'logistics',
      'fintech',
      'thuong mai',
    ],
  },
  {
    id: 'ky-thuat',
    label: 'Kỹ thuật – Công nghệ',
    shortLabel: 'Kỹ thuật',
    keywords: [
      'ky thuat',
      'cong nghe',
      'co khi',
      'dien',
      'tu dong hoa',
      'o to',
      'thuc pham',
      'hoa hoc',
      'vi mach',
    ],
  },
  {
    id: 'kien-truc',
    label: 'Kiến trúc – Xây dựng',
    shortLabel: 'Kiến trúc – XD',
    keywords: ['kien truc', 'xay dung', 'quy hoach'],
  },
  {
    id: 'luat-xh',
    label: 'Luật – Xã hội – Truyền thông',
    shortLabel: 'Luật – XH',
    keywords: ['luat', 'xa hoi', 'truyen thong', 'bao chi', 'tam ly', 'quan he cong chung', 'chinh tri'],
  },
  {
    id: 'ngon-ngu',
    label: 'Ngôn ngữ – Nhân văn',
    shortLabel: 'Ngôn ngữ',
    keywords: ['ngon ngu', 'nhan van', 'ngoai ngu', 'van hoc', 'lich su', 'viet nam hoc'],
  },
  {
    id: 'y-duoc',
    label: 'Sức khỏe – Y Dược',
    shortLabel: 'Y Dược',
    keywords: ['y duoc', 'suc khoe', 'y khoa', 'duoc', 'dieu duong', 'rang ham mat', 'xet nghiem'],
  },
  {
    id: 'nong-sinh',
    label: 'Nông nghiệp – Sinh học – Môi trường',
    shortLabel: 'Nông – Sinh',
    keywords: ['nong nghiep', 'sinh hoc', 'moi truong', 'thuy san', 'thu y', 'dat dai', 'lam nghiep'],
  },
  {
    id: 'du-lich',
    label: 'Du lịch – Khách sạn – Dịch vụ',
    shortLabel: 'Du lịch',
    keywords: ['du lich', 'khach san', 'nha hang', 'lu hanh', 'dich vu'],
  },
  {
    id: 'nghe-thuat',
    label: 'Nghệ thuật – Thiết kế',
    shortLabel: 'Nghệ thuật',
    keywords: ['nghe thuat', 'thiet ke', 'my thuat', 'am nhac', 'do hoa', 'thoi trang', 'dien anh'],
  },
  {
    id: 'khac',
    label: 'Khoa học cơ bản & Khác',
    shortLabel: 'KH cơ bản',
    keywords: ['khoa hoc co ban', 'toan hoc', 'thong ke', 'vat ly', 'khac'],
  },
];

export const MAJOR_GROUP_MAP = Object.fromEntries(MAJOR_GROUPS.map((g) => [g.id, g]));

export const VALID_MAJOR_GROUP_IDS = new Set(MAJOR_GROUPS.map((g) => g.id));

const EXACT_CODE_GROUP_OVERRIDES = {
  '7510605': 'kinh-te', // Logistics và Quản lý chuỗi cung ứng
  '7460108': 'cntt', // Khoa học dữ liệu / Kỹ thuật dữ liệu
  '7310630': 'ngon-ngu', // Việt Nam học
  '7510102': 'kien-truc', // Công nghệ kỹ thuật công trình xây dựng
  '7510103': 'kien-truc', // Công nghệ kỹ thuật xây dựng dân dụng
  '7510104': 'kien-truc', // Công nghệ kỹ thuật giao thông / hạ tầng
  '7510406': 'nong-sinh', // Công nghệ kỹ thuật môi trường
  '7520320': 'nong-sinh', // Kỹ thuật môi trường
};

const PREFIX_3_GROUP_MAP = {
  '714': 'su-pham',
  '748': 'cntt',
  '734': 'kinh-te',
  '751': 'ky-thuat',
  '752': 'ky-thuat',
  '754': 'ky-thuat',
  '758': 'kien-truc',
  '731': 'luat-xh',
  '732': 'luat-xh',
  '738': 'luat-xh',
  '776': 'luat-xh',
  '722': 'ngon-ngu',
  '772': 'y-duoc',
  '742': 'nong-sinh',
  '744': 'nong-sinh',
  '762': 'nong-sinh',
  '764': 'nong-sinh',
  '785': 'nong-sinh',
  '781': 'du-lich',
  '784': 'du-lich',
  '721': 'nghe-thuat',
  '746': 'khac',
};

/**
 * Resolves a major object's standardized group ID.
 * Prioritizes an explicit valid `major.group`, then falls back to MOET 7-digit code rules.
 */
export function getMajorGroupId(major) {
  if (typeof major?.group === 'string' && VALID_MAJOR_GROUP_IDS.has(major.group)) {
    return major.group;
  }

  const code = String(major?.code || '').trim();
  if (!code) return 'khac';

  if (Object.prototype.hasOwnProperty.call(EXACT_CODE_GROUP_OVERRIDES, code)) {
    return EXACT_CODE_GROUP_OVERRIDES[code];
  }

  if (code.startsWith('73101')) {
    return 'kinh-te';
  }

  const prefix3 = code.slice(0, 3);
  return PREFIX_3_GROUP_MAP[prefix3] || 'khac';
}

export function getMajorGroupInfo(majorOrId) {
  const id =
    typeof majorOrId === 'string'
      ? VALID_MAJOR_GROUP_IDS.has(majorOrId)
        ? majorOrId
        : 'khac'
      : getMajorGroupId(majorOrId);
  return MAJOR_GROUP_MAP[id] || MAJOR_GROUP_MAP.khac;
}

export function getUniversityMajorGroups(majors = []) {
  const counts = new Map();
  for (const major of Array.isArray(majors) ? majors : []) {
    if (!major) continue;
    const groupId = getMajorGroupId(major);
    counts.set(groupId, (counts.get(groupId) || 0) + 1);
  }

  return MAJOR_GROUPS.filter((group) => (counts.get(group.id) || 0) > 0).map((group) => ({
    id: group.id,
    label: group.label,
    shortLabel: group.shortLabel,
    count: counts.get(group.id),
  }));
}

export function groupMajorsByCategory(majors = []) {
  const buckets = new Map();
  for (const major of Array.isArray(majors) ? majors : []) {
    if (!major) continue;
    const groupId = getMajorGroupId(major);
    if (!buckets.has(groupId)) {
      buckets.set(groupId, []);
    }
    buckets.get(groupId).push(major);
  }

  return MAJOR_GROUPS.filter((group) => buckets.has(group.id)).map((group) => ({
    id: group.id,
    label: group.label,
    shortLabel: group.shortLabel,
    majors: buckets.get(group.id),
  }));
}
