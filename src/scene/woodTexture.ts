import type { Material } from '../shelf/config.ts'
import { createRandom } from './random.ts'

type Wood = { base: string; dark: string; light: string; strips: number; contrast: number }

export const TEXTURE_LENGTH_MM = 1200
export const TEXTURE_WIDTH_MM = 600
const PIXEL_WIDTH = 1024
const PIXEL_HEIGHT = 512

const WOODS: Record<Material, Wood> = {
  'white-board': { base: '#f4f2ec', dark: '#e4e1d8', light: '#ffffff', strips: 1, contrast: 0.12 },
  'oak-board': { base: '#d3a870', dark: '#8f6030', light: '#efcf9f', strips: 3, contrast: 0.3 },
  'birch-plywood': { base: '#ecd6ac', dark: '#c49a5e', light: '#fbedcf', strips: 2, contrast: 0.2 },
  'solid-oak': { base: '#a86e3a', dark: '#55300f', light: '#d49a5c', strips: 6, contrast: 0.36 },
}

export function drawWood(material: Material): HTMLCanvasElement {
  const { base, dark, light, strips, contrast } = WOODS[material]
  const random = createRandom(material.length * 13 + 3)
  const canvas = document.createElement('canvas')
  canvas.width = PIXEL_WIDTH
  canvas.height = PIXEL_HEIGHT
  const context = canvas.getContext('2d')!
  context.fillStyle = base
  context.fillRect(0, 0, PIXEL_WIDTH, PIXEL_HEIGHT)
  const stripHeight = PIXEL_HEIGHT / strips

  for (let strip = 0; strip < strips; strip += 1) {
    const top = strip * stripHeight
    context.save()
    context.beginPath()
    context.rect(0, top, PIXEL_WIDTH, stripHeight)
    context.clip()
    context.globalAlpha = 0.05 + random() * contrast * 0.7
    context.fillStyle = random() > 0.5 ? dark : light
    context.fillRect(0, top, PIXEL_WIDTH, stripHeight)

    const center = top + stripHeight * (0.3 + random() * 0.4)
    const peak = PIXEL_WIDTH * (0.25 + random() * 0.5)
    const phase = random() * Math.PI * 2
    for (let line = -70; line < 70; line += 1) {
      const isDark = random() > 0.35
      const reach = Math.abs(line) / 70
      const side = Math.sign(line) || 1
      context.beginPath()
      for (let x = 0; x <= PIXEL_WIDTH; x += 16) {
        const turn = (x / PIXEL_WIDTH) * Math.PI * 2
        const bulge = Math.exp(-(((x - peak) / 210) ** 2)) * stripHeight * 0.17 * (1 - reach) ** 2
        const wave = Math.sin(turn + phase) * 5 + Math.sin(turn * 3 + phase * 2 + reach * 3) * 2
        const y = center + side * (reach * stripHeight * 0.75 + bulge) + wave
        if (x === 0) context.moveTo(x, y)
        else context.lineTo(x, y)
      }
      context.globalAlpha = contrast * (0.15 + random() * 0.65)
      context.strokeStyle = isDark ? dark : light
      context.lineWidth = 0.5 + random() * 1.8
      context.stroke()
    }
    for (let pore = 0; pore < 260; pore += 1) {
      context.globalAlpha = contrast * random() * 0.7
      context.fillStyle = dark
      context.fillRect(random() * PIXEL_WIDTH, top + random() * stripHeight, 6 + random() * 26, 0.8)
    }
    context.restore()
    if (strips > 2) {
      context.globalAlpha = contrast * 0.6
      context.fillStyle = dark
      context.fillRect(0, top, PIXEL_WIDTH, 1)
    }
  }
  context.globalAlpha = 1
  return canvas
}

export function drawPlywoodEdge(): HTMLCanvasElement {
  const layers = 9
  const canvas = document.createElement('canvas')
  canvas.width = 8
  canvas.height = 64
  const context = canvas.getContext('2d')!
  const layerHeight = canvas.height / layers
  for (let layer = 0; layer < layers; layer += 1) {
    context.fillStyle = layer % 2 ? '#a97b45' : '#f0dcb4'
    context.fillRect(0, layer * layerHeight, canvas.width, layerHeight)
  }
  return canvas
}
