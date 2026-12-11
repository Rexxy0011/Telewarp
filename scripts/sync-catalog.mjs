#!/usr/bin/env node
/**
 * TeleWarp High-Speed Decade-Pure Catalog Sync & Pruner (1,000+ Per Category Edition)
 *
 * Guarantees:
 *   1. Zero Cross-Era Overlap: A global videoId registry ensures NO video ever
 *      appears in more than one era (0 shared videoIds between 90s/2000s/2010s/2020s).
 *   2. Era-Tailored Queries: 2020s only searches modern 2020-2026 playlists (never
 *      "vintage", "retro", "VHS", "nostalgia", or "classic").
 *   3. Playlist Title Gate: Only playlists whose title explicitly targets the active
 *      decade and mentions NO other decade are harvested.
 *   4. Strict Video Title Purity: Rejects wrong-decade years, apostrophe decade tags
 *      (90's, 00's, etc.), and retro/throwback bleed in modern eras.
 *
 * Usage:
 *   npm run sync-catalog                     # Sync & deduplicate all 4 eras (>=1000/cat)
 *   npm run sync-catalog -- --fresh-2020s    # Rebuild 2020s from scratch + dedup all eras
 *   npm run sync-catalog -- --target 1000    # Custom target per category
 *   npm run prune-catalog                    # Prune dead/unavailable videos
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT, "public", "data");
const API_KEY = process.env.YOUTUBE_API_KEY || "";

const args = process.argv.slice(2);
const ONLY_ERA = args.includes("--era") ? args[args.indexOf("--era") + 1] : null;
const PRUNE_ONLY = args.includes("--prune");
const FRESH_2020S = args.includes("--fresh-2020s");
const TARGET_PER_CAT = args.includes("--target")
  ? Number(args[args.indexOf("--target") + 1]) || 1000
  : 1000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ERA_ORDER = ["90s", "2000s", "2010s", "2020s"];

const ERA_YEARS = {
  "90s": [1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999],
  "2000s": [2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009],
  "2010s": [2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019],
  "2020s": [2020, 2021, 2022, 2023, 2024, 2025, 2026],
};

const CHANNEL_BASE = {
  "90s": 10001,
  "2000s": 20001,
  "2010s": 30001,
  "2020s": 40001,
};

const CATEGORIES = [
  "music",
  "cartoons",
  "commercials",
  "trailers",
  "shows",
  "comedy",
  "gaming",
  "tech",
  "scifi",
  "sports",
  "news",
  "viral",
];

/** Era-specific playlist themes so 2020s NEVER queries "vintage", "retro", "VHS", or "nostalgia" */
const RETRO_THEMES = {
  music: [
    "music videos hits",
    "rock pop official music videos",
    "hip hop r&b music videos",
    "dance electronic pop hits",
    "MTV music videos",
    "alternative indie music videos",
  ],
  cartoons: [
    "cartoon intros theme songs",
    "saturday morning cartoons",
    "anime openings",
    "Nickelodeon Cartoon Network Disney",
    "animated series episodes clips",
    "animated movie trailers clips",
  ],
  commercials: [
    "TV commercials archive",
    "commercials ads",
    "Super Bowl commercials",
    "toy food commercials",
    "TV ads VHS",
    "commercial breaks",
  ],
  trailers: [
    "movie trailers official",
    "theatrical movie trailers",
    "blockbuster movie trailers",
    "action thriller horror trailers",
    "comedy drama movie trailers",
    "cinema trailers",
  ],
  shows: [
    "TV show intros openings",
    "television theme songs",
    "TV series trailers promos",
    "drama TV show clips",
    "TV shows promos",
    "game shows reality TV clips",
  ],
  comedy: [
    "sitcom funny moments clips",
    "comedy sketches SNL",
    "stand up comedy clips",
    "late night comedy clips",
    "comedy TV scenes",
    "sitcom bloopers",
  ],
  gaming: [
    "video game commercials ads",
    "video game trailers E3",
    "Nintendo PlayStation Xbox trailers",
    "console game trailers",
    "gaming promos",
    "PC RPG action game trailers",
  ],
  tech: [
    "tech commercials gadgets",
    "Apple Microsoft tech keynotes",
    "computer tech TV ads",
    "electronics gadgets reviews",
    "robotics tech demos",
    "technology documentaries clips",
  ],
  scifi: [
    "sci-fi movie trailers",
    "superhero action trailers",
    "Star Wars Star Trek sci-fi",
    "sci-fi TV show intros trailers",
    "fantasy adventure trailers",
    "space sci-fi movies trailers",
  ],
  sports: [
    "NBA basketball highlights",
    "NFL football highlights",
    "FIFA World Cup soccer highlights",
    "Olympics moments highlights",
    "Champions League football goals",
    "boxing Formula 1 sports highlights",
  ],
  news: [
    "evening news broadcasts archive",
    "NASA space launches documentaries",
    "science nature documentaries",
    "news reports TV archive",
    "astronomy space documentaries",
    "world news TV broadcasts",
  ],
  viral: [
    "pop culture TV moments",
    "viral videos",
    "award shows MTV Oscars Grammys",
    "talk show celebrity interviews",
    "TV bumpers idents",
    "entertainment TV moments",
  ],
};

