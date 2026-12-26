import {
  BoxGeometry,
  CanvasTexture,
  DirectionalLight,
  Group,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  Spherical,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { Material, ShelfConfig } from '../shelf/config.ts'
import { buildCompartments, buildParts } from '../shelf/parts.ts'
import { buildBelongingsGeometry } from './belongingGeometry.ts'
import { arrangeBelongings, type Belonging } from './belongings.ts'
import { buildBoardGeometry, layPlywoodEdge, placeBoard, shelfDistanceFromWall } from './boards.ts'
import { createRoom, type RoomLook, type ShelfSize } from './createRoom.ts'
import { advanceSpring, isSettled, settledAt } from './spring.ts'
import { drawPlywoodEdge, drawWood } from './woodTexture.ts'

export type ShelfSceneState = RoomLook & { config: ShelfConfig; isApart: boolean }
export type HandleName = 'widthCm' | 'heightCm'
export type HandlePlace = { left: number; top: number; centimetersPerPixel: number; isVisible: boolean }
export type PlaceHandle = (name: HandleName, place: HandlePlace) => void
export const MAX_TURN_DEGREES = 40
export type ShelfScene = {
  readTurn: () => number
  turnTo: (degrees: number) => void
  update: (state: ShelfSceneState) => void
  destroy: () => void
}

type BoardMaterials = { face: MeshStandardMaterial; edge: MeshStandardMaterial }

const METERS_PER_MILLIMETER = 0.001
const FIELD_OF_VIEW = 28
const MAX_PIXEL_RATIO = 2
const MAX_ELAPSED_SECONDS = 0.1
const FIRST_FRAME_MS = 16
const SPREAD_SPEED = 0.6
const BELONGINGS_VISIBLE_UNTIL = 0.35
const SHADOW_MAP_SIZE = 2048
const TOUCH_SHADOW_MAP_SIZE = 1024
const DAY_ENVIRONMENT = 0.62
const EVENING_ENVIRONMENT = 0.27
const VIEW_HALF_WIDTH = 1.5
const VIEW_MIN_TOP = 2.47
const VIEW_BELOW_FLOOR = 0.13
const SPACE_FOR_CAT = 0.4
const HANDLES_VISIBLE_UNTIL = 0.05

const hasTouchScreen = () => window.matchMedia('(pointer: coarse)').matches
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const describeBelongings = (belongings: Belonging[], depth: number) =>
  [
    depth,
    ...belongings.map(({ kind, x, width, height }) =>
      [kind, x, width, height].map((value) => (typeof value === 'number' ? Math.round(value) : value)).join(':'),
    ),
  ].join()

function clearGroup(group: Group) {
  for (const child of group.children) if (child instanceof Mesh) child.geometry.dispose()
  group.clear()
}

export function createShelfScene(
  canvas: HTMLCanvasElement,
  frameElement: HTMLElement,
  initialState: ShelfSceneState,
  placeHandle: PlaceHandle,
): ShelfScene {
  const shadowMapSize = hasTouchScreen() ? TOUCH_SHADOW_MAP_SIZE : SHADOW_MAP_SIZE
  const renderer = new WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio))
  renderer.toneMapping = NeutralToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = !hasTouchScreen()

  const scene = new Scene()
  const environmentGenerator = new PMREMGenerator(renderer)
  const environmentScene = new RoomEnvironment()
  const environment = environmentGenerator.fromScene(environmentScene, 0.04)
  environmentScene.dispose()
  scene.environment = environment.texture

  const sun = new DirectionalLight()
  sun.position.set(-3.2, 4.6, 4.8)
  sun.target.position.set(0.2, 1, 0)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(shadowMapSize)
  sun.shadow.radius = 5
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.012
  Object.assign(sun.shadow.camera, {
    left: -4.2,
    right: 4.2,
    top: 3.4,
    bottom: -3.4,
    near: 0.5,
    far: 16,
  })

  const shelf = new Group()
  shelf.scale.setScalar(METERS_PER_MILLIMETER)
  const boards = new Group()
  const belongings = new Group()
  shelf.add(boards, belongings)
  scene.add(sun, sun.target, shelf)

  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 40)
  camera.position.set(1.8, 0.55, 6)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.enableZoom = false
  controls.enableDamping = !prefersReducedMotion()
  controls.rotateSpeed = 0.45
  controls.minAzimuthAngle = -MathUtils.degToRad(MAX_TURN_DEGREES)
  controls.maxAzimuthAngle = MathUtils.degToRad(MAX_TURN_DEGREES)
  controls.minPolarAngle = 1.12
  controls.maxPolarAngle = Math.PI / 2 - 0.02
  canvas.style.touchAction = 'pan-y'

  const boardMaterials = new Map<Material, BoardMaterials>()
  const belongingMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })

  const createTexture = (source: HTMLCanvasElement) => {
    const texture = new CanvasTexture(source)
    texture.colorSpace = SRGBColorSpace
    texture.wrapS = RepeatWrapping
    texture.wrapT = RepeatWrapping
    texture.anisotropy = 8
    return texture
  }

  const materialsFor = (material: Material): BoardMaterials => {
    const existing = boardMaterials.get(material)
    if (existing) return existing
    const roughness = material === 'white-board' ? 0.42 : 0.68
    const face = new MeshStandardMaterial({ map: createTexture(drawWood(material)), roughness })
    const edge =
      material === 'birch-plywood'
        ? new MeshStandardMaterial({ map: createTexture(drawPlywoodEdge()), roughness })
        : face
    const created = { face, edge }
    boardMaterials.set(material, created)
    return created
  }

  let state = initialState
  let frame = 0
  let hasShapeChanged = true
  let previousTime: number | null = null
  const readTargets = () => [state.config.widthCm, state.config.heightCm, state.config.depthCm, state.isApart ? 1 : 0]
  let springs = readTargets().map(settledAt)

  const addMesh = (group: Group, geometry: BufferGeometry, material: Mesh['material']) => {
    const mesh = new Mesh(geometry, material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }

  const drawBoards = (config: ShelfConfig, spread: number) => {
    clearGroup(boards)
    const { face, edge } = materialsFor(config.material)
    buildParts(config).forEach((part, position) => {
      const geometry: BoxGeometry = buildBoardGeometry(part, position)
      const hasLayeredEdge = edge !== face && part.kind !== 'back'
      if (hasLayeredEdge) layPlywoodEdge(geometry, part)
      const mesh = addMesh(boards, geometry, hasLayeredEdge ? [face, face, face, face, edge, edge] : face)
      const { x, y, z } = placeBoard(part, config, spread)
      mesh.position.set(x, y, z)
    })
  }

  const drawBelongings = (config: ShelfConfig, spread: number) => {
    belongings.visible = state.hasBelongings && spread < BELONGINGS_VISIBLE_UNTIL
    if (!belongings.visible) return
    const depth = state.config.depthCm * 10
    const existing = new Map(belongings.children.map((child) => [child.name, child as Mesh]))
    for (const compartment of buildCompartments(config)) {
      const arranged = arrangeBelongings(compartment)
      const description = describeBelongings(arranged, depth)
      let mesh = existing.get(compartment.id)
      if (mesh?.userData.description === description) existing.delete(compartment.id)
      else {
        if (arranged.length === 0) continue
        mesh = addMesh(belongings, buildBelongingsGeometry(arranged, depth), belongingMaterial)
        mesh.name = compartment.id
        mesh.userData.description = description
      }
      mesh.position.set(
        compartment.x - config.widthCm * 5,
        config.heightCm * 10 - compartment.y - compartment.height,
        config.depthCm * 5 - Math.min(config.depthCm * 5, 130),
      )
      mesh.scale.setScalar(1 - spread / BELONGINGS_VISIBLE_UNTIL)
    }
    for (const outdated of existing.values()) {
      outdated.geometry.dispose()
      belongings.remove(outdated)
    }
  }

  const frameRoom = ({ height, depth, spread }: ShelfSize) => {
    const viewHeight = Math.max(VIEW_MIN_TOP, height + SPACE_FOR_CAT) + VIEW_BELOW_FLOOR
    const halfHeight = Math.max(viewHeight / 2, VIEW_HALF_WIDTH / camera.aspect)
    const distance = (halfHeight * (1 + spread * 0.17)) / Math.tan((FIELD_OF_VIEW * Math.PI) / 360) + depth
    const direction = camera.position.clone().sub(controls.target).normalize()
    controls.target.set(0, viewHeight / 2 - VIEW_BELOW_FLOOR + spread * 0.12, depth / 2 + spread * 0.5)
    camera.position.copy(controls.target).addScaledVector(direction, distance)
  }

  const placeHandles = ({ width, height, depth, spread }: ShelfSize) => {
    const toScreen = (x: number, y: number) => {
      const point = new Vector3(x, y, shelf.position.z + depth / 2).project(camera)
      return { left: ((point.x + 1) / 2) * canvas.clientWidth, top: ((1 - point.y) / 2) * canvas.clientHeight }
    }
    const place = (name: HandleName, x: number, y: number, originY: number, centimeters: number) => {
      const { left, top } = toScreen(x, y)
      const origin = toScreen(0, originY)
      const pixels = Math.max(1, Math.hypot(left - origin.left, top - origin.top))
      const isVisible = spread < HANDLES_VISIBLE_UNTIL
      placeHandle(name, { left, top, centimetersPerPixel: centimeters / pixels, isVisible })
    }
    place('widthCm', width / 2, height / 2, height / 2, width * 100)
    place('heightCm', 0, height, 0, height * 100)
  }

  const draw = (time: number) => {
    frame = 0
    const elapsedSeconds = Math.min(MAX_ELAPSED_SECONDS, (time - (previousTime ?? time - FIRST_FRAME_MS)) / 1000)
    previousTime = null
    const targets = readTargets()
    springs = prefersReducedMotion()
      ? targets.map(settledAt)
      : springs.map((spring, position) =>
          advanceSpring(spring, targets[position], elapsedSeconds * (position === 3 ? SPREAD_SPEED : 1)),
        )
    const [widthCm, heightCm, depthCm, spread] = springs.map(({ value }) => value)
    const visibleConfig = { ...state.config, widthCm, heightCm, depthCm }
    if (hasShapeChanged) {
      drawBoards(visibleConfig, spread)
      drawBelongings(visibleConfig, Math.max(0, spread))
      renderer.shadowMap.needsUpdate = true
    }
    const size = { width: widthCm / 100, height: heightCm / 100, depth: depthCm / 100, spread }
    shelf.position.z = shelfDistanceFromWall(depthCm, spread) * METERS_PER_MILLIMETER
    frameRoom(size)
    const isTurning = controls.update()
    room.arrange(size, camera.position)
    renderer.render(scene, camera)
    placeHandles(size)
    hasShapeChanged = springs.some((spring, position) => !isSettled(spring, targets[position]))
    if (isTurning || hasShapeChanged) {
      previousTime = time
      requestDraw()
    }
  }

  const requestDraw = () => {
    if (frame) return
    frame = requestAnimationFrame(draw)
  }

  const requestReshape = () => {
    hasShapeChanged = true
    requestDraw()
  }

  const resize = () => {
    const { clientWidth, clientHeight } = canvas
    if (clientWidth === 0 || clientHeight === 0) return
    renderer.setSize(clientWidth, clientHeight, false)
    const canvasBox = canvas.getBoundingClientRect()
    const frameBox = frameElement.getBoundingClientRect()
    const frameWidth = Math.max(1, frameBox.width)
    const frameHeight = Math.max(1, frameBox.height)
    camera.aspect = frameWidth / frameHeight
    camera.setViewOffset(
      frameWidth,
      frameHeight,
      canvasBox.left - frameBox.left,
      canvasBox.top - frameBox.top,
      clientWidth,
      clientHeight,
    )
    cancelAnimationFrame(frame)
    draw(performance.now())
  }

  const room = createRoom(scene, sun, shadowMapSize, requestReshape)
  const showLook = (look: RoomLook) => {
    room.setLook(look)
    scene.environmentIntensity = look.isEvening ? EVENING_ENVIRONMENT : DAY_ENVIRONMENT
  }
  showLook(initialState)

  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(canvas)
  resizeObserver.observe(frameElement)
  controls.addEventListener('change', requestDraw)
  canvas.addEventListener('webglcontextrestored', requestReshape)

  return {
    update(nextState) {
      if (
        nextState.wallColor !== state.wallColor ||
        nextState.isEvening !== state.isEvening ||
        nextState.hasBelongings !== state.hasBelongings
      )
        showLook(nextState)
      state = nextState
      requestReshape()
    },
    readTurn: () => Math.round(MathUtils.radToDeg(controls.getAzimuthalAngle())),
    turnTo(degrees) {
      const position = new Spherical().setFromVector3(camera.position.clone().sub(controls.target))
      position.theta = MathUtils.degToRad(degrees)
      camera.position.setFromSpherical(position).add(controls.target)
      requestDraw()
    },
    destroy() {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      canvas.removeEventListener('webglcontextrestored', requestReshape)
      controls.dispose()
      clearGroup(boards)
      clearGroup(belongings)
      room.destroy()
      sun.dispose()
      belongingMaterial.dispose()
      for (const { face, edge } of boardMaterials.values())
        for (const material of new Set([face, edge])) {
          material.map?.dispose()
          material.dispose()
        }
      environment.dispose()
      environmentGenerator.dispose()
      renderer.dispose()
    },
  }
}
