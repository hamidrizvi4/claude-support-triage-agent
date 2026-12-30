"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./landing.module.css";

/**
 * The 38-second film. Nothing but the poster loads until someone presses play,
 * and the poster itself waits until the film is a screen away. Pauses when
 * scrolled out of view.
 */
export function Film({ label }: { label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const root = video.closest("[data-scroller]");
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        video.poster = "/landing/film.jpg";
        near.disconnect();
      },
      { root, rootMargin: "100% 0px" }
    );
    const away = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && !document.fullscreenElement) video.pause();
    }, { root });
    near.observe(video);
    away.observe(video);
    return () => {
      near.disconnect();
      away.disconnect();
    };
  }, []);

  const play = () => {
    setStarted(true);
    ref.current?.focus();
    ref.current?.play().catch(() => {});
  };

  return (
    <div className={styles.film}>
      <video
        ref={ref}
        src="/landing/film.mp4"
        width={1920}
        height={1080}
        muted
        playsInline
        preload="none"
        controls={started}
        tabIndex={started ? 0 : -1}
        aria-label={label}
      />
      {!started && (
        <button type="button" className={styles.filmPlay} onClick={play}>
          <span>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M4 2.2v11.6L13.6 8 4 2.2Z" fill="currentColor" />
            </svg>
            Play the film
            <small>0:38</small>
          </span>
        </button>
      )}
    </div>
  );
}
