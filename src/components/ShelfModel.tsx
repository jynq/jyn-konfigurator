import { useEffect, useRef, type ReactNode } from 'react'
import { useTranslation } from '../i18n/context.ts'
import { useFormat } from '../i18n/useFormat.ts'
import { useResizeDrag, type ResizeAxis } from '../hooks/useResizeDrag.ts'
import type { ChangeShelf } from '../hooks/useShelf.ts'
import {
  createShelfScene,
  MAX_TURN_DEGREES,
  type HandleName,
  type PlaceHandle,
  type ShelfScene,
  type ShelfSceneState,
} from '../scene/createShelfScene.ts'
import { DIMENSION_RANGES, type ShelfConfig } from '../shelf/config.ts'
import styles from './ShelfModel.module.scss'

export type ShelfModelProps = {
  sceneState: ShelfSceneState
  changeShelf: ChangeShelf
  description: string
  onFailure: () => void
  onRotate: () => void
}

type SizePillProps = {
  axis: ResizeAxis
  value: number
  dimension: HandleName
  readCentimetersPerPixel: () => number
  changeShelf: ChangeShelf
  children: ReactNode
}

const HANDLES = [
  { dimension: 'widthCm', axis: 'horizontal', arrow: 'M7 8l-4 4l4 4M17 8l4 4l-4 4M3 12h18' },
  { dimension: 'heightCm', axis: 'vertical', arrow: 'M8 7l4-4l4 4M8 17l4 4l4-4M12 3v18' },
] as const

function SizePill({ axis, value, dimension, readCentimetersPerPixel, changeShelf, children }: SizePillProps) {
  const drag = useResizeDrag({
    axis,
    value,
    range: DIMENSION_RANGES[dimension],
    readCentimetersPerPixel,
    onResize: (resized) => changeShelf({ [dimension]: resized } satisfies Partial<ShelfConfig>),
  })
  return (
    <span className={`${styles.pill} ${styles[axis]}`} data-pill={axis} {...drag}>
      {children}
    </span>
  )
}

export function ShelfModel({ sceneState, changeShelf, description, onFailure, onRotate }: ShelfModelProps) {
  const { text } = useTranslation()
  const { formatCentimeters } = useFormat()
  const frame = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<ShelfScene | null>(null)
  const latestState = useRef(sceneState)
  const anchors = useRef<Partial<Record<HandleName, HTMLDivElement | null>>>({})
  const scales = useRef<Record<HandleName, number>>({ widthCm: 0.5, heightCm: 0.5 })

  useEffect(() => {
    const placeHandle: PlaceHandle = (dimension, { left, top, centimetersPerPixel, isVisible }) => {
      scales.current[dimension] = centimetersPerPixel
      const anchor = anchors.current[dimension]
      if (!anchor) return
      anchor.style.visibility = isVisible ? 'visible' : 'hidden'
      anchor.style.transform = `translate(${left}px, ${top}px)`
    }
    try {
      scene.current = createShelfScene(canvas.current!, frame.current!, latestState.current, placeHandle)
    } catch {
      onFailure()
    }
    return () => {
      scene.current?.destroy()
      scene.current = null
    }
  }, [onFailure])

  useEffect(() => {
    latestState.current = sceneState
    scene.current?.update(sceneState)
  }, [sceneState])

  return (
    <>
      <div ref={frame} className={styles.frame} />
      <input
        type="range"
        className={`${styles.turn} visually-hidden`}
        aria-label={text.drawing.rotate}
        min={-MAX_TURN_DEGREES}
        max={MAX_TURN_DEGREES}
        step={5}
        defaultValue={0}
        onFocus={(event) => {
          event.currentTarget.value = String(scene.current?.readTurn() ?? 0)
        }}
        onChange={(event) => {
          scene.current?.turnTo(Number(event.target.value))
          onRotate()
        }}
      />
      <canvas ref={canvas} className={styles.canvas} role="img" aria-label={description} onPointerDown={onRotate} />
      <div aria-hidden>
        {HANDLES.map(({ dimension, axis, arrow }) => (
          <div
            key={dimension}
            ref={(element) => {
              anchors.current[dimension] = element
            }}
            className={styles.anchor}
          >
            <SizePill
              axis={axis}
              dimension={dimension}
              value={sceneState.config[dimension]}
              readCentimetersPerPixel={() => scales.current[dimension]}
              changeShelf={changeShelf}
            >
              <svg viewBox="0 0 24 24">
                <path d={arrow} />
              </svg>
              {formatCentimeters(sceneState.config[dimension] * 10)}
            </SizePill>
          </div>
        ))}
      </div>
    </>
  )
}
