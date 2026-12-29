import { ref } from 'vue'
import bluet from '@/assets/carved/ivy-bluet.webp'
import leaf from '@/assets/carved/ivy-leaf.webp'
import rose from '@/assets/carved/ivy-rose.webp'

export type Sprite = 'leaf' | 'rose' | 'bluet'
type Point = [x: number, y: number]
/** What falls while the ivy shrinks back: `progress` goes from 0 to 1. */
export interface Fall {
  from: number
  to: number
  progress: number
}
export type Paint = (g: CanvasRenderingContext2D, grown: number, fall?: Fall) => void

const load = (src: string) => Object.assign(new Image(), { src })
const sprites: Record<Sprite, HTMLImageElement> = {
  leaf: load(leaf),
  rose: load(rose),
  bluet: load(bluet),
}

/** The ivy may be drawn: the pictures are loaded. */
export const ready = ref(false)
Promise.all(Object.values(sprites).map((s) => s.decode?.()))
  .then(() => (ready.value = true))
  .catch((error) => console.error('The ivy could not be loaded', error))

export const isStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const clamp = (t: number) => Math.min(1, Math.max(0, t))
/** Goes a little past its full size and settles, as a leaf that opens. */
const spring = (t: number) =>
  t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.9 * (t - 1) ** 3 + 1.9 * (t - 1) ** 2
/** The same "random" number for the same n, so nothing jumps between frames. */
const noise = (n: number) => Math.abs(Math.sin(n * 127.1 + 3.7) * 43758.5) % 1

const stamp = (
  g: CanvasRenderingContext2D,
  sprite: Sprite,
  size: number,
  { x = 0, y = 0, angle = 0, stalk = 0.5 } = {},
) => {
  g.save()
  g.translate(x, y)
  g.rotate(angle)
  g.drawImage(sprites[sprite], -size / 2, -size * stalk, size, size)
  g.restore()
}

/**
 * Calls `step` every frame with 0 to 1. A slow frame, such as the one that opens a page, delays the
 * animation instead of skipping part of it. Returns how to stop it.
 */
export function animate(ms: number, step: (t: number) => void) {
  let frame = 0
  let last = performance.now()
  let passed = 0
  const next = (now: number) => {
    passed += Math.min(100, Math.max(0, now - last))
    last = now
    step(clamp(passed / ms))
    if (passed < ms) frame = requestAnimationFrame(next)
  }
  frame = requestAnimationFrame(next)
  return () => cancelAnimationFrame(frame)
}

export const curve = (steps: number, at: (t: number) => Point) =>
  Array.from({ length: steps + 1 }, (_, i) => at(i / steps))

interface VineOptions {
  /** Size of a leaf, distance between leaves and width of the stem, in pixels. */
  size?: number
  every?: number
  width?: number
  /** Flowers on the stem; `at` goes from 0 (root) to 1 (tip). */
  flowers?: { at: number; sprite: Sprite }[]
  /** Side shoots that curl round a flower; side 1 is on the right as the vine grows. */
  curls?: { at: number; side: 1 | -1; radius: number; sprite: Sprite }[]
}

/** A stem along the points, with leaves, flowers and side shoots that open as it grows. */
export function vine(points: Point[], options: VineOptions = {}): Paint {
  const { size = 22, every = 26, width = 2.4, flowers = [], curls = [] } = options
  const far = [0]
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!]
    far.push(far[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1]))
  }
  const length = far[far.length - 1]!
  const at = (u: number) => {
    let i = 1
    while (i < far.length - 1 && far[i]! < u * length) i++
    const [a, b] = [points[i - 1]!, points[i]!]
    const k = (u * length - far[i - 1]!) / (far[i]! - far[i - 1]! || 1)
    return {
      i,
      x: a[0] + (b[0] - a[0]) * k,
      y: a[1] + (b[1] - a[1]) * k,
      angle: Math.atan2(b[1] - a[1], b[0] - a[0]),
    }
  }

  const buds: { u: number; side: number; sprite: Sprite; size: number }[] = []
  for (let d = every * 0.6, n = 0; d < length - every * 0.3; d += every, n++)
    buds.push({
      u: d / length,
      side: n % 2 ? 1 : -1,
      sprite: 'leaf',
      size: size * (0.86 + 0.3 * noise(n + length)),
    })
  for (const f of flowers) buds.push({ u: f.at, side: 0, sprite: f.sprite, size: size * 1.45 })
  const opened = (u: number, grown: number) => spring(clamp((grown * 1.18 - u) / 0.18))

  const shoots = curls.map(({ at: u, side, radius, sprite }) => {
    const p = at(u)
    const x = p.x - Math.sin(p.angle) * side * radius
    const y = p.y + Math.cos(p.angle) * side * radius
    const start = Math.atan2(p.y - y, p.x - x)
    const spiral = curve(55, (t): Point => {
      const r = radius * (0.12 + 0.88 * (1 - t * 0.92) ** 2.2)
      const a = start + side * t * 0.92 * 1.45 * 2 * Math.PI
      return [x + r * Math.cos(a), y + r * Math.sin(a)]
    })
    return {
      grown: (t: number) => clamp((t * 1.35 - u) / 0.35),
      paint: vine(spiral, {
        size: size * 0.8,
        every: every * 0.8,
        width: width * 0.8,
        flowers: [{ at: 1, sprite }],
      }),
    }
  })

  return (g, grown, fall) => {
    if (grown > 0 && width) {
      const tip = at(Math.min(1, grown))
      g.lineCap = g.lineJoin = 'round'
      for (const [color, w] of [
        ['#2a1a0d', width],
        ['#c48c3c', width * 0.36],
      ] as const) {
        g.strokeStyle = color
        g.lineWidth = w
        g.beginPath()
        g.moveTo(...points[0]!)
        for (let i = 1; i < tip.i; i++) g.lineTo(...points[i]!)
        g.lineTo(tip.x, tip.y)
        g.stroke()
      }
    }
    for (const s of shoots)
      s.paint(
        g,
        s.grown(grown),
        fall && { ...fall, from: s.grown(fall.from), to: s.grown(fall.to) },
      )
    buds.forEach((bud, n) => {
      const p = at(bud.u)
      const turn = bud.sprite === 'leaf' ? bud.side * 0.92 : noise(n) * 2
      const angle = p.angle + Math.PI / 2 + turn
      const stalk = bud.sprite === 'leaf' ? 0.875 : 0.5
      let open = opened(bud.u, grown)
      if (fall) {
        const [before, after] = [opened(bud.u, fall.from), opened(bud.u, fall.to)]
        if (before > 0 && after <= 0) {
          // It comes loose, drifts down and dwindles
          const f = clamp(fall.progress * 1.5 - noise(n) * 0.5)
          stamp(g, bud.sprite, bud.size * before * (1 - f ** 3), {
            x: p.x + Math.sin(f * 7 + n) * 12 * f,
            y: p.y + f * f * 110,
            angle: angle + f * 12 * (noise(n + 9) - 0.5),
            stalk,
          })
          return
        }
        open = before + (after - before) * fall.progress
      }
      if (open > 0) stamp(g, bud.sprite, bud.size * open, { x: p.x, y: p.y, angle, stalk })
    })
  }
}
