import type Rapier from '@dimforge/rapier3d-compat'
import { Quaternion } from 'three'
import { readDie, type DieShape } from './shape'

export type Physics = typeof Rapier
/** Half the width and half the depth of the floor. */
export interface Tray {
  w: number
  d: number
}
export interface Throw {
  steps: number
  /** For each step and each die: position x y z and rotation x y z w. */
  frames: Float32Array
  /** The number on each die once everything has stopped. */
  values: number[]
}

export const STEP = 1 / 120
export const STRIDE = 7
const FRICTION = 0.1
const MAX_STEPS = 6 / STEP

export async function loadPhysics(): Promise<Physics> {
  const { default: rapier } = await import('@dimforge/rapier3d-compat')
  await rapier.init()
  return rapier
}

/** Every orientation is equally likely, which is what makes the dice fair (Shoemake's method). */
function anyRotation(random: () => number) {
  const [u, v, w] = [random(), random() * Math.PI * 2, random() * Math.PI * 2]
  const [a, b] = [Math.sqrt(1 - u), Math.sqrt(u)]
  return { x: a * Math.sin(v), y: a * Math.cos(v), z: b * Math.sin(w), w: b * Math.cos(w) }
}

function attempt(
  rapier: Physics,
  shapes: DieShape[],
  tray: Tray,
  scale: number,
  random: () => number,
) {
  const world = new rapier.World({ x: 0, y: -70, z: 0 })
  world.timestep = STEP
  const between = (min: number, max: number) => min + random() * (max - min)

  const box = (x: number, y: number, z: number, w: number, h: number, d: number) =>
    rapier.ColliderDesc.cuboid(w, h, d).setTranslation(x, y, z).setRestitution(0.35)
  // The cloth grips, but dice slide off each other and off the walls, so few are left leaning.
  world.createCollider(
    box(0, -5, 0, tray.w + 10, 5, tray.d + 10)
      .setFriction(0.6)
      .setFrictionCombineRule(rapier.CoefficientCombineRule.Max),
  )
  // The walls go far higher than they look, so that no die leaves the tray.
  for (const side of [-1, 1]) {
    world.createCollider(box(side * (tray.w + 5), 20, 0, 5, 30, tray.d + 10).setFriction(0))
    world.createCollider(box(0, 20, side * (tray.d + 5), tray.w + 10, 30, 5).setFriction(0))
  }

  // The dice leave one hand together: side by side on the left, in layers when there are many.
  const gap = 2.7 * scale
  const rows = Math.max(1, Math.floor((tray.d * 2) / gap))
  const columns = Math.max(1, Math.floor(tray.w / gap))
  const bodies = shapes.map((shape, i) => {
    const row = i % rows
    const column = Math.floor(i / rows) % columns
    const layer = Math.floor(i / (rows * columns))
    const inRow = Math.min(rows, shapes.length - i + row)
    const body = world.createRigidBody(
      rapier.RigidBodyDesc.dynamic()
        .setTranslation(
          -tray.w + gap * (column + 0.55),
          gap * (1.3 + layer) + between(0, 0.8),
          (row - (inRow - 1) / 2) * gap,
        )
        .setRotation(anyRotation(random))
        .setLinvel(between(12, 30), between(-6, 4), between(-10, 10))
        .setAngvel({ x: between(-22, 22), y: between(-22, 22), z: between(-28, 2) })
        .setAngularDamping(0.35)
        .setCcdEnabled(true),
    )
    const points = new Float32Array(shape.corners.flatMap((c) => c.toArray().map((n) => n * scale)))
    world.createCollider(
      rapier.ColliderDesc.convexHull(points)!.setFriction(FRICTION).setRestitution(0.35),
      body,
    )
    return body
  })

  const frames = new Float32Array((MAX_STEPS + 1) * shapes.length * STRIDE)
  let steps = 0
  let still = 0
  const read = () =>
    bodies.map((body, i) => {
      const { x, y, z, w } = body.rotation()
      return readDie(shapes[i]!, new Quaternion(x, y, z, w))
    })
  const record = () =>
    bodies.forEach((body, i) => {
      const { x, y, z } = body.translation()
      const r = body.rotation()
      frames.set([x, y, z, r.x, r.y, r.z, r.w], (steps * shapes.length + i) * STRIDE)
    })
  record()
  while (steps < MAX_STEPS && still < 12) {
    world.step()
    steps++
    record()
    const moving = bodies.some((body) => {
      const [v, spin] = [body.linvel(), body.angvel()]
      return Math.hypot(v.x, v.y, v.z) + Math.hypot(spin.x, spin.y, spin.z) > 0.15
    })
    still = moving ? 0 : still + 1
    if (still < 12) continue
    // A die left leaning gets a knock towards the middle, so it falls onto a side.
    read().forEach(({ flat }, i) => {
      if (flat) return
      still = 0
      const { x, z } = bodies[i]!.translation()
      bodies[i]!.setLinvel(
        { x: between(-3, 3) - x, y: between(9, 14), z: between(-3, 3) - z },
        true,
      )
      bodies[i]!.setAngvel({ x: between(-12, 12), y: between(-6, 6), z: between(-12, 12) }, true)
    })
  }
  const landed = read()
  world.free()
  return {
    steps,
    frames: frames.slice(0, (steps + 1) * shapes.length * STRIDE),
    values: landed.map((r) => r.value),
    settled: still >= 12,
  }
}

/**
 * Works out a whole throw before it is shown. The dice really collide, and the numbers are read
 * from the sides they land on. The rare throw that takes too long to settle is thrown again.
 */
export function throwDice(
  rapier: Physics,
  shapes: DieShape[],
  tray: Tray,
  scale: number,
  random = Math.random,
): Throw {
  let result = attempt(rapier, shapes, tray, scale, random)
  for (let i = 0; i < 20 && !result.settled; i++)
    result = attempt(rapier, shapes, tray, scale, random)
  return result
}
