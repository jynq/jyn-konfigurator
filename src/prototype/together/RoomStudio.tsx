import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeShelf } from '../../hooks/useShelf.ts'
import { useTranslation } from '../../i18n/context.ts'
import { useFormat } from '../../i18n/useFormat.ts'
import { DIMENSION_RANGES, type ShelfConfig } from '../../shelf/config.ts'
import type { WallName } from '../room/RoomScene.tsx'
import styles from '../room/RoomVariant.module.scss'
import { DragPill } from '../shared/DragPill.tsx'
import { createStudio, type LabelName, type StudioState } from '../studio/createStudio.ts'
import { usePrototypeText } from '../texts.ts'
import { createRoom } from './createRoom.ts'

const PILLS = [
  { key: 'widthCm', label: 'width', axis: 'horizontal', arrow: '↔', placement: 'beside' },
  { key: 'heightCm', label: 'height', axis: 'vertical', arrow: '↕', placement: 'above' },
] as const

type RoomStudioProps = {
  config: ShelfConfig
  changeShelf: ChangeShelf
  wallName: WallName
  hasBelongings: boolean
  isEvening: boolean
}

export default function RoomStudio({ config, changeShelf, wallName, hasBelongings, isEvening }: RoomStudioProps) {
  const { text } = useTranslation()
  const prototypeText = usePrototypeText()
  const { formatCentimeters } = useFormat()
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const anchors = useRef<Partial<Record<LabelName, HTMLDivElement | null>>>({})
  const scales = useRef<Partial<Record<LabelName, number>>>({})
  const studio = useRef<ReturnType<typeof createStudio> | null>(null)
  const [isExploded, setExploded] = useState(false)
  const [isUnsupported, setUnsupported] = useState(false)
  const [hasRotated, setHasRotated] = useState(false)
  const state = useMemo<StudioState>(
    () => ({ config, isExploded, hasBelongings, lineColor: '#ffffff', room: { wallName, isEvening } }),
    [config, isExploded, hasBelongings, wallName, isEvening],
  )
  const initialState = useRef(state)

  useEffect(() => {
    try {
      studio.current = createStudio(
        canvas.current!,
        stage.current!,
        initialState.current,
        (name, left, top, centimetersPerPixel) => {
          scales.current[name] = centimetersPerPixel
          const anchor = anchors.current[name]
          if (anchor) anchor.style.transform = `translate(${left}px, ${top}px)`
        },
        createRoom,
      )
    } catch {
      setUnsupported(true)
    }
    return () => {
      studio.current?.destroy()
      studio.current = null
    }
  }, [])

  useEffect(() => studio.current?.update(state), [state])

  return (
    <>
      <div ref={stage} className={styles.stage} />
      <canvas
        ref={canvas}
        className={styles.canvas}
        role="img"
        aria-label={prototypeText.sceneDescription}
        onPointerDown={() => setHasRotated(true)}
      />
      {PILLS.map(({ key, label, axis, arrow, placement }) => (
        <div
          key={key}
          ref={(element) => {
            anchors.current[key] = element
          }}
          className={styles.anchor}
        >
          <DragPill
            className={`${styles.pill} ${styles[placement]}`}
            style={{ left: 0, top: 0 }}
            label={text.form[label]}
            valueText={formatCentimeters(config[key] * 10)}
            axis={axis}
            value={config[key]}
            range={DIMENSION_RANGES[key]}
            centimetersPerPixel={() => scales.current[key] ?? 0.5}
            onChange={(value) => changeShelf({ [key]: value })}
          >
            <span aria-hidden>{arrow}</span> {formatCentimeters(config[key] * 10)}
          </DragPill>
        </div>
      ))}
      {!hasRotated && !isUnsupported && <p className={styles.hint}>{prototypeText.rotateHint}</p>}
      {isUnsupported && <p className={styles.hint}>{prototypeText.noWebgl}</p>}
      <button type="button" className={styles.explode} onClick={() => setExploded(!isExploded)}>
        {isExploded ? prototypeText.assemble : prototypeText.explode}
      </button>
    </>
  )
}
