import { lazy, Suspense } from 'react'
import { Configurator } from './components/Configurator.tsx'
import { Header } from './components/Header.tsx'
import { useLinkSync } from './hooks/useLinkSync.ts'
import { useShelf } from './hooks/useShelf.ts'
import { TranslationContext } from './i18n/context.ts'
import { messages, type Language } from './i18n/index.ts'

const isStandalonePrototype = import.meta.env.MODE === 'prototype'
const hasPrototype = import.meta.env.DEV || isStandalonePrototype
const PrototypePage = lazy(() =>
  import('./prototype/PrototypePage.tsx').then((module) => ({ default: module.PrototypePage })),
)

export function App({ language }: { language: Language }) {
  const isPrototype = hasPrototype && new URLSearchParams(window.location.search).has('variant')

  return isPrototype || isStandalonePrototype ? (
    <Suspense>
      <PrototypePage language={language} />
    </Suspense>
  ) : (
    <ConfiguratorPage language={language} />
  )
}

function ConfiguratorPage({ language }: { language: Language }) {
  const shelf = useShelf()
  useLinkSync(shelf.search)

  return (
    <TranslationContext value={{ language, text: messages[language] }}>
      <Header search={shelf.search} />
      <Configurator {...shelf} />
    </TranslationContext>
  )
}
