"use client";

import { useEffect, useState } from "react";
import { CATEGORY_MAP, ERAS } from "@/lib/eras";
import type { ChannelClip, EraId } from "@/lib/types";
import { NinetiesPlaidBadge } from "./EraTvTile";
import { PointingHand } from "./PointingHand";
import { StaticCanvas } from "./StaticCanvas";

interface HardwareHotspotProps {
  label: string;
  shortcut?: string;
  onClick: () => void;
  onHover?: (hint: string | null) => void;
  style: React.CSSProperties;
  accentClass?: string;
  children?: React.ReactNode;
}

/** Interactive physical bezel button with instant retro hover tooltip */
function HardwareHotspot({
  label,
  shortcut,
  onClick,
  onHover,
  style,
  accentClass = "hover:bg-white/25 hover:ring-1 hover:ring-white/75",
  children,
}: HardwareHotspotProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => onHover?.(shortcut ? `${label} [${shortcut}]` : label)}
      onMouseLeave={() => onHover?.(null)}
      onFocus={() => onHover?.(shortcut ? `${label} [${shortcut}]` : label)}
      onBlur={() => onHover?.(null)}
      aria-label={label}
      className={`group/btn absolute z-40 flex cursor-pointer items-center justify-center rounded-[3px] transition active:bg-black/35 ${accentClass}`}
      style={style}
    >
      {children}
      {/* Instant floating tooltip above the physical button */}
      <span
        role="tooltip"
        className="pointer-events-none absolute -top-9 left-1/2 z-50 flex -translate-x-1/2 translate-y-1 items-center gap-1.5 rounded border border-emerald-400/40 bg-[#090c0a]/95 px-2.5 py-1 font-tech text-[10px] tracking-wider whitespace-nowrap text-[#43ff2a] opacity-0 shadow-[0_6px_18px_rgba(0,0,0,0.65)] transition-all duration-150 group-hover/btn:translate-y-0 group-hover/btn:opacity-100 group-focus-visible/btn:translate-y-0 group-focus-visible/btn:opacity-100"
      >
        <span>{label}</span>
        {shortcut && (
          <span className="rounded bg-white/10 px-1 py-0.5 text-[9px] text-zinc-300">
            {shortcut}
          </span>
        )}
        <span
          aria-hidden="true"
          className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-r border-b border-emerald-400/40 bg-[#090c0a]"
        />
      </span>
    </button>
  );
}

interface TvHardwareFrameProps {
  era: EraId;
  poweredOn: boolean;
  powerPhase: "off" | "turning-on" | "on" | "turning-off";
  isTuning: boolean;
  noSignal: boolean;
  noiseLevel: number;
  glowEnabled: boolean;
  volume: number;
  muted: boolean;
  showVolumeOsd: boolean;
  showChannelOsd: boolean;
  toastMessage: string | null;
  currentClip: ChannelClip | null;
  liveTitle: string;
  customPlaylistId: string | null;
  availableYears: Set<number>;
  activeYear: number | null;
  allErasMode: boolean;
  immersiveMode: boolean;
  warmRoom: boolean;
  playerContainerRef: React.RefObject<HTMLDivElement | null>;
  tvWrapperRef: React.RefObject<HTMLDivElement | null>;
  onPower: () => void;
  onChannelUp: () => void;
  onChannelDown: () => void;
  onVolumeUp: () => void;
  onVolumeDown: () => void;
  onOpenGuide: () => void;
  onSelectYear: (year: number) => void;
  onToggleFullscreen: () => void;
  onHoverHint?: (hint: string | null) => void;
}

