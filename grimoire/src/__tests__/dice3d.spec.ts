// @vitest-environment node
import { expect, it } from 'vitest'
import { Quaternion, Vector3 } from 'three'
import { loadPhysics, STRIDE, throwDice } from '@/lib/dice3d/physics'
import { dieShape, readDie, type DieKind } from '@/lib/dice3d/shape'

const KINDS: [DieKind, sides: number, corners: number, values: number[]][] = [
  [4, 4, 3, [1, 2, 3, 4]],
  [6, 6, 4, [1, 2, 3, 4, 5, 6]],
  [8, 8, 3, [1, 2, 3, 4, 5, 6, 7, 8]],
  [10, 10, 4, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]],
  [12, 12, 5, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]],
  [20, 20, 3, Array.from({ length: 20 }, (_, i) => i + 1)],
  ['tens', 10, 4, [0, 10, 20, 30, 40, 50, 60, 70, 80, 90]],
  ['ones', 10, 4, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]],
]

it.each(KINDS)('builds a d%s with every number once', (kind, sides, corners, values) => {
  const shape = dieShape(kind)
  expect(shape.sides).toHaveLength(sides)
  expect(shape.sides.every((s) => s.corners.length === corners)).toBe(true)
  expect(shape.sides.map((s) => s.value).sort((a, b) => a - b)).toEqual(values)
})

it('reads the side on top, and the top corner of a d4', () => {
  const up = new Vector3(0, 1, 0)
  for (const [kind] of KINDS) {
    const shape = dieShape(kind)
    for (const side of shape.sides) {
      const towards = kind === 4 ? up.clone().negate() : up
      const rotation = new Quaternion().setFromUnitVectors(side.normal, towards)
      expect(readDie(shape, rotation)).toEqual({ value: side.value, flat: true })
    }
  }
  const four = dieShape(4)
  const topCorner = new Quaternion().setFromUnitVectors(four.corners[2]!.clone().normalize(), up)
  expect(readDie(four, topCorner).value).toBe(3)
})

it('lands flat, inside the tray, with every number about as often', async () => {
  const rapier = await loadPhysics()
  const tray = { w: 8, d: 5 }
  // A fixed sequence, so the test cannot fail by bad luck.
  let seed = 7
  const random = () => {
    seed = (seed * 48271) % 2147483647
    return seed / 2147483647
  }
  const kinds: DieKind[] = [4, 6, 8, 10, 12, 20]
  const seen = kinds.map(() => new Map<number, number>())
  const THROWS = 400
  for (let i = 0; i < THROWS; i++) {
    const { frames, steps, values } = throwDice(rapier, kinds.map(dieShape), tray, 1, random)
    values.forEach((v, k) => seen[k]!.set(v, (seen[k]!.get(v) ?? 0) + 1))
    kinds.forEach((_, k) => {
      const at = (steps * kinds.length + k) * STRIDE
      expect(Math.abs(frames[at]!)).toBeLessThan(tray.w)
      expect(Math.abs(frames[at + 2]!)).toBeLessThan(tray.d)
      const rotation = new Quaternion(...frames.slice(at + 3, at + 7))
      expect(readDie(dieShape(kinds[k]!), rotation)).toEqual({ value: values[k], flat: true })
    })
  }
  kinds.forEach((kind, k) => {
    const sides = dieShape(kind).sides.length
    const expected = THROWS / sides
    const chi = Array.from(
      { length: sides },
      (_, v) => ((seen[k]!.get(v + 1) ?? 0) - expected) ** 2 / expected,
    )
    // A fair die stays under this 999 times out of 1000.
    const df = sides - 1
    const limit = df * (1 - 2 / (9 * df) + 3.09 * Math.sqrt(2 / (9 * df))) ** 3
    expect(
      chi.reduce((a, b) => a + b),
      `d${kind}`,
    ).toBeLessThan(limit)
  })
}, 60000)
