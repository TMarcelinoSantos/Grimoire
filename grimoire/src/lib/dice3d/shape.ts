import { Vector3, type Quaternion } from 'three'

/** `tens` and `ones` are the two ten-sided dice that make a d100. */
export type DieKind = 4 | 6 | 8 | 10 | 12 | 20 | 'tens' | 'ones'

export interface Side {
  /** What the die shows when this side counts: the one on top, or for a d4 the one it lies on. */
  value: number
  normal: Vector3
  centre: Vector3
  /** In order around the side, seen from outside. The number points to the first one. */
  corners: Vector3[]
}
export interface DieShape {
  kind: DieKind
  corners: Vector3[]
  sides: Side[]
}

const PHI = (1 + Math.sqrt(5)) / 2
const signs = [-1, 1]
const cube = signs.flatMap((x) => signs.flatMap((y) => signs.map((z) => [x, y, z])))
/** The corners (0, ±a, ±b) and the same with the axes turned. */
const golden = (a: number, b: number) =>
  signs.flatMap((s) =>
    signs.flatMap((t) => [
      [0, s * a, t * b],
      [s * a, t * b, 0],
      [t * b, 0, s * a],
    ]),
  )

const TEN_HEIGHT = 1.05
// The ring zigzags by just enough to keep each kite flat.
const zigzag = (TEN_HEIGHT * (1 - Math.cos(Math.PI / 5))) / (1 + Math.cos(Math.PI / 5))
const ten = [
  [0, TEN_HEIGHT, 0],
  [0, -TEN_HEIGHT, 0],
  ...Array.from({ length: 10 }, (_, i) => {
    const angle = (i * Math.PI) / 5
    return [Math.cos(angle), i % 2 ? zigzag : -zigzag, Math.sin(angle)]
  }),
]

/** Corners and radius of each solid. */
const SOLIDS: Record<DieKind, [corners: number[][], radius: number]> = {
  4: [
    [
      [1, 1, 1],
      [1, -1, -1],
      [-1, 1, -1],
      [-1, -1, 1],
    ],
    1.3,
  ],
  6: [cube, 1.15],
  8: [
    [
      ...signs.flatMap((s) => [
        [s, 0, 0],
        [0, s, 0],
        [0, 0, s],
      ]),
    ],
    1.2,
  ],
  10: [ten, 1.15],
  12: [[...cube, ...golden(1 / PHI, PHI)], 1.2],
  20: [golden(1, PHI), 1.25],
  tens: [ten, 1.15],
  ones: [ten, 1.15],
}

function buildShape(kind: DieKind): DieShape {
  const [points, radius] = SOLIDS[kind]
  const longest = Math.max(...points.map((p) => Math.hypot(...p)))
  const corners = points.map((p) => new Vector3(...p).multiplyScalar(radius / longest))

  // A side is any plane through three corners that has all the other corners on one side of it.
  const sides: Side[] = []
  for (const a of corners)
    for (const b of corners)
      for (const c of corners) {
        const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
        if (normal.lengthSq() < 0.5 || corners.some((p) => p.clone().sub(a).dot(normal) > 1e-6))
          continue
        if (sides.some((s) => s.normal.dot(normal) > 0.9999)) continue
        const flat = corners.filter((p) => Math.abs(p.clone().sub(a).dot(normal)) < 1e-6)
        const centre = flat.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(flat.length)
        // The number of a d10 points to the pole, its sharpest corner.
        const first = flat.reduce((best, p) => (Math.abs(p.y) > Math.abs(best.y) + 1e-6 ? p : best))
        const x = first.clone().sub(centre).normalize()
        const y = normal.clone().cross(x)
        const angle = (p: Vector3) => {
          const v = p.clone().sub(centre)
          return (Math.atan2(v.dot(y), v.dot(x)) + Math.PI * 2 + 1e-6) % (Math.PI * 2)
        }
        flat.sort((p, q) => angle(p) - angle(q))
        sides.push({ value: 0, normal, centre, corners: flat })
      }

  if (kind === 4) {
    // Lying on a side leaves the opposite corner on top, and that corner has the number.
    for (const side of sides) side.value = corners.findIndex((c) => !side.corners.includes(c)) + 1
  } else {
    // Opposite sides add up to the same number, as on real dice.
    let low = 1
    for (const side of sides) {
      if (side.value) continue
      const opposite = sides.find((s) => s.normal.dot(side.normal) < -0.9999)!
      const pair = [low, sides.length + 1 - low]
      if (low % 2) pair.reverse()
      side.value = pair[0]!
      opposite.value = pair[1]!
      low++
    }
    if (kind === 'ones') for (const side of sides) side.value -= 1
    if (kind === 'tens') for (const side of sides) side.value = (side.value - 1) * 10
  }
  return { kind, corners, sides }
}

const built = new Map<DieKind, DieShape>()
export function dieShape(kind: DieKind): DieShape {
  if (!built.has(kind)) built.set(kind, buildShape(kind))
  return built.get(kind)!
}

/** The number a die shows, and whether it lies flat instead of leaning on something. */
export function readDie({ kind, sides }: DieShape, rotation: Quaternion) {
  const up = new Vector3(0, 1, 0).applyQuaternion(rotation.clone().invert())
  const height = (s: Side) => s.normal.dot(up)
  const top = sides.reduce((a, b) => (height(b) > height(a) ? b : a))
  const bottom = sides.reduce((a, b) => (height(b) < height(a) ? b : a))
  return { value: (kind === 4 ? bottom : top).value, flat: height(bottom) < -0.999 }
}
