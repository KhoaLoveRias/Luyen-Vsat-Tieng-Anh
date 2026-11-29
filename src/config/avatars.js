export const DEFAULT_AVATAR_ID = 'cat';

export const USER_AVATARS = [
  {
    id: 'cat',
    label: 'Mèo Mochi',
    emoji: '🐱',
    bgClass: 'bg-gradient-to-br from-[#FFF4CC] to-[#FFE082]',
    borderClass: 'border-[#FFC800] border-b-[#E58600]',
  },
  {
    id: 'fox',
    label: 'Cáo Thông Thái',
    emoji: '🦊',
    bgClass: 'bg-gradient-to-br from-[#FFE8D6] to-[#FFCC99]',
    borderClass: 'border-[#FF9600] border-b-[#D97706]',
  },
  {
    id: 'panda',
    label: 'Gấu Trúc',
    emoji: '🐼',
    bgClass: 'bg-gradient-to-br from-[#E2E8F0] to-[#CBD5E1]',
    borderClass: 'border-[#94A3B8] border-b-[#64748B]',
  },
  {
    id: 'bunny',
    label: 'Thỏ Bông',
    emoji: '🐰',
    bgClass: 'bg-gradient-to-br from-[#FFE4EC] to-[#FBCFE8]',
    borderClass: 'border-[#F472B6] border-b-[#DB2777]',
  },
  {
    id: 'corgi',
    label: 'Cún Corgi',
    emoji: '🐶',
    bgClass: 'bg-gradient-to-br from-[#E0F2FE] to-[#BAE6FD]',
    borderClass: 'border-[#38BDF8] border-b-[#0284C7]',
  },
  {
    id: 'penguin',
    label: 'Cánh Cụt',
    emoji: '🐧',
    bgClass: 'bg-gradient-to-br from-[#DDF4FF] to-[#A5F3FC]',
    borderClass: 'border-[#1CB0F6] border-b-[#1899D6]',
  },
  {
    id: 'dino',
    label: 'Khủng Long',
    emoji: '🦖',
    bgClass: 'bg-gradient-to-br from-[#D7FFB8] to-[#A7F3D0]',
    borderClass: 'border-[#58CC02] border-b-[#46A302]',
  },
  {
    id: 'unicorn',
    label: 'Kỳ Lân',
    emoji: '🦄',
    bgClass: 'bg-gradient-to-br from-[#F3E8FF] to-[#E9D5FF]',
    borderClass: 'border-[#CE82FF] border-b-[#8854D0]',
  },
];

export function isCustomAvatarUrl(avatarValue) {
  return (
    typeof avatarValue === 'string' &&
    (avatarValue.startsWith('data:image/') ||
      avatarValue.startsWith('http://') ||
      avatarValue.startsWith('https://'))
  );
}

export function getAvatarById(avatarId) {
  return USER_AVATARS.find((item) => item.id === avatarId) || USER_AVATARS[0];
}
