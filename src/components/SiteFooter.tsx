import Link from "next/link";
import styles from "./SiteFooter.module.css";

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.left}>
          <span className="fontDisplay">Doppel</span>
          <span className={styles.sep}>·</span>
          <span>Fan-made. Not affiliated with Spotify.</span>
        </div>
        <div className={styles.right}>
          <span>Screenshots stay in your browser</span>
          <span className={styles.sep}>·</span>
          <Link href="/wall">Missing Wall</Link>
          <span className={styles.sep}>·</span>
          <Link href="/join">Start matching</Link>
        </div>
      </div>
    </footer>
  );
}
