import { useId, type KeyboardEvent, type ReactNode } from 'react'
import styles from './Tabs.module.scss'

type TabsProps<Value> = {
  label: string
  tabs: { value: Value; label: string }[]
  selected: Value
  onChange: (value: Value) => void
  isCollapsed: boolean
  onToggle: () => void
  toggleLabel: string
  children: ReactNode
}

const MOVES: Record<string, (position: number, count: number) => number> = {
  ArrowRight: (position, count) => (position + 1) % count,
  ArrowLeft: (position, count) => (position - 1 + count) % count,
  Home: () => 0,
  End: (_, count) => count - 1,
}

export function Tabs<Value extends string>({
  label,
  tabs,
  selected,
  onChange,
  isCollapsed,
  onToggle,
  toggleLabel,
  children,
}: TabsProps<Value>) {
  const baseId = useId()

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const move = MOVES[event.key]
    if (!move) return
    event.preventDefault()
    const position = tabs.findIndex(({ value }) => value === selected)
    const next = move(position, tabs.length)
    onChange(tabs[next].value)
    event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[next].focus()
  }

  return (
    <div className={styles.tabs}>
      <div className={styles.bar}>
        <div className={styles.list} role="tablist" aria-label={label} onKeyDown={handleKeyDown}>
          {tabs.map((tab) => (
            <button
              key={tab.value}
              id={`${baseId}-${tab.value}`}
              type="button"
              role="tab"
              aria-selected={tab.value === selected}
              aria-controls={`${baseId}-panel`}
              tabIndex={tab.value === selected ? 0 : -1}
              onClick={() => onChange(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={styles.toggle}
          aria-label={toggleLabel}
          aria-expanded={!isCollapsed}
          aria-controls={`${baseId}-panel`}
          onClick={onToggle}
        >
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d={isCollapsed ? 'M6 15l6-6l6 6' : 'M6 9l6 6l6-6'} />
          </svg>
        </button>
      </div>
      <div
        id={`${baseId}-panel`}
        className={styles.panel}
        data-collapsed={isCollapsed}
        role="tabpanel"
        aria-labelledby={`${baseId}-${selected}`}
      >
        {children}
      </div>
    </div>
  )
}
