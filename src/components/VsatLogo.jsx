const HEADER_SIZE_MAP = {
  xs: {
    box: 'px-2 py-0.5 rounded-xl',
    svg: 'h-5 w-auto',
  },
  sm: {
    box: 'px-2.5 py-1 rounded-xl',
    svg: 'h-6 w-auto',
  },
  md: {
    box: 'px-3 py-1.5 rounded-xl',
    svg: 'h-7 w-auto',
  },
  lg: {
    box: 'px-4 py-2 rounded-2xl',
    svg: 'h-10 w-auto',
  },
};

const ICON_SIZE_MAP = {
  xs: 'h-7 w-7',
  sm: 'h-9 w-9',
  md: 'h-11 w-11',
  lg: 'h-14 w-14',
};

function VsatWordmarkPaths() {
  return (
    <>
      {/* Minimalist tilted graduation cap on top-left of V */}
      <g transform="translate(17.5, 16) rotate(-18)">
        <polygon
          points="0,-7 14,-2 0,3 -14,-2"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M -7.5 1.5 L -7.5 6.5 C -4 9 4 9 7.5 6.5 L 7.5 1.5 Z"
          fill="currentColor"
        />
        <path
          d="M 0 -2 L -11 -0.5 L -12.5 9.5"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M -14.2 9.2 L -10.8 9.2 L -10.2 14.5 C -11.5 15.3 -13.5 15.3 -14.8 14.5 Z"
          fill="#38BDF8"
        />
      </g>

      {/* V */}
      <path
        d="M 19 23 L 31.5 54 L 44 23"
        fill="none"
        stroke="currentColor"
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Amber hyphen */}
      <rect x="53.5" y="35.8" width="16" height="7.4" rx="3.7" fill="#F59E0B" />

      {/* S */}
      <path
        d="M 103 26.5 C 100.5 23 96 21.5 91.5 22 C 85.5 22.5 81.5 25.8 81.5 30.2 C 81.5 35.2 86.2 37.2 92.8 38.6 C 99.5 40 104.2 42.2 104.2 47 C 104.2 52 99.2 55 92.5 55 C 86.8 55 82.5 53 79.8 49.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* A */}
      <path
        d="M 116 54 L 129 22.5 L 142 54"
        fill="none"
        stroke="currentColor"
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="121.5"
        y1="43.5"
        x2="136.5"
        y2="43.5"
        stroke="currentColor"
        strokeWidth="6.8"
        strokeLinecap="round"
      />

      {/* T */}
      <line
        x1="150"
        y1="22.5"
        x2="175"
        y2="22.5"
        stroke="currentColor"
        strokeWidth="7.5"
        strokeLinecap="round"
      />
      <line
        x1="162.5"
        y1="22.5"
        x2="162.5"
        y2="54"
        stroke="currentColor"
        strokeWidth="7.5"
        strokeLinecap="round"
      />
    </>
  );
}

/**
 * Vector SVG brand logo for V-SAT.
 * Supports `variant="header"` (adaptive Light/Dark Mode pill) and `variant="icon"` (square app icon).
 */
export default function VsatLogo({
  variant = 'header',
  size = 'md',
  className = '',
  ariaLabel = 'V-SAT',
}) {
  if (variant === 'icon') {
    const iconSizeClass = ICON_SIZE_MAP[size] || ICON_SIZE_MAP.md;

    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 128 128"
        role="img"
        aria-label={ariaLabel}
        className={`${iconSizeClass} shrink-0 select-none ${className}`.trim()}
      >
        {/* Subtle 3D bottom lip */}
        <rect x="6" y="10" width="116" height="114" rx="28" fill="#0F172A" />
        {/* Outer navy frame */}
        <rect x="6" y="4" width="116" height="114" rx="28" fill="#0F172A" />
        {/* Soft sky-blue inner accent border */}
        <rect
          x="11"
          y="9"
          width="106"
          height="104"
          rx="23"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="4"
        />
        {/* Clean white surface */}
        <rect x="15" y="13" width="98" height="96" rx="19" fill="#FFFFFF" />
        {/* Centered V-SAT wordmark */}
        <g transform="translate(18, 43) scale(0.5)" style={{ color: '#0F172A' }}>
          <VsatWordmarkPaths />
        </g>
      </svg>
    );
  }

  const headerSize = HEADER_SIZE_MAP[size] || HEADER_SIZE_MAP.md;

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center border-2 border-b-4 border-[#38BDF8] border-b-[#0284C7] bg-[#FFFFFF] text-[#0F172A] shadow-xs select-none dark:border-[#38BDF8]/75 dark:border-b-[#0369A1] dark:bg-[#1E293B] dark:text-[#FFFFFF] ${headerSize.box} ${className}`.trim()}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 184 68"
        role="img"
        aria-label={ariaLabel}
        className={`${headerSize.svg} block overflow-visible`}
      >
        <VsatWordmarkPaths />
      </svg>
    </span>
  );
}
