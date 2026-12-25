import { useState } from 'react'
import type { Shelf } from '../hooks/useShelf.ts'
import { useTranslation } from '../i18n/context.ts'
import { calculatePrice } from '../shelf/price.ts'
import { needsWallMount } from '../shelf/rules.ts'
import { ChoiceGroup } from './ChoiceGroup.tsx'
import { PriceSummary } from './PriceSummary.tsx'
import { ShelfDrawing, type DrawingView } from './ShelfDrawing.tsx'
import { ShelfForm } from './ShelfForm.tsx'
import styles from './Configurator.module.scss'

const VIEWS: DrawingView[] = ['front', 'side']

export function Configurator({ config, adjustments, search, changeShelf }: Shelf) {
  const { text } = useTranslation()
  const [view, setView] = useState<DrawingView>('front')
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
          <ShelfDrawing config={config} view={view} />
        </div>
        <div className={styles.notices} role="status">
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
          <PriceSummary price={calculatePrice(config)} search={search} />
        </div>
      </div>
    </main>
  )
}
