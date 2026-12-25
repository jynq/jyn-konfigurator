import { useState } from 'react'
import { useTranslation } from '../../i18n/context.ts'
import { usePrototypeText } from '../texts.ts'
import styles from './shared.module.scss'

export function ShareStubs() {
  const { text } = useTranslation()
  const prototypeText = usePrototypeText()
  const [isNoticeVisible, setNoticeVisible] = useState(false)
  const showNotice = () => setNoticeVisible(true)

  return (
    <div className={styles.share}>
      <button type="button" onClick={showNotice}>
        {text.share.copy}
      </button>
      <button type="button" onClick={showNotice}>
        {text.pdf.label}
      </button>
      <span role="status">{isNoticeVisible && prototypeText.stubNotice}</span>
    </div>
  )
}
