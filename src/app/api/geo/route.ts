import { NextResponse } from "next/server";
import { searchPlaces } from "@/lib/geo";
import { dbGeoCache } from "@/db";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim();
  if (q.length < 2) {
    return NextResponse.json({ places: [] });
  }
  const places = await searchPlaces(q, dbGeoCache, 6);
  return NextResponse.json({ places });
}
