"use client";

import { ERAS } from "@/lib/eras";
import type { EraId } from "@/lib/types";

interface EraTvTileProps {
  eraId: EraId;
  active: boolean;
  warmRoom: boolean;
  onClick: () => void;
}

/**
 * Iconic grunge tartan-plaid "MY 90s TV!" sticker badge
 * (reused both on the 1990s CRT lower-left bezel and inside the 90s era tile).
 */
export function NinetiesPlaidBadge({
  className = "h-full w-full",
  idPrefix = "plaid",
}: {
  className?: string;
  idPrefix?: string;
}) {
  const redPlaidId = `${idPrefix}-red`;
  const tanPlaidId = `${idPrefix}-tan`;
  const waveId = `${idPrefix}-wave`;
  const shadowId = `${idPrefix}-shadow`;

  return (
    <svg
      viewBox="0 0 200 155"
      className={className}
      aria-hidden="true"
    >
      <defs>
        {/* Red/green 90s flannel tartan plaid */}
        <pattern id={redPlaidId} width="18" height="18" patternUnits="userSpaceOnUse">
          <rect width="18" height="18" fill="#8f2414" />
          <rect x="0" y="5" width="18" height="5" fill="#1e4620" opacity="0.65" />
          <rect x="5" y="0" width="5" height="18" fill="#1e4620" opacity="0.65" />
          <rect x="0" y="13" width="18" height="2" fill="#e5b842" opacity="0.65" />
          <rect x="13" y="0" width="2" height="18" fill="#e5b842" opacity="0.65" />
          <rect x="0" y="2" width="18" height="1" fill="#18181b" opacity="0.45" />
          <rect x="2" y="0" width="1" height="18" fill="#18181b" opacity="0.45" />
        </pattern>

        {/* Warm khaki-gold plaid for lower TV! triangle */}
        <pattern id={tanPlaidId} width="14" height="14" patternUnits="userSpaceOnUse">
          <rect width="14" height="14" fill="#c7a95d" />
          <rect x="0" y="5" width="14" height="3" fill="#8f7032" opacity="0.5" />
          <rect x="5" y="0" width="3" height="14" fill="#8f7032" opacity="0.5" />
          <rect x="0" y="11" width="14" height="1.5" fill="#fef08a" opacity="0.55" />
          <rect x="11" y="0" width="1.5" height="14" fill="#fef08a" opacity="0.55" />
        </pattern>

        {/* Wavy sky-blue oval pattern for MY */}
        <pattern id={waveId} width="16" height="10" patternUnits="userSpaceOnUse">
          <rect width="16" height="10" fill="#57b6dd" />
          <path d="M0 5 Q4 1 8 5 T16 5" fill="none" stroke="#3b97c2" strokeWidth="2.2" />
        </pattern>

        <filter id={shadowId} x="-15%" y="-15%" width="135%" height="135%">
          <feDropShadow dx="1.5" dy="2.5" stdDeviation="1.8" floodColor="#000000" floodOpacity="0.45" />
        </filter>
      </defs>

      <g filter={`url(#${shadowId})`}>
        {/* Red tartan trapezoid backdrop */}
        <polygon points="24,84 168,26 168,118 24,136" fill={`url(#${redPlaidId})`} />

        {/* Yellow-tan plaid inverted triangle */}
        <polygon points="56,96 154,116 96,148" fill={`url(#${tanPlaidId})`} />

        {/* 4 tilted lime-green diamond confetti squares along left edge */}
        <rect x="28" y="56" width="16" height="16" rx="2" fill="#b9ec82" transform="rotate(34 36 64)" />
        <rect x="34" y="79" width="16" height="16" rx="2" fill="#b9ec82" transform="rotate(34 42 87)" />
        <rect x="40" y="102" width="16" height="16" rx="2" fill="#b9ec82" transform="rotate(34 48 110)" />
        <rect x="47" y="124" width="16" height="16" rx="2" fill="#b9ec82" transform="rotate(34 55 132)" />

        {/* Wavy sky-blue oval MY */}
        <ellipse cx="68" cy="36" rx="40" ry="18" fill={`url(#${waveId})`} />
        <text
          x="68"
          y="45"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="26"
          fontStyle="italic"
          fontWeight="900"
          fontFamily="Arial Black, Impact, sans-serif"
        >
          MY
        </text>

        {/* Tall bold white 90s lettering */}
        <text
          x="128"
          y="108"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="66"
          fontWeight="900"
          letterSpacing="-3"
          fontFamily="Impact, Arial Black, sans-serif"
          transform="scale(0.88, 1.06) translate(14, -4)"
        >
          90s
        </text>

        {/* Crisp white italic TV! inside yellow plaid triangle */}
        <text
          x="105"
          y="133"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="22"
          fontStyle="italic"
          fontWeight="900"
          fontFamily="Arial Black, sans-serif"
          transform="rotate(-5 105 128)"
        >
          TV!
        </text>
      </g>
    </svg>
  );
}

