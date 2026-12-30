"use client";

import { useEffect, useRef } from "react";
import styles from "./landing.module.css";

/**
 * A silent product recording. Plays only while on screen, and holds on its
 * poster for anyone who prefers reduced motion. The poster waits until the clip
 * is a screen away, so it never competes with the headline for bandwidth.
 */
export function Clip({ name, label }: { name: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        video.poster = `/landing/${name}.jpg`;
        near.disconnect();
      },
      { root: video.closest("[data-scroller]"), rootMargin: "100% 0px" }
    );
    near.observe(video);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => near.disconnect();
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.25 }
    );
    io.observe(video);
    return () => {
      near.disconnect();
      io.disconnect();
    };
  }, [name]);

  return (
    <video
      ref={ref}
      className={styles.clip}
      src={`/landing/${name}.mp4`}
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
