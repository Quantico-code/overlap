import { useEffect, useRef } from 'react'
import { COLORS } from '../lib/defaults'

export function Confetti({ fire, rect }: { fire: boolean; rect: DOMRect }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = canvas.current
    if (!fire || !el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = el.getContext('2d')
    if (!ctx) return
    const ratio = window.devicePixelRatio || 1
    el.width = innerWidth * ratio
    el.height = innerHeight * ratio
    ctx.scale(ratio, ratio)
    const colors = [...COLORS, '#C8FF4D']
    const particles = Array.from({ length: 90 }, () => {
      const angle = -(70 + Math.random() * 40) * Math.PI / 180
      const speed = 380 + Math.random() * 520
      return { x: rect.left + rect.width / 2, y: rect.top, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        size: 4 + Math.random() * 4, rotation: 0, spin: Math.random() * 16 - 8, life: 900 + Math.random() * 600,
        color: colors[Math.floor(Math.random() * colors.length)] }
    })
    let last = performance.now(), frame = 0
    function render(now: number) {
      if (!ctx || !el) return
      const dt = Math.max(0, now - last) / 1000
      last = now
      ctx.clearRect(0, 0, el.width, el.height)
      let alive = false
      for (const p of particles) {
        p.life -= dt * 1000
        if (p.life <= 0) continue
        alive = true
        p.vx *= .985
        p.vy = p.vy * .985 + 1400 * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.rotation += p.spin * dt
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rotation)
        ctx.globalAlpha = Math.min(1, p.life / 300)
        ctx.fillStyle = p.color
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2)
        ctx.restore()
      }
      if (alive) frame = requestAnimationFrame(render)
    }
    frame = requestAnimationFrame(render)
    return () => cancelAnimationFrame(frame)
  }, [fire, rect])
  return fire ? <canvas ref={canvas} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] h-full w-full" /> : null
}
