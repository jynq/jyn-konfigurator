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
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  Vector3,
  type DirectionalLight,
  type Object3D,
  type Scene,
} from 'three'
import { WALLS, type WallName } from '../room/RoomScene.tsx'
import type { Decoration } from '../studio/createStudio.ts'
import { createArt, type Art } from './art.tsx'

const ROOM_SIZE = 48
const FLOOR_TILE = 2.4
const LAMP_HEIGHT = 1.66

function drawFloor(canvas: HTMLCanvasElement, color: string) {
  const size = 1024
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')!
  const boards = 8
  const boardWidth = size / boards
  for (let board = 0; board < boards; board += 1) {
    const joint = (board * 397) % size
    for (const [index, start] of [joint - size, joint - size / 2, joint, joint + size / 2].entries()) {
      context.fillStyle = `color-mix(in oklab, ${color}, ${(board + index) % 2 ? 'white' : 'black'} ${((board * 5 + (index % 2) * 3) % 7) + 1}%)`
      context.fillRect(board * boardWidth, start, boardWidth, size / 2)
      context.fillStyle = `color-mix(in oklab, ${color}, black 32%)`
      context.fillRect(board * boardWidth, start, boardWidth, 3)
    }
    context.fillRect(board * boardWidth, 0, 3, size)
  }
}

function drawRug(canvas: HTMLCanvasElement, color: string) {
  canvas.width = 640
  canvas.height = 256
  const context = canvas.getContext('2d')!
  context.fillStyle = color
  context.fillRect(0, 0, 640, 256)
  context.fillStyle = `color-mix(in oklab, ${color}, black 22%)`
  for (const y of [22, 46, 198, 222]) context.fillRect(0, y, 640, 11)
}

function sunPatch() {
  return [
    [0, 0],
    [0.53, 0.14],
  ].flatMap(([x, drop]) =>
    [
      [0, 0.52],
      [0.57, 0.68],
    ].map(([top, height]) => {
      const shape = new Shape()
      shape.moveTo(x, -drop - top)
      shape.lineTo(x + 0.47, -drop - top - 0.14)
      shape.lineTo(x + 0.47, -drop - top - 0.14 - height)
      shape.lineTo(x, -drop - top - height)
      return shape
    }),
  )
}

