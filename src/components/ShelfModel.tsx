import { useEffect, useRef, useState } from 'react'
import { useColorScheme } from '../hooks/useColorScheme.ts'
import { useTranslation } from '../i18n/context.ts'
import { createShelfScene, type ShelfScene } from '../scene/createShelfScene.ts'
import type { ShelfConfig } from '../shelf/config.ts'
import type { WallColor } from '../shelf/walls.ts'
import styles from './ShelfModel.module.scss'

export type ShelfModelProps = {
  config: ShelfConfig
  wallColor: WallColor
  description: string
  onFailure: () => void
}

export function ShelfModel({ config, wallColor, description, onFailure }: ShelfModelProps) {
  const { text } = useTranslation()
  const isEvening = useColorScheme().colorScheme === 'dark'
  const [isApart, setIsApart] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<ShelfScene | null>(null)
  const latestState = useRef({ config, wallColor, isEvening, isApart })

  useEffect(() => {
    try {
      scene.current = createShelfScene(canvas.current!, latestState.current)
    } catch {
      onFailure()
    }
    return () => {
      scene.current?.destroy()
      scene.current = null
    }
  }, [onFailure])

  useEffect(() => {
    latestState.current = { config, wallColor, isEvening, isApart }
    scene.current?.update(latestState.current)
  }, [config, wallColor, isEvening, isApart])

  return (
    <div className={styles.model}>
      <canvas ref={canvas} role="img" aria-label={description} />
      <button type="button" onClick={() => setIsApart(!isApart)}>
        {isApart ? text.drawing.putTogether : text.drawing.takeApart}
      </button>
    </div>
  )
}
