import { NextResponse } from "next/server";
import { connection } from "next/server";
import { ensureDbReady } from "@/db";
import { confirmations, profiles } from "@/db/schema";

export async function GET() {
  await connection();
  const db = await ensureDbReady();

  const allProfiles = await db
    .select({
      country: profiles.selfCountryCode,
      handshakeKey: profiles.handshakeKey,
    })
    .from(profiles);

  const allConfirmations = await db
    .select({
      profileId: confirmations.profileId,
      candidateId: confirmations.candidateId,
    })
    .from(confirmations);

  const countries = new Set(allProfiles.map((p) => p.country));
  const handshakes = allProfiles.filter((p) => Boolean(p.handshakeKey)).length;

  const edgeSet = new Set(allConfirmations.map((c) => `${c.profileId}:${c.candidateId}`));
  let mutualPairs = 0;
  for (const c of allConfirmations) {
    if (c.profileId < c.candidateId && edgeSet.has(`${c.candidateId}:${c.profileId}`)) {
      mutualPairs++;
    }
  }

  return NextResponse.json({
    totalProfiles: allProfiles.length,
    countriesCount: countries.size,
    handshakesCount: handshakes,
    mutualPairs,
  });
}
