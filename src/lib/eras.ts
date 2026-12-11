import type { CategoryMeta, EraConfig, EraId } from "./types";

export const ERA_ORDER: EraId[] = ["90s", "2000s", "2010s", "2020s"];

export const CATEGORIES: CategoryMeta[] = [
  { id: "music", label: "Music", shortLabel: "MTV / MUSIC", accent: "#39ff14" },
  { id: "cartoons", label: "Cartoons", shortLabel: "CARTOON", accent: "#f59e0b" },
  { id: "commercials", label: "Commercials", shortLabel: "AD BREAK", accent: "#e879f9" },
  { id: "trailers", label: "Trailers", shortLabel: "CINEMA", accent: "#ef4444" },
  { id: "shows", label: "TV Shows", shortLabel: "TV SHOW", accent: "#38bdf8" },
  { id: "comedy", label: "Comedy", shortLabel: "COMEDY", accent: "#facc15" },
  { id: "gaming", label: "Gaming", shortLabel: "GAMING", accent: "#60a5fa" },
  { id: "tech", label: "Tech", shortLabel: "TECH", accent: "#2dd4bf" },
  { id: "scifi", label: "Sci-Fi", shortLabel: "SCI-FI", accent: "#a855f7" },
  { id: "sports", label: "Sports", shortLabel: "SPORTS", accent: "#fb923c" },
  { id: "news", label: "News & Sci", shortLabel: "BROADCAST", accent: "#94a3b8" },
  { id: "viral", label: "Culture", shortLabel: "CULTURE", accent: "#a3e635" },
];

export const CATEGORY_MAP: Record<string, CategoryMeta> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c])
);

export const ERAS: Record<EraId, EraConfig> = {
  "90s": {
    id: "90s",
    label: "1990s",
    shortLabel: "90s",
    years: [1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999],
    badgeTitle: "TRINITRON CRT",
    hardwareName: "1995 Silver 4:3 CRT",
    tagline: "Curved glass, VHS snow & analog cable",
    frameSrc: "/tvs/tv-90s.png",
    thumbSrc: "/tvs/thumb-90s.png",
    frameWidth: 835,
    frameHeight: 670,
    screenRect: {
      leftPct: 15.808,
      topPct: 13.582,
      widthPct: 68.503,
      heightPct: 65.522,
    },
    defaultNoiseLevel: 1,
    hasScanlines: true,
    hasCrtCurve: true,
    osdTheme: {
      color: "#43ff2a",
      glow: "0 0 10px rgba(67, 255, 42, 0.9)",
      bg: "rgba(0, 0, 0, 0.72)",
      fontClass: "font-vfd",
    },
    ledColor: "#39ff14",
    glowPalette: [
      "rgba(70, 175, 255, 0.24)",
      "rgba(95, 240, 130, 0.22)",
      "rgba(255, 145, 95, 0.2)",
      "rgba(155, 125, 255, 0.22)",
    ],
  },
  "2000s": {
    id: "2000s",
    label: "2000s",
    shortLabel: "00s",
    years: [2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009],
    badgeTitle: "SONY WEGA FD",
    hardwareName: "2004 Brushed Silver Flat",
    tagline: "Brushed silver aluminum & digital cable",
    frameSrc: "/tvs/tv-2000s.png",
    thumbSrc: "/tvs/thumb-2000s.png",
    frameWidth: 872,
    frameHeight: 651,
    screenRect: {
      leftPct: 8.257,
      topPct: 10.753,
      widthPct: 83.601,
      heightPct: 63.287,
    },
    defaultNoiseLevel: 1,
    hasScanlines: true,
    hasCrtCurve: false,
    osdTheme: {
      color: "#47ebff",
      glow: "0 0 10px rgba(71, 235, 255, 0.8)",
      bg: "rgba(4, 18, 40, 0.82)",
      fontClass: "font-vfd",
    },
    ledColor: "#38bdf8",
    glowPalette: [
      "rgba(56, 189, 248, 0.24)",
      "rgba(99, 102, 241, 0.22)",
      "rgba(45, 212, 191, 0.2)",
      "rgba(244, 114, 182, 0.18)",
    ],
  },
  "2010s": {
    id: "2010s",
    label: "2010s",
    shortLabel: "10s",
    years: [2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019],
    badgeTitle: "BRAVIA LED HD",
    hardwareName: "2014 Piano-Black 1080p",
    tagline: "Glossy black slim-bezel widescreen",
    frameSrc: "/tvs/tv-2010s.png",
    thumbSrc: "/tvs/thumb-2010s.png",
    frameWidth: 866,
    frameHeight: 607,
    screenRect: {
      leftPct: 4.042,
      topPct: 5.766,
      widthPct: 91.917,
      heightPct: 74.629,
    },
    defaultNoiseLevel: 0,
    hasScanlines: false,
    hasCrtCurve: false,
    osdTheme: {
      color: "#f8fafc",
      glow: "0 1px 6px rgba(0, 0, 0, 0.95)",
      bg: "rgba(10, 14, 24, 0.84)",
      fontClass: "font-tech",
    },
    ledColor: "#f8fafc",
    glowPalette: [
      "rgba(96, 165, 250, 0.2)",
      "rgba(167, 139, 250, 0.18)",
      "rgba(251, 146, 60, 0.16)",
      "rgba(52, 211, 153, 0.16)",
    ],
  },
  "2020s": {
    id: "2020s",
    label: "2020s",
    shortLabel: "20s",
    years: [2020, 2021, 2022, 2023, 2024, 2025, 2026],
    badgeTitle: "SAMSUNG QLED",
    hardwareName: "Neo QLED 8K Infinity",
    tagline: "Ultra-thin titanium Infinity Screen",
    frameSrc: "/tvs/tv-2020s.png",
    thumbSrc: "/tvs/thumb-2020s.png",
    frameWidth: 754,
    frameHeight: 493,
    screenRect: {
      leftPct: 1.592,
      topPct: 2.637,
      widthPct: 96.684,
      heightPct: 84.99,
    },
    defaultNoiseLevel: 0,
    hasScanlines: false,
    hasCrtCurve: false,
    osdTheme: {
      color: "#ffffff",
      glow: "0 2px 12px rgba(255, 255, 255, 0.3)",
      bg: "rgba(10, 10, 14, 0.72)",
      fontClass: "font-display",
    },
    ledColor: "#60a5fa",
    glowPalette: [
      "rgba(59, 130, 246, 0.28)",
      "rgba(168, 85, 247, 0.25)",
      "rgba(20, 184, 166, 0.24)",
      "rgba(236, 72, 153, 0.22)",
    ],
  },
};

export function isValidEra(value: string): value is EraId {
  return ERA_ORDER.includes(value as EraId);
}
