import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  DirectionalLight,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  RepeatWrapping,
  Scene,
  ShadowMaterial,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material as SurfaceMaterial,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { WallName } from '../room/RoomScene.tsx'
import type { Material, ShelfConfig } from '../../shelf/config.ts'
import { buildParts, type Part } from '../../shelf/parts.ts'
import { buildCompartments, createRandom, TONES, type Belonging } from '../shared/belongings.ts'
import { prefersReducedMotion, stepSpring } from '../shared/useSpring.ts'
import { TEXTURE_LENGTH_MM, TEXTURE_WIDTH_MM, woodCanvas } from '../shared/woodTexture.ts'

export type RoomLook = { wallName: WallName; isEvening: boolean }
export type StudioState = {
  config: ShelfConfig
  isExploded: boolean
  hasBelongings: boolean
  lineColor: string
  room?: RoomLook
}
export type Sizes = { width: number; height: number; depth: number; explode: number }
export type Decoration = {
  arrange: (sizes: Sizes, camera: PerspectiveCamera) => void
  setLook: (look: RoomLook, hasBelongings: boolean) => void
  destroy: () => void
}
type Decorate = (scene: Scene, sun: DirectionalLight, request: () => void) => Decoration
export type LabelName = 'widthCm' | 'heightCm' | 'depthCm'
type MoveLabel = (name: LabelName, left: number, top: number, centimetersPerPixel: number) => void
type Spring = { value: number; velocity: number }

const MILLIMETERS = 0.001
const FIELD_OF_VIEW = 28
const ROOM_HALF_HEIGHT = 1.3
const ROOM_HALF_WIDTH = 1.5
const ENVIRONMENT_INTENSITY = 0.62
const UP = new Vector3(0, 1, 0)

function buildBoardGeometry(width: number, height: number, depth: number, offset: number) {
  const geometry = new BoxGeometry(width, height, depth)
  const { position, normal, uv } = geometry.attributes
  const isUpright = height > width
  for (let index = 0; index < position.count; index += 1) {
    const x = position.getX(index)
    const y = position.getY(index)
    const z = position.getZ(index)
    const along = isUpright ? y : x
    const across = Math.abs(normal.getZ(index)) > 0.5 ? (isUpright ? x : y) : z
    uv.setXY(index, along / TEXTURE_LENGTH_MM + offset, across / TEXTURE_WIDTH_MM + offset * 1.7)
  }
  return geometry
}

function plywoodEdge() {
  const canvas = document.createElement('canvas')
  canvas.width = 8
  canvas.height = 64
  const context = canvas.getContext('2d')!
  for (let layer = 0; layer < 9; layer += 1) {
    context.fillStyle = layer % 2 ? '#a97b45' : '#f0dcb4'
    context.fillRect(0, (layer * 64) / 9, 8, 8)
  }
  return canvas
}

