import { useTranslation } from '../i18n/context.ts'
import { useFormat } from '../i18n/useFormat.ts'
import type { ShelfConfig } from '../shelf/config.ts'

export function useShelfDescription(config: ShelfConfig, view: 'model' | 'front' | 'side'): string {
  const { text } = useTranslation()
  const { formatCentimeters } = useFormat()

  return text.drawing.description(
    text.drawing[view],
    formatCentimeters(config.widthCm * 10),
    formatCentimeters(config.heightCm * 10),
    formatCentimeters(config.depthCm * 10),
    config.columns,
    config.shelves,
  )
}
