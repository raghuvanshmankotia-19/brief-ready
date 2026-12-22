type TechVariant = 'scanner' | 'rocket' | 'shield' | 'gear';

interface TechMotionIconProps {
  variant: TechVariant;
  className?: string;
}

/**
 * Lightweight, theme-matched animated technical sticker icons (GIF-like motion in crisp SVG).
 * Zero external image requests, respects prefers-reduced-motion globally via CSS.
 */
export function TechMotionIcon({ variant, className = 'h-10 w-10' }: TechMotionIconProps) {
  if (variant === 'scanner') {
    return (
      <svg
        viewBox="0 0 48 48"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
        fill="none"
      >
        <rect
          x="6"
          y="4"
          width="36"
          height="40"
          rx="6"
          fill="#fbf3e7"
          stroke="#121014"
          strokeWidth="3"
        />
        <rect x="13" y="13" width="16" height="3.5" rx="1.5" fill="#361c4d" />
        <rect x="13" y="21" width="22" height="3.5" rx="1.5" fill="#361c4d" opacity="0.65" />
        <rect x="13" y="29" width="14" height="3.5" rx="1.5" fill="#16a34a" />
        <rect x="29" y="29" width="6" height="3.5" rx="1.5" fill="#ea6a47" />
        {/* Animated horizontal scan beam */}
        <g className="tech-scan">
          <rect x="4" y="10" width="40" height="3.5" rx="1.75" fill="#ea6a47" stroke="#121014" strokeWidth="1.5" />
        </g>
      </svg>
    );
  }

  if (variant === 'rocket') {
    return (
      <svg
        viewBox="0 0 48 48"
        aria-hidden="true"
        className={`shrink-0 tech-float ${className}`}
        fill="none"
      >
        {/* Exhaust flame */}
        <path
          d="M24 42C20.5 39 19 35.5 24 32C29 35.5 27.5 39 24 42Z"
          fill="#f3cf5a"
          stroke="#121014"
          strokeWidth="2.2"
          className="tech-flame"
        />
        {/* Fins */}
        <path
          d="M15 27L9 33L16 32Z"
          fill="#ea6a47"
          stroke="#121014"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M33 27L39 33L32 32Z"
          fill="#ea6a47"
          stroke="#121014"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Rocket body */}
        <path
          d="M24 6C30 12 32 20 32 31H16C16 20 18 12 24 6Z"
          fill="#ffffff"
          stroke="#121014"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Nose cone */}
        <path
          d="M24 6C26.5 8.5 28.4 11.4 29.6 14.5H18.4C19.6 11.4 21.5 8.5 24 6Z"
          fill="#361c4d"
          stroke="#121014"
          strokeWidth="2"
        />
        {/* Porthole window */}
        <circle cx="24" cy="22" r="4.2" fill="#f3cf5a" stroke="#121014" strokeWidth="2.5" />
      </svg>
    );
  }

  if (variant === 'shield') {
    return (
      <svg
        viewBox="0 0 48 48"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
        fill="none"
      >
        <circle
          cx="24"
          cy="24"
          r="20"
          fill="#f3cf5a"
          opacity="0.35"
          className="tech-pulse-ring"
        />
        <path
          d="M24 6L38 11.5V22.5C38 31.5 31.8 38.6 24 42C16.2 38.6 10 31.5 10 22.5V11.5L24 6Z"
          fill="#361c4d"
          stroke="#121014"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M17.5 24L22 28.5L31 19"
          stroke="#f3cf5a"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      fill="none"
    >
      <g className="tech-spin-slow" style={{ transformOrigin: '24px 24px' }}>
        <path
          d="M21 5H27L28 10.2C29.5 10.7 30.9 11.5 32.1 12.5L37 10.5L40 15.7L36 19.3C36.3 20.8 36.3 22.4 36 24L40 27.6L37 32.8L32.1 30.8C30.9 31.8 29.5 32.6 28 33.1L27 38.3H21L20 33.1C18.5 32.6 17.1 31.8 15.9 30.8L11 32.8L8 27.6L12 24C11.7 22.4 11.7 20.8 12 19.3L8 15.7L11 10.5L15.9 12.5C17.1 11.5 18.5 10.7 20 10.2L21 5Z"
          fill="#ea6a47"
          stroke="#121014"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="21.6" r="6" fill="#f3cf5a" stroke="#121014" strokeWidth="2.8" />
      </g>
    </svg>
  );
}
