import { useState } from 'react'
import type { ChangeShelf } from '../hooks/useShelf.ts'
import { useTranslation } from '../i18n/context.ts'
import { useFormat } from '../i18n/useFormat.ts'
import { APPEARANCE } from '../shelf/appearance.ts'
import { DIMENSION_RANGES, MATERIALS, THICKNESSES, type ShelfConfig } from '../shelf/config.ts'
import { columnRange, shelfRange } from '../shelf/rules.ts'
import { ROOM_PALETTES, WALL_COLORS, type WallColor } from '../shelf/walls.ts'
import { Checkbox } from './Checkbox.tsx'
import { ChoiceGroup } from './ChoiceGroup.tsx'
import { DimensionField } from './DimensionField.tsx'
import { Stepper } from './Stepper.tsx'
import { Tabs } from './Tabs.tsx'
import styles from './ShelfForm.module.scss'

const SECTIONS = ['size', 'material', 'layout', 'room'] as const

const DIMENSIONS = [
  { key: 'widthCm', label: 'width' },
  { key: 'heightCm', label: 'height' },
  { key: 'depthCm', label: 'depth' },
] as const

type ShelfPanelProps = { config: ShelfConfig; changeShelf: ChangeShelf }

type RoomPanelProps = {
  wallColor: WallColor
  changeWallColor: (wallColor: WallColor) => void
  hasBelongings: boolean
  changeBelongings: (hasBelongings: boolean) => void
}

function SizePanel({ config, changeShelf }: ShelfPanelProps) {
  const { text } = useTranslation()
  return (
    <div className={styles.size}>
      {DIMENSIONS.map(({ key, label }) => (
        <DimensionField
          key={key}
          label={text.form[label]}
          value={config[key]}
          range={DIMENSION_RANGES[key]}
          onChange={(value) => changeShelf({ [key]: value })}
        />
      ))}
    </div>
  )
}

function MaterialPanel({ config, changeShelf }: ShelfPanelProps) {
  const { text } = useTranslation()
  const { formatMillimeters } = useFormat()
  return (
    <div className={styles.row}>
      <ChoiceGroup
        label={text.form.material}
        isLabelHidden
        layout="swatches"
        selected={config.material}
        onChange={(material) => changeShelf({ material })}
        choices={MATERIALS.map((material) => {
          const { face, grain, outline } = APPEARANCE[material]
          return {
            value: material,
            label: text.materials[material],
            preview: (
              <span
                className={styles.swatch}
                style={{
                  background: `repeating-linear-gradient(97deg, transparent 0 4px, ${grain} 4px 5px, transparent 5px 11px), ${face}`,
                  borderColor: outline,
                }}
              />
            ),
          }
        })}
      />
      <ChoiceGroup
        label={text.form.thickness}
        layout="segmented"
        selected={config.thicknessMm}
        onChange={(thicknessMm) => changeShelf({ thicknessMm })}
        choices={THICKNESSES.map((thickness) => ({ value: thickness, label: formatMillimeters(thickness) }))}
      />
    </div>
  )
}

function LayoutPanel({ config, changeShelf }: ShelfPanelProps) {
  const { text } = useTranslation()
  return (
    <div className={styles.row}>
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
      <Checkbox label={text.form.back} isChecked={config.hasBack} onChange={(hasBack) => changeShelf({ hasBack })} />
    </div>
  )
}

function RoomPanel({ wallColor, changeWallColor, hasBelongings, changeBelongings }: RoomPanelProps) {
  const { text } = useTranslation()
  return (
    <div className={styles.row}>
      <ChoiceGroup
        label={text.room.wallColor}
        isLabelHidden
        layout="swatches"
        selected={wallColor}
        onChange={changeWallColor}
        choices={WALL_COLORS.map((value) => ({
          value,
          label: text.room.wallColors[value],
          preview: <span className={styles.swatch} style={{ background: ROOM_PALETTES[value].wall }} />,
        }))}
      />
      <Checkbox label={text.room.belongings} isChecked={hasBelongings} onChange={changeBelongings} />
    </div>
  )
}

export function ShelfForm({ config, changeShelf, ...room }: ShelfPanelProps & RoomPanelProps) {
  const { text } = useTranslation()
  const [section, setSection] = useState<(typeof SECTIONS)[number]>('size')
  const [isCollapsed, setIsCollapsed] = useState(false)

  const openSection = (value: (typeof SECTIONS)[number]) => {
    setSection(value)
    setIsCollapsed(false)
  }

  return (
    <Tabs
      label={text.form.title}
      tabs={SECTIONS.map((value) => ({ value, label: text.form.sections[value] }))}
      selected={section}
      onChange={openSection}
      isCollapsed={isCollapsed}
      onToggle={() => setIsCollapsed(!isCollapsed)}
      toggleLabel={isCollapsed ? text.form.showSettings : text.form.hideSettings}
    >
      {section === 'size' && <SizePanel config={config} changeShelf={changeShelf} />}
      {section === 'material' && <MaterialPanel config={config} changeShelf={changeShelf} />}
      {section === 'layout' && <LayoutPanel config={config} changeShelf={changeShelf} />}
      {section === 'room' && <RoomPanel {...room} />}
    </Tabs>
  )
}
