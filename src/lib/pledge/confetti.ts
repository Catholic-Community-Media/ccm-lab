/** A short confetti burst in the brand colours (Plan 15: celebrate saved numbers and shout-outs). No library; skipped for reduced motion. */
const COLORS = ['#3954a5', '#d13239', '#6cc7fe', '#ffbd00', '#299cd9', '#74aa21']

type Bit = { x: number; y: number; vx: number; vy: number; r: number; spin: number; w: number; h: number; c: string }

export function confetti(big = false): void {
  if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const canvas = document.createElement('canvas')
  const dpr = window.devicePixelRatio || 1
  const W = window.innerWidth, H = window.innerHeight
  canvas.width = W * dpr
  canvas.height = H * dpr
  canvas.setAttribute('aria-hidden', 'true')
  Object.assign(canvas.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '2147483647' })
  document.body.appendChild(canvas)
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas.remove()
  ctx.scale(dpr, dpr)
  // Two cannons from the bottom corners; the goal burst adds a third from the top centre.
  const bits: Bit[] = []
  const shoot = (n: number, x: number, y: number, angle: number, spread: number, speed: number) => {
    for (let i = 0; i < n; i++) {
      const a = angle + (Math.random() - 0.5) * spread, v = speed * (0.6 + Math.random() * 0.6)
      bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * Math.PI, spin: (Math.random() - 0.5) * 0.3, w: 6 + Math.random() * 6, h: 4 + Math.random() * 4, c: COLORS[i % COLORS.length] })
    }
  }
  const n = big ? 160 : 70
  shoot(n, 0, H, -Math.PI / 3, 0.8, Math.min(W, H) / 40)
  shoot(n, W, H, (-2 * Math.PI) / 3, 0.8, Math.min(W, H) / 40)
  if (big) shoot(160, W / 2, -10, Math.PI / 2, 2.4, 6)
  const end = performance.now() + (big ? 4200 : 2600)
  const frame = (t: number) => {
    ctx.clearRect(0, 0, W, H)
    const fade = Math.max(0, Math.min(1, (end - t) / 600))
    for (const b of bits) {
      b.vy += 0.25
      b.vx *= 0.99
      b.x += b.vx
      b.y += b.vy
      b.r += b.spin
      ctx.save()
      ctx.globalAlpha = fade
      ctx.translate(b.x, b.y)
      ctx.rotate(b.r)
      ctx.fillStyle = b.c
      ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h * Math.abs(Math.cos(b.r * 2)))
      ctx.restore()
    }
    if (t < end) requestAnimationFrame(frame)
    else canvas.remove()
  }
  requestAnimationFrame(frame)
}
