import { createHash, randomBytes } from "node:crypto";
import type { ContactKind, Contacts } from "./types";

const ALLOWED_CONTACT_KEYS: ContactKind[] = [
  "x",
  "instagram",
  "tiktok",
  "discord",
  "snapchat",
  "email",
];

export function generateEditToken(): string {
  return randomBytes(24).toString("base64url");
}

export function hashEditToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function sanitizeContacts(input: Record<string, unknown> | undefined): Contacts {
  const out: Contacts = {};
  if (!input) return out;
  for (const key of ALLOWED_CONTACT_KEYS) {
    const val = input[key];
    if (typeof val === "string") {
      const trimmed = val.trim().slice(0, 120);
      if (trimmed) out[key] = trimmed;
    }
  }
  return out;
}

export function hasAnyContact(contacts: Contacts): boolean {
  return Object.values(contacts).some((v) => typeof v === "string" && v.trim().length > 0);
}
