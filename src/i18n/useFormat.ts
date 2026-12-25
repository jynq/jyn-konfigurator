import { useMemo } from 'react'
import { useTranslation } from './context.ts'
import { LANGUAGES } from './index.ts'

export function useFormat() {
  const { language } = useTranslation()

  return useMemo(() => {
    const locale = LANGUAGES.find(({ code }) => code === language)?.locale
    const price = new Intl.NumberFormat(locale, { style: 'currency', currency: 'PLN' })
    const length = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 })
    return {
      formatPrice: (grosze: number) => price.format(grosze / 100),
      formatCentimeters: (millimeters: number) => `${length.format(millimeters / 10)} cm`,
    }
  }, [language])
}
