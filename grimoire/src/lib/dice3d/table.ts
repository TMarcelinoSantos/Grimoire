import {
  AmbientLight,
  BoxGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  ACESFilmicToneMapping,
  TextureLoader,
  Vector3,
  WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import board from '@/assets/carved/board.webp'
import cloth from '@/assets/carved/lapis.webp'
import { dieModel } from './model'
import { loadPhysics, STEP, STRIDE, throwDice, type Tray } from './physics'
import { dieShape, type DieKind } from './shape'

const WALL = 0.7
const HEIGHT = 1.5
/** The floor always has this area; its shape follows the screen. */
const AREA = 150
const sizeFor = (count: number) => Math.max(0.78, 1.4 - count * 0.04)

/** A wooden tray with 3D dice, drawn on a canvas that fills its parent. Fails without WebGL. */
export async function createDiceTable(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: true })
  renderer.shadowMap.enabled = true
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  const [physics] = await Promise.all([
    loadPhysics(),
    document.fonts.load('700 100px Grenze', '0123456789'),
  ])

  const scene = new Scene()
  const room = new PMREMGenerator(renderer)
  scene.environment = room.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.42
  room.dispose()
  const candle = new DirectionalLight('#ffd9a0', 3.4)
  candle.position.set(-7, 16, -6)
  candle.castShadow = true
  candle.shadow.mapSize.set(2048, 2048)
  candle.shadow.radius = 5
  candle.shadow.normalBias = 0.03
  Object.assign(candle.shadow.camera, {
    left: -13,
    right: 13,
    top: 13,
    bottom: -13,
    near: 1,
    far: 40,
  })
  scene.add(candle, new AmbientLight('#8fa8e0', 0.25))
  const camera = new PerspectiveCamera(26, 1, 1, 200)

  const render = () => renderer.render(scene, camera)
  const texture = (url: string) => {
    const t = new TextureLoader().load(url, render)
    t.colorSpace = SRGBColorSpace
    t.wrapS = t.wrapT = RepeatWrapping
    t.anisotropy = 8
    return t
  }
  const feltMap = texture(cloth)
  const felt = new MeshStandardMaterial({
    map: feltMap,
    color: '#b9c6ea',
    roughness: 0.95,
    envMapIntensity: 0.4,
  })
  const wood = new MeshStandardMaterial({ map: texture(board), color: '#80502a', roughness: 0.6 })
  const trim = new MeshStandardMaterial({ color: '#d79d35', metalness: 1, roughness: 0.32 })

  // ---------- the tray ----------
  const tray: Tray = { w: 1, d: 1 }
  const walls = new Group()
  const floor = new Mesh(new PlaneGeometry(1, 1), felt)
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  // The table under the tray
  const under = new Mesh(
    new PlaneGeometry(80, 80),
    new MeshStandardMaterial({ color: '#1d0f07', roughness: 0.9 }),
  )
  under.rotation.x = -Math.PI / 2
  under.position.y = -0.05
  under.receiveShadow = true
  scene.add(under, floor, walls)

  function fit() {
    const { clientWidth: width, clientHeight: height } = canvas.parentElement!
    if (!width || !height) return
    const aspect = Math.min(2.4, Math.max(0.6, width / height))
    const before = { ...tray }
    tray.w = Math.sqrt(AREA * aspect) / 2
    tray.d = Math.sqrt(AREA / aspect) / 2
    for (const die of dice.children) {
      die.position.x *= tray.w / before.w
      die.position.z *= tray.d / before.d
    }

    floor.scale.set(tray.w * 2, tray.d * 2, 1)
    feltMap.repeat.set(tray.w / 5, tray.d / 5)
    walls.children.forEach((wall) => (wall as Mesh).geometry.dispose())
    walls.clear()
    const add = (
      material: MeshStandardMaterial,
      size: [number, number, number],
      at: [number, number, number],
    ) => {
      const mesh = new Mesh(new BoxGeometry(...size), material)
      mesh.position.set(...at)
      mesh.castShadow = mesh.receiveShadow = true
      walls.add(mesh)
    }
    for (const side of [-1, 1]) {
      const [x, z] = [side * (tray.w + WALL / 2), side * (tray.d + WALL / 2)]
      add(wood, [WALL, HEIGHT, (tray.d + WALL) * 2], [x, HEIGHT / 2, 0])
      add(wood, [tray.w * 2, HEIGHT, WALL], [0, HEIGHT / 2, z])
      add(trim, [0.16, 0.12, tray.d * 2 + 0.16], [side * (tray.w + 0.08), HEIGHT, 0])
      add(trim, [tray.w * 2 + 0.16, 0.12, 0.16], [0, HEIGHT, side * (tray.d + 0.08)])
    }

    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    // Step back until the whole rim is in view.
    const rim = [-1, 1].flatMap((x) =>
      [-1, 1].map((z) => new Vector3(x * (tray.w + WALL), HEIGHT, z * (tray.d + WALL))),
    )
    for (let distance = 15; distance < 90; distance += 0.25) {
      camera.position.set(0, distance * 0.97, distance * 0.24)
      camera.lookAt(0, 0, 0.1)
      camera.updateMatrixWorld()
      const inside = rim.every((corner) => {
        const { x, y } = corner.clone().project(camera)
        return Math.abs(x) <= 1 && Math.abs(y) <= 1
      })
      if (inside) break
    }
    render()
  }

  // ---------- the dice ----------
  const dice = new Group()
  scene.add(dice)
  const models = new Map<DieKind, ReturnType<typeof dieModel>>()
  function setDice(kinds: DieKind[]) {
    dice.clear()
    for (const kind of kinds) {
      if (!models.has(kind)) models.set(kind, dieModel(kind))
      const { geometry, materials } = models.get(kind)!
      const die = new Mesh(geometry, materials)
      die.castShadow = die.receiveShadow = true
      die.scale.setScalar(sizeFor(kinds.length))
      dice.add(die)
    }
  }

  let frame = 0
  /** Lays the dice out in rows, ready to be thrown. */
  function place(kinds: DieKind[]) {
    cancelAnimationFrame(frame)
    setDice(kinds)
    const gap = 2.8 * sizeFor(kinds.length)
    const columns = Math.min(kinds.length, Math.floor((tray.w * 2) / gap))
    const rows = Math.ceil(kinds.length / columns)
    dice.children.forEach((die, i) => {
      const { sides } = dieShape(kinds[i]!)
      const row = Math.floor(i / columns)
      const inRow = Math.min(columns, kinds.length - row * columns)
      // Highest number up; a d4 has no side on top, so it stands on the one that shows a 4.
      const best = sides.reduce((a, b) => (b.value > a.value ? b : a))
      const up = new Vector3(0, kinds[i] === 4 ? -1 : 1, 0)
      die.quaternion.setFromUnitVectors(best.normal, up)
      const top = new Vector3()
        .copy(best.corners[0]!)
        .sub(best.centre)
        .applyQuaternion(die.quaternion)
      die.quaternion.premultiply(
        new Quaternion().setFromAxisAngle(
          new Vector3(0, 1, 0),
          Math.atan2(top.x, top.z) * -1 + Math.PI,
        ),
      )
      const height = -Math.min(
        ...sides.map((s) => s.normal.clone().applyQuaternion(die.quaternion).y * s.centre.length()),
      )
      die.position.set(
        ((i % columns) - (inRow - 1) / 2) * gap,
        height * sizeFor(kinds.length),
        (row - (rows - 1) / 2) * gap,
      )
    })
    render()
  }

  /** Throws the dice and gives their numbers once they have stopped moving. */
  function roll(kinds: DieKind[]) {
    cancelAnimationFrame(frame)
    setDice(kinds)
    const from = { ...tray }
    const { frames, steps, values } = throwDice(
      physics,
      kinds.map(dieShape),
      from,
      sizeFor(kinds.length),
    )
    const next = new Quaternion()
    return new Promise<number[]>((resolve) => {
      let start = 0
      const draw = (now: number) => {
        start ||= now
        const at = Math.min(steps, (now - start) / 1000 / STEP)
        const step = Math.min(steps - 1, Math.floor(at))
        dice.children.forEach((die, i) => {
          const a = (step * kinds.length + i) * STRIDE
          const b = a + kinds.length * STRIDE
          const f = frames
          die.position
            .set(f[a]!, f[a + 1]!, f[a + 2]!)
            .lerp(new Vector3(f[b]!, f[b + 1]!, f[b + 2]!), at - step)
          die.position.x *= tray.w / from.w
          die.position.z *= tray.d / from.d
          die.quaternion.set(f[a + 3]!, f[a + 4]!, f[a + 5]!, f[a + 6]!)
          die.quaternion.slerp(next.set(f[b + 3]!, f[b + 4]!, f[b + 5]!, f[b + 6]!), at - step)
        })
        render()
        if (at < steps) frame = requestAnimationFrame(draw)
        else resolve(values)
      }
      frame = requestAnimationFrame(draw)
    })
  }

  fit()
  const resize = new ResizeObserver(fit)
  resize.observe(canvas.parentElement!)
  function dispose() {
    cancelAnimationFrame(frame)
    resize.disconnect()
    renderer.dispose()
    // Browsers keep only a few of these alive, so give it back when the page closes.
    renderer.forceContextLoss()
  }
  return { place, roll, dispose }
}
