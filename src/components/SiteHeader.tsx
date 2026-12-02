"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { TwinOrb } from "./TwinOrb";
import styles from "./SiteHeader.module.css";

export function SiteHeader() {
  const [savedToken, setSavedToken] = useState<string | null>(null);

  useEffect(() => {
    try {
      const token = window.localStorage.getItem("doppel_edit_token");
      if (token) setSavedToken(token);
    } catch {
      // ignore storage errors
    }
  }, []);

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Link href="/" className={styles.brand}>
          <TwinOrb size={24} proximity={0.82} />
          <span className={`${styles.brandName} fontDisplay`}>doppel</span>
        </Link>

        <nav className={styles.nav} aria-label="Main navigation">
          <Link href="/wall" className={styles.navLink}>
            Wall
          </Link>
          {savedToken && (
            <Link href={`/me/${savedToken}`} className={styles.navLink}>
              My radar
            </Link>
          )}
          <Link href="/join" className={styles.ctaLink}>
            Find twin
          </Link>
        </nav>
      </div>
    </header>
  );
}