/**
 * Custom era-authentic broadcast artwork rendered directly inside
 * each photorealistic TV's transparent screen aperture.
 */
function EraScreenArtwork({ eraId }: { eraId: EraId }) {
  if (eraId === "90s") {
    return (
      <div className="relative flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_center,#22262e_0%,#0c0e12_100%)] p-1.5">
        <NinetiesPlaidBadge idPrefix="tile90" className="h-full w-full" />
      </div>
    );
  }

  if (eraId === "2000s") {
    return (
      <svg
        viewBox="0 0 220 140"
        preserveAspectRatio="none"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="bg00" cx="50%" cy="48%" r="65%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="55%" stopColor="#1d4ed8" />
            <stop offset="100%" stopColor="#0f172a" />
          </radialGradient>
        </defs>
        <rect width="220" height="140" fill="url(#bg00)" />
        <ellipse
          cx="110"
          cy="74"
          rx="92"
          ry="44"
          fill="none"
          stroke="#7dd3fc"
          strokeWidth="6"
          transform="rotate(-7 110 74)"
        />
        <ellipse
          cx="110"
          cy="74"
          rx="84"
          ry="37"
          fill="#0284c7"
          fillOpacity="0.45"
          stroke="#e0f2fe"
          strokeWidth="2.5"
          transform="rotate(-7 110 74)"
        />
        <text
          x="44"
          y="46"
          textAnchor="middle"
          fill="#ffffff"
          stroke="#0c4a6e"
          strokeWidth="4"
          paintOrder="stroke"
          fontSize="26"
          fontStyle="italic"
          fontWeight="800"
          fontFamily="Georgia, serif"
          transform="rotate(-10 44 42)"
        >
          My
        </text>
        <text
          x="110"
          y="92"
          textAnchor="middle"
          fill="#ffffff"
          stroke="#0369a1"
          strokeWidth="8"
          paintOrder="stroke"
          fontSize="54"
          fontWeight="900"
          letterSpacing="-1"
          fontFamily="Arial Black, Impact, sans-serif"
        >
          2000s
        </text>
        <text
          x="128"
          y="124"
          textAnchor="middle"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="5"
          paintOrder="stroke"
          fontSize="24"
          fontWeight="900"
          fontFamily="Arial Black, sans-serif"
        >
          TV!
        </text>
      </svg>
    );
  }

  if (eraId === "2010s") {
    return (
      <svg
        viewBox="0 0 240 135"
        preserveAspectRatio="none"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="bg10" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e1b4b" />
            <stop offset="100%" stopColor="#09090b" />
          </linearGradient>
          <linearGradient id="trap10" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stopColor="#ec4899" />
            <stop offset="55%" stopColor="#f43f5e" />
            <stop offset="100%" stopColor="#fb923c" />
          </linearGradient>
        </defs>
        <rect width="240" height="135" fill="url(#bg10)" />
        <polygon points="48,26 218,14 206,104 54,116" fill="url(#trap10)" />
        <rect x="16" y="42" width="22" height="13" rx="4" fill="#38bdf8" />
        <rect x="22" y="64" width="22" height="13" rx="4" fill="#e0f2fe" />
        <rect x="14" y="86" width="20" height="12" rx="4" fill="#a78bfa" />
        <ellipse cx="78" cy="34" rx="22" ry="12" fill="#facc15" stroke="#1e1b4b" strokeWidth="3" transform="rotate(-6 78 34)" />
        <text
          x="78"
          y="39"
          textAnchor="middle"
          fill="#1e1b4b"
          fontSize="15"
          fontWeight="900"
          fontFamily="sans-serif"
          transform="rotate(-6 78 34)"
        >
          MY
        </text>
        <text
          x="132"
          y="85"
          textAnchor="middle"
          fill="#818cf8"
          stroke="#1e1b4b"
          strokeWidth="8"
          paintOrder="stroke"
          fontSize="50"
          fontWeight="900"
          fontFamily="Arial Black, sans-serif"
        >
          2010s
        </text>
        <text
          x="176"
          y="114"
          textAnchor="middle"
          fill="#f8fafc"
          stroke="#312e81"
          strokeWidth="5"
          paintOrder="stroke"
          fontSize="22"
          fontWeight="900"
          fontFamily="Arial Black, sans-serif"
        >
          TV!
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 240 135"
      preserveAspectRatio="none"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="bg20" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#09090b" />
          <stop offset="45%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#042f2e" />
        </linearGradient>
        <linearGradient id="aurora20" x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="50%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#ec4899" />
        </linearGradient>
      </defs>
      <rect width="240" height="135" fill="url(#bg20)" />
      <ellipse cx="122" cy="70" rx="92" ry="44" fill="url(#aurora20)" opacity="0.45" />
      <path
        d="M0 98 Q65 44 135 84 T240 52 L240 135 L0 135 Z"
        fill="url(#aurora20)"
        opacity="0.32"
      />
      <rect
        x="48"
        y="22"
        width="40"
        height="20"
        rx="10"
        fill="rgba(255,255,255,0.16)"
        stroke="rgba(255,255,255,0.5)"
        strokeWidth="1.5"
      />
      <text
        x="68"
        y="36"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="12"
        fontWeight="800"
        letterSpacing="1.5"
        fontFamily="sans-serif"
      >
        MY
      </text>
      <text
        x="120"
        y="86"
        textAnchor="middle"
        fill="#ffffff"
        stroke="#0f172a"
        strokeWidth="6"
        paintOrder="stroke"
        fontSize="50"
        fontWeight="900"
        letterSpacing="-1"
        fontFamily="Arial Black, sans-serif"
      >
        2020s
      </text>
      <text
        x="176"
        y="114"
        textAnchor="middle"
        fill="#67e8f9"
        stroke="#09090b"
        strokeWidth="4"
        paintOrder="stroke"
        fontSize="20"
        fontWeight="900"
        letterSpacing="1"
        fontFamily="Arial Black, sans-serif"
      >
        TV!
      </text>
    </svg>
  );
}

export function EraTvTile({ eraId, active, warmRoom, onClick }: EraTvTileProps) {
  const cfg = ERAS[eraId];

  return (
    <button
      type="button"
      onClick={onClick}
      title={`${cfg.label} | ${cfg.badgeTitle}`}
      className={`group relative flex cursor-pointer items-center justify-center rounded-lg p-1 transition-all duration-200 lg:rounded-xl lg:p-1.5 ${
        active
          ? warmRoom
            ? "bg-white/85 ring-2 ring-[#1d6ef2] shadow-[0_6px_16px_rgba(29,110,242,0.24)] lg:ring-[3px]"
            : "bg-black ring-2 ring-[#2563eb] outline-1 outline-white shadow-[0_0_18px_rgba(37,99,235,0.48)] lg:ring-[3px] lg:outline-2"
          : warmRoom
            ? "hover:scale-[1.03] hover:bg-white/55"
            : "opacity-85 hover:scale-[1.03] hover:opacity-100"
      }`}
    >
      <div
        className="relative w-full"
        style={{
          aspectRatio: `${cfg.frameWidth} / ${cfg.frameHeight}`,
        }}
      >
        <div
          className="absolute z-0 overflow-hidden bg-black"
          style={{
            left: `${cfg.screenRect.leftPct}%`,
            top: `${cfg.screenRect.topPct}%`,
            width: `${cfg.screenRect.widthPct}%`,
            height: `${cfg.screenRect.heightPct}%`,
          }}
        >
          <EraScreenArtwork eraId={eraId} />
        </div>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cfg.frameSrc}
          alt={`${cfg.label} ${cfg.badgeTitle}`}
          draggable={false}
          className={`pointer-events-none relative z-10 h-full w-full object-contain ${
            warmRoom
              ? "drop-shadow-[0_4px_7px_rgba(32,20,10,0.24)]"
              : "drop-shadow-[0_4px_10px_rgba(0,0,0,0.9)]"
          }`}
        />
      </div>
    </button>
  );
}
