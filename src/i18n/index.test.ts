import { describe, expect, it } from 'vitest'
import { languageFromPath, languageHref } from './index.ts'

describe('languageFromPath', () => {
  it.each([
    ['/', 'pl'],
    ['/index.html', 'pl'],
    ['/en/', 'en'],
    ['/en/index.html', 'en'],
    ['/jyn-konfigurator/en/', 'en'],
  ])('reads %s as %s', (pathname, language) => {
    expect(languageFromPath(pathname)).toBe(language)
  })
})

describe('languageHref', () => {
  it('keeps the query when switching both ways', () => {
    expect(languageHref('pl', 'en', '?w=180')).toBe('./en/?w=180')
    expect(languageHref('en', 'pl', '?w=180')).toBe('../?w=180')
  })
})