export function createRoom(scene: Scene, sun: DirectionalLight, request: () => void): Decoration {
  const art = createArt(request)
  const owned: Object3D[] = []
  const add = <ObjectType extends Object3D>(object: ObjectType) => {
    owned.push(object)
    scene.add(object)
    return object
  }

  const wall = add(new Mesh(new PlaneGeometry(ROOM_SIZE, 12), new MeshStandardMaterial({ roughness: 1 })))
  wall.position.y = 6
  wall.receiveShadow = true
  const skirting = add(new Mesh(new BoxGeometry(ROOM_SIZE, 0.13, 0.02), new MeshStandardMaterial({ roughness: 0.8 })))
  skirting.position.set(0, 0.065, 0.008)
  skirting.receiveShadow = true

  const floorCanvas = document.createElement('canvas')
  const floorTexture = new CanvasTexture(floorCanvas)
  floorTexture.colorSpace = SRGBColorSpace
  floorTexture.wrapS = RepeatWrapping
  floorTexture.wrapT = RepeatWrapping
  floorTexture.repeat.setScalar(ROOM_SIZE / FLOOR_TILE)
  floorTexture.anisotropy = 12
  const floor = add(
    new Mesh(new PlaneGeometry(ROOM_SIZE, ROOM_SIZE), new MeshStandardMaterial({ map: floorTexture, roughness: 0.75 })),
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.z = ROOM_SIZE / 2
  floor.receiveShadow = true

  const rugCanvas = document.createElement('canvas')
  const rugTexture = new CanvasTexture(rugCanvas)
  rugTexture.colorSpace = SRGBColorSpace
  rugTexture.anisotropy = 8
  const rug = add(
    new Mesh(new BoxGeometry(3, 0.015, 1.25), new MeshStandardMaterial({ map: rugTexture, roughness: 1 })),
  )
  rug.position.set(0.1, 0.0075, 1.65)
  rug.receiveShadow = true

  const patch = add(
    new Mesh(
      new ShapeGeometry(sunPatch()),
      new MeshBasicMaterial({ color: '#fff4d2', transparent: true, opacity: 0.2, depthWrite: false }),
    ),
  )
  patch.position.set(-1.6, 1.95, 0.004)

  const createCutout = (initial: Art, castsShadow = true) => {
    const [left, top, width, height] = initial.box
    const geometry = new PlaneGeometry(width / 1000, height / 1000)
    geometry.translate((left + width / 2) / 1000, -(top + height / 2) / 1000, 0)
    const material = new MeshBasicMaterial({
      map: initial.texture,
      alphaTest: 0.02,
      transparent: true,
      toneMapped: false,
    })
    const cutout = add(new Mesh(geometry, material))
    cutout.castShadow = castsShadow
    cutout.customDepthMaterial = new MeshDepthMaterial({
      depthPacking: RGBADepthPacking,
      map: initial.texture,
      alphaTest: 0.5,
    })
    return cutout
  }
  const windowCutout = createCutout(art.window(false), false)
  windowCutout.position.z = 0.03
  windowCutout.position.x = 0.35
  const plant = createCutout(art.plant())
  const chair = createCutout(art.chair('petrol'))
  chair.geometry.translate(-0.43, 0, 0)
  const lamp = createCutout(art.lamp(false))
  const cat = createCutout(art.cat())
  const bulb = add(new PointLight('#ffcf9a', 0, 9, 1.5))
  bulb.castShadow = true
  bulb.shadow.mapSize.set(1024, 1024)
  bulb.shadow.bias = -0.002
  bulb.shadow.normalBias = 0.03
  bulb.shadow.radius = 5

  sun.position.set(-3.2, 4.6, 4.8)
  sun.target.position.set(0.2, 1, 0)
  Object.assign(sun.shadow.camera, { left: -4.2, right: 4.2, top: 3.4, bottom: -3.4, near: 0.5, far: 16 })
  sun.shadow.camera.updateProjectionMatrix()

  const viewer = new Vector3()
  const faceViewer = (object: Object3D) => {
    object.rotation.y = Math.atan2(viewer.x - object.position.x, viewer.z - object.position.z) * 0.8
  }
  let hasCat = true

  return {
    arrange({ width, height, depth, explode }, camera) {
      viewer.copy(camera.position)
      const reach = Math.max(0.75, (width / 2) * (1 + explode * 0.42))
      plant.position.set(-reach - 0.62, 0, 0.42)
      chair.position.set(reach + 0.88, 0, 0.62)
      lamp.position.set(reach + 1.52, 0, 0.3)
      bulb.position.set(lamp.position.x - 0.05, LAMP_HEIGHT, 0.5)
      cat.visible = hasCat && explode < 0.3
      cat.position.set(-width * 0.33, height, depth + 0.012)
      cat.scale.setScalar(Math.max(0.001, 1 - explode * 3))
      for (const cutout of [plant, chair, lamp]) faceViewer(cutout)
    },
    setLook({ wallName, isEvening }: { wallName: WallName; isEvening: boolean }, hasBelongings) {
      const colors = WALLS[wallName]
      hasCat = hasBelongings
      wall.material.color.set(colors.wall).multiplyScalar(0.86)
      skirting.material.color.set(colors.wall).lerp(new Color('#ffffff'), 0.65)
      scene.background = new Color(colors.wall).multiplyScalar(isEvening ? 0.12 : 0.86)
      drawFloor(floorCanvas, colors.floor)
      floorTexture.needsUpdate = true
      drawRug(rugCanvas, colors.rug)
      rugTexture.needsUpdate = true
      windowCutout.material.map = art.window(isEvening).texture
      lamp.material.map = art.lamp(isEvening).texture
      chair.material.map = art.chair(wallName).texture
      windowCutout.material.color.set(isEvening ? '#8d8bb8' : '#ffffff')
      plant.material.color.set(isEvening ? '#5f6590' : '#ffffff')
      chair.material.color.set(isEvening ? '#e6a878' : '#ffffff')
      cat.material.color.set(isEvening ? '#a58e96' : '#ffffff')
      sun.color.set(isEvening ? '#7f8fe0' : '#fff1dc')
      sun.intensity = isEvening ? 0.35 : 2.5
      bulb.intensity = isEvening ? 6 : 0
      patch.visible = !isEvening
    },
    destroy() {
      for (const object of owned) {
        scene.remove(object)
        if (!(object instanceof Mesh)) continue
        object.geometry.dispose()
        object.material.dispose()
      }
    },
  }
}
