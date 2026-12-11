"use client";

interface PointingHandProps {
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Classic retro illustrated pointing hand (index finger pointing UP)
 * gently bobbing toward the TV or remote power button while in standby.
 */
export function PointingHand({ className = "", style }: PointingHandProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      style={style}
    >
      <div className="hand-bob">
        <svg
          viewBox="0 0 48 56"
          className="h-9 w-8 drop-shadow-[0_4px_8px_rgba(0,0,0,0.65)] sm:h-11 sm:w-9"
        >
          {/* Classic crisp illustrated retro pointing hand */}
          <path
            d="M21 4 C18.5 4 17 5.8 17 8.5 L17 26 L14.5 23.5 C12.5 21.8 9.5 22.2 8.2 24.4 C7 26.5 7.7 29.2 9.6 31 L18.2 40.5 C20.4 43 23.4 44.5 26.8 44.5 L31.5 44.5 C37.2 44.5 41 40.2 41 34.2 L41 23.5 C41 21.1 39.2 19.5 37 19.5 C35.8 19.5 34.7 20 34 20.8 C33.7 18.6 31.9 17 29.7 17 C28.4 17 27.2 17.6 26.5 18.5 C26.2 16.5 24.9 15.2 23 15.2 L23 8.5 C23 5.8 23.5 4 21 4 Z"
            fill="#fffdf8"
            stroke="#18181b"
            strokeWidth="2.6"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {/* Subtle finger knuckle folds */}
          <line x1="25" y1="18.5" x2="25" y2="27" stroke="#18181b" strokeWidth="2" strokeLinecap="round" />
          <line x1="30.5" y1="18.5" x2="30.5" y2="27" stroke="#18181b" strokeWidth="2" strokeLinecap="round" />
          <line x1="36" y1="20.5" x2="36" y2="27.5" stroke="#18181b" strokeWidth="2" strokeLinecap="round" />
          {/* Cuff accent */}
          <rect
            x="19"
            y="45"
            width="18"
            height="7"
            rx="2.5"
            fill="#43ff2a"
            stroke="#18181b"
            strokeWidth="2.4"
          />
        </svg>
      </div>
    </div>
  );
}
