import { useEffect, useState } from 'react'
import { copyText } from '../copyText.ts'
import { useTranslation } from '../i18n/context.ts'
import styles from './ShareActions.module.scss'

const FEEDBACK_MS = 2500

type CopyResult = { search: string; status: 'copied' | 'failed' }

export function CopyLinkButton({ search }: { search: string }) {
  const { text } = useTranslation()
  const [result, setResult] = useState<CopyResult | null>(null)
  const status = result?.search === search ? result.status : null

  useEffect(() => {
    if (result?.status !== 'copied') return
    const timeout = window.setTimeout(() => setResult(null), FEEDBACK_MS)
    return () => window.clearTimeout(timeout)
  }, [result])

  const copyLink = async () => {
    window.history.replaceState(null, '', search)
    try {
      await copyText(window.location.href)
      setResult({ search, status: 'copied' })
    } catch {
      setResult({ search, status: 'failed' })
    }
  }

  return (
    <>
      <button type="button" className={styles.primary} onClick={copyLink}>
        {status === 'copied' ? text.share.copied : text.share.copy}
      </button>
      <span role="status" className={status === 'failed' ? styles.failure : 'visually-hidden'}>
        {status && text.share[status]}
      </span>
    </>
  )
}
