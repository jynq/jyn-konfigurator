import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Stepper } from '../../components/Stepper.tsx'
import { useColorScheme } from '../../hooks/useColorScheme.ts'
import type { Shelf } from '../../hooks/useShelf.ts'
import { useTranslation } from '../../i18n/context.ts'
import { useFormat } from '../../i18n/useFormat.ts'
import { DIMENSION_RANGES, MATERIALS, THICKNESSES, type Material } from '../../shelf/config.ts'
import { calculatePrice } from '../../shelf/price.ts'
import { columnRange, needsWallMount, shelfRange } from '../../shelf/rules.ts'
import { ShareStubs } from '../shared/ShareStubs.tsx'
import { Toolbar } from '../shared/Toolbar.tsx'
import { useSpring } from '../shared/useSpring.ts'
import { woodUrl } from '../shared/woodTexture.ts'
import { usePrototypeText } from '../texts.ts'
import { createStudio, type LabelName, type StudioState } from './createStudio.ts'
import { Ruler } from './Ruler.tsx'
import styles from './StudioVariant.module.scss'

const DIMENSIONS = [
  { key: 'widthCm', label: 'width' },
  { key: 'heightCm', label: 'height' },
  { key: 'depthCm', label: 'depth' },
] as const

const BACKDROPS: Record<Material, { light: [string, string]; dark: [string, string] }> = {
  'white-board': { light: ['#f5785a', '#2b0f08'], dark: ['#8a3422', '#fff1ea'] },
  'oak-board': { light: ['#a9cfe6', '#10273a'], dark: ['#1f4257', '#eaf6ff'] },
  'birch-plywood': { light: ['#3f7f6b', '#f4fff9'], dark: ['#1d4438', '#eafff6'] },
  'solid-oak': { light: ['#f2bf4c', '#33200a'], dark: ['#7a5313', '#fff4dc'] },
}

export default function StudioVariant({ config, adjustments, changeShelf }: Shelf) {
  const { text } = useTranslation()
  const prototypeText = usePrototypeText()
  const { formatCentimeters, formatMillimeters, formatPrice } = useFormat()
  const { colorScheme } = useColorScheme()
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const labels = useRef<Partial<Record<LabelName, HTMLButtonElement | null>>>({})
  const studio = useRef<ReturnType<typeof createStudio> | null>(null)
  const [dimension, setDimension] = useState<(typeof DIMENSIONS)[number]>(DIMENSIONS[0])
  const [isExploded, setExploded] = useState(false)
  const [hasBelongings, setHasBelongings] = useState(true)
  const [isUnsupported, setUnsupported] = useState(false)
  const [grosze] = useSpring([calculatePrice(config).gross])
  const [backdrop, ink] = BACKDROPS[config.material][colorScheme]
  const state = useMemo<StudioState>(
    () => ({ config, isExploded, hasBelongings, lineColor: ink }),
    [config, isExploded, hasBelongings, ink],
  )
  const initialState = useRef(state)
  const notice = adjustments[0] ?? (needsWallMount(config) ? 'wall-mount' : null)

  useEffect(() => {
    try {
      studio.current = createStudio(canvas.current!, stage.current!, initialState.current, (name, left, top) => {
        const label = labels.current[name]
        if (label) label.style.transform = `translate(${left}px, ${top}px) translate(-50%, -50%)`
      })
    } catch {
      setUnsupported(true)
    }
    return () => {
      studio.current?.destroy()
      studio.current = null
    }
  }, [])

  useEffect(() => studio.current?.update(state), [state])

  return (
    <main className={styles.studio} style={{ '--backdrop': backdrop, '--ink': ink } as CSSProperties}>
      <h1 className="visually-hidden">{text.intro.title}</h1>
      <div ref={stage} className={styles.stage} />
      <div className={styles.view}>
        <canvas ref={canvas} role="img" aria-label={prototypeText.sceneDescription} />
        {DIMENSIONS.map((item) => (
          <button
            key={item.key}
            ref={(element) => {
              labels.current[item.key] = element
            }}
            type="button"
            className={styles.label}
            aria-pressed={item.key === dimension.key}
            onClick={() => setDimension(item)}
          >
            {formatCentimeters(config[item.key] * 10)}
          </button>
        ))}
        {isUnsupported && <p className={styles.unsupported}>{prototypeText.noWebgl}</p>}
      </div>
      <header className={styles.header}>
        <span>{text.header.brand}</span>
        <Toolbar />
      </header>
      <div className={styles.price}>
        <strong>{formatPrice(Math.round(grosze))}</strong>
        <span>{text.price.demo}</span>
        <ShareStubs />
      </div>
      <p className={styles.notice} role="status">
        {notice && text.notices[notice]}
      </p>
      <aside className={styles.side} aria-label={text.form.title}>
        <div className={styles.samples} role="group" aria-label={text.form.material}>
          {MATERIALS.map((material) => (
            <button
              key={material}
              type="button"
              aria-pressed={material === config.material}
              onClick={() => changeShelf({ material })}
            >
              <span style={{ backgroundImage: `url(${woodUrl(material)})` }} />
              <em>{text.materials[material]}</em>
            </button>
          ))}
        </div>
        <div className={styles.steppers}>
          <Stepper
            label={text.form.columns}
            value={config.columns}
            range={columnRange(config)}
            onChange={(columns) => changeShelf({ columns })}
          />
          <Stepper
            label={text.form.shelves}
            value={config.shelves}
            range={shelfRange(config)}
            onChange={(shelves) => changeShelf({ shelves })}
          />
        </div>
        <div className={styles.switches}>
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
          <button type="button" aria-pressed={hasBelongings} onClick={() => setHasBelongings(!hasBelongings)}>
            {prototypeText.belongings}
          </button>
        </div>
      </aside>
      <div className={styles.sizing}>
        <div className={styles.dimensions}>
          {DIMENSIONS.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={item.key === dimension.key}
              onClick={() => setDimension(item)}
            >
              {text.form[item.label]} <b>{config[item.key]}</b>
            </button>
          ))}
          <button type="button" className={styles.explode} onClick={() => setExploded(!isExploded)}>
            {isExploded ? prototypeText.assemble : prototypeText.explode}
          </button>
        </div>
        <Ruler
          key={dimension.key}
          label={text.form[dimension.label]}
          hint={prototypeText.dragRuler}
          unit={text.units.centimeters}
          value={config[dimension.key]}
          range={DIMENSION_RANGES[dimension.key]}
          onChange={(value) => changeShelf({ [dimension.key]: value })}
        />
      </div>
    </main>
  )
}
