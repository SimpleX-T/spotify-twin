import { MONTHS, SIGNS, type TwinCard } from "../types";
import { normJoined, normListens, normSign } from "../normalize";

/**
 * Parses raw Tesseract OCR text from a Wrapped "My Audio Twin" card screenshot.
 *
 * Typical OCR output looks like:
 *   My Audio Twin
 *   Located close to:
 *   Almaty, Kazakhstan
 *   Age          Star sign
 *   26           Pisces
 *   Usually listens   Joined Spotify
 *   Late night        April 2022
 *
 * Also handles column-ordered OCR (where Tesseract reads left column then right column).
 */
export function parseCardOcr(rawText: string): TwinCard {
  const text = rawText.replace(/\r/g, "\n");
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  // 1. Location: line right after "Located close to" (or inline)
  let city: string | null = null;
  let country: string | null = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/located\s*close\s*to/i.test(line)) {
      const inline = line.replace(/.*located\s*close\s*to:?\s*/i, "").trim();
      const candidate = inline.length >= 3 ? inline : lines[i + 1] ?? "";
      const parsed = splitCityCountry(candidate);
      city = parsed.city;
      country = parsed.country;
      break;
    }
  }
  // Fallback: look for a "City, Country" line if header was garbled by OCR
  if (!city) {
    for (const line of lines) {
      if (/spotify\.com|wrapped|audio twin/i.test(line)) continue;
      if (/^[A-Za-z\u00C0-\u024F\s.'-]{2,},\s*[A-Za-z\u00C0-\u024F\s.'-]{2,}$/.test(line)) {
        const parsed = splitCityCountry(line);
        city = parsed.city;
        country = parsed.country;
        break;
      }
    }
  }

  // 2. Age: look near "Age" label, or standalone 2-digit number (18-99)
  let age: number | null = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/\bage\b/i.test(line)) {
      const inlineNum = line.match(/\bage\b[^0-9]{0,12}(\d{2})\b/i);
      if (inlineNum) {
        age = Number(inlineNum[1]);
        break;
      }
      // Check next 2 lines for a 2-digit age
      for (let j = i + 1; j <= Math.min(i + 2, lines.length - 1); j++) {
        const m = lines[j].match(/\b(\d{2})\b/);
        if (m) {
          const n = Number(m[1]);
          if (n >= 16 && n <= 99) {
            age = n;
            break;
          }
        }
      }
      if (age !== null) break;
    }
  }
  if (age === null) {
    // Fallback: standalone 2-digit line not part of a 4-digit year
    for (const line of lines) {
      const m = line.match(/(?:^|\s)(\d{2})(?:\s|$)/);
      if (m) {
        const n = Number(m[1]);
        if (n >= 18 && n <= 89) {
          age = n;
          break;
        }
      }
    }
  }

  // 3. Star sign: search tokens across lines after "Star sign" or anywhere in text
  let sign = null;
  const signIdx = lines.findIndex((l) => /star\s*sign/i.test(l));
  const searchPool =
    signIdx >= 0
      ? [...lines.slice(signIdx, signIdx + 4), ...lines]
      : lines;

  outerSign: for (const line of searchPool) {
    const tokens = line.split(/[^A-Za-z]+/).filter((t) => t.length >= 3);
    for (const tok of tokens) {
      if (/^(star|sign|age|late|night|morning|afternoon|evening|joined|spotify|located|close|audio|twin|wrapped)$/i.test(tok)) {
        continue;
      }
      // Check exact or close match against SIGNS
      const matched = normSign(tok);
      if (matched) {
        // Guard against short month/word collisions (e.g. "May", "Mar")
        if (tok.length <= 3 && !SIGNS.some((s) => s.toLowerCase() === tok.toLowerCase())) {
          continue;
        }
        sign = matched;
        break outerSign;
      }
    }
  }

  // 4. Joined Spotify: look for "<Month> <YYYY>"
  let joinedYm: string | null = null;
  const monthYearRegex = /([A-Za-z]{3,12})\.?\s+(20\d{2})/g;
  for (const match of text.matchAll(monthYearRegex)) {
    const candidate = normJoined(`${match[1]} ${match[2]}`);
    if (candidate) {
      joinedYm = candidate;
      break;
    }
  }
  if (!joinedYm) {
    // Fallback near "Joined" label even if month got slightly garbled
    const joinedIdx = lines.findIndex((l) => /joined/i.test(l));
    if (joinedIdx >= 0) {
      for (const l of lines.slice(joinedIdx, joinedIdx + 3)) {
        const candidate = normJoined(l);
        if (candidate) {
          joinedYm = candidate;
          break;
        }
      }
    }
  }

  // 5. Usually listens: Morning | Afternoon | Evening | Late night
  let listens = null;
  const listensRegex = /\b(late\s*n[il1]ght|morn[il1]ng|afternoon|even[il1]ng)\b/i;
  const directListens = text.match(listensRegex);
  if (directListens) {
    listens = normListens(directListens[1].replace(/[1l](?=ght|ng)/gi, "i"));
  }
  if (!listens) {
    const listensIdx = lines.findIndex((l) => /usually\s*listens/i.test(l));
    if (listensIdx >= 0) {
      for (const l of lines.slice(listensIdx + 1, listensIdx + 4)) {
        // Strip month+year from right column if on the same line
        const cleaned = l.replace(/[A-Za-z]{3,12}\.?\s*20\d{2}/, "").trim();
        const candidate = normListens(cleaned);
        if (candidate) {
          listens = candidate;
          break;
        }
      }
    }
  }
  // Extra fallback: scan tokens for single-word time slots
  if (!listens) {
    for (const line of lines) {
      const cleaned = line
        .replace(new RegExp(`\\b(?:${MONTHS.join("|")})\\s*20\\d{2}`, "i"), "")
        .trim();
      const cand = normListens(cleaned);
      if (cand) {
        listens = cand;
        break;
      }
    }
  }

  return {
    city,
    country,
    age,
    sign,
    listens,
    joinedYm,
  };
}

function splitCityCountry(raw: string): { city: string | null; country: string | null } {
  const cleaned = raw.replace(/[|•·]/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) return { city: null, country: null };
  const parts = cleaned.split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return {
      city: parts.slice(0, -1).join(", "),
      country: parts[parts.length - 1],
    };
  }
  return { city: cleaned, country: null };
}
