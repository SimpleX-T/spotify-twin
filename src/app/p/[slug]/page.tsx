import { Suspense } from "react";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { connection } from "next/server";
import { ensureDbReady } from "@/db";
import { profiles } from "@/db/schema";
import { PosterPageClient } from "@/components/PosterPageClient";

async function getPosterBySlug(slug: string) {
  const db = await ensureDbReady();
  const rows = await db
    .select({
      id: profiles.id,
      slug: profiles.slug,
      selfCity: profiles.selfCity,
      selfCountry: profiles.selfCountry,
      selfCountryCode: profiles.selfCountryCode,
      selfAge: profiles.selfAge,
      selfSign: profiles.selfSign,
      selfLat: profiles.selfLat,
      selfLon: profiles.selfLon,
      twinCity: profiles.twinCity,
      twinCountry: profiles.twinCountry,
      twinCountryCode: profiles.twinCountryCode,
      twinAge: profiles.twinAge,
      twinSign: profiles.twinSign,
      twinListens: profiles.twinListens,
      twinJoinedYm: profiles.twinJoinedYm,
      twinLat: profiles.twinLat,
      twinLon: profiles.twinLon,
      handshakeKey: profiles.handshakeKey,
    })
    .from(profiles)
    .where(eq(profiles.slug, slug))
    .limit(1);
  return rows[0] ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPosterBySlug(slug);
  if (!p) {
    return { title: "Missing Poster Not Found — Doppel" };
  }
  const title = `MISSING: Audio Twin in ${p.twinCity}, ${p.twinCountry} (${p.twinAge} · ${p.twinSign}) — Doppel`;
  const description = `A ${p.selfAge}yo ${p.selfSign} in ${p.selfCity}, ${p.selfCountry} is looking for their Spotify Wrapped 2026 Audio Twin.`;
  return {
    title,
    description,
    openGraph: { title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

async function PosterContent({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const p = await getPosterBySlug(slug);
  if (!p) notFound();

  return (
    <PosterPageClient
      poster={{
        id: p.id,
        slug: p.slug,
        selfCity: p.selfCity,
        selfCountry: p.selfCountry,
        selfCountryCode: p.selfCountryCode,
        selfAge: p.selfAge,
        selfSign: p.selfSign,
        selfLat: p.selfLat,
        selfLon: p.selfLon,
        twinCity: p.twinCity,
        twinCountry: p.twinCountry,
        twinCountryCode: p.twinCountryCode,
        twinAge: p.twinAge,
        twinSign: p.twinSign,
        twinListens: p.twinListens,
        twinJoinedYm: p.twinJoinedYm,
        twinLat: p.twinLat,
        twinLon: p.twinLon,
        hasHandshake: Boolean(p.handshakeKey),
      }}
    />
  );
}

export default function PosterPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="container" style={{ padding: "80px 20px", textAlign: "center" }}>
          Loading Missing Poster…
        </div>
      }
    >
      <PosterContent params={params} />
    </Suspense>
  );
}
