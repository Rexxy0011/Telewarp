"use client";

import { useState } from "react";
import { parseYouTubeInput, type ParsedYouTubeInput } from "@/lib/playlistParser";

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
  activeCustomPlaylist: string | null;
  onLoadCustomSource: (parsed: NonNullable<ParsedYouTubeInput>) => void;
  onClearCustomSource: () => void;
}

const SHORTCUTS = [
  { key: "Space", desc: "Power TV On / Off" },
  { key: "↑ / ↓  or  ← / →", desc: "Channel Up / Down" },
  { key: "+ / -", desc: "Volume Up / Down" },
  { key: "0 – 9", desc: "Jump to Year in Current Era" },
  { key: "N", desc: "Cycle Analog Static Snow (0x–4x)" },
  { key: "G", desc: "Toggle Ambient Bias Glow" },
  { key: "P", desc: "Toggle Live Broadcast vs Tape Mode" },
  { key: "S", desc: "Toggle Shuffle Channels" },
  { key: "M", desc: "Mute / Unmute Audio" },
  { key: "I", desc: "Immersive Mode (Hide Controls)" },
  { key: "F", desc: "Fullscreen Television" },
  { key: "L", desc: "Toggle Warm White Wall / Dark Room" },
  { key: "H", desc: "Open / Close TV Menu" },
];

export function GuideModal({
  open,
  onClose,
  activeCustomPlaylist,
  onLoadCustomSource,
  onClearCustomSource,
}: GuideModalProps) {
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseYouTubeInput(input);
    if (!parsed) {
      setError("Enter a valid AUX feed URL or channel code.");
      return;
    }
    setError(null);
    onLoadCustomSource(parsed);
    setInput("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Television Menu and AUX Input"
    >
      <div
        className="relative max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-emerald-400/35 bg-[#030906]/95 p-6 font-tech text-zinc-100 shadow-[0_0_45px_rgba(67,255,42,0.16)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-lg opacity-25"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 2px, rgba(0,0,0,0.65) 3px)",
          }}
        />

        <div className="relative z-10">
          <div className="mb-5 flex items-start justify-between gap-4 border-b border-emerald-500/25 pb-3">
            <div>
              <h2 className="font-vfd text-3xl leading-none tracking-wider text-[#43ff2a]">
                TV MENU &amp; AUX INPUT
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Broadcast controls, remote shortcuts, and custom AUX tape feed.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded border border-emerald-400/40 px-2.5 py-1 text-xs text-[#43ff2a] transition hover:bg-emerald-400/15"
            >
              ESC ✕
            </button>
          </div>

          {/* Custom AUX Feed Loader (Zero third-party branding) */}
          <section className="mb-6 rounded border border-emerald-500/25 bg-black/55 p-4">
            <h3 className="mb-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#43ff2a]">
              AUX / Custom Tape Feed
            </h3>
            <p className="mb-3 text-xs text-zinc-400">
              Load a custom broadcast playlist or reel link directly onto the active television.
            </p>
            <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Paste feed or playlist link..."
                className="flex-1 rounded border border-zinc-700 bg-black px-3 py-2 text-xs text-white placeholder-zinc-600 outline-none focus:border-[#43ff2a]"
              />
              <button
                type="submit"
                className="cursor-pointer rounded bg-[#43ff2a] px-4 py-2 text-xs font-bold tracking-wider text-black transition hover:bg-emerald-300"
              >
                TUNE AUX
              </button>
            </form>
            {error && <p className="mt-2 text-xs text-rose-400">{error}</p>}
            {activeCustomPlaylist && (
              <div className="mt-3 flex items-center justify-between rounded bg-emerald-950/35 px-3 py-2 text-xs">
                <span className="text-emerald-300">
                  AUX Feed Active
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClearCustomSource();
                    onClose();
                  }}
                  className="cursor-pointer text-amber-300 underline hover:text-amber-200"
                >
                  Return to Broadcast TV
                </button>
              </div>
            )}
          </section>

          {/* Keyboard Controls */}
          <section>
            <h3 className="mb-2.5 text-xs font-bold uppercase tracking-[0.2em] text-zinc-300">
              Remote &amp; Keyboard Controls
            </h3>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {SHORTCUTS.map((s) => (
                <div
                  key={s.key}
                  className="flex items-center justify-between rounded bg-white/[0.03] px-2.5 py-1.5 text-xs"
                >
                  <span className="text-zinc-300">{s.desc}</span>
                  <kbd className="ml-2 shrink-0 rounded border border-emerald-500/35 bg-black px-1.5 py-0.5 text-[11px] text-[#43ff2a]">
                    {s.key}
                  </kbd>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
