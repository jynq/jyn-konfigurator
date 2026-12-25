import styles from './App.module.scss'
import { Header } from './components/Header.tsx'
import { TranslationContext } from './i18n/context.ts'
import { messages, type Language } from './i18n/index.ts'

export function App({ language }: { language: Language }) {
  const text = messages[language]

  return (
    <TranslationContext value={{ language, text }}>
      <Header />
      <main className={styles.main}>
        <h1>{text.intro.title}</h1>
        <p>{text.intro.lead}</p>
      </main>
    </TranslationContext>
  )
}
