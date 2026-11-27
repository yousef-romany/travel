"use client";

import { useEffect, useRef, useState } from "react";
import { isSeasonTheme, type ActiveSeason, type SeasonTheme } from "@/lib/seasonal";

/**
 * Seasonal mood of the site (shared, identical file in both websites).
 *
 * - Sets <html data-season="…"> so seasonal.css decorates the elements marked
 *   with data-season-accent="button" | "card" | "heading" | "nav".
 * - Draws a light ambient effect (snow, stars, petals, lanterns, sun rays).
 * - Shows an optional greeting and a small pause button. Moving effects stop
 *   for visitors who ask for reduced motion or press pause (remembered).
 * - Admins can preview any theme with ?season=christmas (this page view only).
 */

const PAUSE_KEY = "zh-season-effects";

const GREETING_ICON: Record<SeasonTheme, string> = {
  christmas: "🎄",
  "coptic-christmas": "✨",
  ramadan: "🌙",
  easter: "🌸",
  "sun-festival": "☀️",
};

export interface SeasonalLabels {
  pause: string;
  play: string;
  dismiss: string;
}

export default function SeasonalLayer({
  season,
  labels,
  topOffset = 72,
}: {
  season: ActiveSeason | null;
  labels: SeasonalLabels;
  /** Height of the fixed site header, so nothing sits on top of it. */
  topOffset?: number;
}) {
  const [theme, setTheme] = useState<SeasonTheme | null>(season?.theme ?? null);
  const [preview, setPreview] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [greetingOpen, setGreetingOpen] = useState(false);

  // Admin preview (?season=ramadan) + saved visitor preferences. Read after
  // mount (not during render) so server and client markup match.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      const q = new URLSearchParams(window.location.search).get("season");
      if (q === "off") setTheme(null);
      else if (isSeasonTheme(q)) {
        setTheme(q);
        setPreview(true);
      }
      try {
        setPaused(localStorage.getItem(PAUSE_KEY) === "off");
        if (season?.greeting) setGreetingOpen(localStorage.getItem(`zh-season-greeting-${season.id}`) !== "closed");
      } catch {
        if (season?.greeting) setGreetingOpen(true);
      }
      setReduced(mq.matches);
    };
    const id = window.setTimeout(apply, 0);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener?.("change", onChange);
    return () => {
      window.clearTimeout(id);
      mq.removeEventListener?.("change", onChange);
    };
  }, [season?.id, season?.greeting]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme) root.dataset.season = theme;
    else delete root.dataset.season;
    return () => {
      delete root.dataset.season;
    };
  }, [theme]);

  if (!theme) return null;

  const showEffects = !paused && !reduced;
  const greeting = !preview && greetingOpen && season?.greeting ? season : null;

  const togglePause = () => {
    const next = !paused;
    setPaused(next);
    try {
      localStorage.setItem(PAUSE_KEY, next ? "off" : "on");
    } catch {}
  };

  const closeGreeting = () => {
    setGreetingOpen(false);
    try {
      if (season) localStorage.setItem(`zh-season-greeting-${season.id}`, "closed");
    } catch {}
  };

  return (
    <>
      {theme === "christmas" && <ChristmasScene topOffset={topOffset} animated={showEffects} />}
      {theme === "ramadan" && <RamadanScene topOffset={topOffset} animated={showEffects} />}
      {theme !== "christmas" && theme !== "ramadan" && showEffects && (
        <SeasonEffect theme={theme} topOffset={topOffset} />
      )}

      <div
        className="season-ui"
        // below the string lights / zina for the two premium scenes
        style={{ top: topOffset + (theme === "christmas" || theme === "ramadan" ? 48 : 10) }}
        data-season-ui=""
      >
        {greeting && (
          <div className="season-greeting" role="status">
            <span aria-hidden className="season-greeting-icon">
              {theme === "christmas" || theme === "ramadan" ? "" : GREETING_ICON[theme]}
            </span>
            <span className="season-greeting-text">{greeting.greeting}</span>
            {greeting.greetingLink && greeting.greetingLinkLabel && (
              <a className="season-greeting-link" href={greeting.greetingLink}>
                {greeting.greetingLinkLabel}
              </a>
            )}
            <button type="button" className="season-icon-btn" onClick={closeGreeting} aria-label={labels.dismiss}>
              ×
            </button>
          </div>
        )}
        {!reduced && (
          <button
            type="button"
            className="season-icon-btn season-pause"
            onClick={togglePause}
            aria-pressed={paused}
            aria-label={paused ? labels.play : labels.pause}
            title={paused ? labels.play : labels.pause}
          >
            {paused ? "▶" : "❚❚"}
          </button>
        )}
      </div>
    </>
  );
}

