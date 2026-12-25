import { useState } from 'react'
import { useTranslation } from '../i18n/context.ts'
import type { ShelfConfig } from '../shelf/config.ts'
import styles from './ShareActions.module.scss'

type PdfStatus = 'idle' | 'preparing' | 'failed'

export function PdfButton({ config, search }: { config: ShelfConfig; search: string }) {
  const { language, text } = useTranslation()
  const [status, setStatus] = useState<PdfStatus>('idle')

  const download = async () => {
    if (status === 'preparing') return
    setStatus('preparing')
    try {
      const { downloadShelfPdf } = await import('../pdf/createShelfPdf.tsx')
      await downloadShelfPdf({ config, language, link: new URL(search, window.location.href).href })
      setStatus('idle')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <>
      <button
        type="button"
        className={styles.secondary}
        aria-label={text.pdf.download}
        aria-busy={status === 'preparing'}
        onClick={download}
      >
        {text.pdf.label}
      </button>
      <span role="status" className={status === 'failed' ? styles.failure : 'visually-hidden'}>
        {status !== 'idle' && text.pdf[status]}
      </span>
    </>
  )
}
