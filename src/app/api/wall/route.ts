import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { profiles } from "@/db/schema";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const country = (url.searchParams.get("country") || "").trim().toUpperCase();
  const sign = (url.searchParams.get("sign") || "").trim();
  const q = (url.searchParams.get("q") || "").trim().toLowerCase();
  const limit = Math.min(Number(url.searchParams.get("limit") || 60), 120);

  const db = await ensureDbReady();

  const conditions = [eq(profiles.publicPoster, true)];
  if (country) {
    conditions.push(eq(profiles.twinCountryCode, country));
  }
  if (sign) {
    conditions.push(eq(profiles.twinSign, sign));
  }

  const rows = await db
    .select({
      id: profiles.id,
      slug: profiles.slug,
      selfCity: profiles.selfCity,
      selfCountry: profiles.selfCountry,
      selfCountryCode: profiles.selfCountryCode,
      selfSign: profiles.selfSign,
      selfAge: profiles.selfAge,
      twinCity: profiles.twinCity,
      twinCountry: profiles.twinCountry,
      twinCountryCode: profiles.twinCountryCode,
      twinAge: profiles.twinAge,
      twinSign: profiles.twinSign,
      twinListens: profiles.twinListens,
      twinJoinedYm: profiles.twinJoinedYm,
      handshakeKey: profiles.handshakeKey,
      createdAt: profiles.createdAt,
    })
    .from(profiles)
    .where(and(...conditions))
    .orderBy(desc(profiles.createdAt))
    .limit(limit);

  const filtered = q
    ? rows.filter((r) => {
        const hay =
          `${r.twinCity} ${r.twinCountry} ${r.selfCity} ${r.selfCountry} ${r.twinSign} ${r.twinAge}`.toLowerCase();
        return hay.includes(q);
      })
    : rows;

  // Country counts across public posters for filter chips
  const allPublic = await db
    .select({
      twinCountry: profiles.twinCountry,
      twinCountryCode: profiles.twinCountryCode,
    })
    .from(profiles)
    .where(eq(profiles.publicPoster, true));

  const countryMap = new Map<string, { code: string; name: string; count: number }>();
  for (const r of allPublic) {
    const existing = countryMap.get(r.twinCountryCode);
    if (existing) existing.count += 1;
    else {
      countryMap.set(r.twinCountryCode, {
        code: r.twinCountryCode,
        name: r.twinCountry,
        count: 1,
      });
    }
  }

  const countries = Array.from(countryMap.values()).sort((a, b) => b.count - a.count);

  return NextResponse.json({
    posters: filtered.map((r) => ({
      id: r.id,
      slug: r.slug,
      selfCity: r.selfCity,
      selfCountry: r.selfCountry,
      selfCountryCode: r.selfCountryCode,
      selfSign: r.selfSign,
      selfAge: r.selfAge,
      twinCity: r.twinCity,
      twinCountry: r.twinCountry,
      twinCountryCode: r.twinCountryCode,
      twinAge: r.twinAge,
      twinSign: r.twinSign,
      twinListens: r.twinListens,
      twinJoinedYm: r.twinJoinedYm,
      hasHandshake: Boolean(r.handshakeKey),
      createdAt: r.createdAt,
    })),
    countries,
    totalPublic: allPublic.length,
  });
}
