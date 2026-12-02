import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { ensureDbReady } from "@/db";
import { profiles } from "@/db/schema";
import { findMatchesForProfile } from "@/db/matchingService";
import { computeHandshakeKey } from "@/lib/match";
import { sendNotification } from "@/lib/notify";
import { checkRateLimit, clientIpFromRequest } from "@/lib/rateLimit";
import {
  generateEditToken,
  hasAnyContact,
  hashEditToken,
  sanitizeContacts,
} from "@/lib/security";
import { LISTENS, SIGNS } from "@/lib/types";
import { parseMd, signFromBirthday } from "@/lib/zodiac";
import { eq } from "drizzle-orm";

const PlaceSchema = z.object({
  city: z.string().min(1).max(120),
  country: z.string().min(1).max(120),
  countryCode: z.string().min(2).max(4),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
});

const CreateProfileSchema = z.object({
  displayName: z.string().max(60).optional().nullable(),
  isAdult: z.literal(true),
  source: z.enum(["link", "ocr", "manual"]).default("manual"),
  publicPoster: z.boolean().default(true),
  note: z.string().max(280).optional().nullable(),
  notifyEmail: z.string().email().max(160).optional().nullable().or(z.literal("")),
  contacts: z.record(z.string(), z.string().optional()),
  self: z.object({
    age: z.number().int().min(18).max(105),
    bdayMd: z.string().regex(/^\d{1,2}-\d{1,2}$/),
    place: PlaceSchema,
    joinedYm: z
      .string()
      .regex(/^\d{4}-\d{2}$/)
      .optional()
      .nullable()
      .or(z.literal("")),
    listens: z.enum(LISTENS).optional().nullable(),
  }),
  twin: z.object({
    age: z.number().int().min(18).max(105),
    sign: z.enum(SIGNS),
    place: PlaceSchema,
    joinedYm: z
      .string()
      .regex(/^\d{4}-\d{2}$/)
      .optional()
      .nullable()
      .or(z.literal("")),
    listens: z.enum(LISTENS).optional().nullable(),
  }),
  connection: z
    .object({
      artistA: z.string().max(100).optional().nullable(),
      artistB: z.string().max(100).optional().nullable(),
      genre: z.string().max(80).optional().nullable(),
      song: z.string().max(120).optional().nullable(),
    })
    .optional()
    .nullable(),
});

