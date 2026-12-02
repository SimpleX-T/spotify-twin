import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { profiles } from "@/db/schema";
import { findMatchesForProfile } from "@/db/matchingService";
import { hashEditToken } from "@/lib/security";
import type { Connection, Contacts } from "@/lib/types";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!token || token.length < 12) {
    return NextResponse.json({ error: "Invalid token." }, { status: 400 });
  }

  const db = await ensureDbReady();
  const hash = hashEditToken(token);
  const rows = await db
    .select()
    .from(profiles)
    .where(eq(profiles.editTokenHash, hash))
    .limit(1);

  if (rows.length === 0) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }

  const me = rows[0];
  const matches = await findMatchesForProfile(me);

  return NextResponse.json({
    profile: {
      id: me.id,
      slug: me.slug,
      displayName: me.displayName,
      contacts: JSON.parse(me.contactsJson) as Contacts,
      note: me.note,
      selfAge: me.selfAge,
      selfBdayMd: me.selfBdayMd,
      selfSign: me.selfSign,
      selfCity: me.selfCity,
      selfCountry: me.selfCountry,
      selfCountryCode: me.selfCountryCode,
      selfLat: me.selfLat,
      selfLon: me.selfLon,
      selfJoinedYm: me.selfJoinedYm,
      selfListens: me.selfListens,
      twinAge: me.twinAge,
      twinSign: me.twinSign,
      twinCity: me.twinCity,
      twinCountry: me.twinCountry,
      twinCountryCode: me.twinCountryCode,
      twinLat: me.twinLat,
      twinLon: me.twinLon,
      twinJoinedYm: me.twinJoinedYm,
      twinListens: me.twinListens,
      hasHandshake: Boolean(me.handshakeKey),
      artists: me.artistsJson ? (JSON.parse(me.artistsJson) as Connection) : null,
      publicPoster: me.publicPoster,
      createdAt: me.createdAt,
    },
    matches,
  });
}
