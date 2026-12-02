"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "motion/react";
import { TwinCardPreview } from "./TwinCardPreview";
import styles from "@/app/page.module.css";

interface Stats {
  totalProfiles: number;
  countriesCount: number;
  handshakesCount: number;
  mutualPairs: number;
}

export function HomeClient({ initialStats }: { initialStats: Stats }) {
  const router = useRouter();
  const [quickUrl, setQuickUrl] = useState("");

  function handleQuickSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = quickUrl.trim();
    if (trimmed) {
      router.push(`/join?url=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/join");
    }
  }

  return (
    <div className={styles.page}>
      <section className={`container ${styles.hero}`}>
        <motion.div
          className={styles.heroCopy}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
        >
          <p className={`${styles.kicker} fontMono`}>
            Spotify Wrapped 2026 · Audio Twin
          </p>

          <h1 className={`${styles.headline} fontDisplay`}>
            Find the stranger Spotify paired you with.
          </h1>

          <p className={styles.subhead}>
            Paste your <em>My Audio Twin</em> share link or drop a screenshot. We match
            across borders using your card and two-artist bridge, and only reveal handles
            once both of you confirm.
          </p>

          <form onSubmit={handleQuickSubmit} className={styles.inputBar}>
            <input
              type="url"
              className={styles.barInput}
              placeholder="Paste spotify.com/wrapped-share/... link"
              value={quickUrl}
              onChange={(e) => setQuickUrl(e.target.value)}
              aria-label="Spotify Wrapped share link"
            />
            <button type="submit" className="btnPrimary">
              {quickUrl.trim() ? "Continue" : "Get started"}
            </button>
          </form>

          <div className={styles.altLinks}>
            <Link href="/join" className={styles.textLink}>
              Upload screenshot (on-device OCR) →
            </Link>
            <span className={styles.dotSep}>·</span>
            <Link href="/wall" className={styles.textLink}>
              Browse missing wall ({initialStats.totalProfiles})
            </Link>
          </div>

          <div className={`${styles.quietStats} fontMono`}>
            <span>{initialStats.totalProfiles} searching</span>
            <span>/</span>
            <span>{initialStats.countriesCount} countries</span>
            <span>/</span>
            <span>{initialStats.handshakesCount} handshakes</span>
            <span>/</span>
            <span>{initialStats.mutualPairs} confirmed</span>
          </div>
        </motion.div>

        <motion.div
          className={styles.heroVisual}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease: "easeOut" }}
        >
          <TwinCardPreview
            title="My Audio Twin"
            city="Almaty"
            country="Kazakhstan"
            age={26}
            sign="Pisces"
            listens="Late night"
            joinedYm="2022-04"
            proximity={0.76}
            footerTag="SPOTIFY WRAPPED ’26"
          />
        </motion.div>
      </section>

      <section className={`container ${styles.indexSection}`}>
        <div className={styles.indexGrid}>
          <div className={styles.indexCol}>
            <span className={`${styles.indexNum} fontMono`}>01</span>
            <h2 className="fontDisplay">Link or local screenshot</h2>
            <p>
              Wrapped share links already carry your card text — paste for an exact
              import. Or drop a screenshot and Tesseract reads it inside your browser
              without uploading the file.
            </p>
          </div>

          <div className={styles.indexCol}>
            <span className={`${styles.indexNum} fontMono`}>02</span>
            <h2 className="fontDisplay">Two-artist secret handshake</h2>
            <p>
              Both twins see the same artist bridge on the{" "}
              <em>How you’re connected</em> screen. We normalize and hash the pair into an
              order-independent key only real twins share.
            </p>
          </div>

          <div className={styles.indexCol}>
            <span className={`${styles.indexNum} fontMono`}>03</span>
            <h2 className="fontDisplay">Mutual reveal &amp; missing poster</h2>
            <p>
              We score cross-border matches in both directions — accounting for city
              radius and post-November birthdays. Handles stay hidden until both confirm,
              or share your 9:16 poster to X &amp; IG.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
