"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

/**
 * AmbientStage — the atmosphere behind every page.
 *
 * Layer 1: slow-drifting colour fields (emerald, teal, champagne, wine, amber,
 *          ice) animated with transform/opacity only, so they stay on the
 *          compositor and cost nothing on a phone.
 * Layer 2: one canvas with gentle snowfall, rising golden motes and a few
 *          coloured bokeh lights, drawn from pre-baked sprites (no shadowBlur
 *          in the loop). Counts scale down on small screens, the loop pauses
 *          when the tab is hidden.
 * Layer 3: film grain + vignette for cinematic depth.
 *
 * Everything freezes into a soft static frame under prefers-reduced-motion.
 */

type Flake = { x: number; y: number; r: number; vy: number; sway: number; swaySpeed: number; alpha: number; phase: number };
type Mote = { x: number; y: number; r: number; vy: number; vx: number; alpha: number; pulse: number };
type Bokeh = { x: number; y: number; r: number; alpha: number; pulse: number; speed: number; colour: string };

const BOKEH_COLOURS = ["#e7cf9c", "#8c2436", "#4fb3a4", "#f3e4c3"];

function makeSprite(size: number, draw: (ctx: CanvasRenderingContext2D, size: number) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx, size);
  return canvas;
}

/** The colour fields — kept declarative so the palette stays in one place. */
const FIELDS = [
  {
    className: "left-1/2 -top-[26rem] h-[54rem] w-[76rem] -translate-x-1/2",
    background: "radial-gradient(circle, rgba(31,124,82,0.52) 0%, rgba(16,84,58,0.22) 42%, transparent 70%)",
    animation: "aurora-a 27s ease-in-out infinite",
  },
  {
    className: "-left-[18rem] top-[6rem] h-[46rem] w-[46rem]",
    background: "radial-gradient(circle, rgba(18,110,118,0.4) 0%, rgba(13,80,86,0.16) 46%, transparent 72%)",
    animation: "aurora-b 35s ease-in-out infinite",
  },
  {
    className: "-right-[16rem] top-[2rem] h-[44rem] w-[44rem]",
    background: "radial-gradient(circle, rgba(224,192,128,0.3) 0%, rgba(216,184,120,0.12) 44%, transparent 70%)",
    animation: "aurora-c 23s ease-in-out infinite",
  },
  {
    className: "-bottom-[22rem] -left-[14rem] h-[50rem] w-[50rem]",
    background: "radial-gradient(circle, rgba(150,40,60,0.38) 0%, rgba(110,27,42,0.16) 46%, transparent 72%)",
    animation: "aurora-b 41s ease-in-out infinite reverse",
  },
  {
    className: "-bottom-[18rem] -right-[12rem] h-[42rem] w-[42rem]",
    background: "radial-gradient(circle, rgba(214,140,52,0.26) 0%, rgba(196,120,40,0.1) 48%, transparent 72%)",
    animation: "aurora-a 31s ease-in-out infinite",
  },
  {
    className: "right-[12%] top-[38%] h-[34rem] w-[34rem]",
    background: "radial-gradient(circle, rgba(126,186,214,0.18) 0%, transparent 68%)",
    animation: "aurora-c 29s ease-in-out infinite",
  },
  {
    className: "left-[8%] top-[52%] h-[38rem] w-[38rem]",
    background: "radial-gradient(circle, rgba(63,140,99,0.3) 0%, transparent 70%)",
    animation: "aurora-a 37s ease-in-out infinite reverse",
  },
];

