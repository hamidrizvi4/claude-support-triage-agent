"use client";

import { useEffect, useRef } from "react";
import styles from "./landing.module.css";

type Stop = { x: number; y: number; w: number };
type Sample = { x: number; y: number; w: number; nx: number; ny: number };

type Strand = {
  amp: number;
  phase: number;
  freq: number;
  drift: number;
  color: string;
  width: number;
  pulse: boolean;
};

/** Deterministic, so the bundle looks the same on every visit. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const LIMES = ["#a9da00", "#c4f01a", "#8cba00", "#d4fa3c", "#b7e80c"];
const SKY = "#74c5ee";

function makeStrands(n: number): Strand[] {
  const r = rng(41);
  return Array.from({ length: n }, (_, i) => ({
    amp: 0.25 + r() * 0.75,
    phase: (i / n) * Math.PI * 2 + r(),
    freq: 0.0011 + r() * 0.0019,
    drift: (r() - 0.5) * 0.00042,
    color: i % 5 === 2 ? SKY : LIMES[i % LIMES.length],
    width: 0.8 + r() * 1.3,
    pulse: i % 4 === 0,
  }));
}

/**
 * One stream of light down the whole page: a bundle of fine strands that
 * fans out, and pinches to a knot beside the headline. The page sets its
 * route. Every `[data-beam]` marker is a waypoint with a width, so moving a
 * section moves the light.
 *
 * It draws on a viewport-sized fixed canvas and only the visible stretch, so
 * cost doesn't grow with page length. Sharp behind the hero and the closing
 * call to action, out of focus behind anything you need to read.
 */
