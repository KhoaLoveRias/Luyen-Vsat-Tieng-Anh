import { Bot } from 'lucide-react';

export function AssistantAvatar({
  sizeClass = 'h-9 w-9',
  iconClass = 'h-4 w-4',
  variant = 'solid',
}) {
  const surfaceClass =
    variant === 'inverted'
      ? 'bg-white text-blue-600 shadow-xs'
      : 'bg-blue-600 text-white';

  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} ${surfaceClass} flex items-center justify-center rounded-full`}
    >
      <Bot className={iconClass} strokeWidth={2.1} />
    </div>
  );
}

export default AssistantAvatar;
