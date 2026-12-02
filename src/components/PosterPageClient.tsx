"use client";

import Link from "next/link";
import { useState } from "react";
import { haversineKm } from "@/lib/geo";
import { TwinCardPreview } from "./TwinCardPreview";
import { ThermalGlobe } from "./ThermalGlobe";
import styles from "./PosterPageClient.module.css";

interface PublicPoster {
  id: string;
  slug: string;
  selfCity: string;
  selfCountry: string;
  selfCountryCode: string;
  selfAge: number;
  selfSign: string;
  selfLat: number;
  selfLon: number;
  twinCity: string;
  twinCountry: string;
  twinCountryCode: string;
  twinAge: number;
  twinSign: string;
  twinListens: string | null;
  twinJoinedYm: string | null;
  twinLat: number;
  twinLon: number;
  hasHandshake: boolean;
}

export function PosterPageClient({ poster }: { poster: PublicPoster }) {
  const [copied, setCopied] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reported, setReported] = useState(false);

  const distKm = Math.round(
    haversineKm(poster.selfLat, poster.selfLon, poster.twinLat, poster.twinLon)
  );

  function copyLink() {
    if (typeof window === "undefined") return;
    void navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    if (reportReason.trim().length < 3) return;
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profileId: poster.id, reason: reportReason.trim() }),
    });
    if (res.ok) {
      setReported(true);
      setReportOpen(false);
    }
  }

  const shareText = encodeURIComponent(
    `MISSING: my Spotify 2026 Audio Twin near ${poster.twinCity}, ${poster.twinCountry} (${poster.twinAge} · ${poster.twinSign}${poster.twinListens ? ` · ${poster.twinListens}` : ""}). Is this you?`
  );
  const shareUrl =
    typeof window !== "undefined" ? encodeURIComponent(window.location.href) : "";

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.layout}>
        <div className={styles.posterCol}>
          <TwinCardPreview
            badge="MISSING · AUDIO TWIN 2026"
            title="My Audio Twin"
            city={poster.twinCity}
            country={poster.twinCountry}
            age={poster.twinAge}
            sign={poster.twinSign}
            listens={poster.twinListens}
            joinedYm={poster.twinJoinedYm}
            hasHandshake={poster.hasHandshake}
            searchedBy={`Searched by a ${poster.selfAge}yo ${poster.selfSign} in ${poster.selfCity}, ${poster.selfCountry}`}
            proximity={0.78}
            footerTag={`DOPPEL · /p/${poster.slug}`}
          />
        </div>

        <div className={styles.infoCol}>
          <span className="badgeIridescent">Missing Audio Twin Poster</span>
          <h1 className="fontDisplay">
            Are you the {poster.twinAge}-year-old {poster.twinSign} near{" "}
            {poster.twinCity}?
          </h1>
          <p className={styles.lead}>
            A {poster.selfAge}-year-old {poster.selfSign} in{" "}
            <strong>
              {poster.selfCity}, {poster.selfCountry}
            </strong>{" "}
            is looking for you. Contact details stay completely hidden until you upload
            your own Wrapped card and both of you confirm.
          </p>

          <ThermalGlobe
            fromLabel={`${poster.selfCity}, ${poster.selfCountryCode}`}
            toLabel={`${poster.twinCity}, ${poster.twinCountryCode}`}
            fromCoords={{ lat: poster.selfLat, lon: poster.selfLon }}
            toCoords={{ lat: poster.twinLat, lon: poster.twinLon }}
            distanceKm={distKm}
          />

          <div className={styles.actions}>
            <Link href="/join" className="btnPrimary">
              I think this is me — Match now →
            </Link>
            <button type="button" className="btnGhost" onClick={copyLink}>
              {copied ? "Link copied ✓" : "Copy poster link"}
            </button>
            <a
              href={`/api/poster/${poster.slug}`}
              download={`doppel-missing-${poster.slug}.png`}
              className="btnGhost"
            >
              Download 9:16 Story PNG
            </a>
            <a
              href={`https://x.com/intent/tweet?text=${shareText}&url=${shareUrl}`}
              target="_blank"
              rel="noreferrer"
              className="btnGhost"
            >
              Share on X
            </a>
          </div>

          <div className={styles.reportRow}>
            {reported ? (
              <span className={styles.reportedNote}>Report recorded — thank you.</span>
            ) : !reportOpen ? (
              <button
                type="button"
                className={styles.reportLink}
                onClick={() => setReportOpen(true)}
              >
                Report fake or abusive poster
              </button>
            ) : (
              <form onSubmit={submitReport} className={styles.reportForm}>
                <input
                  type="text"
                  className="fieldInput"
                  placeholder="Why are you reporting this poster?"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  required
                />
                <button type="submit" className="btnDanger">
                  Submit report
                </button>
                <button
                  type="button"
                  className="btnGhost"
                  onClick={() => setReportOpen(false)}
                >
                  Cancel
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
