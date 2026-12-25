import '@fontsource/patrick-hand/latin-400.css'
import '@fontsource/patrick-hand/latin-ext-400.css'
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import type { Shelf } from '../../hooks/useShelf.ts'
import { useTranslation } from '../../i18n/context.ts'
import { useFormat } from '../../i18n/useFormat.ts'
import { DIMENSION_RANGES, MATERIALS, THICKNESSES, type Range } from '../../shelf/config.ts'
import { calculatePrice, PRICE_ROWS } from '../../shelf/price.ts'
import { columnRange, needsWallMount, shelfRange } from '../../shelf/rules.ts'
import { DragPill } from '../shared/DragPill.tsx'
import { ShareStubs } from '../shared/ShareStubs.tsx'
import { Toolbar } from '../shared/Toolbar.tsx'
import { useElementSize } from '../shared/useElementSize.ts'
import { prefersReducedMotion, useSpring } from '../shared/useSpring.ts'
import { usePrototypeText } from '../texts.ts'
import { createPencil } from './pencil.ts'
import { CRAYONS, SketchDrawing } from './SketchDrawing.tsx'
import styles from './SketchVariant.module.scss'

const DEPTH_ANGLE = 0.62
const DEPTH_SHORTENING = 0.62
const REDRAW_FRAME_MS = 110
const REDRAW_FRAMES = 4

function useRedraw(key: string) {
  const [seed, setSeed] = useState(4)

  useEffect(() => {
    if (prefersReducedMotion()) return
    let frames = 0
    const interval = window.setInterval(() => {
      frames += 1
      setSeed((current) => (current % 97) + 1)
      if (frames >= REDRAW_FRAMES) window.clearInterval(interval)
    }, REDRAW_FRAME_MS)
    return () => window.clearInterval(interval)
  }, [key])

  return seed
}

type NoteProps = {
  label: string
  value: number
  range: Range
  onChange: (value: number) => void
  style?: CSSProperties
  className?: string
  children: ReactNode
}

function Note({ label, value, range, onChange, style, className = '', children }: NoteProps) {
  const { text } = useTranslation()
  return (
    <div className={`${styles.note} ${className}`} style={style} role="group" aria-label={label}>
      <button
        type="button"
        aria-label={text.form.decrease(label)}
        aria-disabled={value <= range.min}
        onClick={() => value > range.min && onChange(value - 1)}
      >
        −
      </button>
      {children}
      <button
        type="button"
        aria-label={text.form.increase(label)}
        aria-disabled={value >= range.max}
        onClick={() => value < range.max && onChange(value + 1)}
      >
        +
      </button>
    </div>
  )
}

type DimensionLineProps = { from: [number, number]; to: [number, number]; seed: number }

function DimensionLine({ from, to, seed }: DimensionLineProps) {
  const pencil = createPencil(seed)
  const angle = Math.atan2(to[1] - from[1], to[0] - from[0])
  const arrow = ([x, y]: [number, number], direction: number) =>
    [-0.45, 0.45]
      .map((spread) =>
        pencil.stroke(
          [x, y],
          [x + Math.cos(angle + spread) * 13 * direction, y + Math.sin(angle + spread) * 13 * direction],
        ),
      )
      .join('')
  return <path d={pencil.stroke(from, to) + arrow(from, 1) + arrow(to, -1)} />
}

