export type EraId = "90s" | "2000s" | "2010s" | "2020s";

export type CategoryId =
  | "music"
  | "cartoons"
  | "commercials"
  | "trailers"
  | "shows"
  | "comedy"
  | "gaming"
  | "tech"
  | "scifi"
  | "sports"
  | "news"
  | "viral";

export interface ChannelClip {
  id: string;
  channelNumber: number;
  videoId: string;
  title: string;
  year: number;
  era: EraId;
  category: CategoryId;
  /** Approximate duration in seconds used before player reports exact duration */
  durationHint?: number;
}

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  shortLabel: string;
  accent: string;
}

export interface ScreenApertureRect {
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
}

export interface EraConfig {
  id: EraId;
  label: string;
  shortLabel: string;
  years: number[];
  badgeTitle: string;
  hardwareName: string;
  tagline: string;
  frameSrc: string;
  thumbSrc: string;
  frameWidth: number;
  frameHeight: number;
  screenRect: ScreenApertureRect;
  defaultNoiseLevel: number;
  hasScanlines: boolean;
  hasCrtCurve: boolean;
  osdTheme: {
    color: string;
    glow: string;
    bg: string;
    fontClass: string;
  };
  ledColor: string;
  glowPalette: string[];
}

export interface BroadcastClockEntry {
  startClockMs: number;
  durationSec: number;
}
