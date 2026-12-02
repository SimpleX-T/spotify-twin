"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { fmtJoined } from "@/lib/normalize";
import type { HydratedMatch } from "@/db/matchingService";
import type { Connection, Contacts } from "@/lib/types";
import { TwinOrb } from "./TwinOrb";
import { ThermalGlobe } from "./ThermalGlobe";
import { TwinCardPreview } from "./TwinCardPreview";
import styles from "./RadarDashboard.module.css";

interface OwnProfile {
  id: string;
  slug: string;
  displayName: string | null;
  contacts: Contacts;
  note: string | null;
  selfAge: number;
  selfBdayMd: string;
  selfSign: string;
  selfCity: string;
  selfCountry: string;
  selfCountryCode: string;
  selfLat: number;
  selfLon: number;
  selfJoinedYm: string | null;
  selfListens: string | null;
  twinAge: number;
  twinSign: string;
  twinCity: string;
  twinCountry: string;
  twinCountryCode: string;
  twinLat: number;
  twinLon: number;
  twinJoinedYm: string | null;
  twinListens: string | null;
  hasHandshake: boolean;
  artists: Connection | null;
  publicPoster: boolean;
  createdAt: number;
}

const CONTACT_LABELS: Record<string, string> = {
  instagram: "Instagram",
  x: "X / Twitter",
  tiktok: "TikTok",
  discord: "Discord",
  snapchat: "Snapchat",
  email: "Email",
};

