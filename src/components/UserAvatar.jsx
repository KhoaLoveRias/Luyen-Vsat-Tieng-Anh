import { getAvatarById } from '../config/avatars';

const SIZE_CLASSES = {
  sm: 'h-8 w-8 rounded-xl text-base',
  md: 'h-11 w-11 rounded-2xl text-xl',
  lg: 'h-12 w-12 sm:h-14 sm:w-14 rounded-2xl text-2xl sm:text-3xl',
  xl: 'h-16 w-16 rounded-2xl text-3xl',
};

export default function UserAvatar({
  avatarId,
  size = 'md',
  className = '',
  title,
}) {
  const avatar = getAvatarById(avatarId);
  const sizeCls = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <div
      role="img"
      aria-label={title || avatar.label}
      title={title || avatar.label}
      className={`icon-3d relative flex shrink-0 select-none items-center justify-center overflow-hidden ${avatar.bgClass} ${avatar.borderClass} ${sizeCls} ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-1 top-0.5 h-2 rounded-full bg-white/45"
      />
      <span className="relative leading-none drop-shadow-xs">{avatar.emoji}</span>
    </div>
  );
}
