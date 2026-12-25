import { useEffect } from 'react'
import { usePrototypeText } from './texts.ts'
import styles from './PrototypePage.module.scss'

export const VARIANTS = ['together', 'room', 'studio', 'sketch'] as const
export type Variant = (typeof VARIANTS)[number]

const isEditing = (target: EventTarget | null) =>
  target instanceof Element && target.closest('input, textarea, [contenteditable], [role="slider"], [role="tablist"]')

type PrototypeSwitcherProps = { current: Variant; onChange: (variant: Variant) => void }

export function PrototypeSwitcher({ current, onChange }: PrototypeSwitcherProps) {
  const text = usePrototypeText()
  const position = VARIANTS.indexOf(current)
  const move = (step: number) => onChange(VARIANTS[(position + step + VARIANTS.length) % VARIANTS.length])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditing(event.target)) return
      if (event.key === 'ArrowLeft') move(-1)
      if (event.key === 'ArrowRight') move(1)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  })

  return (
    <nav className={styles.switcher}>
      <button type="button" aria-label={text.previous} onClick={() => move(-1)}>
        ←
      </button>
      {VARIANTS.map((variant) => (
        <button
          key={variant}
          type="button"
          aria-current={variant === current ? 'true' : undefined}
          onClick={() => onChange(variant)}
        >
          {text.variants[variant]}
        </button>
      ))}
      <button type="button" aria-label={text.next} onClick={() => move(1)}>
        →
      </button>
    </nav>
  )
}
