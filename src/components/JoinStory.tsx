"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  LISTENS,
  MONTHS,
  SIGNS,
  type ContactKind,
  type Listens,
  type Place,
  type Sign,
} from "@/lib/types";
import { parseCardOcr } from "@/lib/ocr/parseCard";
import { parseConnectionOcr } from "@/lib/ocr/parseConnection";
import { normArtist } from "@/lib/normalize";
import { birthdaySinceWrappedLock, signFromBirthday } from "@/lib/zodiac";
import { CityAutocomplete, type SelectedPlace } from "./CityAutocomplete";
import { TwinOrb } from "./TwinOrb";
import { TwinCardPreview } from "./TwinCardPreview";
import styles from "./JoinStory.module.css";

const STORY_LABELS = [
  "1 · Twin card",
  "2 · Handshake",
  "3 · About you",
  "4 · Contact",
  "5 · Match",
];

const CONTACT_OPTIONS: { key: ContactKind; label: string; placeholder: string }[] = [
  { key: "instagram", label: "Instagram", placeholder: "@handle" },
  { key: "x", label: "X / Twitter", placeholder: "@handle" },
  { key: "tiktok", label: "TikTok", placeholder: "@handle" },
  { key: "discord", label: "Discord", placeholder: "username" },
  { key: "snapchat", label: "Snapchat", placeholder: "username" },
  { key: "email", label: "Email", placeholder: "you@example.com" },
];

const CURRENT_YEAR = 2026;
const YEARS = Array.from({ length: 19 }, (_, i) => CURRENT_YEAR - i);

