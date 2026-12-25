import {
  BoxGeometry,
  CanvasTexture,
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshDepthMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  RepeatWrapping,
  RGBADepthPacking,
  ShapeGeometry,
  SRGBColorSpace,
  type DirectionalLight,
  type Object3D,
  type Scene,
  type Vector3,
} from 'three'
import { ROOM_PALETTES, type WallColor } from '../shelf/walls.ts'
import { SKIRTING_DEPTH } from './boards.ts'
import { createRoomArt, readDrawingBox, type DrawingName } from './roomArt.ts'
import { buildSunPatch, drawFloor, drawRug } from './roomSurfaces.ts'

export type RoomLook = { wallColor: WallColor; isEvening: boolean; hasBelongings: boolean }
export type ShelfSize = { width: number; height: number; depth: number; spread: number }

const ROOM_SIZE = 48
const WALL_HEIGHT = 12
const FLOOR_TILE = 2.4
const LAMP_HEIGHT = 1.66
const LAMP_POWER = 6
const SHELF_CLEARANCE = 0.75
const WALL_BRIGHTNESS = 0.86
const EVENING_BACKGROUND_BRIGHTNESS = 0.12
const CAT_VISIBLE_UNTIL = 0.3
const DAY_SUN = { color: '#fff1dc', intensity: 2.5 }
const EVENING_SUN = { color: '#7f8fe0', intensity: 0.35 }
const DAY_TINT = '#ffffff'
const EVENING_TINTS = { window: '#8d8bb8', plant: '#5f6590', armchair: '#e6a878', cat: '#a58e96' }

function createSurfaceTexture() {
  const canvas = document.createElement('canvas')
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return { canvas, texture }
}

