import { useEffect, useRef } from "react";
import { COLORS } from "../lib/defaults";

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vr: number;
  life: number;
  maxLife: number;
  color: string;
};

export function Confetti({ fire, from }: { fire: boolean; from: { x: number; y: number } }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previousFire = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      previousFire.current = fire;
      return;
    }
    if (!fire || previousFire.current) {
      previousFire.current = fire;
      return;
    }
    previousFire.current = true;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const palette = [...COLORS, "#C8FF4D"];
    const particles: Particle[] = [];
    for (let i = 0; i < 90; i += 1) {
      const angle = (-70 + Math.random() * -40) * (Math.PI / 180);
      const speed = 380 + Math.random() * 520;
      particles.push({
        x: from.x,
        y: from.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        w: 4 + Math.random() * 4,
        h: 4 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vr: -8 + Math.random() * 16,
        life: 0,
        maxLife: 900 + Math.random() * 600,
        color: palette[Math.floor(Math.random() * palette.length)],
      });
    }

    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      ctx.clearRect(0, 0, width, height);
      let alive = 0;

      for (const p of particles) {
        p.life += dt * 1000;
        if (p.life >= p.maxLife) continue;
        alive += 1;
        p.vy += 1400 * dt;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;

        const remaining = p.maxLife - p.life;
        const alpha = remaining < 300 ? Math.max(0, remaining / 300) : 1;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }

      if (alive > 0) {
        raf = window.requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    raf = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, width, height);
      previousFire.current = false;
    };
  }, [fire, from.x, from.y]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        zIndex: 90,
      }}
    />
  );
}
