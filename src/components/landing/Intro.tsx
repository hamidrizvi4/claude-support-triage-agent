"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./landing.module.css";

/** Hide the overlay before first paint for anyone who already saw it. */
const SKIP = `try{if(sessionStorage.getItem("tc-intro"))document.currentScript.previousElementSibling.style.display="none";else sessionStorage.setItem("tc-intro","1")}catch(e){}`;

/** Client-side navigations don't re-run the inline script, so remember here too. */
let seen = false;

/**
 * Opening beat: a lime ring counts the page in, then folds into the logo.
 * The whole sequence is CSS, so it always ends on its own even if this script
 * never runs. JS only measures where the logo is, so the fold lands on it.
 */
export function Intro() {
  const ref = useRef<HTMLDivElement>(null);
  const [show] = useState(() => !seen);

  useEffect(() => {
    seen = true;
    const el = ref.current;
    const logo = document.querySelector("[data-logo]")?.getBoundingClientRect();
    if (!el || !logo) return;
    el.style.setProperty("--dx", `${logo.left + logo.width / 2 - window.innerWidth / 2}px`);
    el.style.setProperty("--dy", `${logo.top + logo.height / 2 - window.innerHeight / 2}px`);
  }, []);

  if (!show) return null;
  return (
    <>
      <div ref={ref} className={styles.intro} aria-hidden="true" suppressHydrationWarning>
        <div className={styles.introRing}>
          <svg viewBox="0 0 200 200">
            <circle cx="100" cy="100" r="88" className={styles.introTrack} />
            <circle cx="100" cy="100" r="88" className={styles.introFill} pathLength={100} />
          </svg>
          <span className={styles.introCount} />
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: SKIP }} />
    </>
  );
}
