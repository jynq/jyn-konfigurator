import { version } from '../../package.json'
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type CSSProperties,
} from 'react'
import { useColorScheme } from '../hooks/useColorScheme.ts'
import type { Shelf } from '../hooks/useShelf.ts'
import { useShelfDescription } from '../hooks/useShelfDescription.ts'
import { useTranslation } from '../i18n/context.ts'
import { needsWallMount } from '../shelf/rules.ts'
import { ROOM_PALETTES } from '../shelf/walls.ts'
import { ChoiceGroup } from './ChoiceGroup.tsx'
import { PriceSummary } from './PriceSummary.tsx'
import { ShelfDrawing, type DrawingColors, type DrawingView } from './ShelfDrawing.tsx'
import type { ShelfModelProps } from './ShelfModel.tsx'
import { ShelfForm } from './ShelfForm.tsx'
import styles from './Configurator.module.scss'

const YEAR = new Date().getFullYear()

type View = 'model' | DrawingView

const VIEWS: View[] = ['model', 'front', 'side']
const PLACEHOLDER_COLORS: DrawingColors = { text: 'transparent', line: 'transparent', floor: 'transparent' }

const ShelfModel = lazy<ComponentType<ShelfModelProps>>(() =>
  import('./ShelfModel.tsx').then(
    ({ ShelfModel }) => ({ default: ShelfModel }),
    () => ({ default: FailedModel }),
  ),
)

function FailedModel({ onFailure }: ShelfModelProps) {
  useEffect(onFailure, [onFailure])
  return null
}

export function Configurator({ config, adjustments, wallColor, search, changeShelf, changeWallColor }: Shelf) {
  const { text } = useTranslation()
  const isEvening = useColorScheme().colorScheme === 'dark'
  const [view, setView] = useState<View>('model')
  const [isApart, setIsApart] = useState(false)
  const [hasBelongings, setHasBelongings] = useState(true)
  const [hasRotated, setHasRotated] = useState(false)
  const [hasModelFailed, setHasModelFailed] = useState(false)
  const handleModelFailure = useCallback(() => {
    setHasModelFailed(true)
    setView('front')
  }, [])
  const sceneState = useMemo(
    () => ({ config, wallColor, isEvening, isApart, hasBelongings }),
    [config, wallColor, isEvening, isApart, hasBelongings],
  )
  const description = useShelfDescription(config, view)
  const notices = [...adjustments, ...(needsWallMount(config) ? (['wall-mount'] as const) : [])]

  return (
    <main
      className={styles.layout}
      data-view={view}
      style={{ '--wall': ROOM_PALETTES[wallColor].wall } as CSSProperties}
    >
      <h1 className="visually-hidden">{text.intro.title}</h1>
      <div className={styles.stage}>
        {view === 'model' ? (
          <Suspense fallback={<ShelfDrawing config={config} view="front" colors={PLACEHOLDER_COLORS} />}>
            <ShelfModel
              sceneState={sceneState}
              changeShelf={changeShelf}
              description={description}
              onFailure={handleModelFailure}
              onRotate={() => setHasRotated(true)}
            />
          </Suspense>
        ) : (
          <ShelfDrawing config={config} view={view} changeShelf={changeShelf} />
        )}
      </div>
      <div className={styles.notices} role="status">
        {hasModelFailed && view === 'front' && <p>{text.drawing.modelFailed}</p>}
        {notices.map((notice) => (
          <p key={notice} data-notice={notice}>
            {text.notices[notice]}
          </p>
        ))}
      </div>
      <div className={styles.toolbar}>
        <ChoiceGroup
          label={text.drawing.view}
          isLabelHidden
          layout="segmented"
          selected={view}
          onChange={setView}
          choices={VIEWS.map((value) => ({ value, label: text.drawing[value] }))}
        />
        {view === 'model' && !hasRotated && <p className={styles.hint}>{text.drawing.rotateHint}</p>}
        {view === 'model' && (
          <button type="button" onClick={() => setIsApart(!isApart)}>
            {isApart ? text.drawing.putTogether : text.drawing.takeApart}
          </button>
        )}
      </div>
      <div className={styles.dock}>
        <ShelfForm
          config={config}
          changeShelf={changeShelf}
          wallColor={wallColor}
          changeWallColor={changeWallColor}
          hasBelongings={hasBelongings}
          changeBelongings={setHasBelongings}
        />
        <PriceSummary config={config} search={search} />
        <p className={styles.rights}>
          © {YEAR} Łukasz Filip Jyn. {text.header.rights} v{version}
        </p>
      </div>
    </main>
  )
}
