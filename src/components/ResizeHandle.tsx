import { useRef, type PointerEvent } from 'react'
import type { Range } from '../shelf/config.ts'
import styles from './ResizeHandle.module.scss'

type ResizeHandleProps = {
  axis: 'horizontal' | 'vertical'
  x: number
  y: number
  value: number
  range: Range
  centimetersPerUnit: number
  onResize: (value: number) => void
}

type DragStart = { position: number; value: number; centimetersPerPixel: number }

const ARROWS = {
  horizontal: 'M-4-4l-4 4l4 4M4-4l4 4l-4 4',
  vertical: 'M-4-4l4-4l4 4M-4 4l4 4l4-4',
}

export function ResizeHandle({ axis, x, y, value, range, centimetersPerUnit, onResize }: ResizeHandleProps) {
  const dragStart = useRef<DragStart | null>(null)

  const pointerPosition = (event: PointerEvent) => (axis === 'horizontal' ? event.clientX : -event.clientY)

  const startDrag = (event: PointerEvent<SVGGElement>) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const pixelsPerUnit = event.currentTarget.ownerSVGElement?.getScreenCTM?.()?.a ?? 1
    dragStart.current = {
      position: pointerPosition(event),
      value,
      centimetersPerPixel: centimetersPerUnit / pixelsPerUnit,
    }
  }

  const drag = (event: PointerEvent) => {
    if (!dragStart.current) return
    const { position, value: startValue, centimetersPerPixel } = dragStart.current
    const resized = Math.round(startValue + (pointerPosition(event) - position) * centimetersPerPixel)
    const nextValue = Math.min(range.max, Math.max(range.min, resized))
    if (nextValue !== value) onResize(nextValue)
  }

  const endDrag = () => {
    dragStart.current = null
  }

  return (
    <g
      className={`${styles.handle} ${styles[axis]}`}
      data-handle={axis}
      transform={`translate(${x} ${y})`}
      onPointerDown={startDrag}
      onPointerMove={drag}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
    >
      <circle className={styles.hitArea} r="28" />
      <g className={styles.grip}>
        <circle r="14" />
        <path d={ARROWS[axis]} />
      </g>
    </g>
  )
}
