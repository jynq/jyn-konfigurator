import {
  BoxGeometry,
  CanvasTexture,
  DirectionalLight,
  Group,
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
  SRGBColorSpace,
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
import { buildBoardGeometry, layPlywoodEdge, placeBoard } from './boards.ts'
import { advanceSpring, isSettled, settledAt } from './spring.ts'
import { drawPlywoodEdge, drawWood } from './woodTexture.ts'

export type ShelfSceneState = { config: ShelfConfig; isApart: boolean }
export type ShelfScene = { update: (state: ShelfSceneState) => void; destroy: () => void }

type BoardMaterials = { face: MeshStandardMaterial; edge: MeshStandardMaterial }

const METERS_PER_MILLIMETER = 0.001
const FIELD_OF_VIEW = 28
const MAX_PIXEL_RATIO = 2
const MAX_ELAPSED_SECONDS = 0.1
const FIRST_FRAME_MS = 16
const SPREAD_SPEED = 0.6
const BELONGINGS_VISIBLE_UNTIL = 0.35
const SHADOW_REACH = 2.6
const FRAMING_MARGIN = 0.16
const FRAMING_TIGHTNESS = 1.1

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

export function createShelfScene(canvas: HTMLCanvasElement, initialState: ShelfSceneState): ShelfScene {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio))
  renderer.toneMapping = NeutralToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap

  const scene = new Scene()
  const environmentGenerator = new PMREMGenerator(renderer)
  const environment = environmentGenerator.fromScene(new RoomEnvironment(), 0.04)
  scene.environment = environment.texture
  scene.environmentIntensity = 0.62

  const sun = new DirectionalLight('#fff1dc', 2.7)
  sun.position.set(-1.5, 5.6, 4.2)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 5
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.012
  Object.assign(sun.shadow.camera, {
    left: -SHADOW_REACH,
    right: SHADOW_REACH,
    top: SHADOW_REACH,
    bottom: -SHADOW_REACH,
    near: 0.5,
    far: 14,
  })
  const floor = new Mesh(new PlaneGeometry(30, 30), new ShadowMaterial({ opacity: 0.28 }))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true

  const shelf = new Group()
  shelf.scale.setScalar(METERS_PER_MILLIMETER)
  const boards = new Group()
  const belongings = new Group()
  shelf.add(boards, belongings)
  scene.add(sun, sun.target, floor, shelf)

  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 40)
  camera.position.set(2.9, 1.7, 6)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.enableZoom = false
  controls.enableDamping = !prefersReducedMotion()
  controls.rotateSpeed = 0.5
  controls.minAzimuthAngle = -1.2
  controls.maxAzimuthAngle = 1.2
  controls.minPolarAngle = 0.8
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
    belongings.visible = spread < BELONGINGS_VISIBLE_UNTIL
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

  const frameShelf = ({ widthCm, heightCm, depthCm }: ShelfConfig, spread: number) => {
    const radius = (Math.hypot(widthCm, heightCm, depthCm) / 200) * (1 + spread * 0.38) + FRAMING_MARGIN
    const halfAngle = Math.atan(Math.tan((FIELD_OF_VIEW * Math.PI) / 360) * Math.min(1, camera.aspect * 0.95))
    const distance = radius / Math.sin(halfAngle) / FRAMING_TIGHTNESS
    const direction = camera.position.clone().sub(controls.target).normalize()
    controls.target.copy(new Vector3(0, (heightCm / 200) * (1 + spread * 0.15), 0))
    camera.position.copy(controls.target).addScaledVector(direction, distance)
    sun.target.position.copy(controls.target)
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
    drawBoards(visibleConfig, spread)
    drawBelongings(visibleConfig, Math.max(0, spread))
    frameShelf(visibleConfig, spread)
    const isTurning = controls.update()
    renderer.render(scene, camera)
    if (isTurning || springs.some((spring, position) => !isSettled(spring, targets[position]))) {
      previousTime = time
      requestDraw()
    }
  }

  const requestDraw = () => {
    if (frame) return
    frame = requestAnimationFrame(draw)
  }

  const resize = () => {
    const { clientWidth, clientHeight } = canvas
    if (clientWidth === 0 || clientHeight === 0) return
    renderer.setSize(clientWidth, clientHeight, false)
    camera.aspect = clientWidth / clientHeight
    camera.updateProjectionMatrix()
    requestDraw()
  }

  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(canvas)
  controls.addEventListener('change', requestDraw)
  canvas.addEventListener('webglcontextrestored', requestDraw)

  return {
    update(nextState) {
      state = nextState
      requestDraw()
    },
    destroy() {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      canvas.removeEventListener('webglcontextrestored', requestDraw)
      controls.dispose()
      clearGroup(boards)
      clearGroup(belongings)
      floor.geometry.dispose()
      floor.material.dispose()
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
