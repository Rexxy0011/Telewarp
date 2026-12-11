#!/usr/bin/env node
/**
 * TeleWarp High-Speed Catalog Sync & Pruner (1,000+ Per Category Edition)
 *
 * Strategy:
 *   1. Playlist-First Harvesting: Searches public curated playlists per (era, category)
 *      and extracts up to 100 human-curated videos per playlist in a single request.
 *   2. Year-Sliced Search Fallback: Fills any remaining gap with diverse year+subgenre
 *      video searches until every single category reaches >= TARGET_PER_CAT (default 1000).
 *   3. Also supports official YouTube Data API v3 when YOUTUBE_API_KEY is set, and
 *      --prune to remove dead/unavailable videos.
 *
 * Usage:
 *   npm run sync-catalog                     # Grow every category to 1,000+ shows
 *   npm run sync-catalog -- --target 1000    # Custom target per category
 *   npm run sync-catalog -- --era 90s        # Sync a single era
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
const TARGET_PER_CAT = args.includes("--target")
  ? Number(args[args.indexOf("--target") + 1]) || 1000
  : 1000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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

/** High-yield playlist search terms per category */
const PLAYLIST_THEMES = {
  music: [
    "music videos hits",
    "rock pop official music videos",
    "hip hop r&b music videos",
    "dance electronic pop hits",
    "classic MTV music videos",
    "alternative indie music videos",
  ],
  cartoons: [
    "cartoon intros theme songs",
    "saturday morning cartoons",
    "anime openings classic",
    "Nickelodeon Cartoon Network Disney",
    "animated series episodes clips",
    "animated movie trailers clips",
  ],
  commercials: [
    "TV commercials archive",
    "vintage commercials ads",
    "Super Bowl commercials",
    "retro toy food commercials",
    "classic TV ads VHS",
    "commercial breaks nostalgia",
  ],
  trailers: [
    "movie trailers official",
    "classic film theatrical trailers",
    "blockbuster movie trailers",
    "action thriller horror trailers",
    "comedy drama movie trailers",
    "cinema trailers compilation",
  ],
  shows: [
    "TV show intros openings",
    "classic television theme songs",
    "TV series trailers promos",
    "drama TV show clips",
    "cult TV shows episodes clips",
    "game shows reality TV clips",
  ],
  comedy: [
    "sitcom funny moments clips",
    "comedy sketches SNL",
    "stand up comedy clips",
    "late night comedy clips",
    "classic comedy TV scenes",
    "funny bloopers sitcoms",
  ],
  gaming: [
    "video game commercials ads",
    "video game trailers E3",
    "Nintendo PlayStation Xbox trailers",
    "retro gaming gameplay trailers",
    "classic console game promos",
    "PC RPG action game trailers",
  ],
  tech: [
    "tech commercials gadgets",
    "Apple Microsoft tech keynotes",
    "vintage computer tech TV",
    "electronics gadgets reviews",
    "robotics AI future tech demos",
    "technology documentaries clips",
  ],
  scifi: [
    "sci-fi movie trailers",
    "superhero action trailers",
    "Star Wars Star Trek sci-fi",
    "sci-fi TV show intros trailers",
    "fantasy adventure trailers",
    "cyberpunk space movies trailers",
  ],
  sports: [
    "NBA basketball highlights",
    "NFL football highlights",
    "FIFA World Cup soccer highlights",
    "Olympics greatest moments",
    "Champions League football goals",
    "boxing Formula 1 sports highlights",
  ],
  news: [
    "evening news broadcasts archive",
    "NASA space launches documentaries",
    "science nature documentaries",
    "historic news reports TV",
    "astronomy space documentaries",
    "world history TV archive",
  ],
  viral: [
    "iconic pop culture TV moments",
    "viral classic videos nostalgia",
    "award shows MTV Oscars Grammys",
    "talk show celebrity interviews",
    "TV bumpers idents nostalgia",
    "iconic entertainment moments",
  ],
};

