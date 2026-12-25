import { CanvasTexture, SRGBColorSpace } from 'three'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Armchair, Cat, FloorLamp, FloorPlant, WALLS, Window, type WallName } from '../room/RoomScene.tsx'

export type Art = { texture: CanvasTexture; box: [left: number, top: number, width: number, height: number] }

const BOXES = {
  window: [-3190, -2350, 1720, 2010],
  plant: [-900, -1330, 1800, 1330],
  chair: [-60, -1000, 990, 1000],
  lamp: [-260, -1920, 520, 1920],
  cat: [-130, -345, 340, 570],
} satisfies Record<string, Art['box']>

const cache = new Map<string, Art>()

function draw(key: string, box: Art['box'], children: ReactNode, onLoad: () => void): Art {
  const cached = cache.get(key)
  if (cached) return cached
  const [left, top, width, height] = box
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  const markup = renderToStaticMarkup(
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={`${left} ${top} ${width} ${height}`} width={width} height={height}>
      {children}
    </svg>,
  )
  const image = new Image()
  image.onload = () => {
    canvas.getContext('2d')!.drawImage(image, 0, 0, width, height)
    texture.needsUpdate = true
    onLoad()
  }
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`
  const art = { texture, box }
  cache.set(key, art)
  return art
}

export function createArt(onLoad: () => void) {
  return {
    window: (isEvening: boolean) =>
      draw(
        `window-${isEvening}`,
        BOXES.window,
        <>
          <defs>
            <linearGradient id="room-sky" x2="0" y2="1">
              <stop stopColor={isEvening ? '#141f45' : '#79bfe0'} />
              <stop offset="1" stopColor={isEvening ? '#4c4a83' : '#dff1ee'} />
            </linearGradient>
          </defs>
          <Window isEvening={isEvening} />
        </>,
        onLoad,
      ),
    plant: () => draw('plant', BOXES.plant, <FloorPlant hasShadow={false} />, onLoad),
    chair: (wallName: WallName) =>
      draw(`chair-${wallName}`, BOXES.chair, <Armchair color={WALLS[wallName].chair} hasShadow={false} />, onLoad),
    lamp: (isEvening: boolean) => draw(`lamp-${isEvening}`, BOXES.lamp, <FloorLamp isEvening={isEvening} />, onLoad),
    cat: () => draw('cat', BOXES.cat, <Cat />, onLoad),
  }
}
