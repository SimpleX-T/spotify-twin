"use client";

import { fmtJoined } from "@/lib/normalize";
import { TwinOrb } from "./TwinOrb";
import { ThermalGlobe } from "./ThermalGlobe";
import styles from "./TwinCardPreview.module.css";

interface TwinCardPreviewProps {
  badge?: string;
  title?: string;
  city: string | null;
  country: string | null;
  age: number | null;
  sign: string | null;
  listens: string | null;
  joinedYm: string | null;
  hasHandshake?: boolean;
  searchedBy?: string;
  proximity?: number;
  footerTag?: string;
  compact?: boolean;
}

export function TwinCardPreview({
  badge,
  title = "My Audio Twin",
  city,
  country,
  age,
  sign,
  listens,
  joinedYm,
  hasHandshake = false,
  searchedBy,
  proximity = 0.72,
  footerTag = "DOPPEL.FM",
  compact = false,
}: TwinCardPreviewProps) {
  const locationText =
    city && country ? `${city}, ${country}` : city || country || "Somewhere on Earth";

  return (
    <article className={`${styles.card} ${compact ? styles.compact : ""}`}>
      <div className={styles.cardGrain} aria-hidden="true" />
      <div className={styles.topSection}>
        {badge && <span className={`${styles.topBadge} fontMono`}>{badge}</span>}
        <TwinOrb proximity={proximity} size={compact ? 66 : 86} />
        <h3 className={`${styles.title} fontDisplay`}>{title}</h3>
      </div>

      <div className={styles.locationBlock}>
        <span className={styles.label}>Located close to:</span>
        <div className={`${styles.locationValue} fontDisplay`}>{locationText}</div>
      </div>

      <div className={styles.grid}>
        <div className={styles.cell}>
          <span className={styles.label}>Age</span>
          <span className={`${styles.value} fontDisplay`}>{age ?? "—"}</span>
        </div>
        <div className={styles.cell}>
          <span className={styles.label}>Star sign</span>
          <span className={`${styles.value} fontDisplay`}>{sign ?? "—"}</span>
        </div>
        <div className={styles.cell}>
          <span className={styles.label}>Usually listens</span>
          <span className={`${styles.valueSm} fontDisplay`}>{listens || "Anytime"}</span>
        </div>
        <div className={styles.cell}>
          <span className={styles.label}>Joined Spotify</span>
          <span className={`${styles.valueSm} fontDisplay`}>{fmtJoined(joinedYm)}</span>
        </div>
      </div>

      {(hasHandshake || searchedBy) && (
        <div className={styles.metaFoot}>
          {hasHandshake && (
            <span className={`${styles.handshakeDot} fontMono`}>
              ● Two-artist handshake indexed
            </span>
          )}
          {searchedBy && <span className={styles.searchedBy}>{searchedBy}</span>}
        </div>
      )}

      <div className={styles.footerGlobe}>
        <ThermalGlobe compact />
        <div className={styles.brandStrip}>
          <span className={styles.dot} />
          <span className="fontMono">{footerTag}</span>
        </div>
      </div>
    </article>
  );
}