export function Beam() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const scroller = canvas?.closest<HTMLElement>("[data-scroller]");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !scroller || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const haze = document.createElement("canvas");
    haze.width = haze.height = 256;
    const hctx = haze.getContext("2d");
    if (hctx) {
      const g = hctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, "rgba(200,243,29,0.17)");
      g.addColorStop(0.45, "rgba(200,243,29,0.08)");
      g.addColorStop(1, "rgba(200,243,29,0)");
      hctx.fillStyle = g;
      hctx.fillRect(0, 0, 256, 256);
    }

    let path: Sample[] = [];
    let knots: Stop[] = [];
    let strands: Strand[] = [];
    let w = 0;
    let h = 0;
    let blur = -1;
    let frame = 0;
    let last = 0;
    let drawnAt = -1;

    // Out of focus, low resolution looks identical and costs a fraction.
    const resize = () => {
      const res = blur > 4 ? 0.6 : Math.min(1.75, window.devicePixelRatio || 1);
      const cw = Math.round(w * res);
      const ch = Math.round(h * res);
      if (canvas.width === cw && canvas.height === ch) return;
      canvas.width = cw;
      canvas.height = ch;
      ctx.setTransform(res, 0, 0, res, 0, 0);
    };

    const measure = () => {
      w = scroller.clientWidth;
      h = scroller.clientHeight;
      resize();
      strands = makeStrands(w < 700 ? 20 : 38);

      const k = w < 700 ? 0.5 : 1;
      const top = scroller.getBoundingClientRect().top - scroller.scrollTop;
      const stops = [...scroller.querySelectorAll<HTMLElement>("[data-beam]")]
        .map((el): Stop => {
          const box = el.getBoundingClientRect();
          return { x: box.left, y: box.top - top, w: Number(el.dataset.beam) * k };
        })
        .sort((a, b) => a.y - b.y);
      knots = stops.filter((s) => s.w <= 16);

      const raw: Stop[] = [];
      for (let i = 0; i < stops.length - 1; i++) {
        const a = stops[i];
        const b = stops[i + 1];
        const steps = Math.max(10, Math.round((b.y - a.y) / 13));
        // Vertical tangents at every waypoint, so each bend is one clean sweep.
        const pull = (b.y - a.y) * 0.52;
        for (let s = i === 0 ? 0 : 1; s <= steps; s++) {
          const t = s / steps;
          const u = 1 - t;
          const e = t * t * (3 - 2 * t);
          raw.push({
            x: (u ** 3 + 3 * u * u * t) * a.x + (3 * u * t * t + t ** 3) * b.x,
            y:
              u ** 3 * a.y +
              3 * u * u * t * (a.y + pull) +
              3 * u * t * t * (b.y - pull) +
              t ** 3 * b.y,
            w: a.w + (b.w - a.w) * e,
          });
        }
      }
      // A bundle wider than its own bend folds over itself, so cap the spread
      // at the bend radius, then smooth the cap out along the path.
      const capped = raw.map((p, i) => {
        const a = raw[Math.max(0, i - 4)];
        const b = raw[Math.min(raw.length - 1, i + 4)];
        const t1 = Math.atan2(p.y - a.y, p.x - a.x);
        const t2 = Math.atan2(b.y - p.y, b.x - p.x);
        const turn = Math.abs(Math.atan2(Math.sin(t2 - t1), Math.cos(t2 - t1)));
        const run = (Math.hypot(p.x - a.x, p.y - a.y) + Math.hypot(b.x - p.x, b.y - p.y)) / 2;
        return turn > 0.001 ? Math.min(p.w, (run / turn) * 0.62) : p.w;
      });
      const SPAN = 14;
      path = raw.map((p, i) => {
        const a = raw[Math.max(0, i - 1)];
        const b = raw[Math.min(raw.length - 1, i + 1)];
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        let sum = 0;
        let n = 0;
        for (let j = Math.max(0, i - SPAN); j <= Math.min(raw.length - 1, i + SPAN); j++) {
          sum += capped[j];
          n++;
        }
        return { x: p.x, y: p.y, w: sum / n, nx: -(b.y - a.y) / len, ny: (b.x - a.x) / len };
      });
    };

    const draw = (now: number) => {
      const scroll = scroller.scrollTop;
      const room = scroller.scrollHeight - h;

      // Focus: 0 in the hero and at the very end, soft everywhere between.
      const fromHero = Math.min(1, Math.max(0, (scroll - h * 0.12) / (h * 0.4)));
      const fromEnd = Math.min(1, Math.max(0, (room - scroll - h * 0.35) / (h * 0.5)));
      const nextBlur = Math.round(Math.min(fromHero, fromEnd) * 26) / 2;
      if (nextBlur !== blur) {
        blur = nextBlur;
        canvas.style.filter = blur ? `blur(${blur}px)` : "";
        canvas.style.opacity = String(1 - (blur / 13) * 0.3);
        resize();
      }

      ctx.clearRect(0, 0, w, h);
      const seen = path.filter((p) => p.y - scroll > -260 && p.y - scroll < h + 260);
      if (seen.length < 2) return;

      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Haze the strands sit in: one soft sprite stamped along the path, so
      // it has no edge anywhere, even where the bend is tight.
      let since = Infinity;
      for (const p of seen) {
        since += 13;
        const r = p.w * 1.15 + 80;
        if (since < r * 0.3) continue;
        since = 0;
        ctx.drawImage(haze, p.x - r, p.y - scroll - r, r * 2, r * 2);
      }

      // The knot: where the whole bundle passes through one point.
      for (const knot of knots) {
        const y = knot.y - scroll;
        if (y < -300 || y > h + 300) continue;
        const R = w < 700 ? 110 : 210;
        const glow = ctx.createRadialGradient(knot.x, y, 0, knot.x, y, R);
        glow.addColorStop(0, "rgba(206,250,40,0.9)");
        glow.addColorStop(0.2, "rgba(200,243,29,0.5)");
        glow.addColorStop(0.55, "rgba(200,243,29,0.14)");
        glow.addColorStop(1, "rgba(200,243,29,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(knot.x - R, y - R, R * 2, R * 2);
      }

      for (const s of strands) {
        const line = new Path2D();
        let px = 0;
        let py = 0;
        seen.forEach((p, i) => {
          const o = p.w * s.amp * Math.cos(s.phase + p.y * s.freq + now * s.drift);
          const x = p.x + p.nx * o;
          const y = p.y - scroll + p.ny * o;
          // Curve through midpoints, so no strand ever shows a corner.
          if (i) line.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
          else line.moveTo(x, y);
          px = x;
          py = y;
        });
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.width;
        ctx.globalAlpha = 0.9;
        ctx.stroke(line);
        if (s.pulse && !still) {
          ctx.setLineDash([70, 460]);
          ctx.lineDashOffset = -now * 0.22 - s.phase * 300 + seen[0].y;
          ctx.lineWidth = s.width + 1.8;
          ctx.globalAlpha = 1;
          ctx.stroke(line);
          ctx.setLineDash([]);
        }
      }

      // Loose sparks travelling with it.
      if (path.length > 1) {
        const r = rng(97);
        const count = Math.round(path.length / 9);
        for (let i = 0; i < count; i++) {
          const at = (r() * path.length + (still ? 0 : now * (0.004 + r() * 0.008))) % path.length;
          const p = path[Math.floor(at)];
          const side = (r() - 0.5) * 2;
          const size = 1 + r() * 2.4;
          const tint = r();
          const y = p.y - scroll;
          if (y < -20 || y > h + 20) continue;
          const o = side * (p.w * 1.35 + 46);
          ctx.globalAlpha = 0.35 + tint * 0.5;
          ctx.fillStyle = tint > 0.82 ? SKY : LIMES[i % LIMES.length];
          ctx.beginPath();
          ctx.arc(p.x + p.nx * o, y + p.ny * o, size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      // Every frame while scrolling, ~30fps while only the strands drift.
      if (scroller.scrollTop === drawnAt && now - last < 32) return;
      last = now;
      drawnAt = scroller.scrollTop;
      draw(now);
    };

    const refresh = () => {
      measure();
      draw(last);
    };
    refresh();
    const onScroll = () => draw(0);
    if (still) scroller.addEventListener("scroll", onScroll, { passive: true });
    else frame = requestAnimationFrame(tick);

    // Fonts, images and charts settle after mount and move the waypoints.
    const observer = new ResizeObserver(refresh);
    observer.observe(scroller);
    for (const child of scroller.children) {
      if (child !== canvas) observer.observe(child);
    }

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      scroller.removeEventListener("scroll", onScroll);
    };
  }, []);

  return <canvas ref={ref} className={styles.beam} aria-hidden="true" />;
}

/**
 * A waypoint for the stream: `x` percent across the content column, `spread`
 * is how far the bundle fans out there, in pixels. A small spread is a knot.
 * `phoneX` moves it out of the way of a single column of text.
 */
export function BeamStop({ x, phoneX = x, y = "0%", spread }: { x: number; phoneX?: number; y?: string; spread: number }) {
  return (
    <span
      data-beam={spread}
      className={styles.beamStop}
      style={{ "--x": `${x}%`, "--phone-x": `${phoneX}%`, top: y } as React.CSSProperties}
      aria-hidden="true"
    />
  );
}
