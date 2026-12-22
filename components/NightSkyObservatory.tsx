"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Eridian } from "./Eridian";

/**
 * Full-bleed night-sky observatory for /contact.
 *
 * A persistent "exposure" canvas collects each star's path, the way a camera
 * sensor does:
 *   - Timelapse: the exposure fades quickly, so stars leave short comet tails.
 *   - Star trails: nothing fades, so arcs build up like a long exposure, then
 *     the shutter closes and the sky resets.
 * The sky also carries a Milky Way band, glowing bright stars, an occasional
 * meteor, and a dome silhouette on the horizon. prefers-reduced-motion gets a
 * single still frame.
 */

type Mode = "timelapse" | "trails";

type Star = {
  r: number; // distance from the celestial pole, in units of maxR
  a: number; // angle at t = 0
  size: number;
  color: string;
  alpha: number;
  tw: number;
  ph: number;
  glow: boolean;
};

type Meteor = { x: number; y: number; vx: number; vy: number; age: number; life: number };

const TAU = Math.PI * 2;
const HOUR_RAD = Math.PI / 12; // the sky turns 15 degrees per hour
const START_HOUR = 21;
const BAND_ANGLE = -0.62;
const BAND_OFFSET = 0.16;
const BAND_WIDTH = 0.2;
const TRAIL_CYCLE = 15; // seconds of exposure before the shutter closes
const TRAIL_FADE = 1.6; // seconds the finished exposure takes to clear
const OMEGA: Record<Mode, number> = { timelapse: 0.07, trails: 0.13 };

function createRng(seed: number) {
  let s = seed;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}

const PALETTE = [
  "#fbf4e2",
  "#fbf4e2",
  "#fbf4e2",
  "#d7eaff",
  "#bcd6ff",
  "#8ccbee",
  "#f6c945",
  "#f3b78b",
];

const SKY: Star[] = (() => {
  const rand = createRng(1504625);
  const out: Star[] = [];

  // field stars, spread evenly over the disc around the pole
  for (let i = 0; i < 520; i++) {
    const u = rand();
    const bright = u < 0.05;
    const mid = u < 0.22;
    out.push({
      r: Math.sqrt(rand()),
      a: rand() * TAU,
      size: bright ? 2.1 : mid ? 1.35 : 0.85,
      color: PALETTE[Math.floor(rand() * PALETTE.length)],
      alpha: bright ? 1 : mid ? 0.85 : 0.5 + rand() * 0.3,
      tw: 0.6 + rand() * 1.6,
      ph: rand() * TAU,
      glow: bright,
    });
  }

  // dense, faint stars along the Milky Way band
  const cb = Math.cos(BAND_ANGLE);
  const sb = Math.sin(BAND_ANGLE);
  for (let i = 0; i < 460; i++) {
    const t = (rand() * 2 - 1) * 1.45;
    const n = BAND_OFFSET + (rand() + rand() + rand() - 1.5) * BAND_WIDTH * 1.2;
    const x = t * cb - n * sb;
    const y = t * sb + n * cb;
    out.push({
      r: Math.hypot(x, y),
      a: Math.atan2(y, x),
      size: 0.6 + rand() * 0.35,
      color: rand() < 0.3 ? "#f3d9b0" : "#cfe0ff",
      alpha: 0.3 + rand() * 0.35,
      tw: 0.6 + rand() * 1.6,
      ph: rand() * TAU,
      glow: false,
    });
  }
  return out;
})();

function ridgeY(x: number, w: number, base: number) {
  const u = x / w;
  return (
    base -
    7 * Math.sin(u * 5.1 + 0.7) -
    5 * Math.sin(u * 12.7 + 2.1) -
    9 * Math.exp(-Math.pow((u - 0.2) * 7, 2))
  );
}

