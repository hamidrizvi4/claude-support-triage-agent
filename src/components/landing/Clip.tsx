"use client";

import { useEffect, useRef } from "react";
import styles from "./landing.module.css";

/**
 * A silent product recording. Plays only while on screen, and holds on its
 * poster for anyone who prefers reduced motion.
 */
export function Clip({ name, label }: { name: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.25 }
    );
    io.observe(video);
    return () => io.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      className={styles.clip}
      src={`/landing/${name}.mp4`}
      poster={`/landing/${name}.jpg`}
      width={1440}
      height={900}
      muted
      loop
      playsInline
      preload="none"
      role="img"
      aria-label={label}
    />
  );
}
