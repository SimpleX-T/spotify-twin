import { createHash } from "node:crypto";
import { haversineKm } from "./geo";
import { normArtist } from "./normalize";
import type { Listens, Sign } from "./types";
import { birthdaySinceWrappedLock } from "./zodiac";

export interface SelfDescriptor {
  age: number;
  bdayMd: string; // "MM-DD"
  sign: Sign;
  city: string;
  country: string;
  countryCode: string;
  lat: number;
  lon: number;
  joinedYm: string | null;
  listens: Listens | null;
}

export interface TwinDescriptor {
  age: number;
  sign: Sign;
  city: string;
  country: string;
  countryCode: string;
  lat: number;
  lon: number;
  joinedYm: string | null;
  listens: Listens | null;
}

export interface MatchableProfile {
  id: string;
  self: SelfDescriptor;
  twin: TwinDescriptor;
  handshakeKey: string | null;
}

export interface OneWayBreakdown {
  score: number; // 0-100 rescaled
  earned: number;
  maxWeight: number;
  distanceKm: number;
  locationPoints: number;
  signMatch: boolean;
  signPoints: number;
  agePoints: number;
  ageNote: "exact" | "birthday_rollover" | "near" | "mismatch";
  joinedPoints: number | null; // null = skipped
  listensPoints: number | null; // null = skipped
}

export type MatchTier =
  | "confirmed_handshake"
  | "handshake"
  | "strong"
  | "possible"
  | "low";

export interface TwoWayMatchResult {
  candidateId: string;
  score: number; // 0-100
  handshakeMatch: boolean;
  tier: MatchTier;
  aSeeksB: OneWayBreakdown;
  bSeeksA: OneWayBreakdown;
  distanceBetweenTwinsKm: number;
}

/**
 * Deterministic order-independent secret handshake key for the two-artist bridge.
 * Returns null if either artist is empty after normalization.
 */
export function computeHandshakeKey(artistA: string | null | undefined, artistB: string | null | undefined): string | null {
  if (!artistA || !artistB) return null;
  const a = normArtist(artistA);
  const b = normArtist(artistB);
  if (!a || !b) return null;
  const pair = [a, b].sort().join("|");
  return createHash("sha256").update(pair).digest("hex");
}

function monthDiff(ymA: string, ymB: string): number | null {
  const mA = ymA.match(/^(\d{4})-(\d{2})$/);
  const mB = ymB.match(/^(\d{4})-(\d{2})$/);
  if (!mA || !mB) return null;
  const totalA = Number(mA[1]) * 12 + Number(mA[2]);
  const totalB = Number(mB[1]) * 12 + Number(mB[2]);
  return Math.abs(totalA - totalB);
}

/**
 * Scores how well `candidateSelf` matches what `targetTwin` describes.
 * Weights: Location 30 · Star sign 20 · Age 20 · Joined 20 (opt) · Listens 10 (opt).
 * Rescaled to 0..100 so blank optional fields are never penalized.
 */
