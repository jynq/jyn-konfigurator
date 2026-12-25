import { useTranslation } from '../i18n/context.ts'
import { useFormat } from '../i18n/useFormat.ts'
import type { ShelfConfig } from '../shelf/config.ts'
import { PRICE_ROWS, calculatePrice } from '../shelf/price.ts'
import { CopyLinkButton } from './CopyLinkButton.tsx'
import { PdfButton } from './PdfButton.tsx'
import styles from './PriceSummary.module.scss'
import shareStyles from './ShareActions.module.scss'

export function PriceSummary({ config, search }: { config: ShelfConfig; search: string }) {
  const { text } = useTranslation()
  const { formatPrice } = useFormat()
  const price = calculatePrice(config)

  return (
    <section className={styles.summary} aria-label={text.price.title}>
      <div className={styles.total}>
        <span>{text.price.title}</span>
        <strong data-testid="gross-price">{formatPrice(price.gross)}</strong>
      </div>
      <details>
        <summary>{text.price.breakdown}</summary>
        <dl>
          {PRICE_ROWS.filter((row) => price[row] > 0).map((row) => (
            <div key={row} data-row={row}>
              <dt>{text.price[row]}</dt>
              <dd>{formatPrice(price[row])}</dd>
            </div>
          ))}
        </dl>
      </details>
      <div className={shareStyles.actions}>
        <PdfButton config={config} search={search} />
        <CopyLinkButton search={search} />
      </div>
      <p>{text.price.demo}</p>
    </section>
  )
}
