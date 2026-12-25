import { useEffect, useRef, useState } from 'react'
import { useTranslation } from '../i18n/context.ts'
import { createShelfScene, type ShelfScene } from '../scene/createShelfScene.ts'
import type { ShelfConfig } from '../shelf/config.ts'
import styles from './ShelfModel.module.scss'

export type ShelfModelProps = { config: ShelfConfig; description: string; onFailure: () => void }

export function ShelfModel({ config, description, onFailure }: ShelfModelProps) {
  const { text } = useTranslation()
  const [isApart, setIsApart] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<ShelfScene | null>(null)
  const latestState = useRef({ config, isApart })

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
    latestState.current = { config, isApart }
    scene.current?.update(latestState.current)
  }, [config, isApart])

  return (
    <div className={styles.model}>
      <canvas ref={canvas} role="img" aria-label={description} />
      <button type="button" onClick={() => setIsApart(!isApart)}>
        {isApart ? text.drawing.putTogether : text.drawing.takeApart}
      </button>
    </div>
  )
}
