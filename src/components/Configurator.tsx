import { lazy, Suspense, useCallback, useEffect, useState, type ComponentType } from 'react'
import type { Shelf } from '../hooks/useShelf.ts'
import { useShelfDescription } from '../hooks/useShelfDescription.ts'
import { useTranslation } from '../i18n/context.ts'
import { needsWallMount } from '../shelf/rules.ts'
import { ROOM_PALETTES, WALL_COLORS } from '../shelf/walls.ts'
import { ChoiceGroup } from './ChoiceGroup.tsx'
import { PriceSummary } from './PriceSummary.tsx'
import { ShelfDrawing, type DrawingView } from './ShelfDrawing.tsx'
import type { ShelfModelProps } from './ShelfModel.tsx'
import { ShelfForm } from './ShelfForm.tsx'
import styles from './Configurator.module.scss'

type View = 'model' | DrawingView

const VIEWS: View[] = ['model', 'front', 'side']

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
  const [view, setView] = useState<View>('front')
  const [hasModelFailed, setHasModelFailed] = useState(false)
  const handleModelFailure = useCallback(() => {
    setHasModelFailed(true)
    setView('front')
  }, [])
  const description = useShelfDescription(config, view)
  const notices = [...adjustments, ...(needsWallMount(config) ? (['wall-mount'] as const) : [])]

  return (
    <main className={styles.layout}>
      <h1 className="visually-hidden">{text.intro.title}</h1>
      <div className={styles.stage}>
        <div className={styles.views}>
          <ChoiceGroup
            label={text.drawing.view}
            isLabelHidden
            selected={view}
            onChange={setView}
            choices={VIEWS.map((value) => ({ value, label: text.drawing[value] }))}
          />
        </div>
        <div className={styles.canvas}>
          {view === 'model' ? (
            <Suspense fallback={<ShelfDrawing config={config} view="front" />}>
              <ShelfModel
                config={config}
                wallColor={wallColor}
                description={description}
                onFailure={handleModelFailure}
              />
            </Suspense>
          ) : (
            <ShelfDrawing config={config} view={view} changeShelf={changeShelf} />
          )}
        </div>
        {view === 'model' && (
          <div className={styles.walls}>
            <ChoiceGroup
              label={text.room.wallColor}
              isLabelHidden
              selected={wallColor}
              onChange={changeWallColor}
              choices={WALL_COLORS.map((value) => ({
                value,
                label: text.room.wallColors[value],
                preview: <span className={styles.paint} style={{ backgroundColor: ROOM_PALETTES[value].wall }} />,
              }))}
            />
          </div>
        )}
        <div className={styles.notices} role="status">
          {hasModelFailed && view === 'front' && <p>{text.drawing.modelFailed}</p>}
          {notices.map((notice) => (
            <p key={notice} data-notice={notice}>
              {text.notices[notice]}
            </p>
          ))}
        </div>
      </div>
      <div className={styles.panel}>
        <div className={styles.settings}>
          <ShelfForm config={config} changeShelf={changeShelf} />
        </div>
        <div className={styles.price}>
          <PriceSummary config={config} search={search} />
        </div>
      </div>
    </main>
  )
}
