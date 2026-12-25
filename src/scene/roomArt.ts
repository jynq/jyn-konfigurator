import { CanvasTexture, SRGBColorSpace } from 'three'
import armchair from '../assets/room/armchair.svg?raw'
import cat from '../assets/room/cat.svg?raw'
import lampDay from '../assets/room/lamp-day.svg?raw'
import lampEvening from '../assets/room/lamp-evening.svg?raw'
import plant from '../assets/room/plant.svg?raw'
import windowDay from '../assets/room/window-day.svg?raw'
import windowEvening from '../assets/room/window-evening.svg?raw'

const DRAWINGS = {
  armchair,
  cat,
  'lamp-day': lampDay,
  'lamp-evening': lampEvening,
  plant,
  'window-day': windowDay,
  'window-evening': windowEvening,
}

export type DrawingName = keyof typeof DRAWINGS
export type DrawingBox = { left: number; top: number; width: number; height: number }

export function readDrawingBox(name: DrawingName): DrawingBox {
  const [left, top, width, height] = DRAWINGS[name]
    .match(/viewBox="([^"]+)"/)![1]
    .split(' ')
    .map(Number)
  return { left, top, width, height }
}

export function createRoomArt(onLoad: () => void) {
  const textures = new Map<string, CanvasTexture>()
  const images = new Set<HTMLImageElement>()

  const textureOf = (name: DrawingName, color = 'currentColor'): CanvasTexture => {
    const key = `${name} ${color}`
    const existing = textures.get(key)
    if (existing) return existing
    const { width, height } = readDrawingBox(name)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 8
    const image = new Image()
    image.onload = () => {
      images.delete(image)
      canvas.getContext('2d')!.drawImage(image, 0, 0, width, height)
      texture.needsUpdate = true
      onLoad()
    }
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(DRAWINGS[name].replaceAll('currentColor', color))}`
    images.add(image)
    textures.set(key, texture)
    return texture
  }

  return {
    textureOf,
    destroy() {
      for (const image of images) image.onload = null
      for (const texture of textures.values()) texture.dispose()
    },
  }
}
