"use client";

import { useEffect, useRef } from "react";
import styles from "./landing.module.css";

type Stop = { x: number; y: number; w: number };
/** `d` is the distance travelled along the route, so motion can be paced in pixels. */
type Sample = { x: number; y: number; w: number; nx: number; ny: number; d: number };

type Strand = {
  amp: number;
  phase: number;
  freq: number;
  drift: number;
  color: string;
  width: number;
  pulse: boolean;
};

/** Resolution of the out-of-focus canvas, relative to CSS pixels. */
const SOFT = 0.25;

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
 * It draws only the visible stretch, on viewport-sized fixed canvases, so cost
 * doesn't grow with page length. There are two: a sharp one for the hero and
 * the closing cards, and a soft one behind anything you need to read. They
 * crossfade. The soft one is a quarter-size copy shrunk and enlarged again
 * rather than a CSS blur, which would re-filter the whole screen every frame.
 */
export function Beam() {
  const ref = useRef<HTMLCanvasElement>(null);
  const softRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const scroller = canvas?.closest<HTMLElement>("[data-scroller]");
    const soft = softRef.current;
    const sharpCtx = canvas?.getContext("2d");
    const softCtx = soft?.getContext("2d");
    // Working copies for the soft canvas: quarter, eighth and sixteenth size.
    const steps = [SOFT, SOFT / 2, SOFT / 4].map((scale) => {
      const el = document.createElement("canvas");
      return { el, scale, ctx: el.getContext("2d") };
    });
    if (!canvas || !soft || !scroller || !sharpCtx || !softCtx) return;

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
    let haziness = -1;
    let frame = 0;
    let last = 0;
    let drawnAt = -1;

    const size = (el: HTMLCanvasElement, scale: number) => {
      const cw = Math.max(1, Math.round(w * scale));
      const ch = Math.max(1, Math.round(h * scale));
      if (el.width !== cw) el.width = cw;
      if (el.height !== ch) el.height = ch;
    };

    const sharpScale = () => Math.min(1.75, window.devicePixelRatio || 1);

    const measure = () => {
      w = scroller.clientWidth;
      h = scroller.clientHeight;
      size(canvas, sharpScale());
      size(soft, SOFT);
      for (const step of steps) size(step.el, step.scale);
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
      let travelled = 0;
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
        if (i) travelled += Math.hypot(p.x - raw[i - 1].x, p.y - raw[i - 1].y);
        return { d: travelled, x: p.x, y: p.y, w: sum / n, nx: -(b.y - a.y) / len, ny: (b.x - a.x) / len };
      });
    };

    const paint = (ctx: CanvasRenderingContext2D, scale: number, now: number, scroll: number) => {
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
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
          // Measured from the start of the route, so scrolling never shifts it.
          ctx.lineDashOffset = seen[0].d - now * 0.22 - s.phase * 300;
          ctx.lineWidth = s.width + 1.8;
          ctx.globalAlpha = 1;
          ctx.stroke(line);
          ctx.setLineDash([]);
        }
      }

      // Loose sparks travelling with it, 45 to 110 pixels a second.
      const total = path[path.length - 1].d;
      const from = seen[0].d;
      const to = seen[seen.length - 1].d;
      const r = rng(97);
      const count = Math.round(path.length / 9);
      let seg = 0;
      const sparks: { d: number; side: number; size: number; tint: number; i: number }[] = [];
      for (let i = 0; i < count; i++) {
        const start = r() * total;
        const speed = 0.045 + r() * 0.065;
        const spark = { d: (start + (still ? 0 : now * speed)) % total, side: (r() - 0.5) * 2, size: 1 + r() * 2.4, tint: r(), i };
        if (spark.d >= from && spark.d < to) sparks.push(spark);
      }
      sparks.sort((a, b) => a.d - b.d);
      for (const spark of sparks) {
        while (seg < seen.length - 2 && seen[seg + 1].d <= spark.d) seg++;
        const a = seen[seg];
        const b = seen[seg + 1];
        // Between samples, not snapped to one: that is what makes it glide.
        const t = (spark.d - a.d) / (b.d - a.d || 1);
        const mix = (u: number, v: number) => u + (v - u) * t;
        const o = spark.side * (mix(a.w, b.w) * 1.35 + 46);
        ctx.globalAlpha = 0.35 + spark.tint * 0.5;
        ctx.fillStyle = spark.tint > 0.82 ? SKY : LIMES[spark.i % LIMES.length];
        ctx.beginPath();
        ctx.arc(mix(a.x, b.x) + mix(a.nx, b.nx) * o, mix(a.y, b.y) - scroll + mix(a.ny, b.ny) * o, spark.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const copy = (from: HTMLCanvasElement, to: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, to.width, to.height);
      ctx.drawImage(from, 0, 0, to.width, to.height);
    };

    const draw = (now: number) => {
      const scroll = scroller.scrollTop;
      const room = scroller.scrollHeight - h;

      // Focus: 0 in the hero and at the very end, soft everywhere between.
      const fromHero = Math.min(1, Math.max(0, (scroll - h * 0.12) / (h * 0.4)));
      const fromEnd = Math.min(1, Math.max(0, (room - scroll - h * 0.35) / (h * 0.5)));
      const next = Math.min(fromHero, fromEnd);
      if (next !== haziness) {
        haziness = next;
        canvas.style.opacity = String(1 - haziness);
        soft.style.opacity = String(haziness * 0.75);
      }

      if (haziness < 1) paint(sharpCtx, sharpScale(), now, scroll);
      if (haziness > 0) {
        const [quarter, eighth, sixteenth] = steps;
        if (!quarter.ctx || !eighth.ctx || !sixteenth.ctx) return;
        paint(quarter.ctx, SOFT, now, scroll);
        copy(quarter.el, eighth.el, eighth.ctx);
        copy(eighth.el, sixteenth.el, sixteenth.ctx);
        copy(sixteenth.el, eighth.el, eighth.ctx);
        copy(eighth.el, soft, softCtx);
      }
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      // Every frame while scrolling. At rest, 60fps in focus; out of focus the
      // drift is too soft to need more than 30.
      if (scroller.scrollTop === drawnAt && now - last < (haziness < 1 ? 15 : 32)) return;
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
      if (!(child instanceof HTMLCanvasElement)) observer.observe(child);
    }

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      scroller.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <>
      <canvas ref={softRef} className={styles.beam} aria-hidden="true" />
      <canvas ref={ref} className={styles.beam} aria-hidden="true" />
    </>
  );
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
