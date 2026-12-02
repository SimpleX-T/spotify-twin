import { ImageResponse } from "next/og";
import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { profiles } from "@/db/schema";
import { fmtJoined } from "@/lib/normalize";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const db = await ensureDbReady();
  const rows = await db
    .select()
    .from(profiles)
    .where(eq(profiles.slug, slug))
    .limit(1);

  if (rows.length === 0) {
    return new Response("Not found", { status: 404 });
  }

  const p = rows[0];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          background:
            "radial-gradient(circle at 12% 10%, #2a4d17 0%, transparent 45%), radial-gradient(circle at 90% 45%, #234214 0%, transparent 48%), radial-gradient(circle at 50% 96%, #5a4c1d 0%, transparent 50%), #0c0e0b",
          color: "#d8f68b",
          padding: "92px 72px 72px",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Top Tag + Iridescent Ring */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 28,
          }}
        >
          <div
            style={{
              display: "flex",
              padding: "10px 26px",
              borderRadius: 999,
              border: "2px solid rgba(216, 246, 139, 0.45)",
              fontSize: 26,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: "#d8f68b",
              background: "rgba(12, 14, 11, 0.55)",
            }}
          >
            MISSING · AUDIO TWIN 2026
          </div>

          <div
            style={{
              width: 240,
              height: 240,
              borderRadius: 999,
              background:
                "linear-gradient(135deg, #ff82c4 0%, #6ee7df 48%, #e4ff82 100%)",
              padding: 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 0 80px rgba(110, 231, 223, 0.35)",
            }}
          >
            <div
              style={{
                width: "100%",
                height: "100%",
                borderRadius: 999,
                background: "#0d0f0c",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
              }}
            >
              <div
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: 999,
                  border: "6px solid #f7a6d4",
                  marginRight: -24,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 38,
                  color: "#f7a6d4",
                }}
              >
                :)
              </div>
              <div
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: 999,
                  border: "6px solid #a6f279",
                  marginLeft: -24,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 38,
                  color: "#a6f279",
                }}
              >
                :)
              </div>
            </div>
          </div>
        </div>

        {/* Main Twin Details Grid */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: "100%",
            gap: 44,
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 12,
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: 32, opacity: 0.78 }}>Located close to:</div>
            <div
              style={{
                display: "flex",
                fontSize: 64,
                fontWeight: 800,
                lineHeight: 1.08,
                textAlign: "center",
              }}
            >
              {`${p.twinCity}, ${p.twinCountry}`}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              width: "100%",
              justifyContent: "space-around",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", fontSize: 28, opacity: 0.75 }}>Age</div>
              <div style={{ display: "flex", fontSize: 54, fontWeight: 800 }}>{String(p.twinAge)}</div>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", fontSize: 28, opacity: 0.75 }}>Star sign</div>
              <div style={{ display: "flex", fontSize: 54, fontWeight: 800 }}>{p.twinSign}</div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              width: "100%",
              justifyContent: "space-around",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", fontSize: 28, opacity: 0.75 }}>Usually listens</div>
              <div style={{ display: "flex", fontSize: 44, fontWeight: 800 }}>
                {p.twinListens || "Anytime"}
              </div>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", fontSize: 28, opacity: 0.75 }}>Joined Spotify</div>
              <div style={{ display: "flex", fontSize: 44, fontWeight: 800 }}>
                {fmtJoined(p.twinJoinedYm)}
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              padding: "16px 32px",
              borderRadius: 20,
              background: "rgba(216, 246, 139, 0.1)",
              border: "1px solid rgba(216, 246, 139, 0.3)",
              fontSize: 26,
              color: "#eaf8c5",
            }}
          >
            {`Searched by a ${p.selfAge}yo ${p.selfSign} in ${p.selfCity}, ${p.selfCountry}`}
          </div>
        </div>

        {/* Thermal Horizon Footer */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: "100%",
            gap: 20,
          }}
        >
          <div
            style={{
              width: 780,
              height: 240,
              borderRadius: "420px 420px 0 0",
              background:
                "radial-gradient(circle at 50% 80%, #4be8d8 0%, #8b88ff 40%, #ff8598 70%, transparent 100%)",
              opacity: 0.8,
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
              paddingBottom: 28,
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: 34,
                fontWeight: 800,
                letterSpacing: "0.14em",
                color: "#0c0e0b",
                background: "#d8f68b",
                padding: "12px 32px",
                borderRadius: 999,
              }}
            >
              {`DOPPEL · /p/${p.slug}`}
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1920,
    }
  );
}
