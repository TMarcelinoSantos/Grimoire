import { describe, expect, it } from 'vitest'
import { curve, vine, type Fall } from '@/lib/ivy'

/** The size of every leaf and flower drawn, in a canvas that only takes notes. */
function drawn(grown: number, fall?: Fall) {
  const sizes: number[] = []
  const g = new Proxy({} as CanvasRenderingContext2D, {
    get: (_, name) =>
      name === 'drawImage'
        ? (_i: unknown, _x: number, _y: number, w: number) => sizes.push(w)
        : () => {},
    set: () => true,
  })
  vine(
    curve(20, (t) => [200 * t, 0]),
    {
      size: 10,
      every: 20,
      flowers: [{ at: 1, sprite: 'rose' }],
      curls: [{ at: 0.5, side: 1, radius: 20, sprite: 'bluet' }],
    },
  )(g, grown, fall)
  return sizes
}

describe('vine', () => {
  it('opens more leaves as it grows, and the flower at the tip last', () => {
    expect(drawn(0)).toHaveLength(0)
    expect(drawn(0.4).length).toBeGreaterThan(0)
    expect(drawn(1).length).toBeGreaterThan(drawn(0.4).length)
    expect(drawn(0.8)).not.toContain(14.5)
    expect(drawn(1)).toContain(14.5)
  })

  it('loses only the leaves past the new end when it shrinks', () => {
    const fall = { from: 1, to: 0.4 }
    expect(drawn(1, { ...fall, progress: 0 })).toHaveLength(drawn(1).length)
    expect(drawn(0.4, { ...fall, progress: 1 }).filter((size) => size > 0.01)).toEqual(drawn(0.4))
  })
})