export function SketchVariant({ config, adjustments, changeShelf }: Shelf) {
  const { text } = useTranslation()
  const prototypeText = usePrototypeText()
  const { formatCentimeters, formatMillimeters, formatPrice } = useFormat()
  const { ref, width, height } = useElementSize<HTMLDivElement>()
  const [widthCm, heightCm, depthCm] = useSpring([config.widthCm, config.heightCm, config.depthCm])
  const seed = useRedraw(JSON.stringify(config))
  const price = calculatePrice(config)
  const notice = adjustments[0] ?? (needsWallMount(config) ? 'wall-mount' : null)

  const isNarrow = width < 560
  const spaceBelow = isNarrow ? 104 : 66
  const zoom = Math.min((height - spaceBelow - (isNarrow ? 70 : 96)) / 2560, (width - (isNarrow ? 84 : 330)) / 2750)
  const shift: [number, number] = [
    Math.cos(DEPTH_ANGLE) * depthCm * 10 * zoom * DEPTH_SHORTENING,
    -Math.sin(DEPTH_ANGLE) * depthCm * 10 * zoom * DEPTH_SHORTENING,
  ]
  const shelfWidth = widthCm * 10 * zoom
  const shelfHeight = heightCm * 10 * zoom
  const left = (width - shelfWidth - shift[0]) / 2 + (isNarrow ? 22 : 10)
  const right = left + shelfWidth
  const floor = height - spaceBelow
  const top = floor - shelfHeight
  const lineBelow = floor + (isNarrow ? 26 : 34)
  const lineLeft = left - (isNarrow ? 16 : 34)
  const shown = { ...config, widthCm, heightCm, depthCm }

  return (
    <main className={styles.sketch}>
      <h1 className="visually-hidden">{text.intro.title}</h1>
      <header className={styles.header}>
        <span>{text.header.brand}</span>
        <Toolbar />
      </header>
      <div ref={ref} className={styles.page}>
        <div role="img" aria-label={prototypeText.sceneDescription}>
          <SketchDrawing
            config={shown}
            seed={seed}
            zoom={zoom}
            left={left}
            floor={floor}
            shift={shift}
            width={width}
            height={height}
          />
        </div>
        <svg className={styles.lines} width={width} height={height} aria-hidden>
          <DimensionLine from={[left, lineBelow]} to={[right, lineBelow]} seed={seed + 1} />
          <DimensionLine from={[lineLeft, floor]} to={[lineLeft, top]} seed={seed + 2} />
          <DimensionLine
            from={[right + 14, floor + 8]}
            to={[right + shift[0] + 14, floor + shift[1] + 8]}
            seed={seed + 3}
          />
        </svg>
        <DragPill
          className={styles.edge}
          style={{ left: right, top: lineBelow }}
          axis="horizontal"
          label={text.form.width}
          valueText={formatCentimeters(config.widthCm * 10)}
          value={config.widthCm}
          range={DIMENSION_RANGES.widthCm}
          centimetersPerPixel={0.2 / zoom}
          onChange={(value) => changeShelf({ widthCm: value })}
        >
          ↔
        </DragPill>
        <DragPill
          className={styles.edge}
          style={{ left: lineLeft, top }}
          axis="vertical"
          label={text.form.height}
          valueText={formatCentimeters(config.heightCm * 10)}
          value={config.heightCm}
          range={DIMENSION_RANGES.heightCm}
          centimetersPerPixel={0.1 / zoom}
          onChange={(value) => changeShelf({ heightCm: value })}
        >
          ↕
        </DragPill>
        <Note
          label={text.form.width}
          value={config.widthCm}
          range={DIMENSION_RANGES.widthCm}
          onChange={(value) => changeShelf({ widthCm: value })}
          style={{ left: left + shelfWidth / 2, top: lineBelow }}
          className={styles.centered}
        >
          <b>{formatCentimeters(config.widthCm * 10)}</b>
        </Note>
        <Note
          label={text.form.height}
          value={config.heightCm}
          range={DIMENSION_RANGES.heightCm}
          onChange={(value) => changeShelf({ heightCm: value })}
          style={{ left: lineLeft, top: floor - shelfHeight / 2 }}
          className={styles.upright}
        >
          <b>{formatCentimeters(config.heightCm * 10)}</b>
        </Note>
        <Note
          label={text.form.depth}
          value={config.depthCm}
          range={DIMENSION_RANGES.depthCm}
          onChange={(value) => changeShelf({ depthCm: value })}
          style={
            isNarrow
              ? { left: width / 2, top: height - 26 }
              : { left: right + shift[0] * 0.6 + 18, top: floor + shift[1] / 2 + 18 }
          }
          className={isNarrow ? styles.centered : styles.depth}
        >
          {isNarrow && <span>{text.form.depth}:</span>}
          <b>{formatCentimeters(config.depthCm * 10)}</b>
        </Note>
        <Note
          label={text.form.columns}
          value={config.columns}
          range={columnRange(config)}
          onChange={(columns) => changeShelf({ columns })}
          style={
            isNarrow
              ? { left: width * 0.24, top: 22 }
              : { left: left + (shelfWidth + shift[0]) / 2, top: top + shift[1] - 28 }
          }
          className={styles.centered}
        >
          <span>
            {text.form.columns}: <b>{config.columns}</b>
          </span>
        </Note>
        <Note
          label={text.form.shelves}
          value={config.shelves}
          range={shelfRange(config)}
          onChange={(shelves) => changeShelf({ shelves })}
          style={
            isNarrow ? { left: width * 0.71, top: 22 } : { left: right + shift[0] + 12, top: floor - shelfHeight * 0.5 }
          }
          className={isNarrow ? styles.centered : styles.stacked}
        >
          <span>
            {text.form.shelves}: <b>{config.shelves}</b>
          </span>
        </Note>
      </div>
      <aside className={styles.receipt} aria-label={text.price.title}>
        <h2>{prototypeText.receipt}</h2>
        <dl>
          {PRICE_ROWS.filter((row) => price[row] > 0).map((row) => (
            <div key={row}>
              <dt>{text.price[row]}</dt>
              <dd key={price[row]}>{formatPrice(price[row])}</dd>
            </div>
          ))}
        </dl>
        <p className={styles.total}>
          <span>{text.price.title}</span>
          <strong>{formatPrice(price.gross)}</strong>
        </p>
        <ShareStubs />
        <small>{text.price.demo}</small>
      </aside>
      <p className={styles.notice} role="status">
        {notice && text.notices[notice]}
      </p>
      <section className={styles.pencils} aria-label={text.form.title}>
        {MATERIALS.map((material) => (
          <button
            key={material}
            type="button"
            className={styles.pencil}
            aria-pressed={material === config.material}
            onClick={() => changeShelf({ material })}
          >
            <svg viewBox="0 0 170 26" aria-hidden>
              <path d="M22 3H158q8 0 8 10t-8 10H22L2 13Z" fill={CRAYONS[material].front} />
              <path d="M22 3L2 13L22 23q-6-5 0-10q-6-5 0-10Z" fill="#f4dfba" />
              <path d="M8 10L2 13L8 16Z" fill={CRAYONS[material].back} />
              <path d="M22 13H166M22 3H158q8 0 8 10t-8 10H22L2 13Z" fill="none" stroke="var(--pen)" strokeWidth="1.5" />
            </svg>
            {text.materials[material]}
          </button>
        ))}
        <div className={styles.options} role="group" aria-label={text.form.thickness}>
          {THICKNESSES.map((thicknessMm) => (
            <button
              key={thicknessMm}
              type="button"
              aria-pressed={thicknessMm === config.thicknessMm}
              onClick={() => changeShelf({ thicknessMm })}
            >
              {formatMillimeters(thicknessMm)}
            </button>
          ))}
          <button type="button" aria-pressed={config.hasBack} onClick={() => changeShelf({ hasBack: !config.hasBack })}>
            {prototypeText.back}
          </button>
        </div>
      </section>
    </main>
  )
}