export function AmbientStage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const snowSprite = makeSprite(32, (c, size) => {
      const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, "rgba(255,255,255,0.95)");
      g.addColorStop(0.42, "rgba(244,247,255,0.5)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, size, size);
    });

    const goldSprite = makeSprite(48, (c, size) => {
      const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, "rgba(255,240,205,0.95)");
      g.addColorStop(0.28, "rgba(226,190,120,0.55)");
      g.addColorStop(1, "rgba(196,154,79,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, size, size);
    });

    const bokehSprites = BOKEH_COLOURS.map((colour) =>
      makeSprite(64, (c, size) => {
        const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        g.addColorStop(0, `${colour}dd`);
        g.addColorStop(0.34, `${colour}55`);
        g.addColorStop(1, `${colour}00`);
        c.fillStyle = g;
        c.fillRect(0, 0, size, size);
      }),
    );

    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let motes: Mote[] = [];
    let bokeh: Bokeh[] = [];
    let raf = 0;
    let running = true;
    let last = performance.now();

    const rand = (min: number, max: number) => min + Math.random() * (max - min);

    const populate = () => {
      const compact = width < 720;
      const area = width * height;
      const density = compact ? 170_000 : 26_000;
      const snowCount = Math.max(compact ? 24 : 52, Math.min(compact ? 56 : 130, Math.round(area / density)));

      flakes = Array.from({ length: snowCount }, () => ({
        x: rand(0, width),
        y: rand(-height, height),
        r: rand(0.7, compact ? 2 : 3),
        vy: rand(9, compact ? 22 : 34),
        sway: rand(6, compact ? 14 : 30),
        swaySpeed: rand(0.12, 0.42),
        alpha: rand(0.16, 0.68),
        phase: rand(0, Math.PI * 2),
      }));

      motes = Array.from({ length: compact ? 10 : 28 }, () => ({
        x: rand(0, width),
        y: rand(0, height),
        r: rand(1.4, compact ? 3 : 5.2),
        vy: rand(-13, -4),
        vx: rand(-5, 5),
        alpha: rand(0.14, 0.55),
        pulse: rand(0.4, 1.6),
      }));

      bokeh = Array.from({ length: compact ? 6 : 14 }, (_, index) => ({
        x: rand(0, width),
        y: rand(0, height),
        r: rand(compact ? 10 : 16, compact ? 26 : 46),
        alpha: rand(0.05, 0.18),
        pulse: rand(0, Math.PI * 2),
        speed: rand(0.25, 0.7),
        colour: String(index % BOKEH_COLOURS.length),
      }));
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      populate();
    };

    const render = (delta: number) => {
      ctx.clearRect(0, 0, width, height);

      // coloured bokeh — soft, slow breathing light
      for (const dot of bokeh) {
        if (!reduceMotion) dot.pulse += delta * dot.speed;
        const sprite = bokehSprites[Number(dot.colour)];
        ctx.globalAlpha = Math.max(0.02, dot.alpha * (0.6 + Math.sin(dot.pulse) * 0.4));
        ctx.drawImage(sprite, dot.x - dot.r, dot.y - dot.r, dot.r * 2, dot.r * 2);
      }

      for (const flake of flakes) {
        if (!reduceMotion) {
          flake.phase += flake.swaySpeed * delta;
          flake.y += flake.vy * delta;
          flake.x += Math.sin(flake.phase) * flake.sway * delta * 0.35;
          if (flake.y - flake.r > height) {
            flake.y = -10;
            flake.x = rand(0, width);
          }
          if (flake.x < -20) flake.x = width + 10;
          if (flake.x > width + 20) flake.x = -10;
        }
        ctx.globalAlpha = flake.alpha;
        ctx.drawImage(snowSprite, flake.x - flake.r * 4, flake.y - flake.r * 4, flake.r * 8, flake.r * 8);
      }

      for (const mote of motes) {
        if (!reduceMotion) {
          mote.y += mote.vy * delta;
          mote.x += mote.vx * delta;
          mote.pulse += delta * 1.4;
          if (mote.y < -30) {
            mote.y = height + 20;
            mote.x = rand(0, width);
          }
        }
        const glow = reduceMotion ? 0.6 : 0.55 + Math.sin(mote.pulse) * 0.35;
        ctx.globalAlpha = Math.max(0.05, mote.alpha * glow);
        ctx.drawImage(goldSprite, mote.x - mote.r * 4, mote.y - mote.r * 4, mote.r * 8, mote.r * 8);
      }

      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      const delta = Math.min((now - last) / 1000, 0.05);
      last = now;
      render(delta);
      if (running && !reduceMotion) raf = requestAnimationFrame(frame);
    };

    const onVisibility = () => {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (!reduceMotion) {
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);

    if (reduceMotion) render(0);
    else raf = requestAnimationFrame(frame);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduceMotion]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* base wash: forest depth with warm and cool ends */}
      <div className="absolute inset-0 bg-[linear-gradient(168deg,#071a11_0%,#03100a_32%,#100818_58%,#1d0710_100%)]" />

      {/* colour fields */}
      <div className="absolute inset-0 opacity-75 sm:opacity-100">
        {FIELDS.map((field) => (
          <span
            key={field.className}
            className={`aurora-field ${field.className}`}
            style={{ background: field.background, animation: reduceMotion ? undefined : field.animation }}
          />
        ))}
      </div>

      {/* snow, motes, bokeh */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-85" />

      {/* film grain + vignette */}
      <div className="grain absolute inset-0" />
      <div className="absolute inset-0 bg-[radial-gradient(125%_105%_at_50%_45%,transparent_42%,rgba(2,7,5,0.78)_100%)]" />
    </div>
  );
}