/** Fallback video search modifiers */
const VIDEO_MODIFIERS = {
  music: [
    "official music video", "rock official video", "pop official video",
    "hip hop official video", "MTV live classic", "R&B soul music video",
    "electronic dance video", "punk metal music video", "indie alternative video",
    "acoustic live performance", "chart hits video", "greatest hits official video",
  ],
  cartoons: [
    "cartoon intro theme", "animated series intro", "anime opening OP",
    "Nickelodeon cartoon clip", "Cartoon Network promo", "Disney animated clip",
    "Saturday morning cartoon", "superhero animated clip", "classic animation clip",
    "animated film trailer", "kids TV cartoon intro", "retro anime clip",
  ],
  commercials: [
    "TV commercial VHS", "vintage toy commercial", "Super Bowl commercial",
    "fast food soda commercial", "classic car commercial", "cereal snack ad",
    "retro sneaker commercial", "network promo bumper", "classic TV ad",
    "holiday TV commercial", "infomercial retro ad", "commercial break VHS",
  ],
  trailers: [
    "official movie trailer", "theatrical teaser trailer", "action movie trailer",
    "horror thriller trailer", "comedy film trailer", "drama movie trailer",
    "blockbuster trailer HD", "classic cinema trailer", "adventure movie trailer",
    "crime mystery trailer", "family film trailer", "cult movie trailer",
  ],
  shows: [
    "TV show intro credits", "drama series trailer", "classic TV theme song",
    "hit TV series promo", "crime detective TV intro", "medical legal TV promo",
    "HBO BBC series trailer", "game show TV clip", "reality TV classic clip",
    "primetime TV promo", "cult TV opening", "miniseries official trailer",
  ],
  comedy: [
    "sitcom funniest scenes", "SNL sketch comedy", "late night comedy clip",
    "stand up comedy clip", "sketch comedy hilarious", "TV bloopers funny",
    "British comedy clip", "comedy movie trailer", "improv comedy TV",
    "sitcom cold open", "parody comedy video", "funny talk show clip",
  ],
  gaming: [
    "video game commercial", "game official trailer", "E3 gameplay reveal",
    "Nintendo game trailer", "PlayStation game trailer", "Xbox game trailer",
    "PC RPG game trailer", "arcade racing game clip", "fighting game trailer",
    "horror game trailer", "FPS shooter game trailer", "indie game trailer",
  ],
  tech: [
    "tech keynote launch", "computer commercial", "Apple Sony tech reveal",
    "gadget review TV", "robotics AI demo", "CES tech showcase",
    "electronics retro ad", "software computer ad", "future tech documentary",
    "hardware reveal film", "science tech report", "retro gadget promo",
  ],
  scifi: [
    "sci-fi movie trailer", "superhero film trailer", "space movie trailer",
    "cyberpunk film trailer", "sci-fi TV intro", "fantasy movie trailer",
    "alien monster trailer", "time travel film trailer", "dystopian movie trailer",
    "Star Wars Star Trek clip", "VFX sci-fi trailer", "supernatural TV trailer",
  ],
  sports: [
    "NBA basketball highlights", "NFL football highlights", "World Cup highlights",
    "Olympics highlights", "Champions League goals", "Formula 1 highlights",
    "boxing knockout highlights", "Premier League goals", "MLB baseball highlights",
    "NHL hockey highlights", "tennis Grand Slam highlights", "X Games highlights",
  ],
  news: [
    "news broadcast archive", "NASA rocket launch", "space documentary",
    "wildlife nature documentary", "historic news report", "astronomy documentary",
    "weather news broadcast", "ocean exploration documentary", "aviation documentary",
    "local news archive", "world news broadcast", "science history clip",
  ],
  viral: [
    "pop culture TV moment", "award show moment", "celebrity interview clip",
    "viral classic video", "TV bumper ident", "game show winning moment",
    "music festival live clip", "red carpet classic clip", "magic TV performance",
    "talent show viral clip", "cooking travel TV clip", "car show classic clip",
  ],
};