/* ── Christmas scene ────────────────────────────────────────────────────────── */

const BULB_COLORS = ["#ffcf5a", "#ff4d4d", "#4caf50", "#4fc3f7", "#fff3c4"];

/** Warm string lights sagging under the header, the sleigh, and layered snow. */
function ChristmasScene({ topOffset, animated }: { topOffset: number; animated: boolean }) {
  return (
    <>
      <StringLights top={topOffset - 2} animated={animated} />
      {animated && <ParticleCanvas theme="christmas" />}
      {animated && <div className="xmas-sleigh" aria-hidden />}
    </>
  );
}

function StringLights({ top, animated }: { top: number; animated: boolean }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const update = () => setWidth(window.innerWidth);
    const id = window.setTimeout(update, 0);
    window.addEventListener("resize", update);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("resize", update);
    };
  }, []);
  if (!width) return null;

  const seg = width < 768 ? 110 : 150;
  const sag = width < 768 ? 16 : 22;
  const count = Math.ceil(width / seg) + 1;
  let d = "M0 0";
  const bulbs: { x: number; y: number; c: string; delay: number; tilt: number }[] = [];
  for (let i = 0; i < count; i++) {
    const x0 = i * seg;
    d += ` Q${x0 + seg / 2} ${sag * 2} ${x0 + seg} 0`;
    for (const t of [0.22, 0.5, 0.78]) {
      const x = x0 + seg * t;
      const y = 2 * (1 - t) * t * sag * 2; // point on the quadratic curve
      bulbs.push({
        x,
        y,
        c: BULB_COLORS[bulbs.length % BULB_COLORS.length],
        delay: (bulbs.length * 0.37) % 2.6,
        tilt: (t - 0.5) * 30,
      });
    }
  }
  return (
    <div className={`xmas-lights ${animated ? "is-animated" : ""}`} style={{ top }} aria-hidden>
      <svg width={width} height={sag * 2 + 6}>
        <path d={d} fill="none" stroke="#2b3a2b" strokeWidth="1.6" />
        <path d={d} fill="none" stroke="#6b8f5e" strokeWidth="0.6" opacity="0.6" />
      </svg>
      {bulbs.map((b, i) => (
        <span
          key={i}
          className="xmas-bulb"
          style={{
            left: b.x,
            top: b.y + 3,
            ["--c" as string]: b.c,
            animationDelay: `${-b.delay}s`,
            transform: `rotate(${b.tilt}deg)`,
          }}
        />
      ))}
    </div>
  );
}

/* ── Ramadan scene ─────────────────────────────────────────────────────────── */

/** Khayamiya zina under the header, lit fanous lanterns hanging from it, gold stars. */
function RamadanScene({ topOffset, animated }: { topOffset: number; animated: boolean }) {
  const lanterns = [
    // outer ones sit clear of the pause button in the top-right corner
    { left: "7%", len: 30, art: "var(--art-ram-fanous-red)", delay: "0s", wide: false },
    { left: "16%", len: 64, art: "var(--art-ram-fanous-green)", delay: "-1.6s", wide: true },
    { left: "26%", len: 18, art: "var(--art-ram-fanous-blue)", delay: "-0.8s", wide: true },
    { right: "26%", len: 44, art: "var(--art-ram-fanous-green)", delay: "-2.2s", wide: true },
    { right: "16%", len: 22, art: "var(--art-ram-fanous-blue)", delay: "-1.1s", wide: true },
    { right: "7%", len: 52, art: "var(--art-ram-fanous-red)", delay: "-0.4s", wide: false },
  ];
  return (
    <>
      <div className="ram-zina" style={{ top: topOffset - 2 }} aria-hidden />
      <div className={`ram-lanterns ${animated ? "is-animated" : ""}`} style={{ top: topOffset + 4 }} aria-hidden>
        {lanterns.map((l, i) => (
          <span
            key={i}
            className={`ram-lantern ${l.wide ? "is-wide" : ""}`}
            style={{
              left: l.left,
              right: l.right,
              animationDelay: `${l.delay}, ${l.delay}`,
              ["--string" as string]: `${l.len}px`,
              ["--art" as string]: l.art,
            }}
          />
        ))}
      </div>
      {animated && <ParticleCanvas theme="ramadan" />}
    </>
  );
}

/* ── Ambient effects ──────────────────────────────────────────────────────── */

function SeasonEffect({ theme, topOffset }: { theme: SeasonTheme; topOffset: number }) {
  if (theme === "ramadan") return <Lanterns topOffset={topOffset} />;
  if (theme === "sun-festival") return <div className="season-sunrays" aria-hidden />;
  return <ParticleCanvas theme={theme} />;
}

