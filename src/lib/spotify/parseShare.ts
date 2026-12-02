import { normJoined, normListens, normSign } from "../normalize";
import type { Connection, TwinCard } from "../types";

const ALLOWED_HOSTS = new Set([
  "spotify.com",
  "www.spotify.com",
  "open.spotify.com",
  "spotify.link",
]);

export interface SpotifySharePayload {
  sender_name?: string;
  short_sender_name?: string;
  image_alt?: string;
  story_type?: string;
  share_card_id?: string;
  year?: string;
  share_asset?: { image_url?: string };
}

export type ParsedShareResult =
  | {
      ok: true;
      kind: "details";
      senderName: string | null;
      card: TwinCard;
      rawAlt: string;
      shareCardId: string | null;
      imageUrl: string | null;
    }
  | {
      ok: true;
      kind: "connection";
      senderName: string | null;
      connection: Connection;
      rawAlt: string;
      shareCardId: string | null;
      imageUrl: string | null;
    }
  | {
      ok: false;
      error: string;
      storyType?: string | null;
    };

export function validateSpotifyShareUrl(rawUrl: string): URL {
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    throw new Error("Please paste a valid Spotify Wrapped share URL.");
  }
  if (url.protocol !== "https:") {
    throw new Error("Only https:// Spotify links are supported.");
  }
  const host = url.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) {
    throw new Error("Only spotify.com share links are allowed.");
  }
  return url;
}

/**
 * Extracts the JSON object immediately following `"shareData":` from Spotify's
 * Next.js RSC payload (where quotes are backslash-escaped inside JS strings) or
 * from unescaped JSON.
 */
export function extractShareDataFromHtml(html: string): SpotifySharePayload | null {
  // Try escaped RSC string first: \"shareData\":{...}
  const escapedIdx = html.indexOf('\\"shareData\\":');
  if (escapedIdx !== -1) {
    const startBrace = html.indexOf("{", escapedIdx);
    if (startBrace !== -1) {
      const slice = extractBalancedEscapedJson(html, startBrace);
      if (slice) {
        try {
          const unescaped = unescapeRscJson(slice);
          return JSON.parse(unescaped) as SpotifySharePayload;
        } catch {
          // fall through to unescaped extraction
        }
      }
    }
  }

  // Try raw JSON: "shareData":{...}
  const rawIdx = html.indexOf('"shareData":');
  if (rawIdx !== -1) {
    const startBrace = html.indexOf("{", rawIdx);
    if (startBrace !== -1) {
      const slice = extractBalancedRawJson(html, startBrace);
      if (slice) {
        try {
          return JSON.parse(slice) as SpotifySharePayload;
        } catch {
          // fall through
        }
      }
    }
  }

  // Fallback: pull alt text directly from the sharecard <img>
  const altMatch = html.match(/<img[^>]+alt="([^"]+)"[^>]*ShareCardImage|<img[^>]+ShareCardImage[^>]+alt="([^"]+)"/i);
  const alt = altMatch?.[1] || altMatch?.[2];
  if (alt) {
    const decoded = decodeHtmlEntities(alt);
    return {
      image_alt: decoded,
      story_type: /audio twin/i.test(decoded) ? "wrapped-twin" : undefined,
    };
  }

  return null;
}

function extractBalancedRawJson(src: string, start: number): string | null {
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = start; i < src.length; i++) {
    const ch = src[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (inString) {
      if (ch === "\\") escape = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return src.slice(start, i + 1);
    }
  }
  return null;
}

/**
 * Inside Next.js `self.__next_f.push([1, "..."])`, JSON quotes are `\"`,
 * backslashes are `\\`, etc. Scan until the matching `}` outside escaped strings.
 */
function extractBalancedEscapedJson(src: string, start: number): string | null {
  let depth = 0;
  let inString = false;
  for (let i = start; i < src.length; i++) {
    const ch = src[i];
    if (ch === "\\" && i + 1 < src.length) {
      const next = src[i + 1];
      if (next === '"') {
        inString = !inString;
        i++;
        continue;
      }
      // skip escaped backslash or other escape (e.g. \\", \u0026, \n)
      i++;
      continue;
    }
    if (!inString) {
      if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) return src.slice(start, i + 1);
      }
    }
  }
  return null;
}

function unescapeRscJson(escaped: string): string {
  // Wrapping in quotes and JSON.parse cleanly reverses one level of JS string escaping
  return JSON.parse(`"${escaped}"`) as string;
}

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function cleanSenderName(raw?: string): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/^From\s+/i, "").trim();
  return cleaned || null;
}

/**
 * Parses Spotify's Audio Twin details alt text, e.g.:
 * "My audio twin in 2026: Located close to Almaty, Kazakhstan. Age: 26. Star sign: Pisces. Usually listens: Late night. Joined Spotify: April 2022."
 */
