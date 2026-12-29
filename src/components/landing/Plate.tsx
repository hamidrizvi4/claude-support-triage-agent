"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./landing.module.css";

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * A plate that opens out of the logo as you scroll into it, holds while you
 * read, and folds back into the logo on the way out. `--open` runs 0 → 1 → 0.
 * It defaults to 1 in CSS, so without JS (or with reduced motion) it's simply
 * an open panel.
 */
export function Plate({ children }: { children: ReactNode }) {
  const stage = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = stage.current;
    const scroller = el?.closest<HTMLElement>("[data-scroller]");
    if (!el || !scroller) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.dataset.live = "";

    let queued = false;
    const update = () => {
      queued = false;
      const box = el.getBoundingClientRect();
      const p = clamp(-box.top / (box.height - scroller.clientHeight));
      const open = ease(clamp(p / 0.26)) * (1 - ease(clamp((p - 0.78) / 0.22)));
      el.style.setProperty("--open", open.toFixed(4));
    };
    const onScroll = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    };
    update();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section ref={stage} className={styles.plateStage}>
      <div className={styles.plateSticky}>
        <div className={styles.plate}>
          <svg className={styles.plateLogo} viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path
              d="M7 1.5 12.2 4.5v6L7 13.5 1.8 10.5v-6L7 1.5Z"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <circle cx="7" cy="7" r="1.8" fill="currentColor" />
          </svg>
          <div className={styles.plateBody}>{children}</div>
        </div>
      </div>
    </section>
  );
}