function buildBelonging({ kind, width, height, tone }: Belonging, depth: number) {
  const group = new Group()
  const reach = Math.min(depth - 60, 190)
  const surface = (color: string, roughness = 0.65) => new MeshStandardMaterial({ color, roughness })
  const add = (geometry: BufferGeometry, material: SurfaceMaterial, x: number, y: number, z = 0) => {
    const mesh = new Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
  const color = TONES[tone]
  const lathe = (points: [number, number][], material: SurfaceMaterial) =>
    add(
      new LatheGeometry(
        points.map(([x, y]) => new Vector2(x, y)),
        36,
      ),
      material,
      width / 2,
      0,
    )

  if (kind === 'book') {
    add(new BoxGeometry(width, height, reach), surface(color), width / 2, height / 2)
    add(new BoxGeometry(width - 6, height + 0.5, reach - 12), surface('#f6efdf', 0.95), width / 2, height / 2 - 3, -6)
    add(new BoxGeometry(width + 0.6, 8, reach + 0.6), surface('#f3e6cf'), width / 2, height * 0.82)
  }
  if (kind === 'stack')
    [
      [230, 36],
      [205, 28],
      [215, 32],
    ].reduce((y, [length, thickness], index) => {
      const book = add(
        new BoxGeometry(length, thickness, reach),
        surface(TONES[(tone + index * 3) % TONES.length]),
        115,
        y + thickness / 2,
      )
      book.rotation.y = (index - 1) * 0.09
      return y + thickness
    }, 0)
  if (kind === 'vase' || kind === 'plant') {
    if (kind === 'vase')
      lathe(
        [
          [0, 0],
          [30, 0],
          [50, 35],
          [52, 70],
          [34, 118],
          [17, 135],
          [20, 152],
          [14, 150],
          [12, 130],
        ],
        surface(color, 0.25),
      )
    else
      lathe(
        [
          [0, 0],
          [48, 0],
          [62, 98],
          [68, 98],
          [68, 112],
          [56, 112],
          [54, 90],
          [0, 90],
        ],
        surface(color, 0.7),
      )
    const random = createRandom(tone + 11)
    const count = kind === 'vase' ? 6 : 13
    for (let index = 0; index < count; index += 1) {
      const angle = (index / count) * Math.PI * 2 * 1.6
      const spread = kind === 'vase' ? 28 : 30 + random() * 34
      const top = kind === 'vase' ? 225 + random() * 65 : 160 + random() * 70
      const target = new Vector3(Math.cos(angle) * spread, top, Math.sin(angle) * spread)
      const base = new Vector3(0, kind === 'vase' ? 130 : 90, 0)
      const direction = target.clone().sub(base)
      const stem = add(
        new CylinderGeometry(1.6, 1.6, direction.length(), 6),
        surface(kind === 'vase' ? '#7a5a3a' : '#2c6d47'),
        width / 2,
        0,
      )
      stem.position.copy(base).add(target).multiplyScalar(0.5)
      stem.position.x += width / 2
      stem.quaternion.setFromUnitVectors(UP, direction.clone().normalize())
      const leaf = add(
        new SphereGeometry(kind === 'vase' ? 9 : 34, 18, 12),
        surface(kind === 'vase' ? '#fbeee2' : index % 2 ? '#3f8f5b' : '#2b6b45', 0.55),
        width / 2 + target.x,
        target.y,
        target.z,
      )
      if (kind === 'plant') {
        leaf.scale.set(0.72, 1.45, 0.16)
        leaf.quaternion.setFromUnitVectors(UP, direction.normalize())
        leaf.rotateY(angle)
      }
    }
  }
  if (kind === 'basket') {
    const basketDepth = Math.min(reach + 50, depth - 40)
    for (let row = 0; row < 7; row += 1)
      add(
        new BoxGeometry(width - 26 + row * 4, 25, basketDepth - 16 + row * 3),
        surface(row % 2 ? '#c4924f' : '#d9ac6c', 0.95),
        width / 2,
        14 + row * 26,
      )
    const handle = add(new TorusGeometry(30, 6, 10, 24, Math.PI), surface('#70471f'), width / 2, 150, basketDepth / 2)
    handle.rotation.z = Math.PI
  }
  if (kind === 'bowl') {
    lathe(
      [
        [0, 0],
        [42, 0],
        [42, 8],
        [90, 42],
        [104, 82],
        [97, 82],
        [82, 46],
        [0, 14],
      ],
      surface(color, 0.3),
    )
    ;[
      [-38, '#e9a13b', 20],
      [6, '#d8583c', -14],
      [42, '#a9b84c', 18],
    ].forEach(([x, fruit, z]) =>
      add(new SphereGeometry(30, 24, 16), surface(String(fruit), 0.4), width / 2 + Number(x), 66, Number(z)),
    )
  }
  if (kind === 'frame') {
    const frame = new Group()
    const layer = (frameWidth: number, frameHeight: number, z: number, layerColor: string) => {
      const mesh = new Mesh(new BoxGeometry(frameWidth, frameHeight, 8), surface(layerColor))
      mesh.position.set(0, height / 2, z)
      mesh.castShadow = true
      frame.add(mesh)
    }
    layer(width, height, 0, '#33271d')
    layer(width - 24, height - 24, 2, '#f7f1e4')
    layer(width - 62, height - 62, 4, color)
    const sun = new Mesh(new CylinderGeometry(22, 22, 8, 28), surface(TONES[(tone + 1) % TONES.length]))
    sun.rotation.x = Math.PI / 2
    sun.position.set(14, height * 0.6, 6)
    frame.add(sun)
    frame.position.set(width / 2, 0, 0)
    frame.rotation.x = -0.12
    group.add(frame)
  }
  if (kind === 'clock') {
    const body = add(new CylinderGeometry(62, 62, 44, 40), surface(color, 0.35), width / 2, 76)
    body.rotation.x = Math.PI / 2
    const face = add(new CylinderGeometry(49, 49, 4, 40), surface('#fffaf0'), width / 2, 76, 22)
    face.rotation.x = Math.PI / 2
    add(new BoxGeometry(5, 34, 3), surface('#33271d'), width / 2, 90, 26)
    add(new BoxGeometry(25, 5, 3), surface('#33271d'), width / 2 + 11, 76, 26)
    for (const side of [-1, 1]) {
      const leg = add(new CylinderGeometry(5, 5, 34, 10), surface('#33271d'), width / 2 + side * 36, 14)
      leg.rotation.z = side * 0.5
    }
  }
  return group
}

function dispose(group: Group) {
  group.traverse((object) => {
    if (!(object instanceof Mesh)) return
    object.geometry.dispose()
    if (object.userData.ownsMaterial) object.material.dispose()
  })
  group.clear()
}

export function createStudio(
  canvas: HTMLCanvasElement,
  stage: HTMLElement,
  initial: StudioState,
  moveLabel: MoveLabel,
  decorate?: Decorate,
) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
  renderer.toneMapping = NeutralToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap

  const scene = new Scene()
  const generator = new PMREMGenerator(renderer)
  scene.environment = generator.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = initial.room?.isEvening ? 0.27 : ENVIRONMENT_INTENSITY
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 40)
  camera.position.set(2.9, 2.1, 6)
  const sun = new DirectionalLight('#fff1dc', 2.7)
  sun.position.set(-2.6, 4.6, 4.4)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 5
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.012
  Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 0.5, far: 14 })
  scene.add(sun, sun.target)
  const floor = new Mesh(new PlaneGeometry(30, 30), new ShadowMaterial({ opacity: 0.3 }))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  if (!decorate) scene.add(floor)
  const model = new Group()
  model.scale.setScalar(MILLIMETERS)
  const boards = new Group()
  const things = new Group()
  const lineMaterial = new LineBasicMaterial({ color: initial.lineColor })
  const lines = new LineSegments(new BufferGeometry(), lineMaterial)
  model.add(boards, things, lines)
  scene.add(model)

  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.enableZoom = false
  controls.enableDamping = true
  controls.rotateSpeed = 0.45
  controls.minAzimuthAngle = decorate ? -0.72 : -1.15
  controls.maxAzimuthAngle = decorate ? 0.72 : 1.15
  controls.minPolarAngle = decorate ? 1.12 : 0.75
  controls.maxPolarAngle = Math.PI / 2 - 0.02
  if (decorate) camera.position.set(1.8, 0.55, 6)

  const materials = new Map<Material, SurfaceMaterial[]>()
  const boardMaterials = (material: Material) => {
    const known = materials.get(material)
    if (known) return known
    const texture = (source: HTMLCanvasElement) => {
      const map = new CanvasTexture(source)
      map.colorSpace = SRGBColorSpace
      map.wrapS = RepeatWrapping
      map.wrapT = RepeatWrapping
      map.anisotropy = 8
      return map
    }
    const roughness = material === 'white-board' ? 0.42 : 0.68
    const face = new MeshStandardMaterial({ map: texture(woodCanvas(material)), roughness })
    const edge =
      material === 'birch-plywood' ? new MeshStandardMaterial({ map: texture(plywoodEdge()), roughness }) : face
    const created = [face, edge]
    materials.set(material, created)
    return created
  }

  let state = initial
  let frame = 0
  let previousTime = performance.now()
  let framing = { width: 1, height: 1 }
  let full = { width: 1, height: 1 }
  let areLabelsVisible = false
  let thingsKey = ''
  const goals = () => [
    state.config.widthCm * 10,
    state.config.heightCm * 10,
    state.config.depthCm * 10,
    state.isExploded ? 1 : 0,
  ]
  let springs: Spring[] = goals().map((value, index) => ({ value: index === 3 ? 1 : value, velocity: 0 }))
  if (prefersReducedMotion()) springs[3].value = goals()[3]

  const place = (part: Part, height: number, explode: number) => {
    const { widthCm, columns, shelves } = state.config
    const width = widthCm * 10
    const center = new Vector3(part.x + part.width / 2 - width / 2, height - part.y - part.height / 2, 0)
    const sidewaysSpread = 1 + explode * (0.22 + columns * 0.05)
    const upwardsSpread = 1 + explode * (0.12 + shelves * 0.02)
    center.x *= sidewaysSpread
    center.y *= upwardsSpread
    if (part.kind === 'back') center.z = -part.depth / 2 - state.config.depthCm * 5 - explode * 480
    if (part.kind === 'divider') center.z = explode * 260
    if (part.kind === 'shelf') center.z = explode * (part.y % 2 > 1 ? 60 : 0)
    return center
  }

  const rebuild = () => {
    const [width, height, depth, explode] = springs.map(({ value }) => value)
    const shown = { ...state.config, widthCm: width / 10, heightCm: height / 10, depthCm: depth / 10 }
    const real = state.config
    state = { ...state, config: shown }
    dispose(boards)
    const [face, edge] = boardMaterials(real.material)
    buildParts(shown).forEach((part, index) => {
      const isBack = part.kind === 'back'
      const boardDepth = isBack ? 4 : part.depth
      const geometry = buildBoardGeometry(part.width, part.height, boardDepth, (index * 0.37) % 1)
      if (edge !== face && !isBack) {
        const isUpright = part.height > part.width
        const { uv, position } = geometry.attributes
        for (let vertex = 16; vertex < 24; vertex += 1)
          uv.setXY(
            vertex,
            0,
            isUpright ? position.getX(vertex) / part.width + 0.5 : position.getY(vertex) / part.height + 0.5,
          )
      }
      const mesh = new Mesh(geometry, isBack ? face : [face, face, face, face, edge, edge])
      mesh.position.copy(place(part, height, explode))
      mesh.castShadow = true
      mesh.receiveShadow = true
      boards.add(mesh)
    })

    const hasThings = state.hasBelongings && explode < 0.35
    const compartments = buildCompartments(shown)
    const nextKey = hasThings
      ? `${depth.toFixed()}|${compartments.map(({ id, belongings }) => id + belongings.map(({ id: name, x, height: tall }) => `${name}${x.toFixed()}${tall.toFixed()}`).join()).join()}`
      : ''
    if (nextKey !== thingsKey) {
      thingsKey = nextKey
      dispose(things)
      if (hasThings)
        compartments.forEach((compartment) =>
          compartment.belongings.forEach((belonging) => {
            const thing = buildBelonging(belonging, depth)
            thing.traverse((object) => (object.userData.ownsMaterial = true))
            thing.userData.compartment = compartment.id
            thing.userData.x = belonging.x
            thing.rotation.z = (belonging.lean * Math.PI) / 180
            things.add(thing)
          }),
        )
    }
    things.children.forEach((thing) => {
      const compartment = compartments.find(({ id }) => id === thing.userData.compartment)
      if (!compartment) return
      thing.position.set(
        compartment.x + thing.userData.x - width / 2,
        height - compartment.y - compartment.height,
        depth / 2 - Math.min(depth / 2, 130),
      )
      thing.scale.setScalar(Math.max(0.001, 1 - explode * 2.8))
    })
    state = { ...state, config: real }

    const left = -width / 2
    const right = width / 2
    const front = depth / 2 + 110
    const points = [
      [left, 4, front, right, 4, front],
      [left, 4, front - 35, left, 4, front + 35],
      [right, 4, front - 35, right, 4, front + 35],
      [right + 110, 0, -depth / 2, right + 110, height, -depth / 2],
      [right + 75, height, -depth / 2, right + 145, height, -depth / 2],
      [right + 110, 4, -depth / 2, right + 110, 4, depth / 2],
      [right + 75, 4, depth / 2, right + 145, 4, depth / 2],
    ].flat()
    lines.geometry.dispose()
    lines.geometry = new BufferGeometry()
    lines.geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
    lines.visible = !decorate && explode < 0.05
    areLabelsVisible = explode < 0.05
    model.position.z = decorate ? (depth / 2 + 8 + explode * 640) * MILLIMETERS : 0
    model.updateMatrixWorld()
    lines.userData.anchors = decorate
      ? { widthCm: [right, height / 2, depth / 2], heightCm: [0, height, depth / 2] }
      : {
          widthCm: [0, 4, front + 130],
          heightCm: [right + 240, height * 0.55, -depth / 2],
          depthCm: [right + 260, 4, 0],
        }
    if (!decorate) sun.target.position.set(0, (height * MILLIMETERS) / 2, 0)
  }

  const frameCamera = () => {
    const [width, height, depth, explode] = springs.map(({ value }) => value * MILLIMETERS)
    if (decorate) {
      const amount = explode * 1000
      const direction = camera.position.clone().sub(controls.target).normalize()
      const halfHeight = Math.max(ROOM_HALF_HEIGHT, ROOM_HALF_WIDTH / (framing.width / framing.height))
      const distance = (halfHeight * (1 + amount * 0.17)) / Math.tan((FIELD_OF_VIEW * Math.PI) / 360) + depth
      controls.target.set(0, ROOM_HALF_HEIGHT - 0.13 + amount * 0.12, depth / 2 + amount * 0.5)
      camera.position.copy(controls.target).addScaledVector(direction, distance)
      return
    }
    const spread = 1 + explode * 1000 * 0.38
    const radius = (Math.hypot(width, height, depth) / 2) * spread + 0.16
    const aspect = framing.width / framing.height
    const halfAngle = (FIELD_OF_VIEW * Math.PI) / 360
    const fit = Math.min(1, aspect * 0.95)
    const distance = radius / Math.sin(Math.atan(Math.tan(halfAngle) * fit)) / 1.1
    const target = new Vector3(0, (height / 2) * (1 + explode * 1000 * 0.15), 0)
    const direction = camera.position.clone().sub(controls.target).normalize()
    controls.target.copy(target)
    camera.position.copy(target).addScaledVector(direction, distance)
  }

  const moveLabels = () => {
    const anchors: Record<LabelName, [number, number, number]> = lines.userData.anchors
    const toScreen = (anchor: [number, number, number]) => {
      const position = model.localToWorld(new Vector3(...anchor)).project(camera)
      return [((position.x + 1) / 2) * full.width, ((1 - position.y) / 2) * full.height]
    }
    for (const [name, anchor] of Object.entries(anchors) as [LabelName, [number, number, number]][]) {
      const [left, top] = toScreen(anchor)
      const [originX, originY] = toScreen(name === 'widthCm' ? [0, anchor[1], anchor[2]] : [0, 0, anchor[2]])
      const centimeters = (name === 'widthCm' ? anchor[0] : anchor[1]) / 10
      const pixels = Math.hypot(left - originX, top - originY)
      const centimetersPerPixel = (centimeters / Math.max(1, pixels)) * (name === 'widthCm' ? 2 : 1)
      moveLabel(name, areLabelsVisible ? left : -9999, top, centimetersPerPixel)
    }
  }

  const draw = (time: number) => {
    frame = 0
    let remaining = Math.min(0.1, (time - previousTime) / 1000)
    previousTime = time
    const targets = goals()
    if (prefersReducedMotion()) springs = targets.map((value) => ({ value, velocity: 0 }))
    while (remaining > 0) {
      const seconds = Math.min(1 / 60, remaining)
      springs = springs.map((spring, index) =>
        stepSpring(spring.value, spring.velocity, targets[index], index === 3 ? seconds * 0.6 : seconds),
      )
      remaining -= seconds
    }
    const isSettled = springs.every(
      ({ value, velocity }, index) => Math.abs(value - targets[index]) < 0.002 && Math.abs(velocity) < 0.02,
    )
    if (isSettled) springs = targets.map((value) => ({ value, velocity: 0 }))
    rebuild()
    frameCamera()
    const isTurning = controls.update()
    const [width, height, depth, explode] = springs.map(({ value }) => value * MILLIMETERS)
    decoration?.arrange({ width, height, depth, explode: explode * 1000 }, camera)
    renderer.render(scene, camera)
    moveLabels()
    if (!isSettled || isTurning) request()
  }

  const request = () => {
    if (frame) return
    if (performance.now() - previousTime > 100) previousTime = performance.now() - 16
    frame = requestAnimationFrame(draw)
  }

  const decoration = decorate?.(scene, sun, request)
  if (initial.room) decoration?.setLook(initial.room, initial.hasBelongings)

  const resize = () => {
    const { offsetLeft, offsetTop, clientWidth, clientHeight } = stage
    framing = { width: clientWidth, height: clientHeight }
    full = { width: canvas.clientWidth, height: canvas.clientHeight }
    renderer.setSize(full.width, full.height, false)
    camera.aspect = framing.width / framing.height
    camera.setViewOffset(framing.width, framing.height, -offsetLeft, -offsetTop, full.width, full.height)
    camera.updateProjectionMatrix()
    request()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(stage)
  observer.observe(canvas)
  controls.addEventListener('change', request)
  resize()

  return {
    update(next: StudioState) {
      state = next
      if (next.room) decoration?.setLook(next.room, next.hasBelongings)
      scene.environmentIntensity = next.room?.isEvening ? 0.27 : ENVIRONMENT_INTENSITY
      lineMaterial.color.set(next.lineColor)
      request()
    },
    destroy() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      controls.dispose()
      dispose(boards)
      dispose(things)
      decoration?.destroy()
      materials.forEach((surfaces) => surfaces.forEach((surface) => surface.dispose()))
      generator.dispose()
      renderer.dispose()
    },
  }
}
