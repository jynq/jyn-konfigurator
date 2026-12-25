import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import type { Range } from '../../shelf/config.ts'

type DragPillProps = {
  className: string
  style: CSSProperties
  label: string
  valueText: string
  axis: 'horizontal' | 'vertical'
  value: number
  range: Range
  centimetersPerPixel: number | (() => number)
  onChange: (value: number) => void
  children: ReactNode
}

const STEPS: Record<string, number> = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
  PageUp: 10,
  PageDown: -10,
}

export function DragPill(props: DragPillProps) {
  const { className, style, label, valueText, axis, value, range, centimetersPerPixel, onChange, children } = props
  const start = useRef<{ position: number; value: number } | null>(null)
  const position = (event: PointerEvent) => (axis === 'horizontal' ? event.clientX : -event.clientY)
  const scale = () => (typeof centimetersPerPixel === 'function' ? centimetersPerPixel() : centimetersPerPixel)
  const change = (next: number) => {
    const clamped = Math.min(range.max, Math.max(range.min, Math.round(next)))
    if (clamped !== value) onChange(clamped)
  }
  const handleKeyDown = (event: KeyboardEvent) => {
    const step = STEPS[event.key]
    if (!step) return
    event.preventDefault()
    change(value + step)
  }

  return (
    <div
      className={className}
      style={{ ...style, touchAction: 'none', cursor: axis === 'horizontal' ? 'ew-resize' : 'ns-resize' }}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-orientation={axis}
      aria-valuemin={range.min}
      aria-valuemax={range.max}
      aria-valuenow={value}
      aria-valuetext={valueText}
      onKeyDown={handleKeyDown}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        start.current = { position: position(event), value }
      }}
      onPointerMove={(event) => {
        if (start.current) change(start.current.value + (position(event) - start.current.position) * scale())
      }}
      onPointerUp={() => (start.current = null)}
      onPointerCancel={() => (start.current = null)}
    >
      {children}
    </div>
  )
}