export async function POST(request: Request) {
  const ip = clientIpFromRequest(request);
  const rl = checkRateLimit(`profiles:${ip}`, 15, 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: `Too many requests. Try again in ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = CreateProfileSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please check all required fields.",
        issues: parsed.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  const data = parsed.data;

  // Enforce Spotify's different-country rule
  if (
    data.self.place.countryCode.toUpperCase() ===
    data.twin.place.countryCode.toUpperCase()
  ) {
    return NextResponse.json(
      {
        error:
          "Spotify Audio Twins always live in different countries. Check your city and your twin's city.",
      },
      { status: 400 }
    );
  }

  const md = parseMd(data.self.bdayMd);
  if (!md) {
    return NextResponse.json({ error: "Invalid birthday month/day." }, { status: 400 });
  }
  const normalizedBdayMd = `${String(md.month).padStart(2, "0")}-${String(md.day).padStart(2, "0")}`;
  const selfSign = signFromBirthday(md.month, md.day);

  const contacts = sanitizeContacts(data.contacts);
  if (!hasAnyContact(contacts)) {
    return NextResponse.json(
      { error: "Add at least one way for your twin to reach you." },
      { status: 400 }
    );
  }

  const artistA = data.connection?.artistA?.trim() || "";
  const artistB = data.connection?.artistB?.trim() || "";
  const handshakeKey = computeHandshakeKey(artistA, artistB);
  const artistsJson =
    artistA || artistB || data.connection?.genre || data.connection?.song
      ? JSON.stringify({
          artists: artistA && artistB ? [artistA, artistB] : null,
          genre: data.connection?.genre?.trim() || null,
          song: data.connection?.song?.trim() || null,
          raw: [artistA, artistB].filter(Boolean).join(" → "),
        })
      : null;

  const id = nanoid(16);
  const slug = nanoid(8).toLowerCase();
  const editToken = generateEditToken();
  const editTokenHash = hashEditToken(editToken);

  const db = await ensureDbReady();

  const row = {
    id,
    slug,
    displayName: data.displayName?.trim() || null,
    contactsJson: JSON.stringify(contacts),
    note: data.note?.trim() || null,
    selfAge: data.self.age,
    selfBdayMd: normalizedBdayMd,
    selfSign,
    selfCity: data.self.place.city.trim(),
    selfCountry: data.self.place.country.trim(),
    selfCountryCode: data.self.place.countryCode.toUpperCase(),
    selfLat: data.self.place.lat,
    selfLon: data.self.place.lon,
    selfJoinedYm: data.self.joinedYm || null,
    selfListens: data.self.listens || null,
    twinAge: data.twin.age,
    twinSign: data.twin.sign,
    twinCity: data.twin.place.city.trim(),
    twinCountry: data.twin.place.country.trim(),
    twinCountryCode: data.twin.place.countryCode.toUpperCase(),
    twinLat: data.twin.place.lat,
    twinLon: data.twin.place.lon,
    twinJoinedYm: data.twin.joinedYm || null,
    twinListens: data.twin.listens || null,
    handshakeKey,
    artistsJson,
    source: data.source,
    editTokenHash,
    notifyEmail: data.notifyEmail ? data.notifyEmail.trim() : null,
    pushSubJson: null,
    publicPoster: data.publicPoster,
    createdAt: Date.now(),
  };

  await db.insert(profiles).values(row);

  // Run instant two-way match check!
  const matches = await findMatchesForProfile(row);
  const strongHits = matches.filter((m) => m.handshakeMatch || m.score >= 75);

  // Fire optional email alerts (no-ops cleanly if RESEND_API_KEY is unset)
  const origin = request.headers.get("origin") || process.env.NEXT_PUBLIC_APP_URL || "";
  if (strongHits.length > 0) {
    if (row.notifyEmail) {
      void sendNotification({
        toEmail: row.notifyEmail,
        subject: strongHits[0].handshakeMatch
          ? "Secret handshake match found on Doppel!"
          : "Possible Audio Twin found on Doppel",
        headline: strongHits[0].handshakeMatch
          ? "Your secret handshake matched."
          : `${strongHits.length} strong Audio Twin match${strongHits.length > 1 ? "es" : ""} waiting`,
        body: `Someone in ${strongHits[0].candidate.selfCity}, ${strongHits[0].candidate.selfCountry} matches your Wrapped twin card (${strongHits[0].score}% match). Open your radar and confirm to unlock contact handles.`,
        dashboardUrl: origin ? `${origin}/me/${editToken}` : undefined,
      });
    }

    // Notify matched candidates who opted into email alerts
    for (const hit of strongHits.slice(0, 3)) {
      const candRows = await db
        .select({ notifyEmail: profiles.notifyEmail })
        .from(profiles)
        .where(eq(profiles.id, hit.candidateId))
        .limit(1);
      const email = candRows[0]?.notifyEmail;
      if (email) {
        void sendNotification({
          toEmail: email,
          subject: hit.handshakeMatch
            ? "Your Audio Twin just joined Doppel!"
            : "New Audio Twin match on Doppel",
          headline: "Someone matching your twin card just showed up.",
          body: `A listener in ${row.selfCity}, ${row.selfCountry} (${row.selfAge}, ${row.selfSign}) scored ${hit.score}% against your card${hit.handshakeMatch ? " — and matched your secret handshake!" : "."}`,
        });
      }
    }
  }

  return NextResponse.json(
    {
      id,
      slug,
      editToken,
      selfSign,
      matchesCount: matches.length,
      strongMatchesCount: strongHits.length,
      hasHandshake: Boolean(handshakeKey),
    },
    { status: 201 }
  );
}
