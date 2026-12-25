import { en } from './locales/en.ts'
import { pl, type Messages } from './locales/pl.ts'

export const messages = { pl, en } satisfies Record<string, Messages>

export type Language = keyof typeof messages

export const LANGUAGES: { code: Language; label: string; path: string; locale: string }[] = [
  { code: 'pl', label: 'PL', path: '', locale: 'pl-PL' },
  { code: 'en', label: 'EN', path: 'en/', locale: 'en-GB' },
]

export const DEFAULT_LANGUAGE: Language = 'pl'

export function languageFromPath(pathname: string): Language {
  const match = LANGUAGES.find(({ path }) => path !== '' && pathname.includes(`/${path}`))
  return match?.code ?? DEFAULT_LANGUAGE
}

export function languageHref(current: Language, target: Language, search: string): string {
  const rootPath = current === DEFAULT_LANGUAGE ? './' : '../'
  const targetPath = LANGUAGES.find(({ code }) => code === target)?.path ?? ''
  return `${rootPath}${targetPath}${search}`
}

export type { Messages }
