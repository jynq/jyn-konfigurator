import type { ChangeShelf } from '../hooks/useShelf.ts'
import { useTranslation } from '../i18n/context.ts'
import { useFormat } from '../i18n/useFormat.ts'
import { APPEARANCE } from '../shelf/appearance.ts'
import { DIMENSION_RANGES, MATERIALS, THICKNESSES, type ShelfConfig } from '../shelf/config.ts'
import { columnRange, shelfRange } from '../shelf/rules.ts'
import { ChoiceGroup } from './ChoiceGroup.tsx'
import { DimensionField } from './DimensionField.tsx'
import { Stepper } from './Stepper.tsx'
import styles from './ShelfForm.module.scss'

const DIMENSIONS = [
  { key: 'widthCm', label: 'width' },
  { key: 'heightCm', label: 'height' },
  { key: 'depthCm', label: 'depth' },
] as const

export function ShelfForm({ config, changeShelf }: { config: ShelfConfig; changeShelf: ChangeShelf }) {
  const { text } = useTranslation()
  const { formatMillimeters } = useFormat()

  return (
    <section className={styles.form} aria-label={text.form.title}>
      {DIMENSIONS.map(({ key, label }) => (
        <DimensionField
          key={key}
          label={text.form[label]}
          value={config[key]}
          range={DIMENSION_RANGES[key]}
          onChange={(value) => changeShelf({ [key]: value })}
        />
      ))}
      <ChoiceGroup
        label={text.form.material}
        layout="grid"
        selected={config.material}
        onChange={(material) => changeShelf({ material })}
        choices={MATERIALS.map((material) => ({
          value: material,
          label: text.materials[material],
          preview: (
            <span
              className={styles.swatch}
              style={{ background: APPEARANCE[material].face, borderColor: APPEARANCE[material].outline }}
            />
          ),
        }))}
      />
      <ChoiceGroup
        label={text.form.thickness}
        selected={config.thicknessMm}
        onChange={(thicknessMm) => changeShelf({ thicknessMm })}
        choices={THICKNESSES.map((thickness) => ({ value: thickness, label: formatMillimeters(thickness) }))}
      />
      <Stepper
        label={text.form.columns}
        value={config.columns}
        range={columnRange(config)}
        onChange={(columns) => changeShelf({ columns })}
      />
      <Stepper
        label={text.form.shelves}
        value={config.shelves}
        range={shelfRange(config)}
        onChange={(shelves) => changeShelf({ shelves })}
      />
      <label className={styles.checkbox}>
        <input
          type="checkbox"
          checked={config.hasBack}
          onChange={(event) => changeShelf({ hasBack: event.target.checked })}
        />
        {text.form.back}
      </label>
    </section>
  )
}