export function RadarDashboard({ token }: { token: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const justCreated = searchParams.get("justCreated") === "1";

  const [profile, setProfile] = useState<OwnProfile | null>(null);
  const [matches, setMatches] = useState<HydratedMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/matches/${encodeURIComponent(token)}`, {
        cache: "no-store",
      });
      if (res.status === 404) {
        setError("This radar link was deleted or does not exist.");
        setProfile(null);
        return;
      }
      if (!res.ok) {
        setError("Could not load your radar right now.");
        return;
      }
      const data = (await res.json()) as {
        profile: OwnProfile;
        matches: HydratedMatch[];
      };
      setProfile(data.profile);
      setMatches(data.matches);
      try {
        window.localStorage.setItem("doppel_edit_token", token);
        window.localStorage.setItem("doppel_slug", data.profile.slug);
      } catch {
        // ignore
      }
    } catch {
      setError("Network error while loading your radar.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function toggleConfirm(match: HydratedMatch) {
    setBusyId(match.candidateId);
    try {
      const res = await fetch("/api/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          candidateId: match.candidateId,
          undo: match.iConfirmed,
        }),
      });
      if (res.ok) {
        await loadData();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/profiles/${encodeURIComponent(token)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        try {
          window.localStorage.removeItem("doppel_edit_token");
          window.localStorage.removeItem("doppel_slug");
        } catch {
          // ignore
        }
        router.push("/");
      }
    } finally {
      setDeleting(false);
    }
  }

  function copyText(key: string, value: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    }
  }

  if (loading && !profile) {
    return (
      <div className={`container ${styles.centerState}`}>
        <TwinOrb size={110} proximity={0.45} searching />
        <h1 className="fontDisplay">Scanning your twin radar…</h1>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className={`container ${styles.centerState}`}>
        <TwinOrb size={96} proximity={0.2} />
        <h1 className="fontDisplay">{error || "Radar not found"}</h1>
        <Link href="/join" className="btnPrimary">
          Create a new twin card →
        </Link>
      </div>
    );
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const posterUrl = `${origin}/p/${profile.slug}`;
  const radarUrl = `${origin}/me/${token}`;

  return (
    <div className={`container ${styles.page}`}>
      {justCreated && (
        <motion.div
          className={styles.welcomeBanner}
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div>
            <strong className="fontDisplay">You’re indexed on Doppel.</strong>{" "}
            Bookmark your private radar link below — there’s no password, so this link is
            your key to confirm matches or delete your card.
          </div>
          <button
            type="button"
            className="btnGhost"
            onClick={() => copyText("radar", radarUrl)}
          >
            {copiedKey === "radar" ? "Copied radar link ✓" : "Copy private link"}
          </button>
        </motion.div>
      )}

      <div className={styles.headerRow}>
        <div>
          <span className="badgeIridescent">Private Twin Radar</span>
          <h1 className="fontDisplay">
            {matches.length > 0
              ? `${matches.length} potential Audio Twin${matches.length > 1 ? "s" : ""} found`
              : "Listening for your Audio Twin…"}
          </h1>
          <p className={styles.sub}>
            You ({profile.selfCity}, {profile.selfCountry} · {profile.selfAge} ·{" "}
            {profile.selfSign}) ↔ Looking for {profile.twinCity}, {profile.twinCountry} ·{" "}
            {profile.twinAge} · {profile.twinSign}
          </p>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className="btnGhost"
            onClick={() => void loadData()}
            disabled={loading}
          >
            {loading ? "Refreshing…" : "Refresh radar"}
          </button>
          <Link href={`/p/${profile.slug}`} className="btnPrimary">
            Open Missing Poster →
          </Link>
        </div>
      </div>

      <div className={styles.layout}>
        {/* Main matches column */}
        <section className={styles.matchesCol} aria-label="Matched candidates">
          {matches.length === 0 ? (
            <div className={styles.emptyCard}>
              <TwinOrb size={118} proximity={0.32} searching />
              <h2 className="fontDisplay">Your twin hasn’t checked in yet.</h2>
              <p>
                Most twins find each other by dropping their{" "}
                <strong>Missing Poster</strong> on X, TikTok, or Instagram Stories. The
                moment your twin submits their card, Doppel matches you in both
                directions.
              </p>
              <div className={styles.emptyActions}>
                <button
                  type="button"
                  className="btnPrimary"
                  onClick={() => copyText("poster", posterUrl)}
                >
                  {copiedKey === "poster" ? "Poster link copied ✓" : "Copy Missing Poster link"}
                </button>
                <a
                  href={`/api/poster/${profile.slug}`}
                  download={`doppel-missing-${profile.slug}.png`}
                  className="btnGhost"
                >
                  Download 9:16 Story PNG
                </a>
                <Link href="/wall" className="btnGhost">
                  Browse Missing Wall
                </Link>
              </div>
            </div>
          ) : (
            matches.map((m) => (
              <motion.article
                key={m.candidateId}
                className={`${styles.matchCard} ${m.mutual ? styles.matchCardMutual : ""} ${m.handshakeMatch ? styles.matchCardHandshake : ""}`}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <div className={styles.matchTop}>
                  <div className={styles.matchIdentity}>
                    <TwinOrb
                      size={74}
                      proximity={m.mutual || m.handshakeMatch ? 0.98 : Math.max(0.3, m.score / 110)}
                    />
                    <div>
                      <div className={styles.badgeLine}>
                        {m.handshakeMatch && (
                          <span className="badgeIridescent">
                            Secret Handshake Confirmed
                          </span>
                        )}
                        {m.mutual && (
                          <span className={styles.mutualPill}>Mutual Match · Unlocked</span>
                        )}
                        {!m.mutual && m.theyConfirmed && (
                          <span className={styles.waitingYouPill}>
                            They tapped “That’s my twin”
                          </span>
                        )}
                      </div>
                      <h2 className="fontDisplay">
                        {m.candidate.selfCity}, {m.candidate.selfCountry}
                      </h2>
                      <p className={styles.metaLine}>
                        {m.candidate.selfAge} · {m.candidate.selfSign}
                        {m.candidate.selfListens ? ` · ${m.candidate.selfListens}` : ""}
                        {m.candidate.selfJoinedYm
                          ? ` · Joined ${fmtJoined(m.candidate.selfJoinedYm)}`
                          : ""}
                      </p>
                    </div>
                  </div>

                  <div className={styles.scoreDial}>
                    <span className={`${styles.scoreNum} fontDisplay`}>{m.score}%</span>
                    <span className="fontMono">2-WAY SCORE</span>
                  </div>
                </div>

                {/* Thermal globe arc between both cities */}
                <ThermalGlobe
                  compact
                  fromLabel={`${profile.selfCity}, ${profile.selfCountryCode}`}
                  toLabel={`${m.candidate.selfCity}, ${m.candidate.selfCountryCode}`}
                  fromCoords={{ lat: profile.selfLat, lon: profile.selfLon }}
                  toCoords={{ lat: m.candidate.selfLat, lon: m.candidate.selfLon }}
                  distanceKm={m.distanceBetweenTwinsKm}
                />

                {/* Two-way breakdown */}
                <div className={styles.breakdownGrid}>
                  <div className={styles.breakdownBox}>
                    <span className="fontMono">YOUR CARD → THEM ({m.aSeeksB.score}%)</span>
                    <div className={styles.chipRow}>
                      <span className={styles.chip}>
                        {m.aSeeksB.distanceKm} km from card city
                      </span>
                      <span className={styles.chip}>
                        Sign: {m.aSeeksB.signMatch ? "Exact ✓" : "Mismatch"}
                      </span>
                      <span className={styles.chip}>
                        Age:{" "}
                        {m.aSeeksB.ageNote === "exact"
                          ? "Exact ✓"
                          : m.aSeeksB.ageNote === "birthday_rollover"
                            ? "Rollover ✓"
                            : m.aSeeksB.ageNote === "near"
                              ? "±1 yr"
                              : "Diff"}
                      </span>
                      {m.aSeeksB.joinedPoints !== null && (
                        <span className={styles.chip}>
                          Joined: {m.aSeeksB.joinedPoints === 20 ? "Exact ✓" : m.aSeeksB.joinedPoints === 10 ? "±1 mo" : "Diff"}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className={styles.breakdownBox}>
                    <span className="fontMono">THEIR CARD → YOU ({m.bSeeksA.score}%)</span>
                    <div className={styles.chipRow}>
                      <span className={styles.chip}>
                        {m.bSeeksA.distanceKm} km from your city
                      </span>
                      <span className={styles.chip}>
                        Sign: {m.bSeeksA.signMatch ? "Exact ✓" : "Mismatch"}
                      </span>
                      <span className={styles.chip}>
                        Age:{" "}
                        {m.bSeeksA.ageNote === "exact"
                          ? "Exact ✓"
                          : m.bSeeksA.ageNote === "birthday_rollover"
                            ? "Rollover ✓"
                            : m.bSeeksA.ageNote === "near"
                              ? "±1 yr"
                              : "Diff"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Shared artists if handshake matched */}
                {m.candidate.artists?.artists && (
                  <div className={styles.sharedBridge}>
                    <span className="fontMono">SHARED ARTIST BRIDGE</span>
                    <strong>
                      {m.candidate.artists.artists[0]} ↔ {m.candidate.artists.artists[1]}
                    </strong>
                    {(m.candidate.artists.genre || m.candidate.artists.song) && (
                      <small>
                        {[m.candidate.artists.genre, m.candidate.artists.song]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    )}
                  </div>
                )}

                {/* Contact reveal OR blurred lock */}
                {m.mutual && m.candidate.contacts ? (
                  <div className={styles.unlockedBox}>
                    <div className={styles.unlockedHeader}>
                      <span className="badgeIridescent">Handles Unlocked</span>
                      {m.candidate.displayName && (
                        <strong className="fontDisplay">{m.candidate.displayName}</strong>
                      )}
                    </div>
                    <div className={styles.contactList}>
                      {Object.entries(m.candidate.contacts).map(([k, val]) =>
                        val ? (
                          <div key={k} className={styles.contactItem}>
                            <span className="fontMono">{CONTACT_LABELS[k] || k}</span>
                            <strong>{val}</strong>
                            <button
                              type="button"
                              className={styles.copyMini}
                              onClick={() => copyText(`${m.candidateId}-${k}`, val)}
                            >
                              {copiedKey === `${m.candidateId}-${k}` ? "Copied ✓" : "Copy"}
                            </button>
                          </div>
                        ) : null
                      )}
                    </div>
                    {m.candidate.note && (
                      <blockquote className={styles.twinNote}>
                        “{m.candidate.note}”
                      </blockquote>
                    )}
                  </div>
                ) : (
                  <div className={styles.lockedBox}>
                    <div className={styles.blurredContacts} aria-hidden="true">
                      <span>@••••••••••</span>
                      <span>discord · •••••••</span>
                    </div>
                    <div className={styles.confirmRow}>
                      <p>
                        {m.iConfirmed
                          ? "You confirmed! Waiting for them to tap “That’s my twin” to reveal handles."
                          : m.theyConfirmed
                            ? "They already confirmed you! Tap below to unlock handles immediately."
                            : m.handshakeMatch
                              ? "Secret handshake matched — tap once to confirm and unlock handles."
                              : "Handles stay hidden until both of you confirm."}
                      </p>
                      <button
                        type="button"
                        className={m.iConfirmed ? "btnGhost" : "btnPrimary"}
                        disabled={busyId === m.candidateId}
                        onClick={() => void toggleConfirm(m)}
                      >
                        {busyId === m.candidateId
                          ? "Updating…"
                          : m.iConfirmed
                            ? "Confirmed ✓ (Undo)"
                            : "That’s my twin"}
                      </button>
                    </div>
                  </div>
                )}
              </motion.article>
            ))
          )}
        </section>

        {/* Sidebar: your poster & controls */}
        <aside className={styles.sideCol}>
          <TwinCardPreview
            compact
            badge="YOUR MISSING POSTER"
            title="My Audio Twin"
            city={profile.twinCity}
            country={profile.twinCountry}
            age={profile.twinAge}
            sign={profile.twinSign}
            listens={profile.twinListens}
            joinedYm={profile.twinJoinedYm}
            hasHandshake={profile.hasHandshake}
            searchedBy={`You · ${profile.selfCity}, ${profile.selfCountry}`}
            proximity={matches.some((m) => m.mutual) ? 1 : 0.72}
            footerTag={`DOPPEL · /p/${profile.slug}`}
          />

          <div className={styles.toolsCard}>
            <h3 className="fontDisplay">Share &amp; privacy</h3>
            <button
              type="button"
              className="btnGhost"
              onClick={() => copyText("poster-side", posterUrl)}
            >
              {copiedKey === "poster-side" ? "Poster link copied ✓" : "Copy poster link"}
            </button>
            <a
              href={`/api/poster/${profile.slug}`}
              download={`doppel-missing-${profile.slug}.png`}
              className="btnGhost"
            >
              Download 9:16 Story PNG
            </a>
            <button
              type="button"
              className="btnGhost"
              onClick={() => copyText("radar-side", radarUrl)}
            >
              {copiedKey === "radar-side" ? "Radar link copied ✓" : "Copy private radar link"}
            </button>
            <hr className={styles.divider} />
            <button
              type="button"
              className="btnDanger"
              disabled={deleting}
              onClick={() => void handleDelete()}
            >
              {deleting ? "Deleting…" : "Delete my profile & handles"}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
