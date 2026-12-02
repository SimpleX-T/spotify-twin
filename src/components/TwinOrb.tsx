"use client";

import { motion } from "motion/react";
import styles from "./TwinOrb.module.css";

interface TwinOrbProps {
  /** 0 = searching/apart, 1 = merged/confirmed match */
  proximity?: number;
  size?: number;
  searching?: boolean;
  label?: string;
}

export function TwinOrb({
  proximity = 0.65,
  size = 112,
  searching = false,
  label,
}: TwinOrbProps) {
  const clamped = Math.max(0, Math.min(1, proximity));
  // At proximity 0 -> faces separated by ±13px; at proximity 1 -> overlapping tightly (±7px)
  const offset = 13.5 - clamped * 6.5;

  return (
    <div
      className={styles.wrapper}
      style={{ width: size, height: size }}
      aria-label={label || "Audio Twin iridescent ring"}
      role="img"
    >
      <div
        className={`${styles.aura} ${searching ? styles.auraSpin : ""}`}
        aria-hidden="true"
      />
      <div className={styles.ringBorder}>
        <div className={styles.innerVoid}>
          <svg
            viewBox="0 0 100 100"
            className={styles.svg}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="twinGradA" x1="15%" y1="15%" x2="85%" y2="85%">
                <stop offset="0%" stopColor="#ff9bd1" />
                <stop offset="55%" stopColor="#ffcf8c" />
                <stop offset="100%" stopColor="#8ef0d8" />
              </linearGradient>
              <linearGradient id="twinGradB" x1="10%" y1="15%" x2="90%" y2="85%">
                <stop offset="0%" stopColor="#7ff0e3" />
                <stop offset="50%" stopColor="#b8f88b" />
                <stop offset="100%" stopColor="#d8f68b" />
              </linearGradient>
              <linearGradient id="bandGrad" x1="15%" y1="20%" x2="85%" y2="20%">
                <stop offset="0%" stopColor="#ff99cb" />
                <stop offset="50%" stopColor="#f5db8a" />
                <stop offset="100%" stopColor="#a9f683" />
              </linearGradient>
            </defs>

            {/* Shared headphones arch */}
            <path
              d="M 24 52 C 24 27, 76 27, 76 52"
              stroke="url(#bandGrad)"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            {/* Ear cups */}
            <rect x="19" y="47" width="6.5" height="16" rx="3.2" fill="#f9d4e8" />
            <rect x="74.5" y="47" width="6.5" height="16" rx="3.2" fill="#d8f68b" />

            {/* Left smiley twin */}
            <motion.g
              initial={false}
              animate={
                searching
                  ? { x: [-offset, -offset + 4, -offset] }
                  : { x: -offset }
              }
              transition={
                searching
                  ? { duration: 2.2, repeat: Infinity, ease: "easeInOut" }
                  : { type: "spring", stiffness: 180, damping: 20 }
              }
            >
              <circle
                cx="50"
                cy="56"
                r="17.5"
                stroke="url(#twinGradA)"
                strokeWidth="3.6"
                fill="rgba(255, 146, 202, 0.08)"
              />
              <circle cx="44.5" cy="53" r="1.9" fill="#ffbfd9" />
              <circle cx="53.5" cy="53" r="1.9" fill="#ffbfd9" />
              <path
                d="M 44 59.5 Q 49 65 54 59.5"
                stroke="#ffbfd9"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </motion.g>

            {/* Right smiley twin */}
            <motion.g
              initial={false}
              animate={
                searching
                  ? { x: [offset, offset - 4, offset] }
                  : { x: offset }
              }
              transition={
                searching
                  ? { duration: 2.2, repeat: Infinity, ease: "easeInOut" }
                  : { type: "spring", stiffness: 180, damping: 20 }
              }
            >
              <circle
                cx="50"
                cy="56"
                r="17.5"
                stroke="url(#twinGradB)"
                strokeWidth="3.6"
                fill="rgba(165, 245, 132, 0.08)"
              />
              <circle cx="46.5" cy="53" r="1.9" fill="#d8f68b" />
              <circle cx="55.5" cy="53" r="1.9" fill="#d8f68b" />
              <path
                d="M 46 59.5 Q 51 65 56 59.5"
                stroke="#d8f68b"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </motion.g>
          </svg>
        </div>
      </div>
    </div>
  );
}
