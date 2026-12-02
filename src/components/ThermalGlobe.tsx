"use client";

import { motion } from "motion/react";
import styles from "./ThermalGlobe.module.css";

interface ThermalGlobeProps {
  fromLabel?: string;
  toLabel?: string;
  fromCoords?: { lat: number; lon: number };
  toCoords?: { lat: number; lon: number };
  distanceKm?: number;
  compact?: boolean;
}

/**
 * Projects a lat/lon onto the visible dome arc (x in 55..345, y in 42..132)
 * so two distinct cities always produce a dramatic great-circle arc across the thermal globe.
 */
function projectPoint(lat: number, lon: number, fallbackX: number, fallbackY: number) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return { x: fallbackX, y: fallbackY };
  }
  const x = 60 + ((lon + 180) / 360) * 280;
  const y = 128 - ((lat + 90) / 180) * 86;
  return { x, y };
}

export function ThermalGlobe({
  fromLabel,
  toLabel,
  fromCoords,
  toCoords,
  distanceKm,
  compact = false,
}: ThermalGlobeProps) {
  const hasArc = Boolean(fromCoords && toCoords);
  const p1 = fromCoords
    ? projectPoint(fromCoords.lat, fromCoords.lon, 118, 96)
    : { x: 112, y: 102 };
  const p2 = toCoords
    ? projectPoint(toCoords.lat, toCoords.lon, 286, 78)
    : { x: 288, y: 80 };

  const midX = (p1.x + p2.x) / 2;
  const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  const lift = Math.max(36, Math.min(72, dist * 0.42));
  const ctrlY = Math.min(p1.y, p2.y) - lift;
  const pathD = `M ${p1.x} ${p1.y} Q ${midX} ${ctrlY} ${p2.x} ${p2.y}`;

  return (
    <div
      className={`${styles.globeBox} ${compact ? styles.compact : ""}`}
      aria-label={
        fromLabel && toLabel
          ? `Connection arc between ${fromLabel} and ${toLabel}`
          : "Thermal iridescent Earth horizon"
      }
    >
      <div className={styles.warmHalo} aria-hidden="true" />
      <div className={styles.dome}>
        <div className={styles.thermalSurface} />
        <div className={styles.thermalNoise} />
      </div>

      <svg
        className={styles.arcOverlay}
        viewBox="0 0 400 160"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="arcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ff88c0" />
            <stop offset="50%" stopColor="#e8ff96" />
            <stop offset="100%" stopColor="#69eadb" />
          </linearGradient>
        </defs>

        {(hasArc || (!fromLabel && !toLabel)) && (
          <>
            <path
              d={pathD}
              stroke="rgba(216, 246, 139, 0.2)"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <motion.path
              d={pathD}
              stroke="url(#arcGrad)"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray="6 6"
              initial={{ pathLength: 0, opacity: 0.4 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 1.4, ease: "easeOut" }}
            />
            <circle cx={p1.x} cy={p1.y} r="7" fill="rgba(255, 136, 192, 0.25)" />
            <circle cx={p1.x} cy={p1.y} r="3.8" fill="#ff98cb" />
            <circle cx={p2.x} cy={p2.y} r="7" fill="rgba(105, 234, 219, 0.28)" />
            <circle cx={p2.x} cy={p2.y} r="3.8" fill="#d8f68b" />
          </>
        )}
      </svg>

      {(fromLabel || toLabel || distanceKm !== undefined) && (
        <div className={styles.metaRow}>
          <span className="fontMono">{fromLabel || "You"}</span>
          {distanceKm !== undefined && (
            <span className={`${styles.distPill} fontMono`}>
              {distanceKm.toLocaleString()} km apart
            </span>
          )}
          <span className="fontMono">{toLabel || "Your twin"}</span>
        </div>
      )}
    </div>
  );
}
