import { lazy, Suspense, useId, useState, type CSSProperties } from 'react'
import { useColorScheme } from '../../hooks/useColorScheme.ts'
import type { Shelf } from '../../hooks/useShelf.ts'
import { useTranslation } from '../../i18n/context.ts'
import { useFormat } from '../../i18n/useFormat.ts'
import { Stepper } from '../../components/Stepper.tsx'
import { DIMENSION_RANGES, MATERIALS, THICKNESSES } from '../../shelf/config.ts'
import { calculatePrice } from '../../shelf/price.ts'
import { columnRange, needsWallMount, shelfRange } from '../../shelf/rules.ts'
import { DragPill } from '../shared/DragPill.tsx'
import { ShareStubs } from '../shared/ShareStubs.tsx'
import { Toolbar } from '../shared/Toolbar.tsx'
import { useElementSize } from '../shared/useElementSize.ts'
import { useSpring } from '../shared/useSpring.ts'
import { woodUrl } from '../shared/woodTexture.ts'
import { usePrototypeText } from '../texts.ts'
import { CAMERA_DISTANCE, project, RoomScene, WALLS, type WallName } from './RoomScene.tsx'
import styles from './RoomVariant.module.scss'

const RoomStudio = lazy(() => import('../together/RoomStudio.tsx'))
const TABS = ['size', 'material', 'layout', 'room'] as const
const DIMENSIONS = [
  { key: 'widthCm', label: 'width' },
  { key: 'heightCm', label: 'height' },
  { key: 'depthCm', label: 'depth' },
] as const
const WALL_NAMES = Object.keys(WALLS) as WallName[]
const DOCK_HEIGHT = 132
const DOCK_HEIGHT_NARROW = 236
const TOP_SPACE = 112
const TALLEST_SCENE_MM = 2560
const WIDEST_SCENE_MM = 2850

type RoomVariantProps = Shelf & { is3d?: boolean }

