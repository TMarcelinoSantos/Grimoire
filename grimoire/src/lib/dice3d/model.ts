import {
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SRGBColorSpace,
  Vector3,
} from 'three'
import { dieShape, type DieKind, type DieShape, type Side } from './shape'

const CELL = 256
/** How much of each side the gold edges take. */
const BEVEL = 0.1

const gold = new MeshStandardMaterial({ color: '#e0a83c', metalness: 1, roughness: 0.27 })
const reach = (side: Side) => side.corners[0]!.distanceTo(side.centre)
const grid = (shape: DieShape) => {
  const columns = Math.ceil(Math.sqrt(shape.sides.length))
  return { columns, rows: Math.ceil(shape.sides.length / columns) }
}

/** Flat enamel sides (group 0) joined by gold edges that are shaded round (group 1). */
function dieGeometry(shape: DieShape) {
  const { columns, rows } = grid(shape)
  const position: number[] = []
  const normal: number[] = []
  const uv: number[] = []
  const inset = (side: Side, corner: Vector3) => corner.clone().lerp(side.centre, BEVEL)
  const triangle = (...points: [at: Vector3, normal: Vector3, u?: number, v?: number][]) => {
    // Keep the corners anticlockwise as seen from outside, or the side would be invisible.
    const [a, b, c] = points as [(typeof points)[0], (typeof points)[0], (typeof points)[0]]
    const facing = b[0].clone().sub(a[0]).cross(c[0].clone().sub(a[0]))
    for (const [at, n, u = 0, v = 0] of facing.dot(a[0]) < 0 ? [a, c, b] : [a, b, c]) {
      position.push(...at.toArray())
      normal.push(...n.toArray())
      uv.push(u, v)
    }
  }

  shape.sides.forEach((side, i) => {
    const up = side.corners[0]!.clone().sub(side.centre).normalize()
    const right = up.clone().cross(side.normal)
    const point = (corner: Vector3): [Vector3, Vector3, number, number] => {
      const at = inset(side, corner)
      const from = at
        .clone()
        .sub(side.centre)
        .divideScalar(reach(side) * 2)
      return [
        at,
        side.normal,
        ((i % columns) + 0.5 + from.dot(right)) / columns,
        1 - (Math.floor(i / columns) + 0.5 - from.dot(up)) / rows,
      ]
    }
    for (let k = 1; k < side.corners.length - 1; k++)
      triangle(point(side.corners[0]!), point(side.corners[k]!), point(side.corners[k + 1]!))
  })
  const enamel = position.length / 3

  for (const a of shape.sides)
    for (const b of shape.sides) {
      const [p, q] = a.corners.filter((c) => b.corners.includes(c))
      if (a === b || !p || !q || shape.sides.indexOf(a) > shape.sides.indexOf(b)) continue
      const [ap, aq, bp, bq] = [inset(a, p), inset(a, q), inset(b, p), inset(b, q)]
      triangle([ap, a.normal], [aq, a.normal], [bq, b.normal])
      triangle([ap, a.normal], [bq, b.normal], [bp, b.normal])
    }
  for (const corner of shape.corners) {
    const out = corner.clone().normalize()
    const around = shape.sides.filter((s) => s.corners.includes(corner))
    const x = inset(around[0]!, corner).sub(corner).cross(out).normalize()
    const y = out.clone().cross(x)
    const angle = (s: Side) => {
      const v = inset(s, corner).sub(corner)
      return Math.atan2(v.dot(y), v.dot(x))
    }
    around.sort((s, t) => angle(s) - angle(t))
    for (let k = 1; k < around.length - 1; k++) {
      const three = [around[0]!, around[k]!, around[k + 1]!].map((s): [Vector3, Vector3] => [
        inset(s, corner),
        s.normal,
      ])
      triangle(...three)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normal, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.addGroup(0, enamel, 0)
  geometry.addGroup(enamel, position.length / 3 - enamel, 1)
  return geometry
}

/** One picture with every side of the die, painted with its number. */
function dieTexture(shape: DieShape, enamel: string) {
  const { columns, rows } = grid(shape)
  const canvas = document.createElement('canvas')
  canvas.width = columns * CELL
  canvas.height = rows * CELL
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = enamel
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'

  const write = (text: string, x: number, y: number, size: number, turn = 0) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(turn)
    ctx.font = `700 ${size}px Grenze, Georgia, serif`
    const box = ctx.measureText(text)
    const middle = (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2
    ctx.lineJoin = 'round'
    ctx.lineWidth = size * 0.1
    ctx.strokeStyle = 'rgb(30 4 2 / 0.75)'
    ctx.strokeText(text, 0, middle)
    ctx.fillStyle = '#fff0bd'
    ctx.fillText(text, 0, middle)
    // A line tells a 6 from a 9.
    if (text === '6' || text === '9')
      ctx.fillRect(-size * 0.2, middle + size * 0.1, size * 0.4, size * 0.07)
    ctx.restore()
  }

  shape.sides.forEach((side, i) => {
    const x = ((i % columns) + 0.5) * CELL
    const y = (Math.floor(i / columns) + 0.5) * CELL
    if (shape.kind === 4) {
      // Each corner has the number that counts when it is on top.
      const up = side.corners[0]!.clone().sub(side.centre).normalize()
      const right = up.clone().cross(side.normal)
      for (const corner of side.corners) {
        const v = corner.clone().sub(side.centre).normalize()
        const [dx, dy] = [v.dot(right), -v.dot(up)]
        const distance = CELL * 0.23
        const text = String(shape.corners.indexOf(corner) + 1)
        write(text, x + dx * distance, y + dy * distance, CELL * 0.25, Math.atan2(dx, -dy))
      }
      return
    }
    const middles = side.corners.map((c, k) =>
      c
        .clone()
        .add(side.corners[(k + 1) % side.corners.length]!)
        .divideScalar(2)
        .distanceTo(side.centre),
    )
    const room = Math.min(...middles) / reach(side)
    const text = shape.kind === 'tens' ? String(side.value).padStart(2, '0') : String(side.value)
    write(text, x, y, CELL * room * (text.length > 1 ? 0.8 : 1))
  })

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** The look of one kind of die. The numbers need the font to be loaded first. */
export function dieModel(kind: DieKind) {
  const shape = dieShape(kind)
  // The pair of a d100 is green, so it can be told from the other ten-sided dice.
  const enamel = kind === 'tens' || kind === 'ones' ? '#0d5038' : '#94130f'
  const material = new MeshPhysicalMaterial({
    map: dieTexture(shape, enamel),
    // Only a soft shine: a mirror-like side would hide its number.
    roughness: 0.42,
    specularIntensity: 0.45,
    clearcoat: 0.12,
    clearcoatRoughness: 0.3,
  })
  return { geometry: dieGeometry(shape), materials: [material, gold] }
}
