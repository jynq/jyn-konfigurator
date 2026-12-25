import { useId, type ReactNode } from 'react'
import styles from './ChoiceGroup.module.scss'

type Choice<Value> = { value: Value; label: string; preview?: ReactNode }

type ChoiceGroupProps<Value> = {
  label: string
  choices: Choice<Value>[]
  selected: Value
  onChange: (value: Value) => void
  layout: 'swatches' | 'segmented'
  isLabelHidden?: boolean
}

export function ChoiceGroup<Value extends string | number>({
  label,
  choices,
  selected,
  onChange,
  layout,
  isLabelHidden = false,
}: ChoiceGroupProps<Value>) {
  const groupName = useId()

  return (
    <fieldset className={styles.group}>
      <legend className={isLabelHidden ? 'visually-hidden' : undefined}>{label}</legend>
      <div className={styles[layout]}>
        {choices.map(({ value, label: choiceLabel, preview }) => (
          <label key={value} className={styles.choice}>
            <input
              type="radio"
              className="visually-hidden"
              name={groupName}
              checked={value === selected}
              onChange={() => onChange(value)}
            />
            {preview}
            {choiceLabel}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
