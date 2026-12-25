import { useSyncExternalStore } from 'react'

export type ColorScheme = 'light' | 'dark'

const STORAGE_KEY = 'color-scheme'
const FOLLOW_SYSTEM = 'light dark'
const listeners = new Set<() => void>()

const systemQuery = () => window.matchMedia('(prefers-color-scheme: dark)')
const systemScheme = (): ColorScheme => (systemQuery().matches ? 'dark' : 'light')
const isColorScheme = (value: string | null | undefined): value is ColorScheme => value === 'light' || value === 'dark'

function schemeMeta(): HTMLMetaElement {
  const existing = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
  if (existing) return existing
  const created = document.createElement('meta')
  created.name = 'color-scheme'
  created.content = FOLLOW_SYSTEM
  document.head.append(created)
  return created
}

function currentScheme(): ColorScheme {
  const { content } = schemeMeta()
  return isColorScheme(content) ? content : systemScheme()
}

function applyOverride(override: ColorScheme | null) {
  schemeMeta().content = override ?? FOLLOW_SYSTEM
  listeners.forEach((listener) => listener())
}

function handleStorage(event: StorageEvent) {
  if (event.key !== STORAGE_KEY && event.key !== null) return
  applyOverride(isColorScheme(event.newValue) ? event.newValue : null)
}

function subscribe(listener: () => void) {
  const query = systemQuery()
  if (listeners.size === 0) window.addEventListener('storage', handleStorage)
  listeners.add(listener)
  query.addEventListener('change', listener)
  return () => {
    listeners.delete(listener)
    query.removeEventListener('change', listener)
    if (listeners.size === 0) window.removeEventListener('storage', handleStorage)
  }
}

function toggleColorScheme() {
  const target: ColorScheme = currentScheme() === 'dark' ? 'light' : 'dark'
  const override = target === systemScheme() ? null : target
  try {
    if (override) localStorage.setItem(STORAGE_KEY, override)
    else localStorage.removeItem(STORAGE_KEY)
  } catch {}
  applyOverride(override)
}

export function useColorScheme() {
  return { colorScheme: useSyncExternalStore(subscribe, currentScheme), toggleColorScheme }
}
