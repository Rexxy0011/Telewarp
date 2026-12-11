"use client";

import type { EraId } from "@/lib/types";
import { PointingHand } from "./PointingHand";

interface RemoteControlProps {
  era: EraId;
  poweredOn: boolean;
  muted: boolean;
  playlistMode: boolean;
  shuffleMode: boolean;
  noiseLevel: number;
  glowEnabled: boolean;
  onPower: () => void;
  onChannelUp: () => void;
  onChannelDown: () => void;
  onVolumeUp: () => void;
  onVolumeDown: () => void;
  onMute: () => void;
  onTogglePlaylistMode: () => void;
  onToggleShuffle: () => void;
  onCycleNoise: () => void;
  onToggleGlow: () => void;
  onOpenGuide: () => void;
  onShare: () => void;
  onToggleFullscreen: () => void;
  onHoverHint?: (hint: string | null) => void;
  statusHint: string;
}

const REMOTE_STYLE: Record<
  EraId,
  {
    shell: string;
    paddle: string;
    key: string;
    keyText: string;
    legend: string;
    model: string;
  }
> = {
  "90s": {
    shell:
      "plastic-grain rounded-[20px] border border-[#5e616a] bg-[#2f3138] shadow-[inset_0_2px_1px_rgba(255,255,255,0.22),inset_0_-6px_14px_rgba(0,0,0,0.65),0_18px_38px_rgba(0,0,0,0.92)]",
    paddle:
      "border-[#1c1d22] bg-gradient-to-b from-[#494c54] via-[#3a3d44] to-[#2b2d33] text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_3px_0_#17181c]",
    key: "border-[#1c1d22] bg-gradient-to-b from-[#464952] to-[#31333a] hover:from-[#545863] hover:to-[#3e4149] text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_2px_0_#16171b]",
    keyText: "font-tech text-[9px] tracking-wider",
    legend: "text-zinc-300/85",
    model: "RM-Y136",
  },
  "2000s": {
    shell:
      "brushed-metal rounded-[24px] border border-[#94a3b8]/60 bg-[#3a4250] shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),inset_0_-6px_14px_rgba(15,23,42,0.65),0_18px_38px_rgba(0,0,0,0.92)]",
    paddle:
      "border-[#1e293b] bg-gradient-to-b from-[#334155] to-[#1e293b] text-cyan-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_3px_0_#0f172a]",
    key: "border-[#1e293b] bg-gradient-to-b from-[#334155] to-[#1e293b] hover:from-[#475569] hover:to-[#283548] text-cyan-50 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_2px_0_#090e1a]",
    keyText: "font-tech text-[9px] tracking-wider",
    legend: "text-cyan-200/85",
    model: "WEGA RM-Y910",
  },
  "2010s": {
    shell:
      "rounded-[16px] border border-zinc-700/90 bg-gradient-to-b from-[#25272d] via-[#15161a] to-[#0a0b0e] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_20px_42px_rgba(0,0,0,0.92)]",
    paddle:
      "border-zinc-700 bg-gradient-to-b from-[#2d3038] to-[#1b1d22] text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_3px_0_#090a0c]",
    key: "border-zinc-700/80 bg-[#23252b] hover:bg-[#30333b] text-zinc-200 shadow-[0_2px_0_#090a0c]",
    keyText: "font-tech text-[9px] tracking-wider",
    legend: "text-zinc-400",
    model: "BRAVIA RM-YD",
  },
  "2020s": {
    shell:
      "rounded-[24px] border border-white/15 bg-gradient-to-b from-[#1a1b20] via-[#111216] to-[#08090c] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_22px_46px_rgba(0,0,0,0.95)]",
    paddle:
      "border-white/12 bg-white/[0.08] text-white backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]",
    key: "border-white/10 bg-white/[0.06] hover:bg-white/[0.13] text-zinc-100",
    keyText: "font-display text-[9px] font-medium tracking-wider",
    legend: "text-zinc-400",
    model: "SAMSUNG SOLARCELL",
  },
};

