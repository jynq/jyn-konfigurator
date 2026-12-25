import { useId, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { useTranslation } from '../i18n/context.ts'
import type { Range } from '../shelf/config.ts'
import styles from './DimensionField.module.scss'

type DimensionFieldProps = {
  label: string
  value: number
  range: Range
  onChange: (value: number) => void
}

export function DimensionField({ label, value, range, onChange }: DimensionFieldProps) {
  const { text } = useTranslation()
  const sliderId = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const progress = ((value - range.min) / (range.max - range.min)) * 100

  const handleDraft = (nextDraft: string) => {
    setDraft(nextDraft)
    const typed = Number(nextDraft)
    if (Number.isInteger(typed) && typed >= range.min && typed <= range.max) onChange(typed)
  }

  const commitDraft = () => {
    if (draft !== null && draft.trim() !== '' && Number(draft) !== value) onChange(Number(draft))
    setDraft(null)
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter') commitDraft()
  }

  return (
    <div className={styles.field}>
      <label htmlFor={sliderId}>{label}</label>
      <span className={styles.number}>
        <input
          type="number"
          inputMode="numeric"
          aria-label={text.form.inCentimeters(label)}
          min={range.min}
          max={range.max}
          value={draft ?? value}
          onChange={(event) => handleDraft(event.target.value)}
          onBlur={commitDraft}
          onKeyDown={handleKeyDown}
        />
        <span aria-hidden>{text.units.centimeters}</span>
      </span>
      <input
        id={sliderId}
        className={styles.slider}
        type="range"
        min={range.min}
        max={range.max}
        value={value}
        aria-valuetext={`${value} ${text.units.centimeters}`}
        style={{ '--slider-progress': `${progress}%` } as CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  )
}