/** Four hanging fanous lanterns swinging gently under the header (wide screens). */
function Lanterns({ topOffset }: { topOffset: number }) {
  const lanterns = [
    { left: "3%", len: 38, delay: "0s", scale: 1 },
    { left: "11%", len: 74, delay: "-1.4s", scale: 0.8 },
    { right: "11%", len: 58, delay: "-0.7s", scale: 0.85 },
    { right: "3%", len: 26, delay: "-2.1s", scale: 1 },
  ];
  return (
    <div className="season-lanterns" style={{ top: topOffset }} aria-hidden>
      {lanterns.map((l, i) => (
        <span
          key={i}
          className={`season-lantern ${i === 1 || i === 2 ? "season-wide-only" : ""}`}
          style={{
            left: l.left,
            right: l.right,
            animationDelay: l.delay,
            ["--string" as string]: `${l.len}px`,
            ["--scale" as string]: l.scale,
          }}
        />
      ))}
    </div>
  );
}

type Particle = { x: number; y: number; r: number; vy: number; vx: number; phase: number; rot: number; vr: number };

/**
 * Lightweight canvas: snow (Christmas), twinkling stars (Coptic Christmas) or
 * a few drifting petals (Easter / Sham El-Nessim). Pauses when the tab is
 * hidden; fewer particles on small screens.
 */
function ParticleCanvas({ theme }: { theme: SeasonTheme }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const small = w < 768;
    const sparkles = theme === "coptic-christmas" || theme === "ramadan";
    const count =
      theme === "christmas" ? (small ? 46 : 110) : theme === "ramadan" ? (small ? 14 : 30) : sparkles ? (small ? 22 : 45) : small ? 10 : 20;
    const rand = (a: number, b: number) => a + Math.random() * (b - a);
    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: rand(0, w),
      y: sparkles ? rand(0, h * (theme === "ramadan" ? 0.45 : 0.55)) : rand(-h, h),
      // snow: three depths (far/small/slow → near/large/fast)
      r: theme === "christmas" ? [rand(0.6, 1.3), rand(1.3, 2.3), rand(2.4, 3.8)][Math.floor(Math.random() * 3)] : sparkles ? rand(0.8, 2.2) : rand(5, 9),
      vy: theme === "easter" ? rand(0.4, 0.9) : 0,
      vx: rand(-0.25, 0.25),
      phase: rand(0, Math.PI * 2),
      rot: rand(0, Math.PI * 2),
      vr: rand(-0.02, 0.02),
    }));
    const petalColors = ["#f8bbd0", "#f48fb1", "#fce4ec", "#ffe082"];
    for (const p of particles) if (theme === "christmas") p.vy = 0.25 + p.r * 0.32;

    let raf = 0;
    let t = 0;
    const draw = () => {
      t += 1;
      ctx.clearRect(0, 0, w, h);
      for (const [i, p] of particles.entries()) {
        if (sparkles) {
          const a = 0.35 + 0.65 * Math.abs(Math.sin(p.phase + t * 0.02));
          ctx.globalAlpha = a;
          ctx.fillStyle = theme === "ramadan" ? "#ffe39a" : "#f6d675";
          ctx.beginPath();
          // four-point sparkle
          const s = p.r * 3;
          ctx.moveTo(p.x, p.y - s);
          ctx.quadraticCurveTo(p.x, p.y, p.x + s, p.y);
          ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + s);
          ctx.quadraticCurveTo(p.x, p.y, p.x - s, p.y);
          ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - s);
          ctx.fill();
          continue;
        }
        // a gentle wind that changes slowly; nearer flakes drift more
        const wind = theme === "christmas" ? (Math.sin(t * 0.0021) * 0.5 + Math.sin(t * 0.0007) * 0.35) * (p.r / 2.4) : 0;
        p.y += p.vy;
        p.x += p.vx + wind + Math.sin(p.phase + t * 0.012) * 0.35;
        if (p.x > w + 10) p.x = -10;
        if (p.x < -10) p.x = w + 10;
        if (p.y > h + 12) {
          p.y = -12;
          p.x = rand(0, w);
        }
        if (theme === "christmas") {
          // soft-edged flake; far flakes are fainter
          ctx.globalAlpha = p.r < 1.3 ? 0.45 : p.r < 2.4 ? 0.7 : 0.92;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 1.6);
          g.addColorStop(0, "rgba(255,255,255,1)");
          g.addColorStop(0.55, "rgba(255,255,255,0.85)");
          g.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 1.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          p.rot += p.vr;
          ctx.globalAlpha = 0.75;
          ctx.fillStyle = petalColors[i % petalColors.length];
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [theme]);

  return <canvas ref={ref} className="season-canvas" aria-hidden />;
}
