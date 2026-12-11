export type ParsedYouTubeInput =
  | { kind: "playlist"; listId: string }
  | { kind: "video"; videoId: string }
  | null;

/**
 * Parses a pasted YouTube playlist URL, single video URL, or raw ID.
 */
export function parseYouTubeInput(raw: string): ParsedYouTubeInput {
  const input = raw.trim();
  if (!input) return null;

  // Try URL parsing first
  try {
    const normalized = input.startsWith("http") ? input : `https://${input}`;
    const url = new URL(normalized);
    const listId = url.searchParams.get("list");
    if (listId && /^[A-Za-z0-9_-]{10,}$/.test(listId)) {
      return { kind: "playlist", listId };
    }

    const v = url.searchParams.get("v");
    if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) {
      return { kind: "video", videoId: v };
    }

    // youtu.be/<id> or /embed/<id> or /shorts/<id>
    const parts = url.pathname.split("/").filter(Boolean);
    const candidate =
      url.hostname.includes("youtu.be")
        ? parts[0]
        : parts[0] === "embed" || parts[0] === "shorts"
          ? parts[1]
          : null;

    if (candidate && /^[A-Za-z0-9_-]{11}$/.test(candidate)) {
      return { kind: "video", videoId: candidate };
    }
  } catch {
    // Fall through to raw ID detection
  }

  // Raw 11-char YouTube video ID
  if (/^[A-Za-z0-9_-]{11}$/.test(input)) {
    return { kind: "video", videoId: input };
  }

  // Raw YouTube playlist ID (PL..., UU..., RD..., OLAK...)
  if (/^(PL|UU|RD|FL|OLAK)[A-Za-z0-9_-]{10,}$/.test(input)) {
    return { kind: "playlist", listId: input };
  }

  return null;
}