function drawHorizon(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const base = h - Math.max(78, h * 0.13);
  ctx.save();
  ctx.fillStyle = "#04060f";

  // ridge line
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w + 6; x += 6) ctx.lineTo(x, ridgeY(x, w, base));
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // observatory dome on the left hill
  const dx = w * 0.2;
  const top = ridgeY(dx, w, base);
  const dr = Math.min(30, w * 0.055);
  ctx.beginPath();
  ctx.arc(dx, top + 2, dr, Math.PI, 0);
  ctx.lineTo(dx + dr, top + dr * 0.7);
  ctx.lineTo(dx - dr, top + dr * 0.7);
  ctx.closePath();
  ctx.fill();
  // the open slit, lit from inside
  ctx.fillStyle = "rgba(246, 201, 69, 0.75)";
  ctx.fillRect(dx + dr * 0.18, top + 2 - dr, 2, dr * 0.8);

  // a row of pines on the right
  ctx.fillStyle = "#04060f";
  for (let i = 0; i < 10; i++) {
    const tx = w * (0.6 + i * 0.039) + Math.sin(i * 7.3) * 8;
    const th = 16 + ((i * 7) % 11) * 2.4;
    const ty = ridgeY(tx, w, base) + 3;
    ctx.beginPath();
    ctx.moveTo(tx - th * 0.26, ty);
    ctx.lineTo(tx, ty - th);
    ctx.lineTo(tx + th * 0.26, ty);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function clockLabel(hours: number) {
  const m = Math.max(0, Math.floor(hours * 60));
  const hh = Math.floor(m / 60) % 24;
  const mm = m % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

export function NightSkyObservatory({ children }: { children: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const valueRef = useRef<HTMLSpanElement>(null);
  const meterRef = useRef<HTMLElement>(null);
  const [mode, setMode] = useState<Mode>("timelapse");
  // the sky keeps turning when you switch modes
  const rotationRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const trail = document.createElement("canvas");
    const tctx = trail.getContext("2d");
    if (!tctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let px = 0;
    let py = 0;
    let maxR = 1;
    let raf = 0;
    let last = performance.now();
    let rotation = reduce ? 0 : rotationRef.current;
    let cycleRot = rotation;
    let exposure = 0;
    let phase: "expose" | "fade" = "expose";
    let fade = 0;
    let fadeAcc = 0;
    let labelAcc = 1;
    let meteor: Meteor | null = null;
    let nextMeteor = 3 + Math.random() * 3;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      for (const c of [canvas, trail]) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      px = w * 0.66;
      py = h * 0.3;
      maxR = Math.hypot(Math.max(px, w - px), Math.max(py, h - py));
    };

    const inView = (x: number, y: number) =>
      x > -12 && x < w + 12 && y > -12 && y < h + 12;

    /** Add the stretch of each star's path between two sky rotations. */
    const addPaths = (from: number, to: number) => {
      const trails = mode === "trails";
      tctx.lineCap = "butt";
      for (let i = 0; i < SKY.length; i++) {
        const s = SKY[i];
        const r = s.r * maxR;
        const x0 = px + Math.cos(s.a + from) * r;
        const y0 = py + Math.sin(s.a + from) * r;
        const x1 = px + Math.cos(s.a + to) * r;
        const y1 = py + Math.sin(s.a + to) * r;
        if (!inView(x0, y0) && !inView(x1, y1)) continue;
        tctx.globalAlpha = (trails ? 0.78 : 0.6) * s.alpha;
        tctx.strokeStyle = s.color;
        tctx.lineWidth = s.size * (trails ? 1 : 1.1);
        tctx.beginPath();
        tctx.moveTo(x0, y0);
        tctx.lineTo(x1, y1);
        tctx.stroke();
      }
      tctx.globalAlpha = 1;
    };

    /** Reduced motion: draw the arcs once instead of animating them. */
    const addStaticArcs = (span: number) => {
      for (let i = 0; i < SKY.length; i++) {
        const s = SKY[i];
        const r = s.r * maxR;
        const x = px + Math.cos(s.a) * r;
        const y = py + Math.sin(s.a) * r;
        if (!inView(x, y)) continue;
        tctx.globalAlpha = 0.7 * s.alpha;
        tctx.strokeStyle = s.color;
        tctx.lineWidth = s.size;
        tctx.beginPath();
        tctx.arc(px, py, r, s.a - span, s.a);
        tctx.stroke();
      }
      tctx.globalAlpha = 1;
    };

    const drawBackdrop = () => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#04071a");
      g.addColorStop(0.55, "#0b1334");
      g.addColorStop(0.88, "#1a2650");
      g.addColorStop(1, "#2a2f5c");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // the Milky Way: a soft band that turns with the sky
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rotation + BAND_ANGLE);
      const half = BAND_WIDTH * 1.6 * maxR;
      const cy = BAND_OFFSET * maxR;
      const band = ctx.createLinearGradient(0, cy - half, 0, cy + half);
      band.addColorStop(0, "rgba(190, 205, 255, 0)");
      band.addColorStop(0.5, "rgba(190, 205, 255, 0.15)");
      band.addColorStop(1, "rgba(190, 205, 255, 0)");
      ctx.fillStyle = band;
      ctx.fillRect(-maxR * 1.6, cy - half, maxR * 3.2, half * 2);
      const coreHalf = half * 0.42;
      const core = ctx.createLinearGradient(0, cy - coreHalf, 0, cy + coreHalf);
      core.addColorStop(0, "rgba(255, 226, 170, 0)");
      core.addColorStop(0.5, "rgba(255, 226, 170, 0.1)");
      core.addColorStop(1, "rgba(255, 226, 170, 0)");
      ctx.fillStyle = core;
      ctx.fillRect(-maxR * 1.6, cy - coreHalf, maxR * 3.2, coreHalf * 2);
      ctx.restore();
    };

    const drawStars = (t: number) => {
      for (let i = 0; i < SKY.length; i++) {
        const s = SKY[i];
        const r = s.r * maxR;
        const x = px + Math.cos(s.a + rotation) * r;
        const y = py + Math.sin(s.a + rotation) * r;
        if (!inView(x, y)) continue;
        const tw = reduce ? 1 : 0.8 + 0.2 * Math.sin(t * s.tw + s.ph);
        ctx.fillStyle = s.color;
        if (s.glow) {
          ctx.globalAlpha = 0.14 * tw;
          ctx.beginPath();
          ctx.arc(x, y, s.size * 4.2, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = s.alpha * tw;
        ctx.beginPath();
        ctx.arc(x, y, s.size, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const drawMeteor = () => {
      if (!meteor) return;
      const k = Math.sin(Math.PI * (meteor.age / meteor.life));
      const len = 130;
      const sp = Math.hypot(meteor.vx, meteor.vy);
      const tx = meteor.x - (meteor.vx / sp) * len;
      const ty = meteor.y - (meteor.vy / sp) * len;
      const g = ctx.createLinearGradient(tx, ty, meteor.x, meteor.y);
      g.addColorStop(0, "rgba(251, 244, 226, 0)");
      g.addColorStop(1, `rgba(251, 244, 226, ${0.9 * k})`);
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(meteor.x, meteor.y);
      ctx.stroke();
    };

    const render = (t: number) => {
      drawBackdrop();
      ctx.globalAlpha = phase === "fade" ? Math.max(0, 1 - fade / TRAIL_FADE) : 1;
      ctx.drawImage(trail, 0, 0, w, h);
      ctx.globalAlpha = 1;
      drawStars(t);
      drawMeteor();
      drawHorizon(ctx, w, h);
    };

    const writeLabels = () => {
      if (valueRef.current) {
        valueRef.current.textContent =
          mode === "trails"
            ? clockLabel((rotation - cycleRot) / HOUR_RAD)
            : clockLabel(START_HOUR + rotation / HOUR_RAD);
      }
      if (meterRef.current) {
        meterRef.current.style.transform = `scaleX(${Math.min(1, exposure / TRAIL_CYCLE)})`;
      }
    };

    const startCycle = () => {
      tctx.clearRect(0, 0, w, h);
      phase = "expose";
      exposure = 0;
      fade = 0;
      cycleRot = rotation;
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const prev = rotation;
      rotation += OMEGA[mode] * dt;

      if (mode === "trails") {
        if (phase === "fade") {
          fade += dt;
          if (fade >= TRAIL_FADE) startCycle();
        } else {
          addPaths(prev, rotation);
          exposure += dt;
          if (exposure >= TRAIL_CYCLE) {
            phase = "fade";
            fade = 0;
          }
        }
      } else {
        addPaths(prev, rotation);
        // fade in steps; a hard step every ~0.1s avoids 8-bit "ghost" residue
        fadeAcc += dt;
        if (fadeAcc >= 0.1) {
          tctx.globalCompositeOperation = "destination-out";
          tctx.fillStyle = `rgba(0, 0, 0, ${1 - Math.exp(-fadeAcc / 0.75)})`;
          tctx.fillRect(0, 0, w, h);
          tctx.globalCompositeOperation = "source-over";
          fadeAcc = 0;
        }
        // an occasional meteor
        if (meteor) {
          meteor.age += dt;
          meteor.x += meteor.vx * dt;
          meteor.y += meteor.vy * dt;
          if (meteor.age >= meteor.life) meteor = null;
        } else {
          nextMeteor -= dt;
          if (nextMeteor <= 0) {
            const ang = 0.4 + Math.random() * 0.35;
            meteor = {
              x: w * (0.08 + Math.random() * 0.55),
              y: h * (0.04 + Math.random() * 0.3),
              vx: Math.cos(ang) * 820,
              vy: Math.sin(ang) * 820,
              age: 0,
              life: 0.7,
            };
            nextMeteor = 7 + Math.random() * 7;
          }
        }
      }

      rotationRef.current = rotation;
      render(now / 1000);

      labelAcc += dt;
      if (labelAcc >= 0.25) {
        labelAcc = 0;
        writeLabels();
      }
      raf = window.requestAnimationFrame(frame);
    };

    const paintStill = () => {
      tctx.clearRect(0, 0, w, h);
      if (mode === "trails") {
        addStaticArcs(0.85);
        exposure = TRAIL_CYCLE;
        rotation = 0.85;
        cycleRot = 0;
      } else {
        addStaticArcs(0.05);
        exposure = 0;
        rotation = 0;
        cycleRot = 0;
      }
      render(0);
      writeLabels();
    };

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (reduce) paintStill();
    });
    ro.observe(canvas);

    if (reduce) {
      paintStill();
    } else {
      startCycle();
      raf = window.requestAnimationFrame(frame);
    }

    return () => {
      ro.disconnect();
      window.cancelAnimationFrame(raf);
    };
  }, [mode]);

  return (
    <section className="obs" aria-label="Contact">
      <canvas
        ref={canvasRef}
        className="obs-canvas"
        role="img"
        aria-label="A night sky slowly turning around a celestial pole, above a hilltop observatory"
      />
      <div className="obs-scrim" aria-hidden="true" />
      <div className="obs-copy">{children}</div>
      <Eridian className="obs-rocky" />

      <div className="obs-hud">
        <div className="obs-readout" aria-hidden="true">
          <span className="obs-rec" />
          <span>{mode === "trails" ? "EXPOSURE" : "SKY TIME"}</span>
          <span ref={valueRef} className="obs-value">
            {mode === "trails" ? "00:00" : "21:00"}
          </span>
          {mode === "trails" && (
            <span className="obs-meter">
              <i ref={meterRef} />
            </span>
          )}
          <span className="obs-extra">f/2.0 · ISO 3200</span>
        </div>
        <div className="obs-toggle" role="group" aria-label="Night sky mode">
          <button
            type="button"
            className="obs-btn"
            aria-pressed={mode === "timelapse"}
            onClick={() => setMode("timelapse")}
          >
            Timelapse
          </button>
          <button
            type="button"
            className="obs-btn"
            aria-pressed={mode === "trails"}
            onClick={() => setMode("trails")}
          >
            Star trails
          </button>
        </div>
      </div>
    </section>
  );
}
