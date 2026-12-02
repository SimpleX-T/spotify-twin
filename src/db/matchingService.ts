import { and, between, eq, ne, or } from "drizzle-orm";
import { ensureDbReady } from "./index";
import { confirmations, profiles, type ProfileRow } from "./schema";
import { latLonBoundingBox } from "@/lib/geo";
import {
  rankMatches,
  type MatchableProfile,
  type TwoWayMatchResult,
} from "@/lib/match";
import type { Connection, Contacts, Listens, Sign } from "@/lib/types";

export function rowToMatchable(row: ProfileRow): MatchableProfile {
  return {
    id: row.id,
    self: {
      age: row.selfAge,
      bdayMd: row.selfBdayMd,
      sign: row.selfSign as Sign,
      city: row.selfCity,
      country: row.selfCountry,
      countryCode: row.selfCountryCode,
      lat: row.selfLat,
      lon: row.selfLon,
      joinedYm: row.selfJoinedYm,
      listens: (row.selfListens as Listens | null) ?? null,
    },
    twin: {
      age: row.twinAge,
      sign: row.twinSign as Sign,
      city: row.twinCity,
      country: row.twinCountry,
      countryCode: row.twinCountryCode,
      lat: row.twinLat,
      lon: row.twinLon,
      joinedYm: row.twinJoinedYm,
      listens: (row.twinListens as Listens | null) ?? null,
    },
    handshakeKey: row.handshakeKey,
  };
}

export interface HydratedMatch {
  candidateId: string;
  slug: string;
  score: number;
  handshakeMatch: boolean;
  tier: TwoWayMatchResult["tier"];
  distanceBetweenTwinsKm: number;
  aSeeksB: TwoWayMatchResult["aSeeksB"];
  bSeeksA: TwoWayMatchResult["bSeeksA"];
  iConfirmed: boolean;
  theyConfirmed: boolean;
  mutual: boolean;
  /** Public twin-card summary of the candidate (no contact handles until mutual!) */
  candidate: {
    displayName: string | null;
    selfCity: string;
    selfCountry: string;
    selfCountryCode: string;
    selfLat: number;
    selfLon: number;
    selfAge: number;
    selfSign: string;
    selfListens: string | null;
    selfJoinedYm: string | null;
    twinCity: string;
    twinCountry: string;
    twinAge: number;
    twinSign: string;
    hasHandshake: boolean;
    /** Revealed ONLY when mutual === true */
    contacts: Contacts | null;
    note: string | null;
    artists: Connection | null;
  };
}

/**
 * Finds ranked two-way matches for `me` using SQL prefiltering
 * (handshake key OR twin/self sign+age+lat/lon box, always excluding same country),
 * followed by exact TypeScript two-way scoring and mutual confirmation status.
 */
export async function findMatchesForProfile(me: ProfileRow): Promise<HydratedMatch[]> {
  const db = await ensureDbReady();

  // Bounding box around where `me` expects their twin to live (320 km generous buffer)
  const box = latLonBoundingBox(me.twinLat, me.twinLon, 320);

  const attributeFilter = and(
    eq(profiles.selfSign, me.twinSign),
    between(profiles.selfAge, me.twinAge - 1, me.twinAge + 1),
    eq(profiles.twinSign, me.selfSign),
    between(profiles.twinAge, me.selfAge - 1, me.selfAge + 1),
    between(profiles.selfLat, box.minLat, box.maxLat),
    between(profiles.selfLon, box.minLon, box.maxLon)
  );

  // Also check relaxed attribute filter (matching sign & age within ±1) so near-misses up to 300km+ still show when city coords differ slightly
  const relaxedFilter = and(
    eq(profiles.selfSign, me.twinSign),
    between(profiles.selfAge, me.twinAge - 1, me.twinAge + 1),
    eq(profiles.twinSign, me.selfSign),
    between(profiles.twinAge, me.selfAge - 1, me.selfAge + 1)
  );

  const whereClause = me.handshakeKey
    ? and(
        ne(profiles.id, me.id),
        ne(profiles.selfCountryCode, me.selfCountryCode),
        or(
          eq(profiles.handshakeKey, me.handshakeKey),
          attributeFilter,
          relaxedFilter
        )
      )
    : and(
        ne(profiles.id, me.id),
        ne(profiles.selfCountryCode, me.selfCountryCode),
        or(attributeFilter, relaxedFilter)
      );

  const candidateRows = await db.select().from(profiles).where(whereClause).limit(200);

  const ranked = rankMatches(
    rowToMatchable(me),
    candidateRows.map(rowToMatchable),
    new Date(),
    40
  );

  if (ranked.length === 0) return [];

  // Load confirmation edges touching `me.id`
  const edges = await db
    .select()
    .from(confirmations)
    .where(or(eq(confirmations.profileId, me.id), eq(confirmations.candidateId, me.id)));

  const myConfirmedSet = new Set<string>();
  const theirConfirmedSet = new Set<string>();
  for (const e of edges) {
    if (e.profileId === me.id) myConfirmedSet.add(e.candidateId);
    if (e.candidateId === me.id) theirConfirmedSet.add(e.profileId);
  }

  const byId = new Map(candidateRows.map((r) => [r.id, r]));

  return ranked.map((r) => {
    const row = byId.get(r.candidateId)!;
    const iConfirmed = myConfirmedSet.has(row.id);
    const theyConfirmed = theirConfirmedSet.has(row.id);
    const mutual = iConfirmed && theyConfirmed;

    const contacts = mutual ? (JSON.parse(row.contactsJson) as Contacts) : null;
    const artists =
      (mutual || r.handshakeMatch) && row.artistsJson
        ? (JSON.parse(row.artistsJson) as Connection)
        : null;

    return {
      candidateId: row.id,
      slug: row.slug,
      score: r.score,
      handshakeMatch: r.handshakeMatch,
      tier: r.tier,
      distanceBetweenTwinsKm: r.distanceBetweenTwinsKm,
      aSeeksB: r.aSeeksB,
      bSeeksA: r.bSeeksA,
      iConfirmed,
      theyConfirmed,
      mutual,
      candidate: {
        displayName: mutual ? row.displayName : null,
        selfCity: row.selfCity,
        selfCountry: row.selfCountry,
        selfCountryCode: row.selfCountryCode,
        selfLat: row.selfLat,
        selfLon: row.selfLon,
        selfAge: row.selfAge,
        selfSign: row.selfSign,
        selfListens: row.selfListens,
        selfJoinedYm: row.selfJoinedYm,
        twinCity: row.twinCity,
        twinCountry: row.twinCountry,
        twinAge: row.twinAge,
        twinSign: row.twinSign,
        hasHandshake: Boolean(row.handshakeKey),
        contacts,
        note: mutual ? row.note : null,
        artists,
      },
    };
  });
}