export function TvHardwareFrame({
  era,
  poweredOn,
  powerPhase,
  isTuning,
  noSignal,
  noiseLevel,
  glowEnabled,
  volume,
  muted,
  showVolumeOsd,
  showChannelOsd,
  toastMessage,
  currentClip,
  liveTitle,
  customPlaylistId,
  availableYears,
  activeYear,
  allErasMode,
  immersiveMode,
  warmRoom,
  playerContainerRef,
  tvWrapperRef,
  onPower,
  onChannelUp,
  onChannelDown,
  onVolumeUp,
  onVolumeDown,
  onOpenGuide,
  onSelectYear,
  onToggleFullscreen,
  onHoverHint,
}: TvHardwareFrameProps) {
  const cfg = ERAS[era];
  const [glowIndex, setGlowIndex] = useState(0);

  useEffect(() => {
    if (!poweredOn || !glowEnabled) return;
    const id = window.setInterval(() => {
      setGlowIndex((prev) => (prev + 1) % cfg.glowPalette.length);
    }, 800);
    return () => window.clearInterval(id);
  }, [poweredOn, glowEnabled, cfg.glowPalette.length]);

  const activeGlowColor =
    !poweredOn || !glowEnabled
      ? "transparent"
      : isTuning || noSignal
        ? "rgba(215, 232, 255, 0.28)"
        : cfg.glowPalette[glowIndex % cfg.glowPalette.length];

  // 2020s Samsung QLED cuts cleanly through pure black instead of analog RF snow (unless user turns SNOW up)
  const staticOpacity = !poweredOn
    ? 0
    : noSignal
      ? era === "2020s" && noiseLevel === 0
        ? 0
        : 1
      : isTuning
        ? era === "2020s" && noiseLevel === 0
          ? 0
          : 1
        : Math.min(0.24, noiseLevel * 0.045);

  const showScanlines = cfg.hasScanlines || noiseLevel >= 2;
  const catMeta = currentClip ? CATEGORY_MAP[currentClip.category] : null;

  const lcdText = !poweredOn
    ? `TELEWARP ${cfg.label} | ${cfg.badgeTitle} STANDBY`
    : noSignal
      ? "NO SIGNAL | SELECT A BROADCAST CATEGORY TO TUNE IN"
      : customPlaylistId
        ? liveTitle || "AUX FEED ACTIVE"
        : liveTitle || currentClip?.title || "TUNING SIGNAL...";

  const volBars = Math.round(volume / 10);

  return (
    <div
      ref={tvWrapperRef}
      className={`relative mx-auto flex w-full flex-col items-center transition-all duration-500 ${
        immersiveMode ? "max-w-[1060px]" : "max-w-[790px]"
      }`}
    >
      {/* Photorealistic Era Television Assembly */}
      <div
        className="relative w-full select-none"
        style={{
          aspectRatio: `${cfg.frameWidth} / ${cfg.frameHeight}`,
        }}
      >
        {/* Dynamic Rear Wall-Wash Glow behind the real TV silhouette */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -z-10 rounded-[48px] transition-all duration-700 ${
            era === "2020s" ? "-inset-8 blur-[54px]" : "-inset-4 blur-3xl"
          }`}
          style={{
            background: activeGlowColor,
            opacity: poweredOn && glowEnabled ? (warmRoom ? 0.55 : 1) : 0,
          }}
        />

        {/* LAYER 1: Screen Aperture precisely aligned to this TV's transparent cutout */}
        <div
          className="absolute z-10 overflow-hidden bg-[#040507] [clip-path:inset(0)]"
          style={{
            left: `${cfg.screenRect.leftPct}%`,
            top: `${cfg.screenRect.topPct}%`,
            width: `${cfg.screenRect.widthPct}%`,
            height: `${cfg.screenRect.heightPct}%`,
          }}
        >
          {/* CRT Power Collapse / Warm-up Transform */}
          <div
            className={`relative h-full w-full overflow-hidden transition-transform duration-300 ease-out ${
              powerPhase === "turning-off"
                ? "scale-y-[0.012] scale-x-105 brightness-200"
                : powerPhase === "off"
                  ? "scale-y-0 opacity-0"
                  : powerPhase === "turning-on"
                    ? "scale-y-100 brightness-150"
                    : "scale-100 opacity-100"
            }`}
          >
            {/*
              Strong 146% overscan centered inside the screen clip mask so player title bars,
              pause/play glyphs, bottom toolbars, and corner watermarks are 100% outside the TV bezel.
              CRITICAL: Snap to hidden with duration-0 (never fade out!) so old era frames can NEVER bleed
              into the next TV while tuning. Only fade IN once the verified new video is playing.
            */}
            <div
              className={`pointer-events-none absolute top-1/2 left-1/2 h-[146%] w-[146%] -translate-x-1/2 -translate-y-1/2 ${
                poweredOn && !noSignal && !isTuning
                  ? "visible opacity-100 transition-opacity duration-300"
                  : "invisible opacity-0 transition-none"
              }`}
            >
              <div ref={playerContainerRef} className="h-full w-full" />
            </div>

            {/* Instant Opaque Blackout Curtain while tuning/off (guarantees zero frame bleed on 2020s QLED) */}
            {(!poweredOn || noSignal || isTuning) && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[5] bg-[#040507]"
              />
            )}

            {/* Procedural Analog Snow / Static Veil (covers buffering, tuning, or paused states) */}
            <div className="pointer-events-none absolute inset-0 z-[6]">
              <StaticCanvas
                opacity={staticOpacity}
                tuning={isTuning || noSignal}
              />
            </div>

            {/* RGB Phosphor Aperture Grille & Scanlines */}
            {showScanlines && poweredOn && (
              <div
                aria-hidden="true"
                className="crt-phosphor-grille pointer-events-none absolute inset-0 z-10 opacity-65"
              />
            )}

            {/* Curved CRT Glass Glare & Edge Vignette */}
            {cfg.hasCrtCurve && (
              <div
                aria-hidden="true"
                className="crt-glass-glare pointer-events-none absolute inset-0 z-10"
              />
            )}
          </div>

          {/* Powered-Off Realistic Dark Glass Screen (zero overlay buttons or text; click glass or POWER to turn on) */}
          {!poweredOn && (
            <button
              type="button"
              onClick={onPower}
              aria-label={`Power on ${cfg.badgeTitle}`}
              title="Click screen or press POWER / Space"
              className="absolute inset-0 z-20 cursor-pointer"
              style={{
                background:
                  "radial-gradient(ellipse at 25% 18%, rgba(255,255,255,0.085) 0%, rgba(14,18,24,0.72) 40%, rgba(3,4,6,0.97) 100%)",
              }}
            />
          )}

          {/* Full Click-Shield Glass when Powered On (blocks stray clicks/hover overlays) */}
          {poweredOn && (
            <div
              onDoubleClick={onToggleFullscreen}
              title="Double-click for Fullscreen (F)"
              className="absolute inset-0 z-20 cursor-default"
            />
          )}

          {/* NO SIGNAL OSD Banner */}
          {poweredOn && noSignal && (
            <div className="pointer-events-none absolute inset-0 z-25 flex items-center justify-center">
              <div className="border-2 border-[#43ff2a] bg-black/85 px-6 py-3 text-center font-vfd shadow-[0_0_24px_rgba(67,255,42,0.3)]">
                <div className="text-3xl tracking-[0.25em] text-[#43ff2a]">
                  NO SIGNAL
                </div>
                <div className="font-tech text-xs text-zinc-300">
                  Select a category on the right
                </div>
              </div>
            </div>
          )}

          {/* Top-Right Channel OSD */}
          {poweredOn && !noSignal && showChannelOsd && (
            <div
              className={`pointer-events-none absolute top-[5%] right-[4%] z-25 px-2 py-0.5 text-right transition-opacity duration-300 sm:px-3 sm:py-1 ${
                era === "2020s"
                  ? "rounded-full border border-white/15 backdrop-blur-md"
                  : "rounded-sm"
              } ${cfg.osdTheme.fontClass}`}
              style={{
                color: cfg.osdTheme.color,
                textShadow: cfg.osdTheme.glow,
                backgroundColor: cfg.osdTheme.bg,
              }}
            >
              <div
                className={
                  era === "90s" || era === "2000s"
                    ? "text-base leading-none tracking-wider sm:text-2xl"
                    : "text-xs font-semibold tracking-wider sm:text-sm"
                }
              >
                {customPlaylistId
                  ? "AUX INPUT"
                  : `${catMeta?.shortLabel ?? "TV"}  CH ${currentClip?.channelNumber ?? "00"}`}
              </div>
              {!customPlaylistId && currentClip && (
                <div className="font-tech text-[9px] tracking-[0.16em] opacity-80 sm:text-[10px]">
                  {currentClip.year}
                  {allErasMode ? ` • ${currentClip.era.toUpperCase()}` : " LIVE"}
                </div>
              )}
            </div>
          )}

          {/* Top-Center Toast OSD */}
          {toastMessage && (
            <div
              className={`pointer-events-none absolute top-[5%] left-1/2 z-25 max-w-[88%] -translate-x-1/2 truncate rounded-sm px-2.5 py-0.5 ${
                era === "90s" || era === "2000s"
                  ? "font-vfd text-base tracking-wider sm:text-xl"
                  : "font-tech text-[10px] tracking-wider sm:text-xs"
              }`}
              style={{
                color: cfg.osdTheme.color,
                textShadow: cfg.osdTheme.glow,
                backgroundColor: cfg.osdTheme.bg,
              }}
            >
              {toastMessage}
            </div>
          )}

          {/* Bottom-Left Volume Bar OSD */}
          {poweredOn && showVolumeOsd && (
            <div
              className={`pointer-events-none absolute bottom-[6%] left-[5%] z-25 rounded-sm px-3 py-1.5 ${cfg.osdTheme.fontClass}`}
              style={{
                color: cfg.osdTheme.color,
                textShadow: cfg.osdTheme.glow,
                backgroundColor: cfg.osdTheme.bg,
              }}
            >
              <div className="mb-1 text-lg leading-none tracking-widest">
                {muted ? "MUTE" : `VOL ${volume}`}
              </div>
              <div className="flex gap-1">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <span
                    key={idx}
                    className="h-3 w-2"
                    style={{
                      backgroundColor:
                        !muted && idx < volBars
                          ? cfg.osdTheme.color
                          : "rgba(255,255,255,0.16)",
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* LAYER 2: Real Photorealistic TV Hardware Bezel with Transparent Cutout */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cfg.frameSrc}
          alt={`${cfg.label} ${cfg.badgeTitle}`}
          draggable={false}
          className={`pointer-events-none relative z-30 h-full w-full object-contain transition-all duration-500 ${
            warmRoom
              ? "drop-shadow-[0_22px_32px_rgba(28,22,14,0.28)]"
              : "drop-shadow-[0_28px_55px_rgba(0,0,0,0.95)]"
          }`}
        />

        {/* LAYER 3: Interactive Front-Panel Hardware Button Hotspots + Live Glowing Power LEDs */}
        {era === "90s" && (
          <>
            {/* Iconic Grunge Tartan-Plaid "MY 90s TV!" Sticker on lower-left CRT bezel */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute z-40 w-[14.5%] -rotate-2 drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)]"
              style={{ left: "11.5%", top: "77.2%" }}
            >
              <NinetiesPlaidBadge idPrefix="bezel90" />
            </div>

            {/* Photographed 90s Power Button */}
            <HardwareHotspot
              label={poweredOn ? "POWER OFF" : "POWER ON"}
              shortcut="SPACE"
              onClick={onPower}
              onHover={onHoverHint}
              accentClass="hover:bg-white/25 hover:ring-1 hover:ring-[#43ff2a]/90"
              style={{ left: "36.1%", top: "87.8%", width: "4.3%", height: "3.0%" }}
            />
            {/* Animated pointing hand aimed right at the 90s CRT power button while powered off */}
            {!poweredOn && (
              <PointingHand
                className="absolute z-50 -translate-x-1/2"
                style={{ left: "38.2%", top: "91.0%" }}
              />
            )}
            {/* Photographed 90s Volume Down */}
            <HardwareHotspot
              label="VOLUME −"
              shortcut="-"
              onClick={onVolumeDown}
              onHover={onHoverHint}
              style={{ left: "42.1%", top: "87.8%", width: "2.8%", height: "3.0%" }}
            />
            {/* Photographed 90s Volume Up */}
            <HardwareHotspot
              label="VOLUME +"
              shortcut="+"
              onClick={onVolumeUp}
              onHover={onHoverHint}
              style={{ left: "44.9%", top: "87.8%", width: "2.8%", height: "3.0%" }}
            />
            {/* Photographed 90s Channel Down */}
            <HardwareHotspot
              label="CHANNEL ▼"
              shortcut="↓"
              onClick={onChannelDown}
              onHover={onHoverHint}
              style={{ left: "48.6%", top: "87.8%", width: "2.7%", height: "3.0%" }}
            />
            {/* Photographed 90s Channel Up */}
            <HardwareHotspot
              label="CHANNEL ▲"
              shortcut="↑"
              onClick={onChannelUp}
              onHover={onHoverHint}
              style={{ left: "51.3%", top: "87.8%", width: "2.7%", height: "3.0%" }}
            />
            {/* Photographed 90s MENU Button */}
            <HardwareHotspot
              label="TV MENU / AUX"
              shortcut="H"
              onClick={onOpenGuide}
              onHover={onHoverHint}
              style={{ left: "54.9%", top: "87.8%", width: "3.0%", height: "3.0%" }}
            />
            {/* Live Glowing Power LED on 90s Bezel */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute z-40 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-300"
              style={{
                left: "61.1%",
                top: "89.3%",
                backgroundColor: poweredOn ? "#39ff14" : "#7f1d1d",
                boxShadow: poweredOn
                  ? "0 0 10px #39ff14, 0 0 4px #ffffff"
                  : "none",
              }}
            />
          </>
        )}

        {era === "2000s" && (
          <>
            {/* Live Blue Power LED on 2000s WEGA Bezel */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute z-40 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-300"
              style={{
                left: "11.4%",
                top: "79.8%",
                backgroundColor: poweredOn ? "#38e8ff" : "#334155",
                boxShadow: poweredOn
                  ? "0 0 12px #38e8ff, 0 0 4px #ffffff"
                  : "none",
              }}
            />
            {/* Photographed 2000s Left Chin Button -> Power */}
            <HardwareHotspot
              label={poweredOn ? "POWER OFF" : "POWER ON"}
              shortcut="SPACE"
              onClick={onPower}
              onHover={onHoverHint}
              accentClass="hover:bg-cyan-300/30 hover:ring-1 hover:ring-cyan-300/90"
              style={{ left: "15.6%", top: "78.6%", width: "3.1%", height: "2.4%" }}
            />
            {/* Animated pointing hand aimed right at the 2000s WEGA power button while powered off */}
            {!poweredOn && (
              <PointingHand
                className="absolute z-50 -translate-x-1/2"
                style={{ left: "17.1%", top: "81.2%" }}
              />
            )}
            {/* Photographed 2000s Right Chin Button -> Channel Up */}
            <HardwareHotspot
              label="NEXT CHANNEL"
              shortcut="↑"
              onClick={onChannelUp}
              onHover={onHoverHint}
              accentClass="hover:bg-cyan-300/30 hover:ring-1 hover:ring-cyan-300/90"
              style={{ left: "18.7%", top: "78.6%", width: "3.1%", height: "2.4%" }}
            />
            {/* Photographed 2000s Menu / IR Tab */}
            <HardwareHotspot
              label="TV MENU / AUX"
              shortcut="H"
              onClick={onOpenGuide}
              onHover={onHoverHint}
              accentClass="hover:bg-cyan-300/25 hover:ring-1 hover:ring-cyan-300/75"
              style={{ left: "22.8%", top: "78.6%", width: "2.7%", height: "2.4%" }}
            />
          </>
        )}

        {era === "2010s" && (
          <>
            {/* Live White Power LED + Capacitive Touch Power Hotspot on 2010s HDTV */}
            <HardwareHotspot
              label={poweredOn ? "TOUCH POWER OFF" : "TOUCH POWER ON"}
              shortcut="SPACE"
              onClick={onPower}
              onHover={onHoverHint}
              accentClass="rounded-full hover:bg-white/20"
              style={{ left: "63.8%", top: "82.4%", width: "4.0%", height: "3.8%" }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full transition-all duration-300"
                style={{
                  backgroundColor: poweredOn ? "#ffffff" : "#ef4444",
                  boxShadow: poweredOn
                    ? "0 0 10px #ffffff, 0 0 4px #60a5fa"
                    : "0 0 5px rgba(239,68,68,0.65)",
                }}
              />
            </HardwareHotspot>
          </>
        )}

        {era === "2020s" && (
          <button
            type="button"
            onClick={onPower}
            onMouseEnter={() =>
              onHoverHint?.(poweredOn ? "SAMSUNG QLED POWER OFF [SPACE]" : "SAMSUNG QLED POWER ON [SPACE]")
            }
            onMouseLeave={() => onHoverHint?.(null)}
            aria-label="Samsung QLED Power Touch Sensor"
            className="group/qled absolute right-[2.5%] bottom-[13.2%] z-40 flex cursor-pointer items-center gap-1.5 rounded-xs bg-black/80 px-2 py-0.5 font-display text-[8px] font-semibold tracking-[0.26em] text-zinc-200 uppercase transition hover:bg-black hover:text-white"
          >
            <span
              className="h-1.5 w-1.5 rounded-full transition-all duration-300"
              style={{
                backgroundColor: poweredOn ? "#60a5fa" : "#ef4444",
                boxShadow: poweredOn ? "0 0 8px #60a5fa" : "none",
              }}
            />
            SAMSUNG QLED
            <span
              role="tooltip"
              className="pointer-events-none absolute -top-9 right-0 z-50 flex translate-y-1 items-center gap-1.5 rounded border border-emerald-400/40 bg-[#090c0a]/95 px-2.5 py-1 font-tech text-[10px] tracking-wider whitespace-nowrap text-[#43ff2a] normal-case opacity-0 shadow-[0_6px_18px_rgba(0,0,0,0.65)] transition-all duration-150 group-hover/qled:translate-y-0 group-hover/qled:opacity-100"
            >
              <span>{poweredOn ? "POWER OFF" : "POWER ON"}</span>
              <span className="rounded bg-white/10 px-1 py-0.5 text-[9px] text-zinc-300">
                SPACE
              </span>
            </span>
          </button>
        )}
      </div>

      {/* Console Strip Beneath TV Stand: Year Selector + VFD Broadcast Title Bar */}
      {!immersiveMode && (
        <div className="relative mt-1.5 flex w-full flex-col items-center sm:mt-2 sm:w-[94%]">
          <div className="w-full rounded-lg border border-zinc-800/80 bg-gradient-to-b from-[#131418] to-[#08090c] px-2 py-1.5 shadow-[0_14px_32px_rgba(0,0,0,0.92)] sm:px-3 sm:py-2">
            <div className="mb-1 flex flex-wrap items-center justify-center gap-0.5 sm:mb-1.5 sm:gap-1.5">
              {cfg.years.map((yr) => {
                const hasContent = availableYears.has(yr);
                const isSelected = activeYear === yr && poweredOn && !customPlaylistId;
                return (
                  <button
                    key={yr}
                    type="button"
                    disabled={!hasContent}
                    onClick={() => onSelectYear(yr)}
                    className={`cursor-pointer rounded px-1.5 py-0.5 font-vfd text-base leading-none tracking-wider transition sm:px-2 sm:text-xl ${
                      isSelected
                        ? "bg-emerald-500/15 text-[#43ff2a] drop-shadow-[0_0_8px_rgba(67,255,42,0.85)]"
                        : hasContent
                          ? "text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
                          : "cursor-not-allowed text-zinc-700/80"
                    }`}
                    title={
                      hasContent
                        ? `Jump to ${yr} broadcast (key ${yr % 10})`
                        : `No matching clips in ${yr}`
                    }
                  >
                    {yr}
                  </button>
                );
              })}
            </div>

            <div className="vfd-recess flex items-center justify-between gap-2 rounded border border-emerald-500/15 px-2.5 py-1 sm:gap-3 sm:px-3">
              <span className="truncate font-vfd text-base leading-none tracking-wider text-[#43ff2a] drop-shadow-[0_0_6px_rgba(67,255,42,0.55)] sm:text-xl">
                {lcdText}
              </span>
              <span className="shrink-0 font-tech text-[9px] tracking-widest text-emerald-500/65 sm:text-[10px]">
                {poweredOn ? (customPlaylistId ? "AUX" : "ON AIR") : "STBY"}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
