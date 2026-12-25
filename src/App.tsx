import { Configurator } from './components/Configurator.tsx'
import { Header } from './components/Header.tsx'
import { TranslationContext } from './i18n/context.ts'
import { messages, type Language } from './i18n/index.ts'

export function App({ language }: { language: Language }) {
  return (
    <TranslationContext value={{ language, text: messages[language] }}>
      <Header />
      <Configurator />
    </TranslationContext>
  )
}
