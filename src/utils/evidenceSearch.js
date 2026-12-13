import literatureEvidenceMeta from '../data/literatureEvidenceMeta.json' with { type: 'json' };

export const EVIDENCE_TAGS = [
  'Nghị lực & Vượt khó',
  'Ước mơ & Khát vọng',
  'Tuổi trẻ & Cống hiến',
  'Lòng yêu nước & Tự hào dân tộc',
  'Lòng nhân ái & Sẻ chia',
  'Tri thức & Tự học',
  'Công nghệ & Trí tuệ nhân tạo',
  'Sáng tạo & Đổi mới',
  'Môi trường & Phát triển bền vững',
  'Gia đình & Lòng biết ơn',
  'Bản lĩnh & Giá trị bản thân',
  'Văn hóa & Bản sắc',
  'Lòng trung thực & Trách nhiệm',
  'Sự kiên trì & Kỷ luật',
  'Đoàn kết & Hợp tác',
  'Chữa lành & Sức khỏe tinh thần',
  'Lãnh đạo & Tầm nhìn',
  'Văn học & Nghệ thuật',
  'Mạng xã hội & Hiện tượng xã hội',
  'Hạnh phúc & Giá trị thời gian',
  'Thất bại & Dám thay đổi',
  'Hội nhập & Công dân toàn cầu',
  'Lòng bao dung & Sự thấu hiểu',
  'Hòa bình & Bình đẳng',
];

/**
 * Compute dynamic total evidence entries and unique topic tags from dataset.
 */
export function getLiteratureEvidenceStats(items = []) {
  const list = Array.isArray(items) ? items : [];
  const topicSet = new Set();
  for (const item of list) {
    if (Array.isArray(item?.tags)) {
      for (const rawTag of item.tags) {
        const tag = typeof rawTag === 'string' ? rawTag.trim() : '';
        if (tag) topicSet.add(tag);
      }
    }
  }
  return {
    evidenceCount: list.length,
    topicCount: topicSet.size,
  };
}

export const LITERATURE_EVIDENCE_STATS = {
  evidenceCount: Number(literatureEvidenceMeta?.evidenceCount) || 0,
  topicCount: Number(literatureEvidenceMeta?.topicCount) || 0,
};
export const LITERATURE_EVIDENCE_COUNT = LITERATURE_EVIDENCE_STATS.evidenceCount;
export const LITERATURE_EVIDENCE_TOPIC_COUNT = LITERATURE_EVIDENCE_STATS.topicCount;

export function normalizeVietnameseText(input) {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function prepareEvidenceIndex(items) {
  if (!Array.isArray(items)) return [];
  return items.map((item) => {
    const normTitle = normalizeVietnameseText(item.title);
    const normContent = normalizeVietnameseText(item.content);
    const normTags = Array.isArray(item.tags)
      ? item.tags.map((t) => normalizeVietnameseText(t)).filter(Boolean)
      : [];
    const normKeywords = Array.isArray(item.keywords)
      ? item.keywords.map((k) => normalizeVietnameseText(k)).filter(Boolean)
      : [];
    const normCombined = [normTags.join(' '), normTitle, normKeywords.join(' '), normContent]
      .filter(Boolean)
      .join(' ');

    return {
      ...item,
      _normTitle: normTitle,
      _normContent: normContent,
      _normTags: normTags,
      _normKeywords: normKeywords,
      _normCombined: normCombined,
    };
  });
}

export function findMatchingTags(query) {
  const normQuery = normalizeVietnameseText(query);
  if (!normQuery) return [];
  const tokens = normQuery.split(' ').filter(Boolean);
  return EVIDENCE_TAGS.filter((tag) => {
    const normTag = normalizeVietnameseText(tag);
    if (normTag.includes(normQuery)) return true;
    return tokens.every((tk) => normTag.includes(tk));
  });
}

function scoreIndexedItem(item, normQuery, tokens) {
  let score = 0;

  for (const normTag of item._normTags) {
    if (normTag === normQuery) {
      score += 100;
    } else if (normTag.includes(normQuery)) {
      score += 60;
    } else if (tokens.every((tk) => normTag.includes(tk))) {
      score += 40;
    }
  }

  if (item._normTitle.includes(normQuery)) {
    score += 50;
  } else {
    for (const tk of tokens) {
      if (item._normTitle.includes(tk)) score += 20;
    }
  }

  const joinedKeywords = item._normKeywords.join(' ');
  if (joinedKeywords.includes(normQuery)) {
    score += 35;
  } else {
    for (const tk of tokens) {
      if (joinedKeywords.includes(tk)) score += 15;
    }
  }

  if (item._normContent.includes(normQuery)) {
    score += 15;
  } else {
    for (const tk of tokens) {
      if (item._normContent.includes(tk)) score += 5;
    }
  }

  return score;
}

export function filterEvidenceItems(
  indexedItems,
  { query = '', selectedTag = null, typeFilter = 'all' } = {}
) {
  if (!Array.isArray(indexedItems)) return [];

  const normQuery = normalizeVietnameseText(query);
  const tokens = normQuery ? normQuery.split(' ').filter(Boolean) : [];

  const candidates = [];
  for (const item of indexedItems) {
    if (typeFilter !== 'all' && item.type !== typeFilter) continue;
    if (selectedTag && (!Array.isArray(item.tags) || !item.tags.includes(selectedTag))) continue;

    if (tokens.length === 0) {
      candidates.push({ item, score: 0 });
      continue;
    }

    const matchesAllTokens = tokens.every((tk) => item._normCombined.includes(tk));
    if (!matchesAllTokens) continue;

    candidates.push({
      item,
      score: scoreIndexedItem(item, normQuery, tokens),
    });
  }

  if (tokens.length > 0) {
    candidates.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return String(a.item.id || '').localeCompare(String(b.item.id || ''));
    });
  }

  return candidates.map((entry) => entry.item);
}

export function createShuffledIndices(length, excludeIndex = -1) {
  if (!Number.isInteger(length) || length <= 0) return [];
  const arr = Array.from({ length }, (_, idx) => idx);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  if (length > 1 && excludeIndex >= 0 && arr[0] === excludeIndex) {
    const swapIdx = 1 + Math.floor(Math.random() * (length - 1));
    const tmp = arr[0];
    arr[0] = arr[swapIdx];
    arr[swapIdx] = tmp;
  }
  return arr;
}
