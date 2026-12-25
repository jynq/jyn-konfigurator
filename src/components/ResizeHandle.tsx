import { useResizeDrag, type ResizeAxis } from '../hooks/useResizeDrag.ts'
import type { Range } from '../shelf/config.ts'
import styles from './ResizeHandle.module.scss'

type ResizeHandleProps = {
  axis: ResizeAxis
  x: number
  y: number
  value: number
  range: Range
  centimetersPerUnit: number
  onResize: (value: number) => void
}

const ARROWS = {
  horizontal: 'M-4-4l-4 4l4 4M4-4l4 4l-4 4',
  vertical: 'M-4-4l4-4l4 4M-4 4l4 4l4-4',
}

export function ResizeHandle({ axis, x, y, value, range, centimetersPerUnit, onResize }: ResizeHandleProps) {
  const drag = useResizeDrag({
    axis,
    value,
    range,
    readCentimetersPerPixel: (handle) =>
      centimetersPerUnit / ((handle as SVGGElement).ownerSVGElement?.getScreenCTM?.()?.a ?? 1),
    onResize,
  })

  return (
    <g className={`${styles.handle} ${styles[axis]}`} data-handle={axis} transform={`translate(${x} ${y})`} {...drag}>
      <circle className={styles.hitArea} r="28" />
      <g className={styles.grip}>
        <circle r="14" />
        <path d={ARROWS[axis]} />
      </g>
    </g>
  )
}
