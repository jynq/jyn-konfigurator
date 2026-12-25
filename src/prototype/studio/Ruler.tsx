import { useRef, type PointerEvent } from 'react'
import type { Range } from '../../shelf/config.ts'
import { useSpring } from '../shared/useSpring.ts'
import styles from './StudioVariant.module.scss'

const PIXELS_PER_CENTIMETER = 9

type RulerProps = {
  label: string
  hint: string
  unit: string
  value: number
  range: Range
  onChange: (value: number) => void
}

export function Ruler({ label, hint, unit, value, range, onChange }: RulerProps) {
  const start = useRef<{ position: number; value: number } | null>(null)
  const [position] = useSpring([value])
  const ticks = Array.from({ length: range.max - range.min + 1 }, (_, index) => range.min + index)

  const drag = (event: PointerEvent) => {
    if (!start.current) return
    const moved = start.current.value - (event.clientX - start.current.position) / PIXELS_PER_CENTIMETER
    const next = Math.min(range.max, Math.max(range.min, Math.round(moved)))
    if (next !== value) onChange(next)
  }

  return (
    <div
      className={styles.ruler}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        start.current = { position: event.clientX, value }
      }}
      onPointerMove={drag}
      onPointerUp={() => (start.current = null)}
      onPointerCancel={() => (start.current = null)}
      title={hint}
    >
      <input
        type="range"
        className="visually-hidden"
        aria-label={label}
        aria-valuetext={`${value} ${unit}`}
        min={range.min}
        max={range.max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <svg aria-hidden overflow="visible">
        <g transform={`translate(${-position * PIXELS_PER_CENTIMETER} 0)`}>
          <path
            d={ticks
              .map((tick) => `M${tick * PIXELS_PER_CENTIMETER} 0v${tick % 10 === 0 ? 26 : tick % 5 === 0 ? 18 : 11}`)
              .join('')}
            stroke="currentColor"
            strokeWidth="1.5"
          />
          {ticks
            .filter((tick) => tick % 10 === 0)
            .map((tick) => (
              <text key={tick} x={tick * PIXELS_PER_CENTIMETER} y="44" textAnchor="middle" fill="currentColor">
                {tick}
              </text>
            ))}
        </g>
      </svg>
      <span className={styles.needle} aria-hidden />
    </div>
  )
}
