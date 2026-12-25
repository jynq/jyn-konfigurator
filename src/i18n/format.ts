import { LANGUAGES, messages, type Language } from './index.ts'

export function createFormat(language: Language) {
  const { units } = messages[language]
  const locale = LANGUAGES.find(({ code }) => code === language)?.locale
  const price = new Intl.NumberFormat(locale, { style: 'currency', currency: 'PLN' })
  const length = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 })
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'long' })

  return {
    formatPrice: (grosze: number) => price.format(grosze / 100),
    formatCentimeters: (millimeters: number) => `${length.format(millimeters / 10)} ${units.centimeters}`,
    formatMillimeters: (millimeters: number) => `${length.format(millimeters)} ${units.millimeters}`,
    formatDate: (value: Date) => date.format(value),
  }
}
