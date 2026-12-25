import { useId } from 'react'
import { useTranslation } from '../i18n/context.ts'
import type { Range } from '../shelf/config.ts'
import styles from './Stepper.module.scss'

type StepperProps = {
  label: string
  value: number
  range: Range
  onChange: (value: number) => void
}

export function Stepper({ label, value, range, onChange }: StepperProps) {
  const { text } = useTranslation()
  const labelId = useId()

  return (
    <div className={styles.stepper} role="group" aria-labelledby={labelId}>
      <span id={labelId}>{label}</span>
      <button
        type="button"
        aria-label={text.form.decrease(label)}
        aria-disabled={value <= range.min}
        onClick={() => value > range.min && onChange(value - 1)}
      >
        −
      </button>
      <output>{value}</output>
      <button
        type="button"
        aria-label={text.form.increase(label)}
        aria-disabled={value >= range.max}
        onClick={() => value < range.max && onChange(value + 1)}
      >
        +
      </button>
    </div>
  )
}
