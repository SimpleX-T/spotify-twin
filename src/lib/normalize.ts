import { LISTENS, MONTHS, SIGNS, type Listens, type Sign } from "./types";

/** Levenshtein distance — small, used for fuzzy-fixing OCR output. */
export function lev(a: string, b: string): number {
  a = a.toLowerCase();
  b = b.toLowerCase();
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

function closest<T extends string>(input: string, list: readonly T[], maxRatio = 0.34): T | null {
  const s = input.trim();
  if (!s) return null;
  let best: T | null = null;
  let bestD = Infinity;
  for (const item of list) {
    const d = lev(s, item);
    if (d < bestD) {
      bestD = d;
      best = item;
    }
  }
  return best && bestD <= Math.max(1, Math.round(best.length * maxRatio)) ? best : null;
}

export const normSign = (s: string | null | undefined): Sign | null => (s ? closest(s, SIGNS) : null);
export const normListens = (s: string | null | undefined): Listens | null =>
  s ? closest(s.replace(/\s+/g, " "), LISTENS) : null;

/** "April 2022" | "Apr 2022" → "2022-04" */
export function normJoined(s: string | null | undefined): string | null {
  if (!s) return null;
  const m = s.match(/([A-Za-z]{3,})\.?\s*(\d{4})/);
  if (!m) return null;
  const word = m[1].toLowerCase();
  let idx = MONTHS.findIndex((mo) => mo.toLowerCase().startsWith(word.slice(0, 3)));
  if (idx < 0) {
    const c = closest(m[1], MONTHS);
    idx = c ? MONTHS.indexOf(c) : -1;
  }
  if (idx < 0) return null;
  return `${m[2]}-${String(idx + 1).padStart(2, "0")}`;
}

export function fmtJoined(ym: string | null | undefined): string {
  if (!ym) return "—";
  const [y, m] = ym.split("-");
  return `${MONTHS[Number(m) - 1]} ${y}`;
}

/** Normalise an artist name so both twins' screens hash the same. */
export function normArtist(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/^the\s+/, "")
    .replace(/[^a-z0-9\u0400-\u04ff\u3040-\u30ff\u4e00-\u9fff]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}
