import { createContext, useContext } from 'react'
import type { Language, Messages } from './index.ts'

type Translation = { language: Language; text: Messages }

export const TranslationContext = createContext<Translation | null>(null)

export function useTranslation(): Translation {
  const translation = useContext(TranslationContext)
  if (!translation) throw new Error('useTranslation must be used inside <TranslationContext>')
  return translation
}
