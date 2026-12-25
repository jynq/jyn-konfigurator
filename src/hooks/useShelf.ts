import { useCallback, useState } from 'react'
import { DEFAULT_CONFIG, type ShelfConfig } from '../shelf/config.ts'
import { normalizeShelf, type NormalizedShelf } from '../shelf/rules.ts'

export type ChangeShelf = (changes: Partial<ShelfConfig>) => void

type ShelfState = NormalizedShelf & { lastChanged: string }

function applyChanges(current: ShelfState, changes: Partial<ShelfConfig>): ShelfState {
  const { config, adjustments } = normalizeShelf({ ...current.config, ...changes })
  const lastChanged = Object.keys(changes).join()
  const keepsNotice = adjustments.length === 0 && lastChanged === current.lastChanged
  return { config, adjustments: keepsNotice ? current.adjustments : adjustments, lastChanged }
}

export function useShelf() {
  const [{ config, adjustments }, setShelf] = useState<ShelfState>(() => ({
    ...normalizeShelf(DEFAULT_CONFIG),
    lastChanged: '',
  }))
  const changeShelf = useCallback<ChangeShelf>((changes) => setShelf((current) => applyChanges(current, changes)), [])
  return { config, adjustments, changeShelf }
}
