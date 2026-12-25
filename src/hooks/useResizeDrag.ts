import { useRef, type PointerEvent } from 'react'
import type { Range } from '../shelf/config.ts'

export type ResizeAxis = 'horizontal' | 'vertical'

type ResizeDragOptions = {
  axis: ResizeAxis
  value: number
  range: Range
  readCentimetersPerPixel: (handle: Element) => number
  onResize: (value: number) => void
}

type DragStart = { position: number; value: number; centimetersPerPixel: number }

export function useResizeDrag({ axis, value, range, readCentimetersPerPixel, onResize }: ResizeDragOptions) {
  const dragStart = useRef<DragStart | null>(null)

  const pointerPosition = (event: PointerEvent) => (axis === 'horizontal' ? event.clientX : -event.clientY)

  const endDrag = () => {
    dragStart.current = null
  }

  return {
    onPointerDown(event: PointerEvent) {
      if (event.button !== 0) return
      event.preventDefault()
      event.currentTarget.setPointerCapture(event.pointerId)
      dragStart.current = {
        position: pointerPosition(event),
        value,
        centimetersPerPixel: readCentimetersPerPixel(event.currentTarget),
      }
    },
    onPointerMove(event: PointerEvent) {
      if (!dragStart.current) return
      const { position, value: startValue, centimetersPerPixel } = dragStart.current
      const resized = Math.round(startValue + (pointerPosition(event) - position) * centimetersPerPixel)
      const nextValue = Math.min(range.max, Math.max(range.min, resized))
      if (nextValue !== value) onResize(nextValue)
    },
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
    onLostPointerCapture: endDrag,
  }
}
