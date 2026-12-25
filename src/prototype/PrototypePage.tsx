import { lazy, Suspense, useState } from 'react'
import { useShelf } from '../hooks/useShelf.ts'
import { TranslationContext } from '../i18n/context.ts'
import { messages, type Language } from '../i18n/index.ts'
import { PrototypeSwitcher, VARIANTS, type Variant } from './PrototypeSwitcher.tsx'
import { RoomVariant } from './room/RoomVariant.tsx'
import { ChangeLanguageContext } from './shared/Toolbar.tsx'
import { SketchVariant } from './sketch/SketchVariant.tsx'
import styles from './PrototypePage.module.scss'

const StudioVariant = lazy(() => import('./studio/StudioVariant.tsx'))
const isStandalone = import.meta.env.MODE === 'prototype'

const readVariant = (): Variant => {
  const requested = isStandalone
    ? window.location.hash.slice(1)
    : new URLSearchParams(window.location.search).get('variant')
  return VARIANTS.find((variant) => variant === requested) ?? 'together'
}

function saveVariant(variant: Variant) {
  if (isStandalone) {
    window.location.hash = variant
    return
  }
  const parameters = new URLSearchParams(window.location.search)
  parameters.set('variant', variant)
  window.history.replaceState(null, '', `?${parameters}`)
}

export function PrototypePage({ language: initialLanguage }: { language: Language }) {
  const shelf = useShelf()
  const [language, setLanguage] = useState(initialLanguage)
  const [variant, setVariant] = useState(readVariant)

  return (
    <TranslationContext value={{ language, text: messages[language] }}>
      <ChangeLanguageContext value={setLanguage}>
        <div className={styles.page}>
          <div className={styles.variant}>
            {variant === 'together' && <RoomVariant key="together" {...shelf} is3d />}
            {variant === 'room' && <RoomVariant {...shelf} />}
            {variant === 'studio' && (
              <Suspense>
                <StudioVariant {...shelf} />
              </Suspense>
            )}
            {variant === 'sketch' && <SketchVariant {...shelf} />}
          </div>
          <PrototypeSwitcher
            current={variant}
            onChange={(next) => {
              setVariant(next)
              saveVariant(next)
            }}
          />
        </div>
      </ChangeLanguageContext>
    </TranslationContext>
  )
}
