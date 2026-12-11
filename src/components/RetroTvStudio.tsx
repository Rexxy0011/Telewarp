"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useEraCatalog } from "@/hooks/useEraCatalog";
import { useRetroAudio } from "@/hooks/useRetroAudio";
import { useYouTubePlayer } from "@/hooks/useYouTubePlayer";
import { CATEGORIES, ERAS, isValidEra } from "@/lib/eras";
import type { ParsedYouTubeInput } from "@/lib/playlistParser";
import type {
  BroadcastClockEntry,
  CategoryId,
  ChannelClip,
  EraId,
} from "@/lib/types";
import { ControlSidebar } from "./ControlSidebar";
import { GuideModal } from "./GuideModal";
import { TvHardwareFrame } from "./TvHardwareFrame";

const ALL_CATEGORY_IDS = CATEGORIES.map((c) => c.id);

function getEraFromPath(pathname: string | null): EraId {
  if (!pathname) return "90s";
  const segment = pathname.split("/").filter(Boolean)[0] ?? "";
  return isValidEra(segment) ? segment : "90s";
}

/** Fast deterministic PRNG (Mulberry32) so category-interleaved shuffles stay pure inside useMemo */
function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(items: T[], rand: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Category-balanced interleaved shuffle:
 * Groups clips by category, shuffles within each category, and deals them
 * round-robin in randomized category order so every channel click hits a
 * fresh category and show instead of clustering on one category/song.
 */
function interleavedShuffle(items: ChannelClip[], seed: number): ChannelClip[] {
  if (items.length <= 1) return items;
  const rand = mulberry32(seed || 1337);
  const buckets = new Map<CategoryId, ChannelClip[]>();
  for (const item of items) {
    const list = buckets.get(item.category);
    if (list) list.push(item);
    else buckets.set(item.category, [item]);
  }

  const queues = Array.from(buckets.values()).map((list) =>
    seededShuffle(list, rand)
  );
  const out: ChannelClip[] = [];

  while (queues.length > 0) {
    // Randomize category order every single round so surfing feels genuinely unpredictable
    const roundOrder = seededShuffle(
      queues.map((_, i) => i),
      rand
    );
    for (const qIdx of roundOrder) {
      const next = queues[qIdx].pop();
      if (next) out.push(next);
    }
    for (let i = queues.length - 1; i >= 0; i--) {
      if (queues[i].length === 0) queues.splice(i, 1);
    }
  }

  return out;
}

function randomSeed(): number {
  return Math.floor(Math.random() * 0x7fffffff) + 1;
}

export function RetroTvStudio() {
  const pathname = usePathname();
  const [era, setEra] = useState<EraId>(() => getEraFromPath(pathname));
  const eraConfig = ERAS[era];

  // TV Power & Visual States
  const [poweredOn, setPoweredOn] = useState(false);
  const [powerPhase, setPowerPhase] = useState<
    "off" | "turning-on" | "on" | "turning-off"
  >("off");
  const [isTuning, setIsTuning] = useState(false);
  const [volume, setVolume] = useState(70);
  const [muted, setMuted] = useState(false);
  const [sfxEnabled] = useState(true);
  const [noiseLevel, setNoiseLevel] = useState<number>(eraConfig.defaultNoiseLevel);
  const [glowEnabled, setGlowEnabled] = useState(true);
  const [playlistMode, setPlaylistMode] = useState(false);
  const [shuffleMode, setShuffleMode] = useState(true);
  const [allErasMode, setAllErasMode] = useState(false);
  const [immersiveMode, setImmersiveMode] = useState(false);
  const [warmRoom, setWarmRoom] = useState(true);
  const [guideOpen, setGuideOpen] = useState(false);

  // Filters & Channel State
  const [selectedCategories, setSelectedCategories] = useState<Set<CategoryId>>(
    () => new Set(ALL_CATEGORY_IDS)
  );
  const [channelIndex, setChannelIndex] = useState(0);
  const [shuffleSeed, setShuffleSeed] = useState(90210);
  const [customPlaylistId, setCustomPlaylistId] = useState<string | null>(null);
  const [customVideoClip, setCustomVideoClip] = useState<ChannelClip | null>(null);
  const [liveTitle, setLiveTitle] = useState("");

  // OSD visibility & feedback
  const [showChannelOsd, setShowChannelOsd] = useState(false);
  const [showVolumeOsd, setShowVolumeOsd] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [statusHint, setStatusHint] = useState("STANDBY | PRESS POWER");
  const [hoverHint, setHoverHint] = useState<string | null>(null);

  // Refs for DOM, Live Broadcast Clock & Static Veil Timers
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const tvWrapperRef = useRef<HTMLDivElement | null>(null);
  const broadcastClockRef = useRef<Map<string, BroadcastClockEntry>>(new Map());
  const channelOsdTimerRef = useRef<number | null>(null);
  const volumeOsdTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const tuningSafetyTimerRef = useRef<number | null>(null);
  const playRevealTimerRef = useRef<number | null>(null);
  const preEndGuardRef = useRef(false);
  const expectedVideoIdRef = useRef<string | null>(null);
  const consecutiveErrorsRef = useRef(0);
  const deepLinkPendingRef = useRef<string | null>(null);

  const audio = useRetroAudio({
    volume,
    sfxEnabled,
    muted,
    digitalEra: era === "2020s",
  });

  const flashToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setStatusHint(msg.toUpperCase());
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  const flashChannelOsd = useCallback(() => {
    setShowChannelOsd(true);
    if (channelOsdTimerRef.current) window.clearTimeout(channelOsdTimerRef.current);
    channelOsdTimerRef.current = window.setTimeout(() => {
      setShowChannelOsd(false);
    }, 4500);
  }, []);

  const flashVolumeOsd = useCallback(() => {
    setShowVolumeOsd(true);
    if (volumeOsdTimerRef.current) window.clearTimeout(volumeOsdTimerRef.current);
    volumeOsdTimerRef.current = window.setTimeout(() => {
      setShowVolumeOsd(false);
    }, 2200);
  }, []);

  const { clips: eraClips, isEraReady } = useEraCatalog(era, allErasMode);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryId, number> = {
      music: 0,
      cartoons: 0,
      commercials: 0,
      trailers: 0,
      shows: 0,
      comedy: 0,
      gaming: 0,
      tech: 0,
      scifi: 0,
      sports: 0,
      news: 0,
      viral: 0,
    };
    for (const clip of eraClips) {
      counts[clip.category] += 1;
    }
    return counts;
  }, [eraClips]);

  const filteredChannels = useMemo(() => {
    const base = eraClips.filter((clip) => selectedCategories.has(clip.category));
    if (!shuffleMode) return base;
    return interleavedShuffle(base, shuffleSeed);
  }, [eraClips, selectedCategories, shuffleMode, shuffleSeed]);

  const availableYears = useMemo(() => {
    const yrs = new Set<number>();
    for (const clip of filteredChannels) {
      yrs.add(clip.year);
    }
    return yrs;
  }, [filteredChannels]);

  const safeIndex =
    filteredChannels.length > 0
      ? ((channelIndex % filteredChannels.length) + filteredChannels.length) %
        filteredChannels.length
      : 0;

  const currentClip: ChannelClip | null = customVideoClip
    ? customVideoClip
    : filteredChannels[safeIndex] ?? null;

  const noSignal =
    poweredOn && !customPlaylistId && !customVideoClip && filteredChannels.length === 0;

  const getBroadcastStartSeconds = useCallback(
    (clip: ChannelClip, forceStartFromZero = false): number => {
      if (forceStartFromZero || playlistMode) return 0;

      const now = Date.now();
      const existing = broadcastClockRef.current.get(clip.id);
      if (existing) {
        const elapsed = Math.floor((now - existing.startClockMs) / 1000);
        const dur = Math.max(15, existing.durationSec);
        return elapsed % dur;
      }

      const estimatedDur = clip.durationHint ?? 180;
      const minStart = Math.min(8, Math.floor(estimatedDur * 0.08));
      const maxStart = Math.max(minStart + 5, Math.floor(estimatedDur * 0.58));
      const startSec =
        minStart + Math.floor(Math.random() * Math.max(1, maxStart - minStart));

      broadcastClockRef.current.set(clip.id, {
        startClockMs: now - startSec * 1000,
        durationSec: estimatedDur,
      });
      return startSec;
    },
    [playlistMode]
  );

  const advanceChannelRef = useRef<(delta: number) => void>(() => {});

  const yt = useYouTubePlayer({
    containerRef: playerContainerRef,
    volume,
    muted,
    poweredOn,
    onPlaying: ({ videoId, title, duration }) => {
      // Strictly ignore late or unverified PLAYING callbacks from a previous era or channel
      if (
        expectedVideoIdRef.current &&
        (!videoId || videoId !== expectedVideoIdRef.current)
      ) {
        return;
      }

      consecutiveErrorsRef.current = 0;
      preEndGuardRef.current = false;

      if (title) {
        setLiveTitle(title);
      }

      if (currentClip && duration > 10) {
        const entry = broadcastClockRef.current.get(currentClip.id);
        if (entry) {
          entry.durationSec = duration;
        }
      }

      // Hold the blackout/static veil briefly after playback starts so no player startup overlay or old frame flashes
      if (playRevealTimerRef.current) {
        window.clearTimeout(playRevealTimerRef.current);
      }
      if (tuningSafetyTimerRef.current) {
        window.clearTimeout(tuningSafetyTimerRef.current);
      }
      const lockedId = expectedVideoIdRef.current;
      playRevealTimerRef.current = window.setTimeout(() => {
        if (lockedId && expectedVideoIdRef.current !== lockedId) return;
        setIsTuning(false);
        audio.stopStatic();
      }, 900);
    },
    onBuffering: () => {
      // Cover any buffering or interrupted pause frame with analog snow instead of a || icon
      if (playRevealTimerRef.current) {
        window.clearTimeout(playRevealTimerRef.current);
      }
      setIsTuning(true);
    },
    onEnded: () => {
      // Failsafe: immediately mask with static so end-screen recommendations are never visible
      if (!poweredOn) return;
      if (playRevealTimerRef.current) {
        window.clearTimeout(playRevealTimerRef.current);
      }
      setIsTuning(true);
      audio.startStatic();
      if (customPlaylistId) {
        yt.nextInPlaylist();
      } else {
        advanceChannelRef.current(1);
      }
    },
    onError: () => {
      if (!poweredOn || customPlaylistId) return;
      consecutiveErrorsRef.current += 1;
      if (consecutiveErrorsRef.current < Math.min(6, filteredChannels.length)) {
        flashToast("Weak signal, tuning next...");
        window.setTimeout(() => {
          advanceChannelRef.current(1);
        }, 700);
      } else {
        setIsTuning(false);
        audio.stopStatic();
        flashToast("Weak signal, try another CH");
      }
    },
  });

  const tuneToClip = useCallback(
    (clip: ChannelClip, forceStartZero = false) => {
      if (!yt.isReady) return;
      preEndGuardRef.current = false;
      expectedVideoIdRef.current = clip.videoId;
      audio.startStatic();

      if (playRevealTimerRef.current) {
        window.clearTimeout(playRevealTimerRef.current);
      }

      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", `${window.location.pathname}#${clip.videoId}`);
      }

      const startSec = getBroadcastStartSeconds(clip, forceStartZero);
      yt.loadVideo(clip.videoId, startSec);

      window.setTimeout(() => {
        setIsTuning(true);
        setLiveTitle(clip.title);
        flashChannelOsd();
      }, 0);

      if (tuningSafetyTimerRef.current) {
        window.clearTimeout(tuningSafetyTimerRef.current);
      }
      // If a clip fails to verify playback within 4.8s, never unveil a stale frame: skip cleanly to the next channel
      const timedVideoId = clip.videoId;
      tuningSafetyTimerRef.current = window.setTimeout(() => {
        if (expectedVideoIdRef.current !== timedVideoId) return;
        if (filteredChannels.length > 1) {
          advanceChannelRef.current(1);
        } else {
          setIsTuning(false);
          audio.stopStatic();
        }
      }, 4800);
    },
    [yt, audio, flashChannelOsd, getBroadcastStartSeconds, filteredChannels.length]
  );

  // Synchronously blank & stop previous broadcast before switching channel/era so old visuals never bleed
  const blankForTransition = useCallback(() => {
    if (playRevealTimerRef.current) {
      window.clearTimeout(playRevealTimerRef.current);
    }
    if (tuningSafetyTimerRef.current) {
      window.clearTimeout(tuningSafetyTimerRef.current);
    }
    expectedVideoIdRef.current = null;
    setIsTuning(true);
    yt.stop();
  }, [yt]);

  // Sync browser Back/Forward navigation with era state
  useEffect(() => {
    const onPopState = () => {
      const next = getEraFromPath(window.location.pathname);
      blankForTransition();
      setEra(next);
      setAllErasMode(false);
      setChannelIndex(0);
      setNoiseLevel(ERAS[next].defaultNoiseLevel);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [blankForTransition]);

  const changeChannel = useCallback(
    (delta: number) => {
      if (!poweredOn) {
        flashToast("Turn TV power ON first");
        return;
      }
      audio.playClick();

      if (customPlaylistId) {
        setIsTuning(true);
        audio.startStatic();
        flashChannelOsd();
        if (delta >= 0) yt.nextInPlaylist();
        else yt.prevInPlaylist();
        return;
      }

      if (customVideoClip) {
        setCustomVideoClip(null);
      }

      if (filteredChannels.length === 0) return;
      blankForTransition();
      setChannelIndex((prev) => {
        const len = filteredChannels.length;
        return (((prev + delta) % len) + len) % len;
      });
    },
    [
      poweredOn,
      audio,
      customPlaylistId,
      customVideoClip,
      filteredChannels.length,
      flashChannelOsd,
      flashToast,
      blankForTransition,
      yt,
    ]
  );

  useEffect(() => {
    advanceChannelRef.current = changeChannel;
  }, [changeChannel]);

  // Pre-end broadcast transition: cut smoothly to static & next channel ~2.5s BEFORE a video ends
  // so YouTube's post-play recommendation grid / end-screen overlay can NEVER appear.
  useEffect(() => {
    if (!poweredOn || noSignal || !yt.isReady) return;
    const intervalId = window.setInterval(() => {
      if (preEndGuardRef.current) return;
      const dur = yt.getDuration();
      const cur = yt.getCurrentTime();
      if (dur <= 6 || cur <= 0) return;
      const cutoff = dur > 20 ? 2.6 : 1.2;
      if (cur >= dur - cutoff) {
        preEndGuardRef.current = true;
        if (playRevealTimerRef.current) {
          window.clearTimeout(playRevealTimerRef.current);
        }
        setIsTuning(true);
        audio.startStatic();

        if (customPlaylistId) {
          yt.nextInPlaylist();
        } else if (filteredChannels.length > 1) {
          advanceChannelRef.current(1);
        } else {
          yt.seekTo(0);
        }
      }
    }, 350);

    return () => window.clearInterval(intervalId);
  }, [poweredOn, noSignal, yt, audio, customPlaylistId, filteredChannels.length]);

  useEffect(() => {
    if (!poweredOn) {
      yt.stop();
      audio.stopStatic();
      return;
    }

    if (noSignal) {
      yt.stop();
      audio.startStatic();
      return;
    }

    if (!yt.isReady) return;

    if (customPlaylistId) {
      audio.startStatic();
      yt.loadPlaylist(customPlaylistId);
      const tStart = window.setTimeout(() => {
        setIsTuning(true);
        flashChannelOsd();
      }, 0);
      if (tuningSafetyTimerRef.current) {
        window.clearTimeout(tuningSafetyTimerRef.current);
      }
      tuningSafetyTimerRef.current = window.setTimeout(() => {
        setIsTuning(false);
        audio.stopStatic();
      }, 3600);
      return () => window.clearTimeout(tStart);
    }

    if (!isEraReady && !customVideoClip) return;

    if (currentClip) {
      // Extra guard: never tune a clip belonging to a different era when locked to a single decade
      if (!allErasMode && !customVideoClip && currentClip.era !== era) {
        return;
      }
      const fromDeepLink = deepLinkPendingRef.current === currentClip.videoId;
      if (fromDeepLink) deepLinkPendingRef.current = null;
      tuneToClip(currentClip, fromDeepLink);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poweredOn, noSignal, customPlaylistId, currentClip?.id, yt.isReady, isEraReady, era, allErasMode]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const listParam = params.get("list");
      if (listParam) {
        setCustomPlaylistId(listParam);
        setStatusHint("AUX FEED READY");
        return;
      }

      const hashId = window.location.hash.replace(/^#/, "").trim();
      if (hashId && /^[A-Za-z0-9_-]{11}$/.test(hashId)) {
        const idx = filteredChannels.findIndex((c) => c.videoId === hashId);
        if (idx >= 0) {
          deepLinkPendingRef.current = hashId;
          setChannelIndex(idx);
        }
      }
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePowerToggle = useCallback(() => {
    if (!poweredOn) {
      audio.playPowerOn();
      // Fresh random category & broadcast every time you power the TV on (unless deep-linked)
      if (!deepLinkPendingRef.current && shuffleMode) {
        setShuffleSeed(randomSeed());
        setChannelIndex(0);
      }
      setIsTuning(true);
      setPoweredOn(true);
      setPowerPhase("turning-on");
      setStatusHint(`${eraConfig.label} ON AIR`);
      window.setTimeout(() => setPowerPhase("on"), 260);
    } else {
      audio.playPowerOff();
      audio.stopStatic();
      expectedVideoIdRef.current = null;
      yt.stop();
      if (playRevealTimerRef.current) {
        window.clearTimeout(playRevealTimerRef.current);
      }
      setPowerPhase("turning-off");
      setStatusHint("STANDBY | PRESS POWER");
      window.setTimeout(() => {
        setPoweredOn(false);
        setPowerPhase("off");
        setIsTuning(false);
        if (typeof window !== "undefined") {
          window.history.replaceState(null, "", window.location.pathname);
        }
      }, 240);
    }
  }, [poweredOn, audio, eraConfig.label, shuffleMode, yt]);

  const handleSelectEra = useCallback(
    (nextEra: EraId) => {
      if (nextEra === era && !allErasMode && !customPlaylistId) return;
      // Immediately blank and stop the old era's broadcast so zero old frames ever appear on the new TV
      blankForTransition();
      audio.stopStatic();
      audio.playWarp();
      setEra(nextEra);
      setAllErasMode(false);
      setCustomPlaylistId(null);
      setCustomVideoClip(null);
      setLiveTitle("");
      setShuffleSeed(randomSeed());
      setChannelIndex(0);
      setNoiseLevel(ERAS[nextEra].defaultNoiseLevel);
      if (typeof window !== "undefined") {
        window.history.pushState(null, "", `/${nextEra}`);
        document.title = `TeleWarp | ${ERAS[nextEra].shortLabel} TV`;
      }
      flashToast(`${ERAS[nextEra].label} • ${ERAS[nextEra].badgeTitle}`);
    },
    [era, allErasMode, customPlaylistId, blankForTransition, audio, flashToast]
  );

  const handleToggleAllEras = useCallback(() => {
    blankForTransition();
    audio.playWarp();
    setCustomPlaylistId(null);
    setCustomVideoClip(null);
    setShuffleSeed(randomSeed());
    setAllErasMode((prev) => {
      const next = !prev;
      flashToast(next ? "ALL ERAS: 1990s–2020s" : `LOCKED TO ${eraConfig.label}`);
      return next;
    });
    setChannelIndex(0);
  }, [blankForTransition, audio, eraConfig.label, flashToast]);

  const adjustVolume = useCallback(
    (delta: number) => {
      audio.playClick();
      setMuted(false);
      setVolume((prev) => Math.max(0, Math.min(100, prev + delta)));
      flashVolumeOsd();
    },
    [audio, flashVolumeOsd]
  );

  const handleMuteToggle = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      flashToast(next ? "Audio Muted" : "Audio Unmuted");
      return next;
    });
    flashVolumeOsd();
  }, [flashToast, flashVolumeOsd]);

  const handleSelectYear = useCallback(
    (year: number) => {
      const matchingIndices: number[] = [];
      for (let i = 0; i < filteredChannels.length; i++) {
        if (filteredChannels[i].year === year) matchingIndices.push(i);
      }
      if (matchingIndices.length === 0) {
        flashToast(`No broadcast in ${year}`);
        return;
      }
      // Pick a random clip from that year across active categories (avoiding the current clip if possible)
      const candidates =
        matchingIndices.length > 1
          ? matchingIndices.filter((i) => i !== safeIndex)
          : matchingIndices;
      const picked = candidates[Math.floor(Math.random() * candidates.length)];

      blankForTransition();
      audio.playWarp();
      setCustomPlaylistId(null);
      setCustomVideoClip(null);
      setChannelIndex(picked);
      if (!poweredOn) {
        setPoweredOn(true);
        setPowerPhase("on");
      }
      flashToast(`Tuned to ${year}`);
    },
    [filteredChannels, safeIndex, blankForTransition, audio, poweredOn, flashToast]
  );

  const handleToggleCategory = useCallback(
    (cat: CategoryId) => {
      blankForTransition();
      audio.playClick();
      setCustomPlaylistId(null);
      setCustomVideoClip(null);
      setSelectedCategories((prev) => {
        const next = new Set(prev);
        if (next.has(cat)) next.delete(cat);
        else next.add(cat);
        return next;
      });
      setShuffleSeed(randomSeed());
      setChannelIndex(0);
    },
    [blankForTransition, audio]
  );

  const handleSelectAllCategories = useCallback(() => {
    blankForTransition();
    audio.playClick();
    setSelectedCategories(new Set(ALL_CATEGORY_IDS));
    setShuffleSeed(randomSeed());
    setChannelIndex(0);
    flashToast("All 12 categories enabled");
  }, [blankForTransition, audio, flashToast]);

  const handleClearAllCategories = useCallback(() => {
    audio.playClick();
    setSelectedCategories(new Set());
    flashToast("No categories selected");
  }, [audio, flashToast]);

  const handleCycleNoise = useCallback(() => {
    audio.playClick();
    setNoiseLevel((prev) => {
      const next = (prev + 1) % 5;
      flashToast(`Analog Snow: ${next}x`);
      return next;
    });
  }, [audio, flashToast]);

  const handleToggleGlow = useCallback(() => {
    audio.playClick();
    setGlowEnabled((prev) => {
      const next = !prev;
      flashToast(`Ambient Glow: ${next ? "ON" : "OFF"}`);
      return next;
    });
  }, [audio, flashToast]);

  const handleTogglePlaylistMode = useCallback(() => {
    audio.playClick();
    setPlaylistMode((prev) => {
      const next = !prev;
      flashToast(next ? "Tape Mode ON" : "Live Broadcast Sync");
      return next;
    });
  }, [audio, flashToast]);

  const handleToggleShuffle = useCallback(() => {
    audio.playClick();
    setShuffleMode((prev) => {
      const next = !prev;
      if (next) setShuffleSeed(randomSeed());
      flashToast(`Shuffle: ${next ? "ON" : "OFF"}`);
      return next;
    });
    setChannelIndex(0);
  }, [audio, flashToast]);

  const handleShare = useCallback(async () => {
    audio.playClick();
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/${era}${
            customPlaylistId
              ? `?list=${customPlaylistId}`
              : currentClip
                ? `#${currentClip.videoId}`
                : ""
          }`
        : "";
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        flashToast("Channel link copied!");
      }
    } catch {
      flashToast("Copy URL from address bar");
    }
  }, [audio, era, customPlaylistId, currentClip, flashToast]);

  const handleToggleFullscreen = useCallback(() => {
    const el = tvWrapperRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const handleLoadCustomSource = useCallback(
    (parsed: NonNullable<ParsedYouTubeInput>) => {
      audio.playWarp();
      if (!poweredOn) {
        setPoweredOn(true);
        setPowerPhase("on");
      }
      if (parsed.kind === "playlist") {
        setCustomVideoClip(null);
        setCustomPlaylistId(parsed.listId);
        flashToast("AUX Feed Tuned");
      } else {
        setCustomPlaylistId(null);
        setCustomVideoClip({
          id: `custom-${parsed.videoId}`,
          channelNumber: 999,
          videoId: parsed.videoId,
          title: "AUX Broadcast Feed",
          year: eraConfig.years[0],
          era,
          category: "viral",
        });
        flashToast("AUX Channel Tuned");
      }
    },
    [audio, poweredOn, era, eraConfig.years, flashToast]
  );

  // Global Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        if (e.key === "Escape") setGuideOpen(false);
        return;
      }

      if (e.key === "Escape") {
        setGuideOpen(false);
        if (immersiveMode) setImmersiveMode(false);
        return;
      }

      if (e.key === " ") {
        e.preventDefault();
        handlePowerToggle();
      } else if (e.key === "ArrowUp" || e.key === "ArrowRight") {
        e.preventDefault();
        changeChannel(1);
      } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
        e.preventDefault();
        changeChannel(-1);
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        adjustVolume(10);
      } else if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        adjustVolume(-10);
      } else if (/^[0-9]$/.test(e.key)) {
        const digit = Number(e.key);
        const targetYear = eraConfig.years.find((y) => y % 10 === digit);
        if (targetYear) handleSelectYear(targetYear);
      } else {
        const k = e.key.toLowerCase();
        if (k === "m") handleMuteToggle();
        else if (k === "n") handleCycleNoise();
        else if (k === "g") handleToggleGlow();
        else if (k === "p") handleTogglePlaylistMode();
        else if (k === "s") handleToggleShuffle();
        else if (k === "i") {
          setImmersiveMode((prev) => {
            flashToast(!prev ? "Immersive Mode ON" : "Immersive Mode OFF");
            return !prev;
          });
        } else if (k === "f") handleToggleFullscreen();
        else if (k === "h") setGuideOpen((prev) => !prev);
        else if (k === "l") {
          setWarmRoom((prev) => {
            flashToast(!prev ? "Warm Studio Wall" : "Dark Cinema Room");
            return !prev;
          });
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    eraConfig.years,
    immersiveMode,
    handlePowerToggle,
    changeChannel,
    adjustVolume,
    handleSelectYear,
    handleMuteToggle,
    handleCycleNoise,
    handleToggleGlow,
    handleTogglePlaylistMode,
    handleToggleShuffle,
    handleToggleFullscreen,
    flashToast,
  ]);

  return (
    <div
      className={`relative flex min-h-dvh w-full items-start justify-center overflow-x-clip transition-colors duration-700 selection:bg-emerald-500/30 lg:items-center ${
        warmRoom ? "text-stone-900" : "bg-[#05040a] text-zinc-100"
      }`}
      style={
        warmRoom
          ? {
              background:
                "radial-gradient(ellipse 90% 80% at 36% 28%, #fffaf2 0%, #f5ebdc 48%, #eadcce 100%)",
            }
          : {
              background:
                "radial-gradient(ellipse 85% 75% at 45% 35%, #120d1f 0%, #06050c 60%, #020205 100%)",
            }
      }
    >
      {/* Dreamy floating golden-hour / lo-fi pastel ambiance orbs */}
      <div
        aria-hidden="true"
        className="dreamy-orb-a pointer-events-none fixed -top-24 -left-24 z-0 h-[440px] w-[440px] rounded-full blur-[110px] transition-opacity duration-700"
        style={{
          background: warmRoom
            ? "radial-gradient(circle, rgba(255,193,148,0.44) 0%, rgba(253,224,171,0.18) 55%, transparent 75%)"
            : "radial-gradient(circle, rgba(168,85,247,0.22) 0%, rgba(56,189,248,0.08) 55%, transparent 75%)",
        }}
      />
      <div
        aria-hidden="true"
        className="dreamy-orb-b pointer-events-none fixed -right-24 -bottom-24 z-0 h-[480px] w-[480px] rounded-full blur-[120px] transition-opacity duration-700"
        style={{
          background: warmRoom
            ? "radial-gradient(circle, rgba(196,181,253,0.34) 0%, rgba(251,207,232,0.2) 50%, transparent 75%)"
            : "radial-gradient(circle, rgba(45,212,191,0.16) 0%, rgba(236,72,153,0.1) 50%, transparent 75%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-[22%] right-[26%] z-0 h-[300px] w-[300px] rounded-full blur-[100px]"
        style={{
          background: warmRoom
            ? "radial-gradient(circle, rgba(254,240,138,0.28) 0%, transparent 72%)"
            : "radial-gradient(circle, rgba(99,102,241,0.14) 0%, transparent 72%)",
        }}
      />

      {/* Subtle 35mm analog film grain texture */}
      <div
        aria-hidden="true"
        className={`film-grain pointer-events-none fixed inset-0 z-10 mix-blend-multiply ${
          warmRoom ? "opacity-[0.06]" : "opacity-[0.04]"
        }`}
      />

      {/* Broadcast Room Stage */}
      <main className="relative z-20 mx-auto flex w-full max-w-[1180px] flex-col items-center justify-center gap-4 px-3 py-3 sm:gap-6 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:gap-8">
        {/* Real Photorealistic Era TV Column */}
        <div className="flex w-full flex-1 flex-col items-center">
          <TvHardwareFrame
            era={era}
            poweredOn={poweredOn}
            powerPhase={powerPhase}
            isTuning={isTuning && !noSignal}
            noSignal={noSignal}
            noiseLevel={noiseLevel}
            glowEnabled={glowEnabled}
            volume={volume}
            muted={muted}
            showVolumeOsd={showVolumeOsd}
            showChannelOsd={showChannelOsd}
            toastMessage={toastMessage}
            currentClip={currentClip}
            liveTitle={liveTitle}
            customPlaylistId={customPlaylistId}
            availableYears={availableYears}
            activeYear={currentClip?.year ?? null}
            allErasMode={allErasMode}
            immersiveMode={immersiveMode}
            warmRoom={warmRoom}
            playerContainerRef={playerContainerRef}
            tvWrapperRef={tvWrapperRef}
            onPower={handlePowerToggle}
            onChannelUp={() => changeChannel(1)}
            onChannelDown={() => changeChannel(-1)}
            onVolumeUp={() => adjustVolume(10)}
            onVolumeDown={() => adjustVolume(-10)}
            onOpenGuide={() => setGuideOpen(true)}
            onSelectYear={handleSelectYear}
            onToggleFullscreen={handleToggleFullscreen}
            onHoverHint={setHoverHint}
          />

          {immersiveMode && (
            <button
              type="button"
              onClick={() => setImmersiveMode(false)}
              className={`mt-4 cursor-pointer rounded-full border px-4 py-1 font-tech text-xs transition ${
                warmRoom
                  ? "border-stone-400 bg-white/80 text-stone-800 hover:bg-white"
                  : "border-zinc-700 bg-zinc-900/80 text-zinc-300 hover:border-zinc-500 hover:text-white"
              }`}
            >
              Exit Immersive [I / Esc]
            </button>
          )}
        </div>

        {/* Floating Broadcast Rail: 12 Categories + Sculpted Remote + Real Photo TV Shelf */}
        {!immersiveMode && (
          <ControlSidebar
            era={era}
            warmRoom={warmRoom}
            allErasMode={allErasMode}
            onSelectEra={handleSelectEra}
            onToggleAllEras={handleToggleAllEras}
            onToggleRoomLight={() => {
              audio.playClick();
              setWarmRoom((prev) => {
                flashToast(!prev ? "Warm Studio Wall" : "Dark Cinema Room");
                return !prev;
              });
            }}
            selectedCategories={selectedCategories}
            categoryCounts={categoryCounts}
            totalChannels={filteredChannels.length}
            onToggleCategory={handleToggleCategory}
            onSelectAllCategories={handleSelectAllCategories}
            onClearAllCategories={handleClearAllCategories}
            poweredOn={poweredOn}
            muted={muted}
            playlistMode={playlistMode}
            shuffleMode={shuffleMode}
            noiseLevel={noiseLevel}
            glowEnabled={glowEnabled}
            onPower={handlePowerToggle}
            onChannelUp={() => changeChannel(1)}
            onChannelDown={() => changeChannel(-1)}
            onVolumeUp={() => adjustVolume(10)}
            onVolumeDown={() => adjustVolume(-10)}
            onMute={handleMuteToggle}
            onTogglePlaylistMode={handleTogglePlaylistMode}
            onToggleShuffle={handleToggleShuffle}
            onCycleNoise={handleCycleNoise}
            onToggleGlow={handleToggleGlow}
            onOpenGuide={() => setGuideOpen(true)}
            onToggleImmersive={() => {
              setImmersiveMode(true);
              flashToast("Immersive Mode ON");
            }}
            onShare={handleShare}
            onToggleFullscreen={handleToggleFullscreen}
            onHoverHint={setHoverHint}
            statusHint={hoverHint ?? statusHint}
          />
        )}
      </main>

      {/* TV Menu & AUX Feed Modal */}
      <GuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        activeCustomPlaylist={customPlaylistId}
        onLoadCustomSource={handleLoadCustomSource}
        onClearCustomSource={() => {
          setCustomPlaylistId(null);
          setCustomVideoClip(null);
          flashToast(`Returned to ${eraConfig.label}`);
        }}
      />
    </div>
  );
}