export function parseTwinDetailsAlt(alt: string): TwinCard {
  const locMatch = alt.match(/Located\s+close\s+to:?\s*([^.\n]+?)(?:\.|Age:|Star sign:|$)/i);
  let city: string | null = null;
  let country: string | null = null;
  if (locMatch) {
    const rawLoc = locMatch[1].trim().replace(/\.$/, "");
    const parts = rawLoc.split(",").map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2) {
      country = parts[parts.length - 1];
      city = parts.slice(0, -1).join(", ");
    } else if (parts.length === 1) {
      city = parts[0];
    }
  }

  const ageMatch = alt.match(/Age:?\s*(\d{2})/i);
  const age = ageMatch ? Number(ageMatch[1]) : null;

  const signMatch = alt.match(/Star\s*sign:?\s*([A-Za-z]+)/i);
  const sign = normSign(signMatch?.[1]);

  const listensMatch = alt.match(/Usually\s*listens:?\s*([A-Za-z ]+?)(?:\.|Joined|$)/i);
  const listens = normListens(listensMatch?.[1]);

  const joinedMatch = alt.match(/Joined\s*Spotify:?\s*([A-Za-z]{3,}\.?\s*\d{4})/i);
  const joinedYm = normJoined(joinedMatch?.[1]);

  return {
    city,
    country,
    age: age !== null && age >= 13 && age <= 110 ? age : null,
    sign,
    listens,
    joinedYm,
  };
}

/**
 * Parses a "How you're connected" alt text into the two-artist handshake + optional genre/song.
 */
export function parseConnectionAlt(alt: string): Connection {
  const text = alt.trim();
  let artists: [string, string] | null = null;
  let genre: string | null = null;
  let song: string | null = null;

  // Pattern 1: "connected by Artist A and Artist B" / "Artist A → Artist B" / "Artist A to Artist B"
  const withoutPrefix = text.replace(/^[^:]{0,40}:\s*/i, "");
  const arrowMatch = withoutPrefix.match(
    /([^.\n:→↔—]+?)\s*(?:→|->|↔|—)\s*([^.\n:→↔—]+?)(?:\.\s|\.$|$|\n)/
  );
  if (arrowMatch) {
    artists = [arrowMatch[1].trim(), arrowMatch[2].trim()];
  } else {
    const byMatch = text.match(/(?:connected\s+(?:by|through|via)|share\s+a\s+love\s+for|artists?:?)\s+([^.,\n]+?)\s+(?:and|&|to)\s+([^.,\n]+)/i);
    if (byMatch) {
      artists = [byMatch[1].trim(), byMatch[2].trim()];
    }
  }

  const genreMatch = text.match(/(?:shared\s+)?genre:?\s*([^.\n]+)/i);
  if (genreMatch) genre = genreMatch[1].trim();

  const songMatch = text.match(/(?:shared\s+)?(?:song|track):?\s*([^.\n]+)/i);
  if (songMatch) song = songMatch[1].trim();

  return { artists, genre, song, raw: text };
}

export function parseShareHtml(html: string): ParsedShareResult {
  const data = extractShareDataFromHtml(html);
  if (!data) {
    return {
      ok: false,
      error: "Couldn't find Spotify Wrapped card data on that page. Try uploading a screenshot instead.",
    };
  }

  const storyType = data.story_type ?? null;
  const shareCardId = data.share_card_id ?? null;
  const alt = data.image_alt ?? "";
  const senderName = cleanSenderName(data.sender_name || data.short_sender_name);
  const imageUrl = data.share_asset?.image_url ?? null;

  const isTwinStory =
    storyType === "wrapped-twin" ||
    (shareCardId !== null && shareCardId.startsWith("wrapped-twin")) ||
    /audio\s+twin/i.test(alt);

  if (!isTwinStory) {
    const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
    const label = titleMatch?.[1]?.trim() || storyType || "another Wrapped";
    return {
      ok: false,
      error: `That looks like a "${label}" card — please share your "My Audio Twin" or "How you're connected" card instead.`,
      storyType,
    };
  }

  // Decide details card vs connection card
  const looksLikeDetails =
    shareCardId === "wrapped-twin-2" ||
    /Located\s+close\s+to|Star\s*sign|Joined\s*Spotify/i.test(alt);

  if (looksLikeDetails) {
    const card = parseTwinDetailsAlt(alt);
    return {
      ok: true,
      kind: "details",
      senderName,
      card,
      rawAlt: alt,
      shareCardId,
      imageUrl,
    };
  }

  const connection = parseConnectionAlt(alt);
  return {
    ok: true,
    kind: "connection",
    senderName,
    connection,
    rawAlt: alt,
    shareCardId,
    imageUrl,
  };
}

export async function fetchAndParseShareLink(rawUrl: string): Promise<ParsedShareResult> {
  const url = validateSpotifyShareUrl(rawUrl);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    let currentUrl = url;
    let res: Response | null = null;

    // Follow up to 4 redirects, validating host each hop to prevent SSRF
    for (let hop = 0; hop < 4; hop++) {
      res = await fetch(currentUrl.toString(), {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "en-US,en;q=0.9",
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location");
        if (!loc) break;
        const nextUrl = new URL(loc, currentUrl);
        validateSpotifyShareUrl(nextUrl.toString());
        currentUrl = nextUrl;
        continue;
      }
      break;
    }

    if (!res || !res.ok) {
      return {
        ok: false,
        error: `Spotify returned status ${res?.status ?? "error"}. The link may have expired — try uploading a screenshot instead.`,
      };
    }

    const html = await res.text();
    return parseShareHtml(html);
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return {
        ok: false,
        error: "Spotify took too long to respond. Try again or upload a screenshot.",
      };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not fetch that Spotify link.",
    };
  } finally {
    clearTimeout(timer);
  }
}
