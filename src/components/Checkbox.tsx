import styles from './Checkbox.module.scss'

type CheckboxProps = { label: string; isChecked: boolean; onChange: (isChecked: boolean) => void }

export function Checkbox({ label, isChecked, onChange }: CheckboxProps) {
  return (
    <label className={styles.checkbox}>
      <input type="checkbox" checked={isChecked} onChange={(event) => onChange(event.target.checked)} />
      {label}
    </label>
  )
}
