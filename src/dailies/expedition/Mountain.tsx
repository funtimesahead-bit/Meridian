"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Tier } from "./scoring";
import { sounds } from "./sound";
import styles from "./Mountain.module.css";

/* The Expedition's mountain. One long climb from base camp to the summit
   across all eight stops: every answer walks the climber further up the
   ridge, the camera follows, the sky darkens into night as the air thins,
   and a flag is planted wherever each stop ended. */

export const SUMMIT = 8848;

export const MILESTONES = [
  { alt: 0, name: "Base camp" },
  { alt: 1200, name: "Tree line" },
  { alt: 2500, name: "Cloud layer" },
  { alt: 4000, name: "Snow line" },
  { alt: 5500, name: "High camp" },
  { alt: 7000, name: "Death zone" },
  { alt: SUMMIT, name: "Summit" },
];

export const TIER_COLOUR: Record<Tier, string> = {
  common: "#c9d3df",
  uncommon: "#5aa9ff",
  rare: "#b18cff",
  legendary: "#f6b73c",
};

/* ---------- The shape of the mountain (world units; y grows downwards) ---------- */

/** World units per metre of height, and sideways per metre climbed. */
const VS = 0.1;
const HS = 0.21;

function hash(i: number): number {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function noise(t: number): number {
  const i = Math.floor(t);
  const f = t - i;
  const u = f * f * (3 - 2 * f);
  return hash(i) * (1 - u) + hash(i + 1) * u;
}

/** The point on the ridge at an altitude: where the climber stands. */
export function ridge(alt: number): [number, number] {
  const a = Math.max(0, Math.min(SUMMIT, alt));
  const x = a * HS + 70 * Math.sin(a / 1300);
  // Bumps and ledges, fading out at base camp and at the summit.
  const fade = Math.min(1, a / 300, (SUMMIT - a) / 300);
  const bump = ((noise(a / 170) - 0.5) * 16 + (noise(a / 55) - 0.5) * 5) * fade;
  return [x, -a * VS + bump];
}

const [SUMMIT_X, SUMMIT_Y] = ridge(SUMMIT);
const GROUND = 0;

const fmt = (n: number) => Math.round(n).toLocaleString("en");

function ridgePoints(from: number, to: number, step = 30): [number, number][] {
  const points: [number, number][] = [];
  for (let a = from; a < to; a += step) points.push(ridge(a));
  points.push(ridge(to));
  return points;
}

const toPath = (points: [number, number][]) =>
  points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");

/** The whole massif: the climbing ridge, a steep far side and the foothills. */
function buildMountain() {
  const up = ridgePoints(0, SUMMIT);
  const down: [number, number][] = [];
  for (let d = 20; ; d += 20) {
    const y = SUMMIT_Y + d * 1.45 + (noise(d / 40 + 50) - 0.5) * 22;
    if (y >= GROUND) {
      down.push([SUMMIT_X + d * 0.55, GROUND]);
      break;
    }
    down.push([SUMMIT_X + d * 0.55, y]);
  }
  const left: [number, number][] = [];
  for (let x = -900; x < 0; x += 40) left.push([x, GROUND - noise(x / 90 + 7) * 14]);
  const right: [number, number][] = [];
  const end = down[down.length - 1][0];
  for (let x = end + 40; x < end + 1400; x += 40) right.push([x, GROUND - noise(x / 90 + 3) * 18]);
  const outline = [...left, ...up, ...down, ...right];
  const body = `${toPath(outline)}L${end + 1400},600L-900,600Z`;
  return { body, route: up };
}

/** A jagged line of distant peaks for a parallax layer. */
function range(seed: number, from: number, to: number, base: number, height: number, step: number) {
  let d = `M${from},${base + 400}`;
  for (let x = from; x <= to; x += step) {
    const peak = noise(x / (step * 2.3) + seed) * 0.75 + noise(x / (step * 0.7) + seed * 3) * 0.25;
    d += `L${x},${(base - peak * height).toFixed(1)}`;
  }
  return `${d}L${to},${base + 400}Z`;
}

/** Snow lying along the ridge above the snow line: a crust that thickens with height. */
function snowCap(): string {
  const start = 3900;
  const top = ridgePoints(start, SUMMIT, 25);
  const under: [number, number][] = [];
  for (let a = SUMMIT; a >= start; a -= 25) {
    const [x, y] = ridge(a);
    const depth = 6 + ((a - start) / (SUMMIT - start)) * 150 + (noise(a / 70 + 4) - 0.5) * 30;
    // Push the edge down and slightly into the face, perpendicular to the slope.
    under.push([x + depth * 0.35, y + depth]);
  }
  return `${toPath(top)}L${SUMMIT_X + 60},${SUMMIT_Y + 70}${toPath(under).replace(/^M/, "L")}Z`;
}

/** A soft cloud: a cluster of overlapping puffs. */
function cloud(seed: number, w: number): { cx: number; cy: number; rx: number; ry: number }[] {
  return Array.from({ length: 5 }, (_, i) => ({
    cx: (i - 2) * w * 0.22 + (hash(seed + i) - 0.5) * w * 0.1,
    cy: -Math.sin((i / 4) * Math.PI) * w * 0.07 + (hash(seed * 2 + i) - 0.5) * 6,
    rx: w * (0.16 + hash(seed * 3 + i) * 0.1),
    ry: w * (0.07 + hash(seed * 5 + i) * 0.05),
  }));
}

function trees(): { x: number; y: number; h: number }[] {
  const out: { x: number; y: number; h: number }[] = [];
  for (let a = 30; a < 1250; a += 26) {
    const [x, y] = ridge(a);
    const rows = a < 700 ? 3 : a < 1000 ? 2 : 1;
    for (let r = 0; r < rows; r++) {
      if (hash(a + r * 13) < 0.25) continue;
      out.push({ x: x - 6 - r * 13 - hash(a * 3 + r) * 8, y: y + 7 + r * 11, h: 9 + hash(a + r) * 7 });
    }
  }
  // A forest on the foothills to the left of base camp.
  for (let x = -520; x < -20; x += 17) {
    if (hash(x) < 0.3) continue;
    out.push({ x, y: GROUND - noise(x / 90 + 7) * 14 + 2 + hash(x * 7) * 10, h: 9 + hash(x + 1) * 8 });
  }
  return out;
}

function cracks(): string {
  let d = "";
  for (let i = 0; i < 70; i++) {
    const a = 300 + hash(i * 7.3) * (SUMMIT - 400);
    const [x, y] = ridge(a);
    const len = 14 + hash(i * 2.1) * 46;
    const dx = -len * (0.35 + hash(i) * 0.3);
    d += `M${(x - 4).toFixed(1)},${(y + 6).toFixed(1)}l${(dx * 0.5).toFixed(1)},${(len * 0.45).toFixed(1)}l${(dx * 0.5).toFixed(1)},${(len * 0.55).toFixed(1)}`;
  }
  return d;
}

/* ---------- Sky ---------- */

const SKY: { alt: number; top: string; bottom: string }[] = [
  { alt: 0, top: "#1f3a5f", bottom: "#e7a061" },
  { alt: 2800, top: "#182b4d", bottom: "#c07a5b" },
  { alt: 5200, top: "#0f1a35", bottom: "#6f4e72" },
  { alt: 7200, top: "#070c1d", bottom: "#2b2c58" },
  { alt: SUMMIT, top: "#03050d", bottom: "#1a2146" },
];

function mix(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",")})`;
}

function skyAt(alt: number) {
  for (let i = 1; i < SKY.length; i++) {
    if (alt <= SKY[i].alt) {
      const t = (alt - SKY[i - 1].alt) / (SKY[i].alt - SKY[i - 1].alt);
      return { top: mix(SKY[i - 1].top, SKY[i].top, t), bottom: mix(SKY[i - 1].bottom, SKY[i].bottom, t) };
    }
  }
  return { top: SKY[SKY.length - 1].top, bottom: SKY[SKY.length - 1].bottom };
}

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

const STARS = Array.from({ length: 90 }, (_, i) => ({
  x: hash(i * 3.1) * 1000,
  y: hash(i * 5.7) * 520,
  r: 0.6 + hash(i * 9.2) * 1.4,
  twinkle: hash(i * 1.3) * 6,
}));

const FLAKES = Array.from({ length: 46 }, (_, i) => ({
  x: hash(i * 4.4),
  y: hash(i * 8.8),
  speed: 0.04 + hash(i * 2.2) * 0.06,
  r: 0.8 + hash(i * 6.6) * 1.6,
}));

/* ---------- Motion ---------- */

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export type Flag = { alt: number; tier: Tier | null; label: string };

type Props = {
  /** Altitude to climb to, in metres. Lower values jump straight there. */
  target: number;
  /** Changes whenever a new climb should be reported, even one of 0 m. */
  arriveKey: number;
  flags: Flag[];
  /** Tier of the climb in progress, for its colour and landing burst. */
  tier: Tier | null;
  /** Zoom out to show the whole mountain. */
  overview?: boolean;
  /** Faster climbs, for the results replay. */
  speed?: number;
  onArrive?: () => void;
};

type Run = {
  alt: number;
  from: number;
  to: number;
  start: number;
  duration: number;
  moving: boolean;
  cam: { x: number; y: number; w: number };
  lastTick: number;
  burstAt: number;
  shakeAt: number;
};

export function Mountain({ target, arriveKey, flags, tier, overview = false, speed = 1, onArrive }: Props) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [aspect, setAspect] = useState(2);
  const [, setTick] = useState(0);
  const [toast, setToast] = useState<{ text: string; id: number } | null>(null);
  const arriveRef = useRef(onArrive);
  arriveRef.current = onArrive;
  const tierRef = useRef(tier);
  tierRef.current = tier;
  const overviewRef = useRef(overview);
  overviewRef.current = overview;
  const aspectRef = useRef(aspect);
  aspectRef.current = aspect;

  const run = useRef<Run>({
    alt: target,
    from: target,
    to: target,
    start: 0,
    duration: 0,
    moving: false,
    cam: { x: 0, y: 0, w: 0 },
    lastTick: Math.floor(target / 150),
    burstAt: -1e9,
    shakeAt: -1e9,
  });

  const scene = useMemo(
    () => ({
      mountain: buildMountain(),
      far: range(1, -2400, 4800, 20, 140, 34),
      mid: range(5, -1800, 4200, 45, 85, 26),
      snow: snowCap(),
      trees: trees(),
      cracks: cracks(),
    }),
    [],
  );

  /* ---- Fit the drawing to the frame ---- */

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const measure = () => {
      const r = frame.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setAspect(r.width / r.height);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  /* ---- Start a climb whenever a new stop is reported ---- */

  useEffect(() => {
    const r = run.current;
    const now = performance.now();
    if (target <= r.alt || prefersReducedMotion()) {
      // Nothing to climb (or a reset): arrive straight away.
      r.alt = target;
      r.from = target;
      r.to = target;
      r.moving = false;
      r.lastTick = Math.floor(target / 150);
      const id = window.setTimeout(() => arriveRef.current?.(), target === 0 && !tierRef.current ? 150 : 250);
      return () => window.clearTimeout(id);
    }
    const gain = target - r.alt;
    r.from = r.alt;
    r.to = target;
    r.start = now;
    r.duration = Math.min(3400, 650 + gain * 1.7) / speed;
    r.moving = true;
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arriveKey, target]);

  /* ---- The animation loop ---- */

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const r = run.current;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (r.moving) {
        const t = Math.max(0, Math.min(1, (now - r.start) / r.duration));
        const prev = r.alt;
        r.alt = r.from + (r.to - r.from) * easeInOut(t);
        const tick = Math.floor(r.alt / 150);
        if (tick > r.lastTick) {
          r.lastTick = tick;
          sounds.climb(Math.min(14, Math.floor(r.alt / 650)));
        }
        for (let i = 1; i < MILESTONES.length; i++) {
          const m = MILESTONES[i];
          if (prev < m.alt && r.alt >= m.alt) {
            sounds.band(Math.min(4, i));
            setToast({ text: `${m.name} · ${fmt(m.alt)} m`, id: now });
          }
        }
        if (t >= 1) {
          r.moving = false;
          r.alt = r.to;
          r.burstAt = now;
          const landed = tierRef.current;
          if (landed === "legendary") r.shakeAt = now;
          if (landed) sounds.land(landed);
          arriveRef.current?.();
        }
      }

      // Camera: follow the climber, or pull back for the whole mountain.
      const [cx, cy] = ridge(r.alt);
      const a = aspectRef.current;
      let want: { x: number; y: number; w: number };
      if (overviewRef.current) {
        const w = Math.max(SUMMIT_X + 420, (-SUMMIT_Y + 160) * a);
        want = { x: SUMMIT_X / 2 + 40, y: SUMMIT_Y / 2 - 10, w };
      } else {
        const w = a < 1.3 ? 420 : 640;
        const h = w / a;
        want = { x: cx + w * 0.2, y: cy - h * 0.16, w };
      }
      if (r.cam.w === 0) r.cam = { ...want };
      const k = 1 - Math.exp(-dt * (overviewRef.current ? 2.2 : 5));
      r.cam = {
        x: r.cam.x + (want.x - r.cam.x) * k,
        y: r.cam.y + (want.y - r.cam.y) * k,
        w: r.cam.w + (want.w - r.cam.w) * k,
      };
      setTick(now);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(id);
  }, [toast]);

  /* ---- Drawing ---- */

  const r = run.current;
  const now = typeof performance !== "undefined" ? performance.now() : 0;
  const alt = r.alt;
  const [px, py] = ridge(alt);
  const cam = r.cam.w ? r.cam : { x: px, y: py, w: 560 };
  const vw = cam.w;
  const vh = vw / aspect;
  const shake = now - r.shakeAt < 450 ? (1 - (now - r.shakeAt) / 450) * 3 : 0;
  const sx = shake ? Math.sin(now / 18) * shake : 0;
  const sy = shake ? Math.cos(now / 23) * shake : 0;
  const vx = cam.x - vw / 2 + sx;
  const vy = cam.y - vh / 2 + sy;

  // The camera's altitude sets the sky, the stars and the snow.
  const camAlt = Math.max(0, -cam.y / VS);
  const sky = skyAt(overview ? alt : camAlt);
  const night = clamp01(((overview ? alt : camAlt) - 4200) / 4000);
  const snowing = overview ? 0 : clamp01((camAlt - 3600) / 1400);
  const sunY = 22 + clamp01(camAlt / 7000) * 95;

  const parallax = (f: number) => `translate(${(cam.x * (1 - f)).toFixed(1)} ${(cam.y * (1 - f)).toFixed(1)})`;

  // Walking gait while moving; slow breathing at rest.
  const t = now / 1000;
  const stride = r.moving ? Math.sin(t * 14) : 0;
  const bob = r.moving ? Math.abs(Math.sin(t * 14)) * 1.4 : Math.sin(t * 2) * 0.4;
  const climbing = r.moving ? r.to - r.from : 0;
  const progress = r.moving ? clamp01((r.alt - r.from) / Math.max(1, r.to - r.from)) : 1;
  const burst = (now - r.burstAt) / 900;
  const colour = tier ? TIER_COLOUR[tier] : "#8a96a6";

  const routeDone = toPath([...ridgePoints(0, alt, 30)]);
  const nextMilestone = MILESTONES.find((m) => m.alt > alt + 0.5);

  // The flag still being planted waits until the climber reaches it.
  const shownFlags = flags.filter((f) => f.alt <= alt + 0.5);

  return (
    <div
      ref={frameRef}
      className={styles.frame}
      style={{ background: `linear-gradient(to bottom, ${sky.top}, ${sky.bottom})` }}
      role="img"
      aria-label={`Climbing: ${fmt(alt)} metres of ${fmt(SUMMIT)}`}
    >
      {/* Stars, sun and moon, fixed to the frame */}
      <svg className={styles.skyLayer} viewBox="0 0 1000 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {night > 0 &&
          STARS.map((s, i) => (
            <circle
              key={i}
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill="#fff"
              opacity={night * (0.45 + 0.55 * Math.abs(Math.sin(t * 0.8 + s.twinkle)))}
            />
          ))}
        <circle cx={250} cy={sunY * 5.2} r={70} fill="#ffb45a" opacity={0.2 * (1 - night)} />
        <circle cx={250} cy={sunY * 5.2} r={28} fill="#ffcf7a" opacity={1 - night * 0.9} />
        {night > 0.15 && (
          <g opacity={clamp01((night - 0.15) * 1.6)}>
            <circle cx={120} cy={80} r={22} fill="#e9eef7" />
            <circle cx={130} cy={73} r={20} fill={sky.top} />
          </g>
        )}
      </svg>

      <svg
        className={styles.world}
        viewBox={`${vx.toFixed(1)} ${vy.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`}
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="mtn-rock" gradientUnits="userSpaceOnUse" x1="0" y1={SUMMIT_Y} x2="0" y2={120}>
            <stop offset="0" stopColor="#6f7f93" />
            <stop offset="0.5" stopColor="#4a5768" />
            <stop offset="1" stopColor="#262f3b" />
          </linearGradient>
          {/* Light on the ridge, shadow deeper into the face (across the slope) */}
          <linearGradient id="mtn-shade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="120" y2="250">
            <stop offset="0" stopColor="#fff" stopOpacity="0.1" />
            <stop offset="0.12" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.55" stopColor="#000" stopOpacity="0.22" />
            <stop offset="1" stopColor="#000" stopOpacity="0.45" />
          </linearGradient>
          <linearGradient id="mtn-meadow" gradientUnits="userSpaceOnUse" x1="0" y1={30} x2="0" y2={-150}>
            <stop offset="0" stopColor="#2c4a33" stopOpacity="1" />
            <stop offset="0.6" stopColor="#2f4b36" stopOpacity="0.7" />
            <stop offset="1" stopColor="#2f4b36" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="mtn-haze" gradientUnits="userSpaceOnUse" x1="0" y1={-260} x2="0" y2={140}>
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor={sky.bottom} stopOpacity="0.35" />
          </linearGradient>
          <linearGradient id="mtn-snow" gradientUnits="userSpaceOnUse" x1="0" y1={SUMMIT_Y} x2="200" y2={-300}>
            <stop offset="0" stopColor="#f4f8fc" />
            <stop offset="1" stopColor="#a9bccf" />
          </linearGradient>
          <filter id="mtn-soft" x="-20%" y="-50%" width="140%" height="200%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
          <radialGradient id="mtn-lamp" cx="0" cy="0.5" r="1">
            <stop offset="0" stopColor="#fff3c4" stopOpacity="0.55" />
            <stop offset="1" stopColor="#fff3c4" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Distant ranges, drifting slower than the mountain */}
        <g transform={parallax(0.25)}>
          <path d={scene.far} fill={mix("#7f8fb0", "#2a3460", night)} opacity={0.55} />
        </g>
        <g transform={parallax(0.5)}>
          <path d={scene.mid} fill={mix("#4c5d7c", "#1a2242", night)} opacity={0.85} />
          <path d={scene.mid} fill="url(#mtn-haze)" />
        </g>

        {/* Clouds behind the ridge */}
        <g filter="url(#mtn-soft)">
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const y = -2550 * VS - hash(i * 3) * 80;
            const x = ((i * 430 + t * (6 + i * 2)) % 3000) - 500;
            return (
              <g key={`b${i}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} opacity={0.2}>
                {cloud(i + 1, 220 + hash(i) * 140).map((c, j) => (
                  <ellipse key={j} cx={c.cx} cy={c.cy} rx={c.rx} ry={c.ry} fill={mix("#ffe6cc", "#c9d3ea", night)} />
                ))}
              </g>
            );
          })}
        </g>

        {/* The mountain */}
        <path d={scene.mountain.body} fill="url(#mtn-rock)" />
        <path d={scene.mountain.body} fill="url(#mtn-meadow)" />
        <path d={scene.cracks} fill="none" stroke="#10161e" strokeWidth={1} strokeLinecap="round" opacity={0.28} />
        <path d={scene.snow} fill="url(#mtn-snow)" />
        <path d={scene.mountain.body} fill="url(#mtn-shade)" />
        {/* Sunlit edge along the ridge, cooling to moonlight up high */}
        <path
          d={toPath(scene.mountain.route)}
          fill="none"
          stroke={mix("#ffd9a0", "#bcd0ff", night)}
          strokeOpacity={0.45}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />

        {/* Trees on the lower slopes */}
        {scene.trees.map((tr, i) => (
          <path
            key={i}
            d={`M${tr.x.toFixed(1)},${(tr.y - tr.h).toFixed(1)}l${(tr.h * 0.38).toFixed(1)},${tr.h.toFixed(1)}h${(-tr.h * 0.76).toFixed(1)}z`}
            fill={i % 3 ? "#1f4a3a" : "#24573f"}
          />
        ))}

        {/* Milestones */}
        {MILESTONES.slice(1, -1).map((m) => {
          const [x, y] = ridge(m.alt);
          const reached = alt >= m.alt;
          return (
            <g key={m.name} className={styles.milestone} opacity={reached ? 0.9 : 0.55}>
              <line x1={x - 330} y1={y} x2={x - 8} y2={y} stroke="#fff" strokeOpacity={0.35} strokeWidth={0.8} strokeDasharray="3 4" />
              <text x={x - 334} y={y - 4} className={styles.milestoneText}>
                {m.name.toUpperCase()} · {fmt(m.alt)} M
              </text>
            </g>
          );
        })}

        {/* Base camp tents */}
        <g transform={`translate(${ridge(0)[0] - 46} ${GROUND})`}>
          <path d="M0,0 l12,-14 l12,14z" fill="#e0884a" />
          <path d="M18,0 l9,-11 l9,11z" fill="#d0a24a" />
          <line x1={-6} y1={0} x2={-6} y2={-20} stroke="#cfd6df" strokeWidth={0.8} />
          <path d="M-6,-20 l9,3 l-9,3z" fill="#f6b73c" />
        </g>

        {/* Summit flag */}
        <g transform={`translate(${SUMMIT_X} ${SUMMIT_Y})`}>
          <line x1={0} y1={0} x2={0} y2={-26} stroke="#e8edf2" strokeWidth={1.2} />
          <path d="M0,-26 l16,5 l-16,5z" fill={alt >= SUMMIT - 1 ? "#f6b73c" : "#8a96a6"} />
          <text x={0} y={-32} textAnchor="middle" className={styles.summitText}>
            SUMMIT {fmt(SUMMIT)} M
          </text>
        </g>

        {/* The route walked so far */}
        <path d={routeDone} fill="none" stroke="#f6b73c" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />

        {/* A flag for every stop */}
        {shownFlags.map((f, i) => {
          const [x, y] = ridge(f.alt);
          const c = f.tier ? TIER_COLOUR[f.tier] : "#5b6676";
          return (
            <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} className={styles.flag}>
              <line x1={0} y1={0} x2={0} y2={-20} stroke="#dfe6ee" strokeWidth={1} />
              <path d="M0,-20 l12,4 l-12,4z" fill={c} />
              <text x={0} y={-24} textAnchor="middle" className={styles.flagText}>
                {f.label}
              </text>
            </g>
          );
        })}

        {/* Landing burst */}
        {burst < 1 && (
          <circle cx={px} cy={py - 8} r={6 + burst * 40} fill="none" stroke={colour} strokeWidth={2.5 * (1 - burst)} opacity={1 - burst} />
        )}

        {/* The climber */}
        <g transform={`translate(${px.toFixed(1)} ${(py - bob).toFixed(1)}) scale(1.35)`}>
          {night > 0.35 && (
            <path d="M3,-15 L60,-34 L60,4 Z" fill="url(#mtn-lamp)" opacity={clamp01((night - 0.35) * 2)} />
          )}
          <line x1={0} y1={-7} x2={-3 + stride * 3} y2={0} stroke="#1b2430" strokeWidth={2.4} strokeLinecap="round" />
          <line x1={0} y1={-7} x2={3 - stride * 3} y2={0} stroke="#2a3644" strokeWidth={2.4} strokeLinecap="round" />
          <rect x={-5.5} y={-17} width={5} height={8} rx={1.5} fill="#c4513b" />
          <line x1={0} y1={-16} x2={0} y2={-7} stroke="#f6b73c" strokeWidth={4} strokeLinecap="round" />
          <line x1={1} y1={-13} x2={6} y2={-9 + stride * 2} stroke="#f6b73c" strokeWidth={1.8} strokeLinecap="round" />
          <line x1={6} y1={-9 + stride * 2} x2={8} y2={-1 + stride * 2} stroke="#cfd6df" strokeWidth={1} />
          <circle cx={0.5} cy={-19.5} r={2.8} fill="#f1d3b3" />
          <path d="M-2.5,-20.5 a3,3 0 0 1 6,0z" fill="#3a6fb0" />
          {night > 0.35 && <circle cx={3.2} cy={-19.8} r={0.9} fill="#fff8d6" />}
        </g>

        {/* Gain counter, rising from the climber */}
        {climbing > 0 && (
          <text x={px + 10} y={py - 34 - progress * 6} className={styles.gain} fill={colour}>
            +{fmt(climbing * progress)} m
          </text>
        )}

        {/* Clouds in front: the climber passes through them */}
        <g filter="url(#mtn-soft)">
          {[0, 1, 2, 3].map((i) => {
            const y = -2750 * VS - hash(i * 7 + 1) * 90;
            const x = ((i * 640 + t * (10 + i * 3)) % 2800) - 300;
            return (
              <g key={`f${i}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} opacity={0.3}>
                {cloud(i + 20, 200 + hash(i + 4) * 120).map((c, j) => (
                  <ellipse key={j} cx={c.cx} cy={c.cy} rx={c.rx} ry={c.ry} fill={mix("#fff1e0", "#d7def0", night)} />
                ))}
              </g>
            );
          })}
        </g>
      </svg>

      {/* Snow blowing across the frame up high */}
      {snowing > 0 && (
        <svg className={styles.skyLayer} viewBox="0 0 1000 520" preserveAspectRatio="none" aria-hidden="true">
          {FLAKES.map((f, i) => {
            const x = ((f.x + t * f.speed) % 1) * 1000;
            const y = ((f.y + t * f.speed * 0.6) % 1) * 520;
            return <circle key={i} cx={1000 - x} cy={y} r={f.r} fill="#fff" opacity={snowing * 0.7} />;
          })}
        </svg>
      )}

      <div className={styles.hud}>
        <span className={styles.hudLabel}>Altitude</span>
        <span className={`mono ${styles.hudAlt}`}>{fmt(alt)} m</span>
        {nextMilestone && (
          <span className={styles.hudNext}>
            {nextMilestone.name} in <span className="mono">{fmt(nextMilestone.alt - alt)} m</span>
          </span>
        )}
      </div>
      <div className={styles.meter} aria-hidden="true">
        <span className={styles.meterFill} style={{ height: `${(alt / SUMMIT) * 100}%` }} />
        {flags.map((f, i) => (
          <span
            key={i}
            className={styles.meterTick}
            style={{ bottom: `${(f.alt / SUMMIT) * 100}%`, background: f.tier ? TIER_COLOUR[f.tier] : "#5b6676" }}
          />
        ))}
      </div>
      {toast && (
        <div key={toast.id} className={styles.toast}>
          {toast.text}
        </div>
      )}
    </div>
  );
}
