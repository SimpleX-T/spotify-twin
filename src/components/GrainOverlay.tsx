import styles from "./GrainOverlay.module.css";

export function GrainOverlay() {
  return (
    <div className={styles.backdrop} aria-hidden="true">
      <div className={styles.vignetteTopLeft} />
      <div className={styles.vignetteRight} />
      <div className={styles.vignetteHorizon} />
      <div className={styles.grain} />
    </div>
  );
}
