"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./landing.module.css";

/**
 * The hero's glass window. Turned away in perspective, it swings further as
 * the hero scrolls off, and leans a couple of degrees toward the pointer.
 */
export function TiltWindow({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const scroller = el?.closest<HTMLElement>("[data-scroller]");
    if (!el || !scroller) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const now = { x: 4, y: -13, z: 0.8 };
    let px = 0;
    let py = 0;
    let frame = 0;

    const tick = () => {
      frame = 0;
      const away = Math.min(1, scroller.scrollTop / scroller.clientHeight);
      const goal = { x: 4 + away * 14 - py * 4, y: -13 + away * 4 + px * 7, z: 0.8 + away * 2 };
      let moving = false;
      for (const k of ["x", "y", "z"] as const) {
        const d = goal[k] - now[k];
        now[k] += d * 0.12;
        if (Math.abs(d) > 0.01) moving = true;
      }
      el.style.transform = `rotateX(${now.x.toFixed(2)}deg) rotateY(${now.y.toFixed(2)}deg) rotateZ(${now.z.toFixed(2)}deg)`;
      if (moving) frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || scroller.scrollTop > scroller.clientHeight) return;
      px = e.clientX / window.innerWidth - 0.5;
      py = e.clientY / window.innerHeight - 0.5;
      wake();
    };

    wake();
    scroller.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", wake);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div className={styles.stage3d}>
      <div ref={ref} className={styles.window}>
        {children}
      </div>
    </div>
  );
}
