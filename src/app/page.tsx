import { Suspense } from "react";
import { connection } from "next/server";
import { ensureDbReady } from "@/db";
import { confirmations, profiles } from "@/db/schema";
import { HomeClient } from "@/components/HomeClient";

async function LiveStatsWrapper() {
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
  const edgeSet = new Set(
    allConfirmations.map((c) => `${c.profileId}:${c.candidateId}`)
  );
  let mutualPairs = 0;
  for (const c of allConfirmations) {
    if (c.profileId < c.candidateId && edgeSet.has(`${c.candidateId}:${c.profileId}`)) {
      mutualPairs++;
    }
  }

  return (
    <HomeClient
      initialStats={{
        totalProfiles: allProfiles.length,
        countriesCount: countries.size,
        handshakesCount: handshakes,
        mutualPairs,
      }}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <HomeClient
          initialStats={{
            totalProfiles: 0,
            countriesCount: 0,
            handshakesCount: 0,
            mutualPairs: 0,
          }}
        />
      }
    >
      <LiveStatsWrapper />
    </Suspense>
  );
}