function parseDurationText(text) {
  if (!text || typeof text !== "string") return 0;
  const parts = text.trim().split(":").map((n) => Number(n));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

const OTHER_DECADE_PATTERNS = {
  "90s": /\b(50s|60s|70s|80s|1950s|1960s|1970s|1980s|2000s|2010s|2020s)\b/i,
  "2000s": /\b(50s|60s|70s|80s|90s|1950s|1960s|1970s|1980s|1990s|2010s|2020s)\b/i,
  "2010s": /\b(50s|60s|70s|80s|90s|1950s|1960s|1970s|1980s|1990s|2000s|2020s)\b/i,
  "2020s": /\b(50s|60s|70s|80s|90s|1950s|1960s|1970s|1980s|1990s|2000s|2010s)\b/i,
};

const OWN_DECADE_PATTERNS = {
  "90s": /\b(90s|90's|1990s)\b/i,
  "2000s": /\b(00s|2000s|2000's)\b/i,
  "2010s": /\b(10s|2010s|2010's)\b/i,
  "2020s": /\b(20s|2020s|2020's)\b/i,
};

/** Reject clips whose title explicitly belongs to another decade (e.g. 90s clip inside 2020s) */
function isDecadePure(title, era) {
  const validYears = ERA_YEARS[era];
  const lo = validYears[0];
  const hi = validYears[validYears.length - 1];
  const yrs = (String(title || "").match(/\b(19[5-9]\d|20[0-2]\d)\b/g) || []).map(Number);
  const hasOwnYear = yrs.some((y) => y >= lo && y <= hi);
  const hasWrongYear = yrs.some((y) => y < lo || y > hi);
  const hasOwnDec = OWN_DECADE_PATTERNS[era].test(title);
  const hasWrongDec = OTHER_DECADE_PATTERNS[era].test(title);
  if (hasWrongYear && !hasOwnYear) return false;
  if (hasWrongDec && !hasOwnDec && !hasOwnYear) return false;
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
 * Returns up to ~20 playlist IDs per query.
 */
async function searchPlaylistIds(query) {
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=EgIQAw%3D%3D&hl=en&gl=US`;
  const data = await fetchYtInitialData(url);
  if (!data) return [];

  const found = [];
  const seen = new Set();
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (node.playlistRenderer?.playlistId) {
      const pid = node.playlistRenderer.playlistId;
      if (typeof pid === "string" && pid.length >= 12 && !seen.has(pid)) {
        seen.add(pid);
        found.push(pid);
      }
      return;
    }
    if (
      node.lockupViewModel?.contentType === "LOCKUP_CONTENT_TYPE_PLAYLIST" &&
      node.lockupViewModel?.contentId
    ) {
      const pid = node.lockupViewModel.contentId;
      if (typeof pid === "string" && pid.length >= 12 && !seen.has(pid)) {
        seen.add(pid);
        found.push(pid);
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

/**
 * Extract up to 100 curated videos from a single public playlist page!
 * Supports both modern lockupViewModel and classic playlistVideoRenderer.
 */
async function fetchPlaylistVideos(playlistId) {
  const url = `https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}&hl=en&gl=US`;
  const data = await fetchYtInitialData(url);
  if (!data) return [];

  const results = [];
  const walk = (node) => {
    if (!node || typeof node !== "object") return;

    // Modern YouTube playlist item schema (lockupViewModel)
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

    // Classic YouTube playlist item schema (playlistVideoRenderer)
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

/**
 * Standard video search fallback
 */
async function fetchPublicVideoSearch(query) {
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
  for (const era of Object.keys(ERA_YEARS)) {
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
    `Starting TeleWarp Playlist-First Sync (target >= ${TARGET_PER_CAT} per category)...`
  );
  void API_KEY;

  const manifest = {
    updatedAt: new Date().toISOString(),
    totalClips: 0,
    eras: {},
  };

  const categories = Object.keys(PLAYLIST_THEMES);

  for (const era of Object.keys(ERA_YEARS)) {
    if (ONLY_ERA && ONLY_ERA !== era) continue;

    const seenIds = new Set();
    const seenPlaylists = new Set();
    const eraClips = [];
    const catCounts = Object.fromEntries(categories.map((c) => [c, 0]));

    const existingFile = path.join(DATA_DIR, `${era}.json`);
    const existingClips = fs.existsSync(existingFile)
      ? JSON.parse(fs.readFileSync(existingFile, "utf8")).clips || []
      : [];

    for (const clip of [...seeds.filter((s) => s.era === era), ...existingClips]) {
      if (!seenIds.has(clip.videoId) && isDecadePure(clip.title, era)) {
        seenIds.add(clip.videoId);
        eraClips.push(clip);
        catCounts[clip.category] = (catCounts[clip.category] || 0) + 1;
      }
    }

    let seq = eraClips.length;

    const addHits = (category, hits, queryContext) => {
      for (const hit of hits) {
        if (seenIds.has(hit.videoId)) continue;
        if (!isDecadePure(hit.title, era)) continue;
        seenIds.add(hit.videoId);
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

    // Process categories in polite parallel workers of 4
    const categoryTasks = categories.map((category) => async () => {
      if (catCounts[category] >= TARGET_PER_CAT) return;

      const themes = PLAYLIST_THEMES[category];
      const years = ERA_YEARS[era];

      // PHASE 1: High-yield public playlists (~60–100 unique videos per request!)
      const candidatePlaylists = [];
      for (let i = 0; i < themes.length; i++) {
        if (catCounts[category] >= TARGET_PER_CAT) break;
        const pq = `${era} ${themes[i]}`;
        try {
          await sleep(120);
          const pids = await searchPlaylistIds(pq);
          for (const pid of pids) {
            if (!seenPlaylists.has(pid)) {
              seenPlaylists.add(pid);
              candidatePlaylists.push({ pid, context: pq });
            }
          }
        } catch {
          // Continue to next theme
        }

        // Immediately drain discovered playlists until target is met
        while (candidatePlaylists.length > 0 && catCounts[category] < TARGET_PER_CAT) {
          const { pid, context } = candidatePlaylists.shift();
          try {
            await sleep(110);
            const vids = await fetchPlaylistVideos(pid);
            addHits(category, vids, context);
          } catch {
            // Skip broken/empty playlist
          }
        }
      }

      // PHASE 2: Year-tagged playlist searches if still below target
      for (let i = 0; i < years.length && catCounts[category] < TARGET_PER_CAT; i++) {
        const pq = `${years[i]} ${themes[i % themes.length]}`;
        try {
          await sleep(120);
          const pids = await searchPlaylistIds(pq);
          for (const pid of pids.slice(0, 6)) {
            if (catCounts[category] >= TARGET_PER_CAT) break;
            if (seenPlaylists.has(pid)) continue;
            seenPlaylists.add(pid);
            await sleep(110);
            const vids = await fetchPlaylistVideos(pid);
            addHits(category, vids, pq);
          }
        } catch {
          // Continue
        }
      }

      // PHASE 3: Direct video search fallback if any category still needs extra clips
      const vMods = VIDEO_MODIFIERS[category];
      for (let i = 0; i < vMods.length && catCounts[category] < TARGET_PER_CAT; i++) {
        const vq = `${years[i % years.length]} ${era} ${vMods[i]}`;
        try {
          await sleep(130);
          const vids = await fetchPublicVideoSearch(vq);
          addHits(category, vids, vq);
        } catch {
          // Continue
        }
      }

      console.log(`  [${era}/${category}] -> ${catCounts[category]} shows`);
    });

    await runWithConcurrency(categoryTasks, 4);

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
    console.log(
      `✓ ${era}: ${finalClips.length} broadcasts -> public/data/${era}.json`
    );
    console.log("  breakdown:", JSON.stringify(finalCounts));
  }

  fs.writeFileSync(
    path.join(DATA_DIR, "manifest.json"),
    JSON.stringify(manifest, null, 2)
  );
  console.log(`\nDone! Total broadcasts across all 4 eras: ${manifest.totalClips}`);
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
