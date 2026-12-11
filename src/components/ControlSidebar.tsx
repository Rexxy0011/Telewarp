"use client";

import { CATEGORIES, ERA_ORDER } from "@/lib/eras";
import type { CategoryId, EraId } from "@/lib/types";
import { EraTvTile } from "./EraTvTile";
import { RemoteControl } from "./RemoteControl";

interface ControlSidebarProps {
  era: EraId;
  warmRoom: boolean;
  allErasMode: boolean;
  onSelectEra: (era: EraId) => void;
  onToggleAllEras: () => void;
  onToggleRoomLight: () => void;
  selectedCategories: Set<CategoryId>;
  categoryCounts: Record<CategoryId, number>;
  totalChannels: number;
  onToggleCategory: (cat: CategoryId) => void;
  onSelectAllCategories: () => void;
  onClearAllCategories: () => void;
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
  onToggleImmersive: () => void;
  onShare: () => void;
  onToggleFullscreen: () => void;
  onHoverHint?: (hint: string | null) => void;
  statusHint: string;
}

export function ControlSidebar({
  era,
  warmRoom,
  allErasMode,
  onSelectEra,
  onToggleAllEras,
  onToggleRoomLight,
  selectedCategories,
  categoryCounts,
  totalChannels,
  onToggleCategory,
  onSelectAllCategories,
  onClearAllCategories,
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
  onToggleImmersive,
  onShare,
  onToggleFullscreen,
  onHoverHint,
  statusHint,
}: ControlSidebarProps) {
  return (
    <aside className="relative z-30 flex w-full max-w-[680px] shrink-0 flex-col gap-3.5 sm:gap-4 lg:w-[342px] lg:max-w-none">
      {/* 1. Floating 12-Category Broadcast Checklist (bottom on mobile, top on desktop) */}
      <section className="order-3 px-0.5 lg:order-1 lg:px-1">
        <div
          className={`mb-1.5 flex items-baseline justify-between border-b pb-1 ${
            warmRoom ? "border-stone-300/90" : "border-emerald-500/20"
          }`}
        >
          <span
            className={`font-tech text-[11px] tracking-[0.16em] uppercase ${
              warmRoom ? "text-stone-600" : "text-zinc-400"
            }`}
          >
            Channels ({totalChannels})
          </span>
          <div className="flex items-center gap-2 font-tech text-[11px]">
            <button
              type="button"
              onClick={onSelectAllCategories}
              className={`cursor-pointer hover:underline ${
                warmRoom ? "font-semibold text-emerald-700" : "text-[#43ff2a]"
              }`}
            >
              Select All
            </button>
            <span className={warmRoom ? "text-stone-400" : "text-zinc-700"}>|</span>
            <button
              type="button"
              onClick={onClearAllCategories}
              className={`cursor-pointer hover:underline ${
                warmRoom
                  ? "text-stone-500 hover:text-stone-900"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              None
            </button>
          </div>
        </div>

        <ul className="grid grid-cols-2 gap-x-1.5 gap-y-0.5 sm:grid-cols-3 sm:gap-x-3 lg:grid-cols-2 lg:gap-x-2">
          {CATEGORIES.map((cat) => {
            const checked = selectedCategories.has(cat.id);
            const count = categoryCounts[cat.id] ?? 0;
            const disabled = count === 0;
            return (
              <li key={cat.id}>
                <label
                  className={`flex cursor-pointer items-center justify-between rounded px-1 py-0.5 transition ${
                    warmRoom ? "hover:bg-stone-900/[0.05]" : "hover:bg-white/[0.04]"
                  } ${disabled ? "opacity-45" : ""}`}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleCategory(cat.id)}
                      className="sr-only"
                    />
                    <span
                      className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[2px] border font-tech text-[10px] leading-none transition ${
                        checked
                          ? warmRoom
                            ? "border-emerald-700 bg-emerald-700 text-white"
                            : "border-[#43ff2a] bg-[#43ff2a]/20 text-[#43ff2a] shadow-[0_0_6px_rgba(67,255,42,0.35)]"
                          : warmRoom
                            ? "border-stone-400 bg-white/70 text-transparent"
                            : "border-zinc-600 bg-black text-transparent"
                      }`}
                    >
                      ✓
                    </span>
                    <span
                      className={`truncate font-vfd text-[17px] leading-none tracking-wide sm:text-[18px] lg:text-[19px] ${
                        checked
                          ? warmRoom
                            ? "text-stone-900"
                            : "text-[#43ff2a] drop-shadow-[0_0_5px_rgba(67,255,42,0.3)]"
                          : warmRoom
                            ? "text-stone-400"
                            : "text-zinc-500"
                      }`}
                    >
                      {cat.label}
                    </span>
                  </span>
                  <span
                    className={`ml-1 shrink-0 font-tech text-[10px] ${
                      warmRoom ? "text-stone-500" : "text-zinc-500"
                    }`}
                  >
                    ({count})
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 2. Sculpted Era-Matched Hardware Remote (2nd on mobile, middle on desktop) */}
      <div className="order-2 mx-auto w-full max-w-[300px] sm:max-w-[330px] lg:order-2 lg:max-w-none">
        <RemoteControl
          era={era}
          poweredOn={poweredOn}
          muted={muted}
          playlistMode={playlistMode}
          shuffleMode={shuffleMode}
          noiseLevel={noiseLevel}
          glowEnabled={glowEnabled}
          onPower={onPower}
          onChannelUp={onChannelUp}
          onChannelDown={onChannelDown}
          onVolumeUp={onVolumeUp}
          onVolumeDown={onVolumeDown}
          onMute={onMute}
          onTogglePlaylistMode={onTogglePlaylistMode}
          onToggleShuffle={onToggleShuffle}
          onCycleNoise={onCycleNoise}
          onToggleGlow={onToggleGlow}
          onOpenGuide={onOpenGuide}
          onShare={onShare}
          onToggleFullscreen={onToggleFullscreen}
          onHoverHint={onHoverHint}
          statusHint={statusHint}
        />
      </div>

      {/* 3. Real Photo Era TV Switcher (compact 4-across row on mobile/tablet, 2x2 grid on desktop) */}
      <section className="order-1 px-0.5 lg:order-3 lg:px-1">
        <div className="mb-1.5 flex items-center justify-between">
          <span
            className={`font-tech text-[10px] tracking-[0.18em] uppercase ${
              warmRoom ? "text-stone-500" : "text-zinc-500"
            }`}
          >
            Select TV Era
          </span>
          <button
            type="button"
            onClick={onToggleAllEras}
            className={`cursor-pointer font-tech text-[10px] tracking-wider uppercase transition ${
              allErasMode
                ? warmRoom
                  ? "font-bold text-amber-700"
                  : "text-amber-300 drop-shadow-[0_0_6px_rgba(251,191,36,0.45)]"
                : warmRoom
                  ? "text-stone-500 hover:text-stone-900"
                  : "text-zinc-500 hover:text-zinc-200"
            }`}
            title="Surf channels across 1990s–2020s together"
          >
            {allErasMode ? "★ All Eras On" : "Surf All Eras"}
          </button>
        </div>

        <div
          className={`mx-auto grid max-w-[330px] grid-cols-4 gap-1.5 border-b pb-2 sm:max-w-[440px] sm:gap-2.5 lg:max-w-none lg:grid-cols-2 lg:gap-2.5 lg:pb-2.5 ${
            warmRoom ? "border-stone-300/90" : "border-zinc-800/80"
          }`}
        >
          {ERA_ORDER.map((eraId) => (
            <EraTvTile
              key={eraId}
              eraId={eraId}
              active={era === eraId}
              warmRoom={warmRoom}
              onClick={() => onSelectEra(eraId)}
            />
          ))}
        </div>

        {/* Quiet Studio Utility Links */}
        <div
          className={`mt-2 flex flex-wrap items-center justify-between gap-2 font-tech text-[11px] ${
            warmRoom ? "text-stone-500" : "text-zinc-500"
          }`}
        >
          <button
            type="button"
            onClick={onOpenGuide}
            className={`cursor-pointer transition ${
              warmRoom
                ? "text-stone-700 hover:text-emerald-700"
                : "text-zinc-400 hover:text-[#43ff2a]"
            }`}
          >
            AUX / Keys [H]
          </button>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onToggleRoomLight}
              className={`cursor-pointer transition ${
                warmRoom
                  ? "text-stone-600 hover:text-stone-900"
                  : "text-zinc-400 hover:text-white"
              }`}
              title="Toggle Warm White Wall vs Dark Room (L)"
            >
              {warmRoom ? "☾ Dark [L]" : "☀ Warm [L]"}
            </button>
            <button
              type="button"
              onClick={onToggleImmersive}
              className={`cursor-pointer transition ${
                warmRoom
                  ? "text-stone-500 hover:text-stone-900"
                  : "text-zinc-500 hover:text-zinc-200"
              }`}
            >
              Immersive [I]
            </button>
          </div>
        </div>
      </section>
    </aside>
  );
}