export function RoomVariant({ config, adjustments, changeShelf, is3d = false }: RoomVariantProps) {
  const { text } = useTranslation()
  const prototypeText = usePrototypeText()
  const { formatCentimeters, formatMillimeters, formatPrice } = useFormat()
  const { colorScheme } = useColorScheme()
  const { ref, width, height } = useElementSize<HTMLElement>()
  const [tab, setTab] = useState<(typeof TABS)[number]>('size')
  const [wallName, setWallName] = useState<WallName>('petrol')
  const [hasBelongings, setHasBelongings] = useState(true)
  const baseId = useId()

  const [widthCm, heightCm, depthCm, grosze] = useSpring([
    config.widthCm,
    config.heightCm,
    config.depthCm,
    calculatePrice(config).gross,
  ])
  const shown = { ...config, widthCm, heightCm, depthCm }
  const isNarrow = width < 800
  const floorY = height - (isNarrow ? DOCK_HEIGHT_NARROW + 34 : DOCK_HEIGHT + 78)
  const zoom = Math.min((floorY - TOP_SPACE) / TALLEST_SCENE_MM, width / WIDEST_SCENE_MM)
  const centerX = width / 2 - (isNarrow ? 8 : 0)
  const frontScale = CAMERA_DISTANCE / (CAMERA_DISTANCE - depthCm * 10)
  const toScreen = (point: [number, number, number]) => {
    const [x, y] = project(point)
    return { left: centerX + x * zoom, top: floorY + y * zoom }
  }
  const notice = adjustments[0] ?? (needsWallMount(config) ? 'wall-mount' : null)

  return (
    <main ref={ref} className={styles.room}>
      <h1 className="visually-hidden">{text.intro.title}</h1>
      {is3d ? (
        <Suspense>
          <RoomStudio
            config={config}
            changeShelf={changeShelf}
            wallName={wallName}
            hasBelongings={hasBelongings}
            isEvening={colorScheme === 'dark'}
          />
        </Suspense>
      ) : (
        <>
          <div role="img" aria-label={prototypeText.sceneDescription}>
            <RoomScene
              config={shown}
              wallName={wallName}
              hasBelongings={hasBelongings}
              isEvening={colorScheme === 'dark'}
              centerX={centerX}
              floorY={floorY}
              zoom={zoom}
              width={width}
              height={height}
            />
          </div>
          <DragPill
            className={`${styles.pill} ${styles.beside}`}
            style={toScreen([widthCm * 5, heightCm * 5, -depthCm * 10])}
            label={text.form.width}
            valueText={formatCentimeters(config.widthCm * 10)}
            axis="horizontal"
            value={config.widthCm}
            range={DIMENSION_RANGES.widthCm}
            centimetersPerPixel={0.2 / (zoom * frontScale)}
            onChange={(value) => changeShelf({ widthCm: value })}
          >
            <span aria-hidden>↔</span> {formatCentimeters(config.widthCm * 10)}
          </DragPill>
          <DragPill
            className={`${styles.pill} ${styles.above}`}
            style={toScreen([0, heightCm * 10, -depthCm * 10])}
            label={text.form.height}
            valueText={formatCentimeters(config.heightCm * 10)}
            axis="vertical"
            value={config.heightCm}
            range={DIMENSION_RANGES.heightCm}
            centimetersPerPixel={0.1 / (zoom * frontScale)}
            onChange={(value) => changeShelf({ heightCm: value })}
          >
            <span aria-hidden>↕</span> {formatCentimeters(config.heightCm * 10)}
          </DragPill>
        </>
      )}
      <header className={styles.header}>
        <strong>{text.header.brand}</strong>
        <Toolbar />
      </header>
      <section className={styles.dock} aria-label={text.form.title}>
        <div className={styles.controls}>
          <div className={styles.tabs} role="tablist">
            {TABS.map((name) => (
              <button
                key={name}
                id={`${baseId}-${name}`}
                type="button"
                role="tab"
                aria-selected={name === tab}
                aria-controls={`${baseId}-panel`}
                onClick={() => setTab(name)}
              >
                {prototypeText.tabs[name]}
              </button>
            ))}
          </div>
          <div id={`${baseId}-panel`} role="tabpanel" aria-labelledby={`${baseId}-${tab}`} className={styles.panel}>
            {tab === 'size' &&
              DIMENSIONS.map(({ key, label }) => {
                const range = DIMENSION_RANGES[key]
                const progress = ((config[key] - range.min) / (range.max - range.min)) * 100
                return (
                  <label key={key} className={styles.slider}>
                    <span>{text.form[label]}</span>
                    <output>{formatCentimeters(config[key] * 10)}</output>
                    <input
                      type="range"
                      min={range.min}
                      max={range.max}
                      value={config[key]}
                      style={{ '--progress': `${progress}%` } as CSSProperties}
                      onChange={(event) => changeShelf({ [key]: Number(event.target.value) })}
                    />
                  </label>
                )
              })}
            {tab === 'material' && (
              <>
                {MATERIALS.map((material) => (
                  <button
                    key={material}
                    type="button"
                    className={styles.sample}
                    aria-pressed={material === config.material}
                    onClick={() => changeShelf({ material })}
                  >
                    <span style={{ backgroundImage: `url(${woodUrl(material)})` }} />
                    {text.materials[material]}
                  </button>
                ))}
                <div className={styles.toggle} role="group" aria-label={text.form.thickness}>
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
                </div>
              </>
            )}
            {tab === 'layout' && (
              <>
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
                <label className={styles.check}>
                  <input
                    type="checkbox"
                    checked={config.hasBack}
                    onChange={(event) => changeShelf({ hasBack: event.target.checked })}
                  />
                  {prototypeText.back}
                </label>
              </>
            )}
            {tab === 'room' && (
              <>
                {WALL_NAMES.map((name) => (
                  <button
                    key={name}
                    type="button"
                    className={styles.sample}
                    aria-pressed={name === wallName}
                    onClick={() => setWallName(name)}
                  >
                    <span style={{ background: WALLS[name].wall }} />
                    {prototypeText.walls[name]}
                  </button>
                ))}
                <label className={styles.check}>
                  <input
                    type="checkbox"
                    checked={hasBelongings}
                    onChange={(event) => setHasBelongings(event.target.checked)}
                  />
                  {prototypeText.belongings}
                </label>
              </>
            )}
          </div>
        </div>
        <div className={styles.price}>
          <strong>{formatPrice(Math.round(grosze))}</strong>
          <ShareStubs />
        </div>
      </section>
      <p className={styles.notice} role="status">
        {notice && text.notices[notice]}
      </p>
    </main>
  )
}
