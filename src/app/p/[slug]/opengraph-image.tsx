import { ImageResponse } from "next/og";
import { eq } from "drizzle-orm";
import { connection } from "next/server";
import { ensureDbReady } from "@/db";
import { profiles } from "@/db/schema";
import { fmtJoined } from "@/lib/normalize";

export const alt = "Doppel Missing Audio Twin Poster";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const db = await ensureDbReady();
  const rows = await db
    .select()
    .from(profiles)
    .where(eq(profiles.slug, slug))
    .limit(1);

  const p = rows[0];

  if (!p) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            background: "#0a0c09",
            color: "#d8f68b",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 48,
            fontFamily: "sans-serif",
          }}
        >
          Doppel · Spotify Audio Twin Finder
        </div>
      ),
      size
    );
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "54px 64px",
          background:
            "radial-gradient(circle at 12% 14%, #2e5619 0%, transparent 45%), radial-gradient(circle at 90% 85%, #4f461d 0%, transparent 50%), #0a0c09",
          color: "#d8f68b",
          fontFamily: "sans-serif",
        }}
      >
        {/* Left: Missing poster details */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 20,
            maxWidth: 740,
          }}
        >
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              padding: "8px 18px",
              borderRadius: 999,
              background: "linear-gradient(120deg, #ff86c0, #69eadb, #d8f68b)",
              color: "#090c08",
              fontSize: 20,
              fontWeight: 800,
              letterSpacing: "0.14em",
            }}
          >
            MISSING · AUDIO TWIN 2026
          </div>

          <div
            style={{
              display: "flex",
              fontSize: 58,
              fontWeight: 800,
              lineHeight: 1.05,
              color: "#e9ffac",
            }}
          >
            {`${p.twinCity}, ${p.twinCountry}`}
          </div>

          <div style={{ display: "flex", gap: 36, marginTop: 8 }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 18, opacity: 0.72 }}>Age</span>
              <span style={{ fontSize: 38, fontWeight: 800 }}>{String(p.twinAge)}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 18, opacity: 0.72 }}>Star sign</span>
              <span style={{ fontSize: 38, fontWeight: 800 }}>{p.twinSign}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 18, opacity: 0.72 }}>Listens</span>
              <span style={{ fontSize: 34, fontWeight: 800 }}>
                {p.twinListens || "Anytime"}
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 18, opacity: 0.72 }}>Joined</span>
              <span style={{ fontSize: 34, fontWeight: 800 }}>
                {fmtJoined(p.twinJoinedYm)}
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              marginTop: 12,
              fontSize: 22,
              color: "#eaf8c5",
              opacity: 0.88,
            }}
          >
            {`Searched by a ${p.selfAge}yo ${p.selfSign} in ${p.selfCity}, ${p.selfCountry} · doppel /p/${p.slug}`}
          </div>
        </div>

        {/* Right: Twin Orb */}
        <div
          style={{
            width: 260,
            height: 260,
            borderRadius: 999,
            background:
              "linear-gradient(135deg, #ff82c4 0%, #6ee7df 50%, #e4ff82 100%)",
            padding: 12,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: "100%",
              height: "100%",
              borderRadius: 999,
              background: "#0c0e0b",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                width: 100,
                height: 100,
                borderRadius: 999,
                border: "6px solid #ff9ad1",
                marginRight: -22,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 36,
                color: "#ff9ad1",
              }}
            >
              :)
            </div>
            <div
              style={{
                width: 100,
                height: 100,
                borderRadius: 999,
                border: "6px solid #a6f279",
                marginLeft: -22,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 36,
                color: "#a6f279",
              }}
            >
              :)
            </div>
          </div>
        </div>
      </div>
    ),
    size
  );
}