export function createRoom(scene: Scene, sun: DirectionalLight, shadowMapSize: number, requestDraw: () => void) {
  const art = createRoomArt(requestDraw)
  const meshes: Mesh[] = []
  const add = <RoomMesh extends Mesh>(mesh: RoomMesh) => {
    meshes.push(mesh)
    scene.add(mesh)
    return mesh
  }

  const wall = add(new Mesh(new PlaneGeometry(ROOM_SIZE, WALL_HEIGHT), new MeshStandardMaterial({ roughness: 1 })))
  wall.position.y = WALL_HEIGHT / 2
  wall.receiveShadow = true

  const skirting = add(
    new Mesh(new BoxGeometry(ROOM_SIZE, 0.13, SKIRTING_DEPTH / 1000), new MeshStandardMaterial({ roughness: 0.8 })),
  )
  skirting.position.set(0, 0.065, SKIRTING_DEPTH / 2000)
  skirting.receiveShadow = true

  const floorSurface = createSurfaceTexture()
  floorSurface.texture.wrapS = RepeatWrapping
  floorSurface.texture.wrapT = RepeatWrapping
  floorSurface.texture.repeat.setScalar(ROOM_SIZE / FLOOR_TILE)
  const floor = add(
    new Mesh(
      new PlaneGeometry(ROOM_SIZE, ROOM_SIZE),
      new MeshStandardMaterial({ map: floorSurface.texture, roughness: 0.75 }),
    ),
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.z = ROOM_SIZE / 2
  floor.receiveShadow = true

  const rugSurface = createSurfaceTexture()
  const rug = add(
    new Mesh(new BoxGeometry(3, 0.015, 1.25), new MeshStandardMaterial({ map: rugSurface.texture, roughness: 1 })),
  )
  rug.position.set(0.1, 0.0075, 1.65)
  rug.receiveShadow = true

  const sunPatch = add(
    new Mesh(
      new ShapeGeometry(buildSunPatch()),
      new MeshBasicMaterial({ color: '#fff4d2', transparent: true, opacity: 0.2, depthWrite: false }),
    ),
  )
  sunPatch.position.set(-1.6, 1.95, 0.004)

  const addCutout = (name: DrawingName) => {
    const { left, top, width, height } = readDrawingBox(name)
    const map = art.textureOf(name)
    const geometry = new PlaneGeometry(width / 1000, height / 1000)
    geometry.translate((left + width / 2) / 1000, -(top + height / 2) / 1000, 0)
    const cutout = add(
      new Mesh(geometry, new MeshBasicMaterial({ map, alphaTest: 0.02, transparent: true, toneMapped: false })),
    )
    cutout.castShadow = true
    cutout.customDepthMaterial = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map, alphaTest: 0.5 })
    return cutout
  }

  const windowCutout = addCutout('window-day')
  windowCutout.castShadow = false
  windowCutout.position.set(0.35, 0, 0.012)
  const plant = addCutout('plant')
  const armchair = addCutout('armchair')
  armchair.geometry.translate(-0.43, 0, 0)
  const lamp = addCutout('lamp-day')
  const cat = addCutout('cat')

  const bulb = new PointLight('#ffcf9a', LAMP_POWER, 9, 1.5)
  bulb.castShadow = true
  bulb.shadow.mapSize.setScalar(shadowMapSize / 2)
  bulb.shadow.bias = -0.002
  bulb.shadow.normalBias = 0.03
  bulb.shadow.radius = 5
  scene.add(bulb)

  let hasCat = true

  const faceViewer = (object: Object3D, viewer: Vector3) => {
    object.rotation.y = Math.atan2(viewer.x - object.position.x, viewer.z - object.position.z) * 0.8
  }

  return {
    arrange({ width, height, depth, spread }: ShelfSize, viewer: Vector3) {
      const reach = Math.max(SHELF_CLEARANCE, (width / 2) * (1 + spread * 0.42))
      plant.position.set(-reach - 0.62, 0, 0.42)
      armchair.position.set(reach + 0.88, 0, 0.62)
      lamp.position.set(reach + 1.52, 0, 0.3)
      bulb.position.set(lamp.position.x - 0.05, LAMP_HEIGHT, 0.5)
      for (const cutout of [plant, armchair, lamp]) faceViewer(cutout, viewer)
      cat.visible = hasCat && spread < CAT_VISIBLE_UNTIL
      cat.position.set(-width * 0.33, height, depth + 0.012)
      cat.scale.setScalar(Math.max(0.001, 1 - spread / CAT_VISIBLE_UNTIL))
    },
    setLook({ wallColor, isEvening, hasBelongings }: RoomLook) {
      hasCat = hasBelongings
      const palette = ROOM_PALETTES[wallColor]
      wall.material.color.set(palette.wall).multiplyScalar(WALL_BRIGHTNESS)
      skirting.material.color.set(palette.wall).lerp(new Color('#ffffff'), 0.65)
      scene.background = new Color(palette.wall).multiplyScalar(
        isEvening ? EVENING_BACKGROUND_BRIGHTNESS : WALL_BRIGHTNESS,
      )
      drawFloor(floorSurface.canvas, palette.floor)
      floorSurface.texture.needsUpdate = true
      drawRug(rugSurface.canvas, palette.rug)
      rugSurface.texture.needsUpdate = true

      windowCutout.material.map = art.textureOf(isEvening ? 'window-evening' : 'window-day')
      lamp.material.map = art.textureOf(isEvening ? 'lamp-evening' : 'lamp-day')
      armchair.material.map = art.textureOf('armchair', palette.armchair)
      windowCutout.material.color.set(isEvening ? EVENING_TINTS.window : DAY_TINT)
      plant.material.color.set(isEvening ? EVENING_TINTS.plant : DAY_TINT)
      armchair.material.color.set(isEvening ? EVENING_TINTS.armchair : DAY_TINT)
      cat.material.color.set(isEvening ? EVENING_TINTS.cat : DAY_TINT)

      const { color, intensity } = isEvening ? EVENING_SUN : DAY_SUN
      sun.color.set(color)
      sun.intensity = intensity
      bulb.visible = isEvening
      sunPatch.visible = !isEvening
    },
    destroy() {
      for (const mesh of meshes) {
        mesh.geometry.dispose()
        for (const material of [mesh.material].flat()) material.dispose()
        mesh.customDepthMaterial?.dispose()
      }
      floorSurface.texture.dispose()
      rugSurface.texture.dispose()
      bulb.dispose()
      art.destroy()
    },
  }
}