/** 100% modern 2020-2026 themes: zero vintage/retro/VHS/classic/nostalgia queries */
const MODERN_2020S_THEMES = {
  music: [
    "official music videos",
    "pop hits official music video",
    "hip hop rap official music video",
    "afrobeats r&b official music video",
    "kpop official MV",
    "indie electronic rock official video",
    "billboard hot 100 music videos",
    "new music videos",
  ],
  cartoons: [
    "new anime openings OP",
    "animated movie trailers official",
    "Pixar Disney DreamWorks trailers",
    "Netflix animated series trailers",
    "adult swim animated clips",
    "anime official trailers",
    "animated short films",
    "new cartoon series trailers",
  ],
  commercials: [
    "Super Bowl commercials",
    "TV commercials ads",
    "Apple Nike Samsung commercials",
    "car commercials ads",
    "soda fast food TV ads",
    "creative advertising commercials",
    "brand campaign film commercial",
    "holiday TV commercials",
  ],
  trailers: [
    "official movie trailers",
    "new movie trailers 4K",
    "action thriller movie trailers",
    "horror movie trailers official",
    "A24 drama movie trailers",
    "upcoming cinema trailers",
    "blockbuster theatrical trailers",
    "comedy movie trailers official",
  ],
  shows: [
    "Netflix official series trailers",
    "HBO Max Apple TV+ series trailers",
    "Prime Video Hulu series trailers",
    "new TV shows official trailers",
    "K-drama official trailers",
    "reality TV show clips",
    "limited series official trailers",
    "Disney+ series trailers",
  ],
  comedy: [
    "SNL sketches",
    "stand up comedy clips Netflix",
    "late night monologue comedy",
    "comedy movie clips scenes",
    "sketch comedy videos",
    "funny interviews talk show",
    "comedy specials clips",
    "parody comedy sketches",
  ],
  gaming: [
    "PS5 PlayStation 5 game trailers",
    "Xbox Series X game trailers",
    "Nintendo Switch Direct trailers",
    "Summer Game Fest Game Awards trailers",
    "PC RPG action game trailers 4K",
    "new video game reveal trailers",
    "Unreal Engine 5 gameplay trailers",
    "indie game showcase trailers",
  ],
  tech: [
    "Apple Event keynote product film",
    "Samsung Galaxy Unpacked keynote",
    "AI robotics tech showcase CES",
    "MKBHD tech reviews smartphones",
    "electric vehicle EV review",
    "OpenAI Google I/O keynote",
    "new gadgets tech unboxing",
    "semiconductor future tech documentary",
  ],
  scifi: [
    "sci-fi movie trailers official",
    "Marvel DC superhero trailers",
    "Star Wars Disney+ trailers",
    "cyberpunk space sci-fi trailers",
    "fantasy series movie trailers",
    "Dune sci-fi trailers",
    "monster alien movie trailers",
    "dystopian thriller trailers",
  ],
  sports: [
    "NBA highlights",
    "NFL highlights",
    "UEFA Champions League highlights",
    "Premier League goals highlights",
    "Formula 1 F1 race highlights",
    "Paris Olympics highlights",
    "UFC boxing highlights",
    "FIFA World Cup highlights",
  ],
  news: [
    "NASA SpaceX Starship Artemis launch",
    "James Webb Space Telescope documentary",
    "science nature documentary 4K",
    "world news special report",
    "ocean wildlife documentary 4K",
    "climate astronomy documentary",
    "BBC DW Al Jazeera documentary",
    "space exploration updates",
  ],
  viral: [
    "Oscars Grammys Met Gala moments",
    "Hot Ones celebrity interviews",
    "Tiny Desk Concert NPR",
    "trending challenge entertainment",
    "late night celebrity games",
    "podcast viral moments clips",
    "red carpet interviews",
    "live festival performances Coachella",
  ],
};

