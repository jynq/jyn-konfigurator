import { useTranslation } from '../i18n/context.ts'
import { useFormat } from '../i18n/useFormat.ts'
import type { PriceBreakdown } from '../shelf/price.ts'
import { CopyLinkButton } from './CopyLinkButton.tsx'
import styles from './PriceSummary.module.scss'

const BREAKDOWN_ROWS = ['board', 'edges', 'assembly', 'back', 'fixedFee', 'margin', 'net', 'vat'] as const

export function PriceSummary({ price, search }: { price: PriceBreakdown; search: string }) {
  const { text } = useTranslation()
  const { formatPrice } = useFormat()

  return (
    <section className={styles.summary} aria-label={text.price.title}>
      <div className={styles.total}>
        <span>{text.price.title}</span>
        <strong data-testid="gross-price">{formatPrice(price.gross)}</strong>
      </div>
      <details>
        <summary>{text.price.breakdown}</summary>
        <dl>
          {BREAKDOWN_ROWS.filter((row) => price[row] > 0).map((row) => (
            <div key={row} data-row={row}>
              <dt>{text.price[row]}</dt>
              <dd>{formatPrice(price[row])}</dd>
            </div>
          ))}
        </dl>
      </details>
      <CopyLinkButton search={search} />
      <p>{text.price.demo}</p>
    </section>
  )
}
