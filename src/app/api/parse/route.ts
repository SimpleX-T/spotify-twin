import { NextResponse } from "next/server";
import { z } from "zod";
import { fetchAndParseShareLink } from "@/lib/spotify/parseShare";
import { resolveCityCountry } from "@/lib/geo";
import { dbGeoCache } from "@/db";
import { checkRateLimit, clientIpFromRequest } from "@/lib/rateLimit";

const ParseSchema = z.object({
  url: z.string().min(8).max(2048),
});

export async function POST(request: Request) {
  const ip = clientIpFromRequest(request);
  const rl = checkRateLimit(`parse:${ip}`, 20, 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      { ok: false, error: `Slow down — try again in ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = ParseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Please paste a Spotify Wrapped share link." },
      { status: 400 }
    );
  }

  const result = await fetchAndParseShareLink(parsed.data.url);
  if (!result.ok) {
    return NextResponse.json(result, { status: 422 });
  }

  if (result.kind === "details") {
    const place = await resolveCityCountry(
      result.card.city,
      result.card.country,
      dbGeoCache
    );
    return NextResponse.json({ ...result, place });
  }

  return NextResponse.json(result);
}
