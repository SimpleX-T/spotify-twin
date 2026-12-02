import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { ensureDbReady } from "@/db";
import { reports } from "@/db/schema";
import { checkRateLimit, clientIpFromRequest } from "@/lib/rateLimit";

const ReportSchema = z.object({
  profileId: z.string().min(4).max(64),
  reason: z.string().min(3).max(400),
});

export async function POST(request: Request) {
  const ip = clientIpFromRequest(request);
  const rl = checkRateLimit(`reports:${ip}`, 10, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Rate limited." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = ReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please include a short reason." }, { status: 400 });
  }

  const db = await ensureDbReady();
  await db.insert(reports).values({
    id: nanoid(16),
    targetProfileId: parsed.data.profileId,
    reason: parsed.data.reason.trim(),
    createdAt: Date.now(),
  });

  return NextResponse.json({ reported: true }, { status: 201 });
}