export function JoinStory() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialUrlParam = searchParams.get("url") || "";

  const [step, setStep] = useState(0);
  const [source, setSource] = useState<"link" | "ocr" | "manual">("manual");

  // Story 1: Twin's card
  const [shareUrl, setShareUrl] = useState(initialUrlParam);
  const [parseBusy, setParseBusy] = useState(false);
  const [parseStatus, setParseStatus] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [ocrProgress, setOcrProgress] = useState<number | null>(null);

  const [twinPlace, setTwinPlace] = useState<SelectedPlace | null>(null);
  const [twinCityHint, setTwinCityHint] = useState("");
  const [twinAge, setTwinAge] = useState<string>("");
  const [twinSign, setTwinSign] = useState<Sign | "">("");
  const [twinListens, setTwinListens] = useState<Listens | "">("");
  const [twinJoinMonth, setTwinJoinMonth] = useState<string>("");
  const [twinJoinYear, setTwinJoinYear] = useState<string>("");
  const [senderName, setSenderName] = useState<string>("");

  // Story 2: Secret handshake ("How you're connected")
  const [connUrl, setConnUrl] = useState("");
  const [connBusy, setConnBusy] = useState(false);
  const [connStatus, setConnStatus] = useState<string | null>(null);
  const [connError, setConnError] = useState<string | null>(null);
  const [artistA, setArtistA] = useState("");
  const [artistB, setArtistB] = useState("");
  const [sharedGenre, setSharedGenre] = useState("");
  const [sharedSong, setSharedSong] = useState("");

  // Story 3: About you
  const [selfAge, setSelfAge] = useState<string>("");
  const [selfMonth, setSelfMonth] = useState<string>("3");
  const [selfDay, setSelfDay] = useState<string>("12");
  const [selfPlace, setSelfPlace] = useState<SelectedPlace | null>(null);
  const [selfJoinMonth, setSelfJoinMonth] = useState<string>("");
  const [selfJoinYear, setSelfJoinYear] = useState<string>("");
  const [selfDontRememberJoin, setSelfDontRememberJoin] = useState(false);
  const [selfListens, setSelfListens] = useState<Listens | "">("");
  const [isAdult, setIsAdult] = useState(false);

  // Story 4: Reach + wall
  const [contacts, setContacts] = useState<Partial<Record<ContactKind, string>>>({});
  const [note, setNote] = useState("");
  const [notifyEmail, setNotifyEmail] = useState("");
  const [publicPoster, setPublicPoster] = useState(true);

  // Submit state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const autoParsedRef = useRef(false);

  const computedSelfSign = useMemo(() => {
    const m = Number(selfMonth);
    const d = Number(selfDay);
    if (!m || !d) return "Pisces" as Sign;
    return signFromBirthday(m, d);
  }, [selfMonth, selfDay]);

  const selfBdayMd = useMemo(
    () => `${String(Number(selfMonth) || 1).padStart(2, "0")}-${String(Number(selfDay) || 1).padStart(2, "0")}`,
    [selfMonth, selfDay]
  );

  const hasBirthdayRollover = useMemo(
    () => birthdaySinceWrappedLock(selfBdayMd),
    [selfBdayMd]
  );

  const twinJoinedYm =
    twinJoinYear && twinJoinMonth
      ? `${twinJoinYear}-${String(Number(twinJoinMonth)).padStart(2, "0")}`
      : null;

  const selfJoinedYm =
    !selfDontRememberJoin && selfJoinYear && selfJoinMonth
      ? `${selfJoinYear}-${String(Number(selfJoinMonth)).padStart(2, "0")}`
      : null;

  const normalizedHandshakePreview = useMemo(() => {
    const a = normArtist(artistA);
    const b = normArtist(artistB);
    if (!a || !b) return null;
    return [a, b].sort().join("  ↔  ");
  }, [artistA, artistB]);

  const sameCountryError =
    selfPlace &&
    twinPlace &&
    selfPlace.countryCode.toUpperCase() === twinPlace.countryCode.toUpperCase();

  // Auto-parse if launched with ?url=...
  useEffect(() => {
    if (initialUrlParam && !autoParsedRef.current) {
      autoParsedRef.current = true;
      void handleParseShareLink(initialUrlParam, "details");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUrlParam]);

  async function resolvePlaceFromText(city: string | null, country: string | null) {
    if (!city) return;
    const q = country ? `${city}, ${country}` : city;
    setTwinCityHint(q);
    try {
      const res = await fetch(`/api/geo?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const json = (await res.json()) as { places: Place[] };
        if (json.places?.[0]) {
          const p = json.places[0];
          setTwinPlace({
            city: p.name,
            country: p.country,
            countryCode: p.countryCode,
            lat: p.lat,
            lon: p.lon,
          });
        }
      }
    } catch {
      // leave hint text so user can pick
    }
  }

  async function handleParseShareLink(urlToParse: string, target: "details" | "connection") {
    const trimmed = urlToParse.trim();
    if (!trimmed) return;

    if (target === "details") {
      setParseBusy(true);
      setParseError(null);
      setParseStatus(null);
    } else {
      setConnBusy(true);
      setConnError(null);
      setConnStatus(null);
    }

    try {
      const res = await fetch("/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        const msg = data.error || "Could not parse that link.";
        if (target === "details") setParseError(msg);
        else setConnError(msg);
        return;
      }

      setSource("link");
      if (data.senderName && !senderName) {
        setSenderName(data.senderName);
      }

      if (data.kind === "details") {
        const c = data.card;
        if (data.place) {
          setTwinPlace({
            city: data.place.name,
            country: data.place.country,
            countryCode: data.place.countryCode,
            lat: data.place.lat,
            lon: data.place.lon,
          });
        } else if (c.city) {
          void resolvePlaceFromText(c.city, c.country);
        }
        if (c.age) setTwinAge(String(c.age));
        if (c.sign) setTwinSign(c.sign);
        if (c.listens) setTwinListens(c.listens);
        if (c.joinedYm) {
          const [y, m] = c.joinedYm.split("-");
          setTwinJoinYear(y);
          setTwinJoinMonth(String(Number(m)));
        }
        setParseStatus("Parsed directly from your Spotify Wrapped link. Check every field below.");
      } else if (data.kind === "connection") {
        const conn = data.connection;
        if (conn.artists) {
          setArtistA(conn.artists[0]);
          setArtistB(conn.artists[1]);
        }
        if (conn.genre) setSharedGenre(conn.genre);
        if (conn.song) setSharedSong(conn.song);
        setConnStatus("Extracted your two-artist handshake from Spotify!");
        if (target === "details") {
          setParseStatus("That was your 'How you're connected' screen — saved to Step 2!");
        }
      }
    } catch {
      const msg = "Network error while checking link. Try uploading a screenshot instead.";
      if (target === "details") setParseError(msg);
      else setConnError(msg);
    } finally {
      setParseBusy(false);
      setConnBusy(false);
    }
  }

  async function runBrowserOcr(file: File, mode: "details" | "connection") {
    if (mode === "details") {
      setParseError(null);
      setParseStatus("Running local OCR in your browser (image never leaves your device)...");
      setOcrProgress(8);
    } else {
      setConnError(null);
      setConnStatus("Reading connection screenshot locally...");
    }

    try {
      const Tesseract = await import("tesseract.js");
      const result = await Tesseract.recognize(file, "eng", {
        logger: (m) => {
          if (m.status === "recognizing text" && typeof m.progress === "number") {
            setOcrProgress(Math.max(12, Math.round(m.progress * 100)));
          }
        },
      });
      const text = result.data.text || "";
      setSource("ocr");

      if (mode === "details") {
        const card = parseCardOcr(text);
        if (card.age) setTwinAge(String(card.age));
        if (card.sign) setTwinSign(card.sign);
        if (card.listens) setTwinListens(card.listens);
        if (card.joinedYm) {
          const [y, m] = card.joinedYm.split("-");
          setTwinJoinYear(y);
          setTwinJoinMonth(String(Number(m)));
        }
        if (card.city) {
          await resolvePlaceFromText(card.city, card.country);
        }
        const hits = [card.city, card.age, card.sign, card.listens, card.joinedYm].filter(Boolean).length;
        setParseStatus(
          hits > 0
            ? `Read ${hits}/5 fields locally from your screenshot. Fix anything that looks off.`
            : "Couldn't read cleanly from that image — please fill the fields below."
        );
      } else {
        const conn = parseConnectionOcr(text);
        if (conn.artists) {
          setArtistA(conn.artists[0]);
          setArtistB(conn.artists[1]);
        }
        if (conn.genre) setSharedGenre(conn.genre);
        if (conn.song) setSharedSong(conn.song);
        setConnStatus(
          conn.artists
            ? `Extracted bridge: ${conn.artists[0]} ↔ ${conn.artists[1]}`
            : "Couldn't auto-detect both artists — type them below."
        );
      }
    } catch {
      if (mode === "details") {
        setParseError("Local OCR failed on this image. You can still type your twin's details below.");
      } else {
        setConnError("Local OCR failed. Type your two bridge artists below.");
      }
    } finally {
      setOcrProgress(null);
    }
  }

  function canAdvance(currentStep: number): boolean {
    if (currentStep === 0) {
      const ageNum = Number(twinAge);
      return Boolean(twinPlace && twinSign && ageNum >= 18 && ageNum <= 105);
    }
    if (currentStep === 1) {
      // Secret handshake is optional (either both filled or both blank)
      return (Boolean(artistA.trim()) === Boolean(artistB.trim()));
    }
    if (currentStep === 2) {
      const ageNum = Number(selfAge);
      return Boolean(
        selfPlace &&
          !sameCountryError &&
          ageNum >= 18 &&
          ageNum <= 105 &&
          isAdult
      );
    }
    if (currentStep === 3) {
      return Object.values(contacts).some((v) => v && v.trim().length > 0);
    }
    return true;
  }

  async function handleSubmit() {
    if (!twinPlace || !selfPlace || !twinSign) return;
    setStep(4);
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch("/api/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: senderName.trim() || null,
          isAdult: true,
          source,
          publicPoster,
          note: note.trim() || null,
          notifyEmail: notifyEmail.trim() || null,
          contacts,
          self: {
            age: Number(selfAge),
            bdayMd: selfBdayMd,
            place: selfPlace,
            joinedYm: selfJoinedYm,
            listens: selfListens || null,
          },
          twin: {
            age: Number(twinAge),
            sign: twinSign,
            place: twinPlace,
            joinedYm: twinJoinedYm,
            listens: twinListens || null,
          },
          connection:
            artistA.trim() && artistB.trim()
              ? {
                  artistA: artistA.trim(),
                  artistB: artistB.trim(),
                  genre: sharedGenre.trim() || null,
                  song: sharedSong.trim() || null,
                }
              : null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "Could not save your twin card.");
        setSubmitting(false);
        return;
      }

      try {
        window.localStorage.setItem("doppel_edit_token", data.editToken);
        window.localStorage.setItem("doppel_slug", data.slug);
      } catch {
        // ignore storage errors
      }

      // Brief beat so the searching orb animation feels deliberate
      setTimeout(() => {
        router.push(`/me/${data.editToken}?justCreated=1`);
      }, 900);
    } catch {
      setSubmitError("Network error while saving your card. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className={`container ${styles.page}`}>
      {/* Wrapped-style story progress bar */}
      <div className={styles.progressBar} role="tablist" aria-label="Story steps">
        {STORY_LABELS.map((label, idx) => (
          <button
            key={label}
            type="button"
            className={`${styles.progressSeg} ${idx <= step ? styles.segActive : ""} ${idx === step ? styles.segCurrent : ""}`}
            onClick={() => {
              if (idx < step && step < 4) setStep(idx);
            }}
            disabled={idx > step || step === 4}
          >
            <span className={styles.segTrack}>
              <span className={styles.segFill} />
            </span>
            <span className={`${styles.segLabel} fontMono`}>{label}</span>
          </button>
        ))}
      </div>

      <div className={styles.layout}>
        <div className={styles.storyPane}>
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.section
                key="story-1"
                className={styles.storyCard}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.25 }}
              >
                <span className="badgeLime">Story 1 of 4</span>
                <h1 className="fontDisplay">Your twin’s Wrapped card</h1>
                <p className={styles.lead}>
                  Paste your Spotify <strong>My Audio Twin</strong> share link for exact
                  instant extraction, or drop a screenshot (OCR runs strictly in your
                  browser).
                </p>

                <div className={styles.importBox}>
                  <div className={styles.linkRow}>
                    <input
                      type="url"
                      className="fieldInput"
                      placeholder="https://www.spotify.com/wrapped-share/..."
                      value={shareUrl}
                      onChange={(e) => setShareUrl(e.target.value)}
                      aria-label="Spotify Wrapped twin share link"
                    />
                    <button
                      type="button"
                      className="btnPrimary"
                      disabled={parseBusy || !shareUrl.trim()}
                      onClick={() => void handleParseShareLink(shareUrl, "details")}
                    >
                      {parseBusy ? "Reading…" : "Extract"}
                    </button>
                  </div>

                  <div className={styles.orRow}>
                    <span>or drop a screenshot locally</span>
                    <label className={styles.uploadLabel}>
                      <input
                        type="file"
                        accept="image/*"
                        className={styles.hiddenFile}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void runBrowserOcr(file, "details");
                        }}
                      />
                      Upload twin screenshot (on-device OCR)
                    </label>
                  </div>

                  {ocrProgress !== null && (
                    <div className={styles.ocrBar}>
                      <div style={{ width: `${ocrProgress}%` }} />
                    </div>
                  )}
                  {parseStatus && <p className={styles.statusOk}>{parseStatus}</p>}
                  {parseError && <p className={styles.statusErr}>{parseError}</p>}
                </div>

                <div className={styles.formGrid}>
                  <div className={styles.fullSpan}>
                    <CityAutocomplete
                      id="twin-city"
                      label="Twin located close to *"
                      value={twinPlace}
                      onChange={setTwinPlace}
                      initialText={twinCityHint}
                      placeholder="e.g. Almaty, Kazakhstan"
                    />
                  </div>

                  <div>
                    <label className="fieldLabel" htmlFor="twin-age">
                      Twin’s age *
                    </label>
                    <input
                      id="twin-age"
                      type="number"
                      min={18}
                      max={105}
                      className="fieldInput"
                      placeholder="26"
                      value={twinAge}
                      onChange={(e) => setTwinAge(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="fieldLabel" htmlFor="twin-sign">
                      Twin’s star sign *
                    </label>
                    <select
                      id="twin-sign"
                      className="fieldSelect"
                      value={twinSign}
                      onChange={(e) => setTwinSign(e.target.value as Sign)}
                    >
                      <option value="">Select sign…</option>
                      {SIGNS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="fieldLabel" htmlFor="twin-listens">
                      Usually listens
                    </label>
                    <select
                      id="twin-listens"
                      className="fieldSelect"
                      value={twinListens}
                      onChange={(e) => setTwinListens(e.target.value as Listens | "")}
                    >
                      <option value="">Optional</option>
                      {LISTENS.map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="fieldLabel">Joined Spotify</label>
                    <div className={styles.splitSelect}>
                      <select
                        className="fieldSelect"
                        aria-label="Twin joined month"
                        value={twinJoinMonth}
                        onChange={(e) => setTwinJoinMonth(e.target.value)}
                      >
                        <option value="">Month</option>
                        {MONTHS.map((mo, i) => (
                          <option key={mo} value={String(i + 1)}>
                            {mo}
                          </option>
                        ))}
                      </select>
                      <select
                        className="fieldSelect"
                        aria-label="Twin joined year"
                        value={twinJoinYear}
                        onChange={(e) => setTwinJoinYear(e.target.value)}
                      >
                        <option value="">Year</option>
                        {YEARS.map((y) => (
                          <option key={y} value={String(y)}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className={styles.navRow}>
                  <span className={styles.hintText}>
                    Required: Twin’s city, age (18+), and star sign.
                  </span>
                  <button
                    type="button"
                    className="btnPrimary"
                    disabled={!canAdvance(0)}
                    onClick={() => setStep(1)}
                  >
                    Next: Secret handshake →
                  </button>
                </div>
              </motion.section>
            )}

            {step === 1 && (
              <motion.section
                key="story-2"
                className={styles.storyCard}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.25 }}
              >
                <span className="badgeIridescent">Story 2 of 4 · The Secret Handshake</span>
                <h1 className="fontDisplay">How you’re connected</h1>
                <p className={styles.lead}>
                  Optional, but strongly recommended. Spotify pairs twins using{" "}
                  <strong>two bridge artists</strong>. Only your real twin has this exact
                  pair — if you both add it, Doppel confirms you instantly.
                </p>

                <div className={styles.importBox}>
                  <div className={styles.linkRow}>
                    <input
                      type="url"
                      className="fieldInput"
                      placeholder="Paste 'How you're connected' Wrapped link (optional)"
                      value={connUrl}
                      onChange={(e) => setConnUrl(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btnGhost"
                      disabled={connBusy || !connUrl.trim()}
                      onClick={() => void handleParseShareLink(connUrl, "connection")}
                    >
                      {connBusy ? "Reading…" : "Extract"}
                    </button>
                  </div>
                  <div className={styles.orRow}>
                    <span>or scan screenshot locally</span>
                    <label className={styles.uploadLabel}>
                      <input
                        type="file"
                        accept="image/*"
                        className={styles.hiddenFile}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void runBrowserOcr(file, "connection");
                        }}
                      />
                      Upload connection screenshot
                    </label>
                  </div>
                  {connStatus && <p className={styles.statusOk}>{connStatus}</p>}
                  {connError && <p className={styles.statusErr}>{connError}</p>}
                </div>

                <div className={styles.formGrid}>
                  <div>
                    <label className="fieldLabel" htmlFor="artist-a">
                      Bridge Artist 1
                    </label>
                    <input
                      id="artist-a"
                      type="text"
                      className="fieldInput"
                      placeholder="e.g. Frank Ocean"
                      value={artistA}
                      onChange={(e) => setArtistA(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="fieldLabel" htmlFor="artist-b">
                      Bridge Artist 2
                    </label>
                    <input
                      id="artist-b"
                      type="text"
                      className="fieldInput"
                      placeholder="e.g. Rosalía"
                      value={artistB}
                      onChange={(e) => setArtistB(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="fieldLabel" htmlFor="shared-genre">
                      Shared genre (optional)
                    </label>
                    <input
                      id="shared-genre"
                      type="text"
                      className="fieldInput"
                      placeholder="e.g. Alt R&B"
                      value={sharedGenre}
                      onChange={(e) => setSharedGenre(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="fieldLabel" htmlFor="shared-song">
                      Shared song (optional)
                    </label>
                    <input
                      id="shared-song"
                      type="text"
                      className="fieldInput"
                      placeholder="e.g. Nights"
                      value={sharedSong}
                      onChange={(e) => setSharedSong(e.target.value)}
                    />
                  </div>
                </div>

                {normalizedHandshakePreview && (
                  <div className={styles.handshakeBox}>
                    <span className="fontMono">ORDER-INDEPENDENT HANDSHAKE KEY</span>
                    <strong>{normalizedHandshakePreview}</strong>
                    <small>
                      Sorted &amp; normalized so even if your twin sees the artists
                      flipped, you still match 100%.
                    </small>
                  </div>
                )}

                {!canAdvance(1) && (
                  <p className={styles.statusErr}>
                    Enter both bridge artists, or leave both blank to skip.
                  </p>
                )}

                <div className={styles.navRow}>
                  <button type="button" className="btnGhost" onClick={() => setStep(0)}>
                    ← Back
                  </button>
                  <button
                    type="button"
                    className="btnPrimary"
                    disabled={!canAdvance(1)}
                    onClick={() => setStep(2)}
                  >
                    {artistA && artistB ? "Lock handshake →" : "Skip for now →"}
                  </button>
                </div>
              </motion.section>
            )}

            {step === 2 && (
              <motion.section
                key="story-3"
                className={styles.storyCard}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.25 }}
              >
                <span className="badgeLime">Story 3 of 4</span>
                <h1 className="fontDisplay">Now, about you</h1>
                <p className={styles.lead}>
                  This is what <strong>your twin’s card</strong> says about you. Use the
                  age &amp; birthday on your Spotify account — we calculate your star sign
                  automatically so it can’t be mistyped.
                </p>

                <div className={styles.formGrid}>
                  <div className={styles.fullSpan}>
                    <CityAutocomplete
                      id="self-city"
                      label="Your city (nearest big city) *"
                      value={selfPlace}
                      onChange={setSelfPlace}
                      placeholder="e.g. Lagos, London, São Paulo"
                    />
                    {sameCountryError && (
                      <p className={styles.statusErr}>
                        Spotify Audio Twins always live in different countries — your city
                        can’t be in {twinPlace?.country}.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="fieldLabel" htmlFor="self-age">
                      Age on Spotify account *
                    </label>
                    <input
                      id="self-age"
                      type="number"
                      min={18}
                      max={105}
                      className="fieldInput"
                      placeholder="24"
                      value={selfAge}
                      onChange={(e) => setSelfAge(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="fieldLabel">Birthday (month + day only) *</label>
                    <div className={styles.splitSelect}>
                      <select
                        className="fieldSelect"
                        aria-label="Birth month"
                        value={selfMonth}
                        onChange={(e) => setSelfMonth(e.target.value)}
                      >
                        {MONTHS.map((mo, i) => (
                          <option key={mo} value={String(i + 1)}>
                            {mo}
                          </option>
                        ))}
                      </select>
                      <select
                        className="fieldSelect"
                        aria-label="Birth day"
                        value={selfDay}
                        onChange={(e) => setSelfDay(e.target.value)}
                      >
                        {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                          <option key={d} value={String(d)}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className={`${styles.fullSpan} ${styles.zodiacBanner}`}>
                    <div>
                      <span className="fontMono">COMPUTED STAR SIGN</span>
                      <strong className="fontDisplay">{computedSelfSign}</strong>
                    </div>
                    {hasBirthdayRollover && (
                      <span className={styles.rolloverPill}>
                        Birthday after Nov 1 lock — we’ll also match age − 1 automatically
                      </span>
                    )}
                  </div>

                  <div className={styles.fullSpan}>
                    <label className="fieldLabel">Usually listens (optional)</label>
                    <div className={styles.pillRow}>
                      {LISTENS.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          className={`${styles.slotPill} ${selfListens === slot ? styles.slotPillActive : ""}`}
                          onClick={() =>
                            setSelfListens((prev) => (prev === slot ? "" : slot))
                          }
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className={styles.fullSpan}>
                    <div className={styles.labelRow}>
                      <label className="fieldLabel">Joined Spotify (optional)</label>
                      <label className={styles.checkInline}>
                        <input
                          type="checkbox"
                          checked={selfDontRememberJoin}
                          onChange={(e) => setSelfDontRememberJoin(e.target.checked)}
                        />
                        <span>I don’t remember</span>
                      </label>
                    </div>
                    {!selfDontRememberJoin && (
                      <div className={styles.splitSelect}>
                        <select
                          className="fieldSelect"
                          aria-label="Self joined month"
                          value={selfJoinMonth}
                          onChange={(e) => setSelfJoinMonth(e.target.value)}
                        >
                          <option value="">Month</option>
                          {MONTHS.map((mo, i) => (
                            <option key={mo} value={String(i + 1)}>
                              {mo}
                            </option>
                          ))}
                        </select>
                        <select
                          className="fieldSelect"
                          aria-label="Self joined year"
                          value={selfJoinYear}
                          onChange={(e) => setSelfJoinYear(e.target.value)}
                        >
                          <option value="">Year</option>
                          {YEARS.map((y) => (
                            <option key={y} value={String(y)}>
                              {y}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className={styles.fullSpan}>
                    <label className={styles.adultGate}>
                      <input
                        type="checkbox"
                        checked={isAdult}
                        onChange={(e) => setIsAdult(e.target.checked)}
                      />
                      <span>
                        I confirm I am <strong>18 or older</strong> (Spotify Audio Twins
                        is 18+).
                      </span>
                    </label>
                  </div>
                </div>

                <div className={styles.navRow}>
                  <button type="button" className="btnGhost" onClick={() => setStep(1)}>
                    ← Back
                  </button>
                  <button
                    type="button"
                    className="btnPrimary"
                    disabled={!canAdvance(2)}
                    onClick={() => setStep(3)}
                  >
                    Next: Contact handles →
                  </button>
                </div>
              </motion.section>
            )}

            {step === 3 && (
              <motion.section
                key="story-4"
                className={styles.storyCard}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.25 }}
              >
                <span className="badgeLime">Story 4 of 4 · Private until mutual</span>
                <h1 className="fontDisplay">How should your twin reach you?</h1>
                <p className={styles.lead}>
                  Add at least one handle. Everything here stays{" "}
                  <strong>locked &amp; hidden</strong> until both you and your twin tap{" "}
                  <em>“That’s my twin.”</em>
                </p>

                <div className={styles.formGrid}>
                  {CONTACT_OPTIONS.map((c) => (
                    <div key={c.key}>
                      <label className="fieldLabel" htmlFor={`contact-${c.key}`}>
                        {c.label}
                      </label>
                      <input
                        id={`contact-${c.key}`}
                        type={c.key === "email" ? "email" : "text"}
                        className="fieldInput"
                        placeholder={c.placeholder}
                        value={contacts[c.key] || ""}
                        onChange={(e) =>
                          setContacts((prev) => ({ ...prev, [c.key]: e.target.value }))
                        }
                      />
                    </div>
                  ))}

                  <div>
                    <label className="fieldLabel" htmlFor="sender-name">
                      First name / Spotify nickname (optional)
                    </label>
                    <input
                      id="sender-name"
                      type="text"
                      className="fieldInput"
                      placeholder="Revealed only on mutual match"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="fieldLabel" htmlFor="notify-email">
                      Email alert when your twin joins (optional)
                    </label>
                    <input
                      id="notify-email"
                      type="email"
                      className="fieldInput"
                      placeholder="Never shown publicly"
                      value={notifyEmail}
                      onChange={(e) => setNotifyEmail(e.target.value)}
                    />
                  </div>

                  <div className={styles.fullSpan}>
                    <label className="fieldLabel" htmlFor="twin-note">
                      Note to your twin (optional)
                    </label>
                    <textarea
                      id="twin-note"
                      rows={2}
                      maxLength={280}
                      className="fieldTextarea"
                      placeholder="e.g. Cannot believe we both looped that obscure album at 2am…"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                  </div>

                  <div className={styles.fullSpan}>
                    <label className={styles.adultGate}>
                      <input
                        type="checkbox"
                        checked={publicPoster}
                        onChange={(e) => setPublicPoster(e.target.checked)}
                      />
                      <span>
                        Show my anonymous <strong>Missing Poster</strong> on the public
                        wall (zero contact details shown — helps your twin spot you).
                      </span>
                    </label>
                  </div>
                </div>

                <div className={styles.navRow}>
                  <button type="button" className="btnGhost" onClick={() => setStep(2)}>
                    ← Back
                  </button>
                  <button
                    type="button"
                    className="btnPrimary"
                    disabled={!canAdvance(3) || submitting}
                    onClick={() => void handleSubmit()}
                  >
                    Scan for my twin →
                  </button>
                </div>
              </motion.section>
            )}

            {step === 4 && (
              <motion.section
                key="story-5"
                className={`${styles.storyCard} ${styles.scanningCard}`}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                <TwinOrb size={136} proximity={0.4} searching={!submitError} />
                {submitError ? (
                  <>
                    <h2 className="fontDisplay">Something went wrong</h2>
                    <p className={styles.statusErr}>{submitError}</p>
                    <button
                      type="button"
                      className="btnPrimary"
                      onClick={() => setStep(3)}
                    >
                      ← Back to review
                    </button>
                  </>
                ) : (
                  <>
                    <span className="badgeIridescent">Running two-way cross-border scan</span>
                    <h2 className="fontDisplay">Checking every indexed twin…</h2>
                    <p className={styles.lead}>
                      Comparing secret handshakes, radius distance, star signs, and
                      birthday-aware ages in both directions.
                    </p>
                  </>
                )}
              </motion.section>
            )}
          </AnimatePresence>
        </div>

        {/* Live Wrapped Twin Card Preview sidebar */}
        <aside className={styles.previewPane} aria-label="Live twin card preview">
          <div className={styles.previewSticky}>
            <span className={`${styles.previewCaption} fontMono`}>
              LIVE POSTER PREVIEW
            </span>
            <TwinCardPreview
              badge="MISSING · AUDIO TWIN"
              title="My Audio Twin"
              city={twinPlace?.city || twinCityHint || null}
              country={twinPlace?.country || null}
              age={twinAge ? Number(twinAge) : null}
              sign={twinSign || null}
              listens={twinListens || null}
              joinedYm={twinJoinedYm}
              hasHandshake={Boolean(artistA.trim() && artistB.trim())}
              searchedBy={
                selfPlace
                  ? `Searched by a ${selfAge || "?"}yo ${computedSelfSign} in ${selfPlace.city}, ${selfPlace.country}`
                  : undefined
              }
              proximity={0.3 + step * 0.16}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
