import type { Sign } from "./types";

// [sign, start month, start day] in calendar order of start.
const RANGES: [Sign, number, number][] = [
  ["Capricorn", 1, 1],
  ["Aquarius", 1, 20],
  ["Pisces", 2, 19],
  ["Aries", 3, 21],
  ["Taurus", 4, 20],
  ["Gemini", 5, 21],
  ["Cancer", 6, 21],
  ["Leo", 7, 23],
  ["Virgo", 8, 23],
  ["Libra", 9, 23],
  ["Scorpio", 10, 23],
  ["Sagittarius", 11, 22],
  ["Capricorn", 12, 22],
];

export function signFromBirthday(month: number, day: number): Sign {
  let sign: Sign = "Capricorn";
  for (const [s, m, d] of RANGES) {
    if (month > m || (month === m && day >= d)) sign = s;
  }
  return sign;
}

/** "MM-DD" → {month, day} */
export function parseMd(md: string): { month: number; day: number } | null {
  const m = md.match(/^(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  const month = Number(m[1]);
  const day = Number(m[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { month, day };
}

/**
 * Wrapped data locks around mid-November and cards are generated then.
 * If someone's birthday fell between the lock and "now", the card shows them
 * one year younger than the age they'd type today.
 */
export function birthdaySinceWrappedLock(md: string | null | undefined, now = new Date()): boolean {
  if (!md) return false;
  const p = parseMd(md);
  if (!p) return false;
  const wrappedYear = now.getMonth() >= 10 ? now.getFullYear() : now.getFullYear() - 1;
  const lock = new Date(wrappedYear, 10, 1); // Nov 1 – generous
  for (const y of [wrappedYear, wrappedYear + 1]) {
    const bday = new Date(y, p.month - 1, p.day);
    if (bday >= lock && bday <= now) return true;
  }
  return false;
}
