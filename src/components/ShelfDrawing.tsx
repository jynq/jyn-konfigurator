import { useId } from 'react'
import { useTranslation } from '../i18n/context.ts'
import { useFormat } from '../i18n/useFormat.ts'
import { APPEARANCE } from '../shelf/appearance.ts'
import type { ShelfConfig } from '../shelf/config.ts'
import { buildParts, type Part } from '../shelf/parts.ts'
import styles from './ShelfDrawing.module.scss'

export type DrawingView = 'front' | 'side'
export type DrawingColors = { text: string; line: string; floor: string }

type ShelfDrawingProps = {
  config: ShelfConfig
  view: DrawingView
  colors?: DrawingColors
  fontFamily?: string
  hasGrain?: boolean
}

const SCREEN_COLORS: DrawingColors = {
  text: 'var(--color-text)',
  line: 'var(--color-text-muted)',
  floor: 'var(--color-control)',
}

const CANVAS_WIDTH = 760
const CANVAS_HEIGHT = 680
const MARGIN = 84
const DRAWING_WIDTH = CANVAS_WIDTH - 2 * MARGIN
const DRAWING_HEIGHT = CANVAS_HEIGHT - 2 * MARGIN
const SMALLEST_SCENE_MM = 1200
const DIMENSION_GAP = 30
const FLOOR_OVERHANG = 60
const TICK = 5
const GRAIN_SIZE = 64
const GRAIN_PATH = 'M0 9q16 4 32 0t32 0M0 23q16-5 32 0t32 0M0 38h64M0 52q16 5 32 0t32 0'

type DimensionProps = {
  colors: DrawingColors
  from: number
  to: number
  at: number
  label: string
  labelSide?: 'before' | 'after'
}

function HorizontalDimension({ colors, from, to, at, label, labelSide = 'before' }: DimensionProps) {
  return (
    <g className={styles.dimension} fill={colors.text} fontSize="18" fontWeight="bold">
      <path
        fill="none"
        stroke={colors.line}
        strokeWidth="1.25"
        d={`M${from} ${at}H${to}M${from} ${at - TICK}v${2 * TICK}M${to} ${at - TICK}v${2 * TICK}`}
      />
      <text
        x={(from + to) / 2}
        y={labelSide === 'before' ? at - 11 : at + 9}
        dy={labelSide === 'before' ? undefined : '0.8em'}
        textAnchor="middle"
      >
        {label}
      </text>
    </g>
  )
}

function VerticalDimension({ colors, from, to, at, label }: DimensionProps) {
  const middle = (from + to) / 2
  return (
    <g className={styles.dimension} fill={colors.text} fontSize="18" fontWeight="bold">
      <path
        fill="none"
        stroke={colors.line}
        strokeWidth="1.25"
        d={`M${at} ${from}V${to}M${at - TICK} ${from}h${2 * TICK}M${at - TICK} ${to}h${2 * TICK}`}
      />
      <text x={at - 11} y={middle} textAnchor="middle" transform={`rotate(-90 ${at - 11} ${middle})`}>
        {label}
      </text>
    </g>
  )
}

const isUpright = ({ kind }: Part) => kind === 'side' || kind === 'divider'

export function ShelfDrawing({ config, view, colors = SCREEN_COLORS, fontFamily, hasGrain = true }: ShelfDrawingProps) {
  const { text } = useTranslation()
  const { formatCentimeters } = useFormat()
  const patternId = useId()
  const appearance = APPEARANCE[config.material]

  const boardFill = (direction: 'horizontal' | 'vertical') =>
    hasGrain ? `url(#${patternId}-${direction})` : appearance.face

  const parts = buildParts(config)
  const boards = parts.filter(({ kind }) => kind !== 'back')
  const shelfWidth = config.widthCm * 10
  const shelfHeight = config.heightCm * 10
  const shelfDepth = config.depthCm * 10

  const scale = Math.min(
    DRAWING_WIDTH / Math.max(shelfWidth, SMALLEST_SCENE_MM),
    DRAWING_HEIGHT / Math.max(shelfHeight, SMALLEST_SCENE_MM),
  )
  const viewWidth = (view === 'front' ? shelfWidth : shelfDepth) * scale
  const viewHeight = shelfHeight * scale
  const left = (CANVAS_WIDTH - viewWidth) / 2
  const floor = CANVAS_HEIGHT - MARGIN
  const top = floor - viewHeight
  const firstColumn = parts.find(({ id }) => id === 'shelf-1-1')

  const description = text.drawing.description(
    text.drawing[view],
    formatCentimeters(shelfWidth),
    formatCentimeters(shelfHeight),
    formatCentimeters(shelfDepth),
    config.columns,
    config.shelves,
  )

  return (
    <svg
      className={styles.drawing}
      viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
      fontFamily={fontFamily}
      role="img"
      aria-label={description}
    >
      {hasGrain && (
        <defs>
          {(['horizontal', 'vertical'] as const).map((direction) => (
            <pattern
              key={direction}
              id={`${patternId}-${direction}`}
              width={GRAIN_SIZE}
              height={GRAIN_SIZE}
              patternUnits="userSpaceOnUse"
              patternTransform={direction === 'vertical' ? 'rotate(90)' : undefined}
            >
              <rect width={GRAIN_SIZE} height={GRAIN_SIZE} fill={appearance.face} />
              <path d={GRAIN_PATH} fill="none" stroke={appearance.grain} strokeWidth="1.5" />
            </pattern>
          ))}
        </defs>
      )}

      <path
        stroke={colors.floor}
        strokeWidth="1.5"
        d={`M${left - FLOOR_OVERHANG} ${floor}h${viewWidth + 2 * FLOOR_OVERHANG}`}
      />

      {view === 'front' ? (
        <g stroke={appearance.outline} strokeWidth="1">
          {config.hasBack && (
            <rect x={left} y={top} width={viewWidth} height={viewHeight} fill={appearance.back} stroke="none" />
          )}
          {boards.map((part) => (
            <rect
              key={part.id}
              data-part={part.kind}
              x={left + part.x * scale}
              y={top + part.y * scale}
              width={part.width * scale}
              height={part.height * scale}
              fill={boardFill(isUpright(part) ? 'vertical' : 'horizontal')}
            />
          ))}
        </g>
      ) : (
        <g stroke={appearance.outline} strokeWidth="1">
          <rect x={left} y={top} width={viewWidth} height={viewHeight} fill={boardFill('vertical')} data-part="side" />
          {boards
            .filter(({ id, kind }) => id.startsWith('shelf-1-') || kind === 'top' || kind === 'bottom')
            .map((part) => (
              <rect
                key={part.id}
                x={left}
                y={top + part.y * scale}
                width={viewWidth}
                height={part.height * scale}
                fill="none"
                strokeDasharray="5 4"
              />
            ))}
        </g>
      )}

      <HorizontalDimension
        colors={colors}
        from={left}
        to={left + viewWidth}
        at={top - DIMENSION_GAP}
        label={formatCentimeters(view === 'front' ? shelfWidth : shelfDepth)}
      />
      <VerticalDimension
        colors={colors}
        from={top}
        to={floor}
        at={left - DIMENSION_GAP}
        label={formatCentimeters(shelfHeight)}
      />
      {view === 'front' && config.columns > 1 && firstColumn && (
        <HorizontalDimension
          colors={colors}
          from={left + firstColumn.x * scale}
          to={left + (firstColumn.x + firstColumn.width) * scale}
          at={floor + 24}
          label={formatCentimeters(firstColumn.width)}
          labelSide="after"
        />
      )}
    </svg>
  )
}
