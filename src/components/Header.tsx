import { useColorScheme } from '../hooks/useColorScheme.ts'
import { useTranslation } from '../i18n/context.ts'
import { LANGUAGES, languageHref } from '../i18n/index.ts'
import styles from './Header.module.scss'

const AUTHOR_URL = 'https://jyn.com.pl/'

export function Header({ search }: { search: string }) {
  const { language, text } = useTranslation()
  const { colorScheme, toggleColorScheme } = useColorScheme()
  const themeLabel = colorScheme === 'dark' ? text.header.switchToLight : text.header.switchToDark

  return (
    <header className={styles.header}>
      <div className={styles.identity}>
        <a className={styles.logo} href={AUTHOR_URL} aria-label={text.header.author} title={text.header.author}>
          <span>{'<'}</span>JYN<span>{'/>'}</span>
        </a>
        <span className={styles.brand}>{text.header.brand}</span>
      </div>
      <div className={styles.tools}>
        <nav aria-label={text.header.language}>
          {LANGUAGES.map(({ code, label }) => (
            <a
              key={code}
              href={languageHref(language, code, search)}
              hrefLang={code}
              lang={code}
              aria-current={code === language ? 'page' : undefined}
            >
              {label}
            </a>
          ))}
        </nav>
        <button
          type="button"
          onClick={(event) => toggleColorScheme(event.currentTarget)}
          aria-label={themeLabel}
          title={themeLabel}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            {colorScheme === 'dark' ? (
              <>
                <circle cx="12" cy="12" r="4.5" />
                <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
              </>
            ) : (
              <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
            )}
          </svg>
        </button>
      </div>
    </header>
  )
}
