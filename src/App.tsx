import { Configurator } from './components/Configurator.tsx'
import { Header } from './components/Header.tsx'
import { useLinkSync } from './hooks/useLinkSync.ts'
import { useShelf } from './hooks/useShelf.ts'
import { TranslationContext } from './i18n/context.ts'
import { messages, type Language } from './i18n/index.ts'

export function App({ language }: { language: Language }) {
  const shelf = useShelf()
  useLinkSync(shelf.search)

  return (
    <TranslationContext value={{ language, text: messages[language] }}>
      <Header search={shelf.search} />
      <Configurator {...shelf} />
    </TranslationContext>
  )
}