export function scoreOneWay(
  targetTwin: TwinDescriptor,
  candidateSelf: SelfDescriptor,
  now = new Date()
): OneWayBreakdown {
  let earned = 0;
  let maxWeight = 0;

  // 1. Location (30): full score <= 50km, linear fade to 0 at 300km
  maxWeight += 30;
  const distanceKm = haversineKm(
    targetTwin.lat,
    targetTwin.lon,
    candidateSelf.lat,
    candidateSelf.lon
  );
  let locationPoints = 0;
  if (distanceKm <= 50) {
    locationPoints = 30;
  } else if (distanceKm < 300) {
    locationPoints = Math.round(((300 - distanceKm) / 250) * 30);
  }
  earned += locationPoints;

  // 2. Star sign (20): exact only
  maxWeight += 20;
  const signMatch = targetTwin.sign === candidateSelf.sign;
  const signPoints = signMatch ? 20 : 0;
  earned += signPoints;

  // 3. Age (20): birthday-aware
  maxWeight += 20;
  let agePoints = 0;
  let ageNote: OneWayBreakdown["ageNote"] = "mismatch";
  const diff = candidateSelf.age - targetTwin.age;
  if (diff === 0) {
    agePoints = 20;
    ageNote = "exact";
  } else if (diff === 1 && birthdaySinceWrappedLock(candidateSelf.bdayMd, now)) {
    agePoints = 20;
    ageNote = "birthday_rollover";
  } else if (Math.abs(diff) === 1) {
    agePoints = 10;
    ageNote = "near";
  }
  earned += agePoints;

  // 4. Joined Spotify (20): exact = 20, ±1 month = 10, skipped if either blank
  let joinedPoints: number | null = null;
  if (targetTwin.joinedYm && candidateSelf.joinedYm) {
    maxWeight += 20;
    const md = monthDiff(targetTwin.joinedYm, candidateSelf.joinedYm);
    if (md === 0) joinedPoints = 20;
    else if (md === 1) joinedPoints = 10;
    else joinedPoints = 0;
    earned += joinedPoints;
  }

  // 5. Usually listens (10): exact = 10, skipped if either blank
  let listensPoints: number | null = null;
  if (targetTwin.listens && candidateSelf.listens) {
    maxWeight += 10;
    listensPoints = targetTwin.listens === candidateSelf.listens ? 10 : 0;
    earned += listensPoints;
  }

  const score = maxWeight > 0 ? Math.round((earned / maxWeight) * 100) : 0;

  return {
    score,
    earned,
    maxWeight,
    distanceKm: Math.round(distanceKm),
    locationPoints,
    signMatch,
    signPoints,
    agePoints,
    ageNote,
    joinedPoints,
    listensPoints,
  };
}

function sameCountry(a: SelfDescriptor, b: SelfDescriptor): boolean {
  if (a.countryCode && b.countryCode) {
    return a.countryCode.toUpperCase() === b.countryCode.toUpperCase();
  }
  return a.country.trim().toLowerCase() === b.country.trim().toLowerCase();
}

/**
 * Two-way match score between profile A and profile B.
 * Enforces Spotify's hard rule: Audio Twins always live in different countries.
 */
export function scoreTwoWay(
  a: MatchableProfile,
  b: MatchableProfile,
  now = new Date()
): TwoWayMatchResult | null {
  if (a.id === b.id) return null;
  if (sameCountry(a.self, b.self)) return null;

  const aSeeksB = scoreOneWay(a.twin, b.self, now);
  const bSeeksA = scoreOneWay(b.twin, a.self, now);
  const score = Math.round((aSeeksB.score + bSeeksA.score) / 2);

  const handshakeMatch = Boolean(
    a.handshakeKey && b.handshakeKey && a.handshakeKey === b.handshakeKey
  );

  let tier: MatchTier = "low";
  if (handshakeMatch && score >= 50) {
    tier = "confirmed_handshake";
  } else if (handshakeMatch) {
    tier = "handshake";
  } else if (score >= 85) {
    tier = "strong";
  } else if (score >= 65) {
    tier = "possible";
  }

  const distanceBetweenTwinsKm = Math.round(
    haversineKm(a.self.lat, a.self.lon, b.self.lat, b.self.lon)
  );

  return {
    candidateId: b.id,
    score,
    handshakeMatch,
    tier,
    aSeeksB,
    bSeeksA,
    distanceBetweenTwinsKm,
  };
}

export function rankMatches(
  me: MatchableProfile,
  candidates: MatchableProfile[],
  now = new Date(),
  minScore = 40
): TwoWayMatchResult[] {
  const results: TwoWayMatchResult[] = [];
  for (const cand of candidates) {
    const res = scoreTwoWay(me, cand, now);
    if (!res) continue;
    if (res.handshakeMatch || res.score >= minScore) {
      results.push(res);
    }
  }

  results.sort((x, y) => {
    // Confirmed handshake always rises to the very top
    if (x.handshakeMatch !== y.handshakeMatch) return x.handshakeMatch ? -1 : 1;
    if (y.score !== x.score) return y.score - x.score;
    return (x.aSeeksB.distanceKm + x.bSeeksA.distanceKm) - (y.aSeeksB.distanceKm + y.bSeeksA.distanceKm);
  });

  return results;
}
