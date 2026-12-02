import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { z } from "zod";
import { ensureDbReady } from "@/db";
import { confirmations, profiles } from "@/db/schema";
import { hashEditToken } from "@/lib/security";
import { sendNotification } from "@/lib/notify";
import type { Contacts } from "@/lib/types";

const ConfirmSchema = z.object({
  token: z.string().min(12).max(128),
  candidateId: z.string().min(4).max(64),
  undo: z.boolean().optional(),
});

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = ConfirmSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid confirmation request." }, { status: 400 });
  }

  const { token, candidateId, undo } = parsed.data;
  const db = await ensureDbReady();
  const hash = hashEditToken(token);

  const meRows = await db
    .select()
    .from(profiles)
    .where(eq(profiles.editTokenHash, hash))
    .limit(1);

  if (meRows.length === 0) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }

  const me = meRows[0];
  if (me.id === candidateId) {
    return NextResponse.json({ error: "Cannot confirm yourself." }, { status: 400 });
  }

  const candRows = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, candidateId))
    .limit(1);

  if (candRows.length === 0) {
    return NextResponse.json({ error: "Candidate not found." }, { status: 404 });
  }
  const cand = candRows[0];

  if (undo) {
    await db
      .delete(confirmations)
      .where(
        and(
          eq(confirmations.profileId, me.id),
          eq(confirmations.candidateId, cand.id)
        )
      );
    return NextResponse.json({ iConfirmed: false, mutual: false, contacts: null });
  }

  await db
    .insert(confirmations)
    .values({
      id: nanoid(16),
      profileId: me.id,
      candidateId: cand.id,
      confirmedAt: Date.now(),
    })
    .onConflictDoNothing();

  // Check if the candidate has already confirmed `me`
  const reverse = await db
    .select()
    .from(confirmations)
    .where(
      and(
        eq(confirmations.profileId, cand.id),
        eq(confirmations.candidateId, me.id)
      )
    )
    .limit(1);

  const mutual = reverse.length > 0;

  if (mutual && cand.notifyEmail) {
    void sendNotification({
      toEmail: cand.notifyEmail,
      subject: "It's mutual! Your Audio Twin confirmed you on Doppel",
      headline: "Handles unlocked.",
      body: `Your Audio Twin in ${me.selfCity}, ${me.selfCountry} just confirmed the match. Open your Doppel radar link to see how to reach them.`,
    });
  } else if (!mutual && cand.notifyEmail) {
    void sendNotification({
      toEmail: cand.notifyEmail,
      subject: "Someone tapped 'That's my twin' on Doppel",
      headline: "Your twin may have just found you.",
      body: `Someone in ${me.selfCity}, ${me.selfCountry} confirmed your profile on Doppel. Open your radar link to check if they match your card and unlock handles.`,
    });
  }

  return NextResponse.json({
    iConfirmed: true,
    theyConfirmed: mutual,
    mutual,
    contacts: mutual ? (JSON.parse(cand.contactsJson) as Contacts) : null,
    note: mutual ? cand.note : null,
    displayName: mutual ? cand.displayName : null,
  });
}
