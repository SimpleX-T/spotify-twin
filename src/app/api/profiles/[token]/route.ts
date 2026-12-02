import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { profiles } from "@/db/schema";
import { hashEditToken } from "@/lib/security";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!token || token.length < 12) {
    return NextResponse.json({ error: "Invalid token." }, { status: 400 });
  }

  const db = await ensureDbReady();
  const hash = hashEditToken(token);
  const existing = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.editTokenHash, hash))
    .limit(1);

  if (existing.length === 0) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }

  await db.delete(profiles).where(eq(profiles.id, existing[0].id));
  return NextResponse.json({ deleted: true });
}