function getThemesForEra(era, category) {
  if (era === "2020s") return MODERN_2020S_THEMES[category];
  return RETRO_THEMES[category];
}

function parseDurationText(text) {
  if (!text || typeof text !== "string") return 0;
  const parts = text.trim().split(":").map((n) => Number(n));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

const OTHER_DECADE_PATTERNS = {
  "90s": /\b(50['’]?s|60['’]?s|70['’]?s|80['’]?s|1950['’]?s|1960['’]?s|1970['’]?s|1980['’]?s|00['’]?s|2000['’]?s|2010['’]?s|2020['’]?s)\b/i,
  "2000s": /\b(50['’]?s|60['’]?s|70['’]?s|80['’]?s|90['’]?s|1950['’]?s|1960['’]?s|1970['’]?s|1980['’]?s|1990['’]?s|2010['’]?s|2020['’]?s)\b/i,
  "2010s": /\b(50['’]?s|60['’]?s|70['’]?s|80['’]?s|90['’]?s|1950['’]?s|1960['’]?s|1970['’]?s|1980['’]?s|1990['’]?s|00['’]?s|2000['’]?s|2020['’]?s)\b/i,
  "2020s": /\b(50['’]?s|60['’]?s|70['’]?s|80['’]?s|90['’]?s|1950['’]?s|1960['’]?s|1970['’]?s|1980['’]?s|1990['’]?s|00['’]?s|2000['’]?s|2010['’]?s)\b/i,
};

const OWN_DECADE_PATTERNS = {
  "90s": /\b(90['’]?s|1990['’]?s|199\d)\b/i,
  "2000s": /\b(00['’]?s|2000['’]?s|200\d)\b/i,
  "2010s": /\b(10['’]?s|2010['’]?s|201\d)\b/i,
  "2020s": /\b(2020['’]?s|202[0-6])\b/i,
};

/** Terms that signify older pre-2020 throwback/retro content that does NOT belong on the 2020s TV */
const NON_2020S_KEYWORDS =
  /\b(retro|vintage|vhs|nostalgia|nostalgic|throwback|old\s*school|oldies|classic\s+(tv|cartoons?|commercials?|ads?|sitcom|rock|hip\s*hop|rap|hits)|early\s+2000|y2k|millennium|all[\s-]*time|dukes\s+of\s+hazzard|seinfeld|fresh\s+prince|apollo\s+(program|11|13)|halo\s+[1-5]\b|htc\s+vive|playstation\s*[1-3]\b|ps1|ps2|ps3|xbox\s*360|nintendo\s*64|n64|gamecube|game\s*boy|wii\s|windows\s*(95|98|xp|vista|7)\b|ipod|crt\s+tv|kids\s+next\s+door|legend\s+of\s+korra|gangnam\s+style|me\s+at\s+the\s+zoo|keyboard\s+cat|charlie\s+bit\s+my\s+finger|nyan\s+cat|rick\s*roll|spice\s+girls|nirvana|50\s+cent|nelly\s*-\s*dilemma|tlc\s*-\s*no\s+scrubs|outkast|linkin\s+park\s*-\s*(in\s+the\s+end|numb)|old\s+spice\s*—\s*the\s+man|curious\s+george)\b/i;

/** Reject clips whose title explicitly belongs to another decade or retro throwback */
function isDecadePure(title, era) {
  const text = String(title || "");
  if (!text.trim()) return false;

  const validYears = ERA_YEARS[era];
  const lo = validYears[0];
  const hi = validYears[validYears.length - 1];

  const yrs = (text.match(/\b(19[2-9]\d|20[0-2]\d)\b/g) || []).map(Number);
  const hasOwnYear = yrs.some((y) => y >= lo && y <= hi);
  const hasWrongYear = yrs.some((y) => y < lo || y > hi);
  const hasOwnDec = OWN_DECADE_PATTERNS[era].test(text);
  const hasWrongDec = OTHER_DECADE_PATTERNS[era].test(text);

  if (era === "2020s") {
    // 2020s is extra strict: ANY pre-2020 year, ANY older decade tag, or retro/throwback word is rejected!
    if (hasWrongYear) return false;
    if (hasWrongDec) return false;
    if (NON_2020S_KEYWORDS.test(text)) return false;
    return true;
  }

  if (hasWrongYear && !hasOwnYear) return false;
  if (hasWrongDec && !hasOwnDec && !hasOwnYear) return false;
  // Also reject explicit multi-decade mashups like "90s & 2000s" or "1990s to 2020s"
  if (hasWrongYear && yrs.some((y) => Math.abs(y - lo) >= 12)) return false;
  if (hasWrongDec && hasOwnDec) return false;
  return true;
}

/** Strict playlist title filter BEFORE scraping any videos from a playlist */
function isPlaylistTitlePure(playlistTitle, era) {
  const text = String(playlistTitle || "");
  if (!text.trim()) return false;
  if (OTHER_DECADE_PATTERNS[era].test(text)) return false;

  const validYears = ERA_YEARS[era];
  const lo = validYears[0];
  const hi = validYears[validYears.length - 1];
  const yrs = (text.match(/\b(19[2-9]\d|20[0-2]\d)\b/g) || []).map(Number);
  if (yrs.some((y) => y < lo || y > hi)) return false;

  // Playlist MUST explicitly signal this era/year in its title so generic "all time" playlists are never scraped
  if (!OWN_DECADE_PATTERNS[era].test(text)) return false;

  if (era === "2020s" && NON_2020S_KEYWORDS.test(text)) return false;
  return true;
}

function inferYearForEra(title, era, queryText, seedIndex) {
  const validYears = ERA_YEARS[era];
  const minY = validYears[0];
  const maxY = validYears[validYears.length - 1];
  for (const text of [title, queryText]) {
    const matches = String(text || "").match(/\b(199\d|20[0-2]\d)\b/g);
    if (matches) {
      for (const m of matches) {
        const yr = Number(m);
        if (yr >= minY && yr <= maxY) return yr;
      }
    }
  }
  return validYears[seedIndex % validYears.length];
}

function cleanTitle(raw) {
  return String(raw || "")
    .replace(/\s+/g, " ")
    .replace(/\|.*?(YouTube).*$/i, "")
    .trim();
}

async function fetchYtInitialData(url) {
  let html = "";
  let lastErr = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await sleep(500 * attempt);
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(12000),
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9",
          Connection: "close",
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      html = await res.text();
      lastErr = null;
      break;
    } catch (err) {
      lastErr = err;
    }
  }
  if (lastErr) throw lastErr;

  const marker = "var ytInitialData = ";
  const start = html.indexOf(marker);
  if (start < 0) return null;
  const jsonStart = start + marker.length;
  const end = html.indexOf(";</script>", jsonStart);
  if (end < 0) return null;

  try {
    return JSON.parse(html.slice(jsonStart, end));
  } catch {
    return null;
  }
}

/**
 * Search YouTube specifically for public playlists (sp=EgIQAw%3D%3D => type=playlist)
 * Returns [{ pid, title }] filtered by strict era title purity!
 */
async function searchPurePlaylists(query, era) {
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=EgIQAw%3D%3D&hl=en&gl=US`;
  const data = await fetchYtInitialData(url);
  if (!data) return [];

  const found = [];
  const seen = new Set();
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (node.playlistRenderer?.playlistId) {
      const pid = node.playlistRenderer.playlistId;
      const title = cleanTitle(
        node.playlistRenderer.title?.simpleText ||
          node.playlistRenderer.title?.runs?.map((r) => r.text).join("") ||
          ""
      );
      if (
        typeof pid === "string" &&
        pid.length >= 12 &&
        !seen.has(pid) &&
        isPlaylistTitlePure(title, era)
      ) {
        seen.add(pid);
        found.push({ pid, title });
      }
      return;
    }
    if (
      node.lockupViewModel?.contentType === "LOCKUP_CONTENT_TYPE_PLAYLIST" &&
      node.lockupViewModel?.contentId
    ) {
      const pid = node.lockupViewModel.contentId;
      const title = cleanTitle(
        node.lockupViewModel.metadata?.lockupMetadataViewModel?.title?.content || ""
      );
      if (
        typeof pid === "string" &&
        pid.length >= 12 &&
        !seen.has(pid) &&
        isPlaylistTitlePure(title, era)
      ) {
        seen.add(pid);
        found.push({ pid, title });
      }
      return;
    }
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
    } else {
      for (const val of Object.values(node)) walk(val);
    }
  };
  walk(data);
  return found;
}

/** Extract up to 100 curated videos from a single public playlist page */
async function fetchPlaylistVideos(playlistId) {
  const url = `https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}&hl=en&gl=US`;
  const data = await fetchYtInitialData(url);
  if (!data) return [];

  const results = [];
  const walk = (node) => {
    if (!node || typeof node !== "object") return;

    if (
      node.lockupViewModel &&
      node.lockupViewModel.contentType === "LOCKUP_CONTENT_TYPE_VIDEO"
    ) {
      const lm = node.lockupViewModel;
      const videoId = lm.contentId;
      const title = cleanTitle(
        lm.metadata?.lockupMetadataViewModel?.title?.content || ""
      );
      let durText = "";
      const overlays = lm.contentImage?.thumbnailViewModel?.overlays || [];
      for (const ov of overlays) {
        const badges =
          ov?.thumbnailBottomOverlayViewModel?.badges ||
          ov?.thumbnailOverlayBadgeViewModel?.thumbnailBadges ||
          [];
        for (const b of badges) {
          const txt = b?.thumbnailBadgeViewModel?.text;
          if (txt && /^\d+:\d{2}(:\d{2})?$/.test(txt.trim())) {
            durText = txt.trim();
            break;
          }
        }
        if (durText) break;
      }
      const lengthSec = parseDurationText(durText) || 180;
      if (
        typeof videoId === "string" &&
        /^[A-Za-z0-9_-]{11}$/.test(videoId) &&
        title &&
        !/^\[(Deleted|Private) video\]$/i.test(title) &&
        lengthSec >= 18 &&
        lengthSec <= 7200
      ) {
        results.push({ videoId, title, durationHint: lengthSec });
      }
      return;
    }

    if (node.playlistVideoRenderer?.videoId) {
      const vr = node.playlistVideoRenderer;
      const videoId = vr.videoId;
      const title = cleanTitle(
        vr.title?.runs?.map((r) => r.text).join("") || vr.title?.simpleText || ""
      );
      const lengthSec =
        Number(vr.lengthSeconds || 0) ||
        parseDurationText(
          vr.lengthText?.simpleText ||
            vr.lengthText?.runs?.map((r) => r.text).join("") ||
            ""
        );
      if (
        typeof videoId === "string" &&
        /^[A-Za-z0-9_-]{11}$/.test(videoId) &&
        title &&
        !/^\[(Deleted|Private) video\]$/i.test(title) &&
        lengthSec >= 18 &&
        lengthSec <= 7200
      ) {
        results.push({ videoId, title, durationHint: lengthSec });
      }
      return;
    }

    if (Array.isArray(node)) {
      for (const item of node) walk(item);
    } else {
      for (const val of Object.values(node)) walk(val);
    }
  };
  walk(data);
  return results;
}

/** Standard video search fallback (also checks publishedTimeText for 2020s purity!) */
async function fetchPublicVideoSearch(query, era) {
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&hl=en&gl=US`;
  const data = await fetchYtInitialData(url);
  if (!data) return [];

  const results = [];
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (node.videoRenderer?.videoId) {
      const vr = node.videoRenderer;
      const videoId = vr.videoId;
      const title = cleanTitle(
        vr.title?.runs?.map((r) => r.text).join("") || vr.title?.simpleText || ""
      );
      const lengthText =
        vr.lengthText?.simpleText ||
        vr.lengthText?.runs?.map((r) => r.text).join("") ||
        "";
      const publishedText =
        vr.publishedTimeText?.simpleText ||
        vr.publishedTimeText?.runs?.map((r) => r.text).join("") ||
        "";

      // For 2020s direct search: reject anything uploaded >= 7 years ago (pre-2020!)
      if (era === "2020s" && publishedText) {
        const yrsAgo = publishedText.match(/(\d+)\s+years?\s+ago/i);
        if (yrsAgo && Number(yrsAgo[1]) >= 7) return;
      }

      const dur = parseDurationText(lengthText);
      if (
        typeof videoId === "string" &&
        /^[A-Za-z0-9_-]{11}$/.test(videoId) &&
        title &&
        dur >= 18 &&
        dur <= 7200
      ) {
        results.push({ videoId, title, durationHint: dur });
      }
      return;
    }
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
    } else {
      for (const val of Object.values(node)) walk(val);
    }
  };
  walk(data);
  return results;
}

function loadStarterSeeds() {
  const tsPath = path.join(ROOT, "src", "data", "catalog.ts");
  if (!fs.existsSync(tsPath)) return [];
  const src = fs.readFileSync(tsPath, "utf8");
  const seeds = [];
  const regex =
    /\{\s*id:\s*"([^"]+)",\s*channelNumber:\s*(\d+),\s*videoId:\s*"([^"]+)",\s*title:\s*"((?:[^"\\]|\\.)*)",\s*year:\s*(\d+),\s*era:\s*"([^"]+)",\s*category:\s*"([^"]+)",\s*durationHint:\s*(\d+)\s*\}/g;
  let m;
  while ((m = regex.exec(src)) !== null) {
    seeds.push({
      id: m[1],
      channelNumber: Number(m[2]),
      videoId: m[3],
      title: m[4].replace(/\\"/g, '"'),
      year: Number(m[5]),
      era: m[6],
      category: m[7],
      durationHint: Number(m[8]),
    });
  }
  return seeds;
}

async function runWithConcurrency(tasks, limit = 4) {
  const results = [];
  let idx = 0;
  async function worker() {
    while (idx < tasks.length) {
      const cur = idx++;
      results[cur] = await tasks[cur]();
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return results;
}

async function checkVideoAlive(videoId) {
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`,
      { signal: AbortSignal.timeout(8000) }
    );
    return res.ok;
  } catch {
    return true;
  }
}

async function pruneExisting() {
  console.log("Pruning unavailable videos across public/data/*.json...");
  for (const era of ERA_ORDER) {
    if (ONLY_ERA && ONLY_ERA !== era) continue;
    const file = path.join(DATA_DIR, `${era}.json`);
    if (!fs.existsSync(file)) continue;
    const payload = JSON.parse(fs.readFileSync(file, "utf8"));
    const clips = payload.clips || [];
    const checks = await runWithConcurrency(
      clips.map((c) => async () => ((await checkVideoAlive(c.videoId)) ? c : null)),
      12
    );
    const alive = checks.filter(Boolean);
    const removed = clips.length - alive.length;
    payload.clips = alive.map((c, i) => ({
      ...c,
      channelNumber: CHANNEL_BASE[era] + i,
    }));
    payload.updatedAt = new Date().toISOString();
    payload.count = payload.clips.length;
    fs.writeFileSync(file, JSON.stringify(payload));
    console.log(`  ${era}: kept ${alive.length}, pruned ${removed}`);
  }
}

async function syncAll() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const seeds = loadStarterSeeds();
  console.log(
    `Starting TeleWarp Decade-Pure Sync (target >= ${TARGET_PER_CAT}/cat, global cross-era dedup ON)...`
  );
  void API_KEY;

  // Global cross-era videoId registry: guarantees ZERO shared videoIds across eras!
  const globalSeenIds = new Set();
  const seedEraByVid = new Map();
  for (const s of seeds) {
    seedEraByVid.set(s.videoId, s.era);
  }

  // First pass: load & strictly filter existing clips across ALL 4 eras in chronological order
  // so an earlier era's videoId can NEVER sneak into a later era (especially 2020s)
  const preloadedByEra = {};
  for (const era of ERA_ORDER) {
    const existingFile = path.join(DATA_DIR, `${era}.json`);
    const existingClips =
      era === "2020s" && FRESH_2020S
        ? []
        : fs.existsSync(existingFile)
          ? JSON.parse(fs.readFileSync(existingFile, "utf8")).clips || []
          : [];

    const kept = [];
    for (const clip of [...seeds.filter((s) => s.era === era), ...existingClips]) {
      // Never allow a seed belonging to a different era
      const seedOwner = seedEraByVid.get(clip.videoId);
      if (seedOwner && seedOwner !== era) continue;
      // Global uniqueness across all 4 eras
      if (globalSeenIds.has(clip.videoId)) continue;
      if (!isDecadePure(clip.title, era)) continue;
      globalSeenIds.add(clip.videoId);
      kept.push(clip);
    }
    preloadedByEra[era] = kept;
    console.log(`  [preload] ${era}: kept ${kept.length} pure & globally unique clips`);
  }

  const manifest = {
    updatedAt: new Date().toISOString(),
    totalClips: 0,
    eras: {},
  };

  for (const era of ERA_ORDER) {
    const eraClips = preloadedByEra[era];
    const catCounts = Object.fromEntries(CATEGORIES.map((c) => [c, 0]));
    for (const c of eraClips) {
      catCounts[c.category] = (catCounts[c.category] || 0) + 1;
    }

    if (!ONLY_ERA || ONLY_ERA === era) {
      const seenPlaylists = new Set();
      let seq = eraClips.length;

      const addHits = (category, hits, queryContext) => {
        for (const hit of hits) {
          if (globalSeenIds.has(hit.videoId)) continue;
          const seedOwner = seedEraByVid.get(hit.videoId);
          if (seedOwner && seedOwner !== era) continue;
          if (!isDecadePure(hit.title, era)) continue;
          globalSeenIds.add(hit.videoId);
          seq += 1;
          catCounts[category] += 1;
          eraClips.push({
            id: `${era}-${String(seq).padStart(5, "0")}`,
            channelNumber: CHANNEL_BASE[era] + eraClips.length,
            videoId: hit.videoId,
            title: hit.title,
            year: inferYearForEra(hit.title, era, queryContext, seq),
            era,
            category,
            durationHint: hit.durationHint,
          });
        }
      };

      const categoryTasks = CATEGORIES.map((category) => async () => {
        if (catCounts[category] >= TARGET_PER_CAT) return;

        const themes = getThemesForEra(era, category);
        const years = ERA_YEARS[era];
        const candidatePlaylists = [];

        // PHASE 1: Year-specific pure playlists (e.g. "2024 official movie trailers", "2023 NBA highlights")
        // Searching by exact year first yields dramatically purer playlists than generic decade queries!
        for (let yIdx = years.length - 1; yIdx >= 0 && catCounts[category] < TARGET_PER_CAT; yIdx--) {
          const yr = years[yIdx];
          for (let tIdx = 0; tIdx < themes.length && catCounts[category] < TARGET_PER_CAT; tIdx++) {
            const pq = `${yr} ${themes[tIdx]}`;
            try {
              await sleep(110);
              const playlists = await searchPurePlaylists(pq, era);
              for (const pl of playlists) {
                if (!seenPlaylists.has(pl.pid)) {
                  seenPlaylists.add(pl.pid);
                  candidatePlaylists.push({ pid: pl.pid, context: `${yr} ${pl.title}` });
                }
              }
            } catch {
              // Continue
            }

            while (candidatePlaylists.length > 0 && catCounts[category] < TARGET_PER_CAT) {
              const { pid, context } = candidatePlaylists.shift();
              try {
                await sleep(100);
                const vids = await fetchPlaylistVideos(pid);
                addHits(category, vids, context);
              } catch {
                // Skip broken playlist
              }
            }
          }
        }

        // PHASE 2: Decade-tagged pure playlists if still below target
        for (let i = 0; i < themes.length && catCounts[category] < TARGET_PER_CAT; i++) {
          const pq = `${era} ${themes[i]}`;
          try {
            await sleep(110);
            const playlists = await searchPurePlaylists(pq, era);
            for (const pl of playlists) {
              if (catCounts[category] >= TARGET_PER_CAT) break;
              if (seenPlaylists.has(pl.pid)) continue;
              seenPlaylists.add(pl.pid);
              await sleep(100);
              const vids = await fetchPlaylistVideos(pl.pid);
              addHits(category, vids, `${era} ${pl.title}`);
            }
          } catch {
            // Continue
          }
        }

        // PHASE 3: Direct year-specific video search fallback (checks upload age for 2020s!)
        for (let yIdx = years.length - 1; yIdx >= 0 && catCounts[category] < TARGET_PER_CAT; yIdx--) {
          const yr = years[yIdx];
          for (let i = 0; i < themes.length && catCounts[category] < TARGET_PER_CAT; i++) {
            const vq = `${yr} ${themes[i]}`;
            try {
              await sleep(120);
              const vids = await fetchPublicVideoSearch(vq, era);
              addHits(category, vids, vq);
            } catch {
              // Continue
            }
          }
        }

        console.log(`  [${era}/${category}] -> ${catCounts[category]} pure shows`);
      });

      await runWithConcurrency(categoryTasks, 4);
    }

    const finalCounts = {};
    const finalClips = eraClips.map((clip, i) => {
      finalCounts[clip.category] = (finalCounts[clip.category] || 0) + 1;
      return {
        ...clip,
        channelNumber: CHANNEL_BASE[era] + i,
      };
    });

    const outPayload = {
      era,
      updatedAt: new Date().toISOString(),
      count: finalClips.length,
      categoryCounts: finalCounts,
      clips: finalClips,
    };

    fs.writeFileSync(
      path.join(DATA_DIR, `${era}.json`),
      JSON.stringify(outPayload)
    );

    manifest.eras[era] = {
      count: finalClips.length,
      categoryCounts: finalCounts,
    };
    manifest.totalClips += finalClips.length;
    console.log(`✓ ${era}: ${finalClips.length} pure broadcasts -> public/data/${era}.json`);
    console.log("  breakdown:", JSON.stringify(finalCounts));
  }

  fs.writeFileSync(
    path.join(DATA_DIR, "manifest.json"),
    JSON.stringify(manifest, null, 2)
  );
  console.log(`\nDone! Total globally unique broadcasts across all 4 eras: ${manifest.totalClips}`);
}

if (PRUNE_ONLY) {
  pruneExisting().catch((e) => {
    console.error(e);
    process.exit(1);
  });
} else {
  syncAll().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