export function RemoteControl({
  era,
  poweredOn,
  muted,
  playlistMode,
  shuffleMode,
  noiseLevel,
  glowEnabled,
  onPower,
  onChannelUp,
  onChannelDown,
  onVolumeUp,
  onVolumeDown,
  onMute,
  onTogglePlaylistMode,
  onToggleShuffle,
  onCycleNoise,
  onToggleGlow,
  onOpenGuide,
  onShare,
  onToggleFullscreen,
  onHoverHint,
  statusHint,
}: RemoteControlProps) {
  const s = REMOTE_STYLE[era];
  const hintProps = (text: string) => ({
    onMouseEnter: () => onHoverHint?.(text),
    onMouseLeave: () => onHoverHint?.(null),
  });

  return (
    <div
      className={`relative w-full p-3 transition-all duration-500 select-none ${s.shell}`}
    >
      {/* Top IR Emitter Notch + Model Stamp */}
      <div className="mb-2.5 flex items-center justify-between px-1">
        <span className={`font-tech text-[9px] tracking-[0.18em] uppercase ${s.legend}`}>
          {s.model}
        </span>
        <span
          aria-hidden="true"
          className="h-1.5 w-6 rounded-full bg-black/75 shadow-inner"
        />
        <span
          className={`h-2 w-2 rounded-full transition-all duration-300 ${
            poweredOn
              ? "bg-[#43ff2a] shadow-[0_0_8px_#43ff2a]"
              : "bg-red-500/75"
          }`}
        />
      </div>

      {/* Top Row: Power (Left) & Mute (Right) */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="relative flex-1">
          <button
            type="button"
            onClick={onPower}
            {...hintProps(poweredOn ? "POWER TV OFF [SPACE]" : "POWER TV ON [SPACE]")}
            className={`flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border py-1.5 transition active:translate-y-[1px] ${
              poweredOn
                ? "border-emerald-700 bg-gradient-to-b from-[#1a4728] to-[#0f2c18] text-[#43ff2a] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_0_#07170c]"
                : "border-red-900 bg-gradient-to-b from-[#991b1b] to-[#6b1111] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_0_#380909]"
            }`}
            title="Power On / Off (Space)"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5 fill-none stroke-current"
              strokeWidth={2.5}
              strokeLinecap="round"
            >
              <path d="M12 2v10" />
              <path d="M18.4 6.6a9 9 0 1 1-12.77.04" />
            </svg>
            <span className="font-tech text-[10px] tracking-[0.18em]">POWER</span>
          </button>

          {/* For modern flat/QLED TVs (2010s & 2020s) without physical front buttons, point at the remote POWER button */}
          {!poweredOn && (era === "2010s" || era === "2020s") && (
            <PointingHand className="absolute top-full left-1/2 z-40 mt-0.5 -translate-x-1/2" />
          )}
        </div>

        <button
          type="button"
          onClick={onMute}
          {...hintProps(muted ? "UNMUTE AUDIO [M]" : "MUTE AUDIO [M]")}
          className={`cursor-pointer rounded-full border px-3 py-1.5 transition active:translate-y-[1px] ${s.key} ${
            muted ? "text-amber-300" : ""
          } ${s.keyText}`}
          title="Mute Audio (M)"
        >
          {muted ? "MUTED" : "MUTE"}
        </button>
      </div>

      {/* Center Ergonomic Rocker Bay: VOL Paddle | Center Modes | CH Paddle */}
      <div className="mb-3 grid grid-cols-[1fr_0.9fr_1fr] items-stretch gap-2">
        {/* VOL Vertical Rocker */}
        <div className={`flex flex-col overflow-hidden rounded-2xl border ${s.paddle}`}>
          <button
            type="button"
            onClick={onVolumeUp}
            {...hintProps("VOLUME UP [+]")}
            className="flex flex-1 cursor-pointer flex-col items-center justify-center py-2.5 text-xs font-bold transition hover:bg-white/10 active:bg-black/25"
            title="Volume Up (+)"
          >
            <span>+</span>
          </button>
          <div className="border-y border-black/35 bg-black/20 py-0.5 text-center font-tech text-[8px] tracking-[0.2em] opacity-75">
            VOL
          </div>
          <button
            type="button"
            onClick={onVolumeDown}
            {...hintProps("VOLUME DOWN [-]")}
            className="flex flex-1 cursor-pointer flex-col items-center justify-center py-2.5 text-xs font-bold transition hover:bg-white/10 active:bg-black/25"
            title="Volume Down (-)"
          >
            <span>−</span>
          </button>
        </div>

        {/* Center Compact Mode Stack */}
        <div className="flex flex-col justify-between gap-1.5">
          <button
            type="button"
            onClick={onTogglePlaylistMode}
            {...hintProps(playlistMode ? "SWITCH TO LIVE SYNC [P]" : "SWITCH TO TAPE MODE [P]")}
            className={`flex-1 cursor-pointer rounded-lg border py-1 transition active:translate-y-[1px] ${s.key} ${s.keyText} ${
              playlistMode ? "text-emerald-300" : ""
            }`}
            title="Live Broadcast vs Tape Mode (P)"
          >
            {playlistMode ? "TAPE" : "LIVE"}
          </button>
          <button
            type="button"
            onClick={onToggleShuffle}
            {...hintProps(shuffleMode ? "SHUFFLE CATEGORIES ON [S]" : "ENABLE SHUFFLE [S]")}
            className={`flex-1 cursor-pointer rounded-lg border py-1 transition active:translate-y-[1px] ${s.key} ${s.keyText} ${
              shuffleMode ? "text-emerald-300" : ""
            }`}
            title="Shuffle Channels (S)"
          >
            {shuffleMode ? "SHUF ON" : "SHUF"}
          </button>
          <button
            type="button"
            onClick={onCycleNoise}
            {...hintProps(`CYCLE ANALOG SNOW (${noiseLevel}x) [N]`)}
            className={`flex-1 cursor-pointer rounded-lg border py-1 transition active:translate-y-[1px] ${s.key} ${s.keyText}`}
            title="Cycle Analog Snow (N)"
          >
            SNOW {noiseLevel}x
          </button>
        </div>

        {/* CH Vertical Rocker */}
        <div className={`flex flex-col overflow-hidden rounded-2xl border ${s.paddle}`}>
          <button
            type="button"
            onClick={onChannelUp}
            {...hintProps("NEXT CHANNEL [↑]")}
            className="flex flex-1 cursor-pointer flex-col items-center justify-center py-2.5 text-[11px] font-bold transition hover:bg-white/10 active:bg-black/25"
            title="Channel Up (↑ / →)"
          >
            <span>▲</span>
          </button>
          <div className="border-y border-black/35 bg-black/20 py-0.5 text-center font-tech text-[8px] tracking-[0.2em] opacity-75">
            CH
          </div>
          <button
            type="button"
            onClick={onChannelDown}
            {...hintProps("PREVIOUS CHANNEL [↓]")}
            className="flex flex-1 cursor-pointer flex-col items-center justify-center py-2.5 text-[11px] font-bold transition hover:bg-white/10 active:bg-black/25"
            title="Channel Down (↓ / ←)"
          >
            <span>▼</span>
          </button>
        </div>
      </div>

      {/* Bottom Tactile Utility Row */}
      <div className="mb-2 grid grid-cols-4 gap-1.5">
        <button
          type="button"
          onClick={onOpenGuide}
          {...hintProps("TV MENU & AUX INPUT [H]")}
          className={`cursor-pointer rounded-md border py-1.5 transition active:translate-y-[1px] ${s.key} ${s.keyText}`}
          title="TV Menu & AUX Input (H)"
        >
          MENU
        </button>
        <button
          type="button"
          onClick={onToggleGlow}
          {...hintProps(glowEnabled ? "TURN AMBIENT GLOW OFF [G]" : "TURN AMBIENT GLOW ON [G]")}
          className={`cursor-pointer rounded-md border py-1.5 transition active:translate-y-[1px] ${s.key} ${s.keyText} ${
            glowEnabled ? "" : "opacity-55"
          }`}
          title="Toggle Ambient Bias Glow (G)"
        >
          GLOW
        </button>
        <button
          type="button"
          onClick={onShare}
          {...hintProps("COPY CHANNEL LINK")}
          className={`cursor-pointer rounded-md border py-1.5 transition active:translate-y-[1px] ${s.key} ${s.keyText}`}
          title="Copy Share Link"
        >
          SHARE
        </button>
        <button
          type="button"
          onClick={onToggleFullscreen}
          {...hintProps("FULLSCREEN TV [F]")}
          className={`cursor-pointer rounded-md border py-1.5 transition active:translate-y-[1px] ${s.key} ${s.keyText}`}
          title="Fullscreen TV (F)"
        >
          FULL
        </button>
      </div>

      {/* Recessed Mini VFD Status Strip */}
      <div className="vfd-recess min-h-[22px] truncate rounded px-2 py-0.5 text-center font-vfd text-base leading-tight tracking-wider text-[#43ff2a] drop-shadow-[0_0_5px_rgba(67,255,42,0.5)]">
        {statusHint}
      </div>
    </div>
  );
}
