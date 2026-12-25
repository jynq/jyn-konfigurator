import { createContext, useContext } from 'react'
import { useColorScheme } from '../../hooks/useColorScheme.ts'
import { useTranslation } from '../../i18n/context.ts'
import { LANGUAGES, type Language } from '../../i18n/index.ts'
import styles from './shared.module.scss'

export const ChangeLanguageContext = createContext<(language: Language) => void>(() => {})

export function Toolbar() {
  const { language, text } = useTranslation()
  const changeLanguage = useContext(ChangeLanguageContext)
  const { colorScheme, toggleColorScheme } = useColorScheme()
  const themeLabel = colorScheme === 'dark' ? text.header.switchToLight : text.header.switchToDark

  return (
    <div className={styles.toolbar}>
      {LANGUAGES.map(({ code, label }) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={code === language}
          onClick={() => changeLanguage(code)}
        >
          {label}
        </button>
      ))}
      <button type="button" aria-label={themeLabel} title={themeLabel} onClick={toggleColorScheme}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          {colorScheme === 'dark' ? (
            <path d="M12 2v2M12 20v2M5 5l1.4 1.4M17.6 17.6L19 19M2 12h2M20 12h2M5 19l1.4-1.4M17.6 6.4L19 5M16.5 12a4.5 4.5 0 1 1-9 0a4.5 4.5 0 0 1 9 0Z" />
          ) : (
            <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
          )}
        </svg>
      </button>
    </div>
  )
}
