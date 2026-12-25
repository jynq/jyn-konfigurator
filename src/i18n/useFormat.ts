import { useMemo } from 'react'
import { useTranslation } from './context.ts'
import { createFormat } from './format.ts'

export function useFormat() {
  const { language } = useTranslation()
  return useMemo(() => createFormat(language), [language])
}
