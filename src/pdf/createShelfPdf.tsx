import { jsPDF } from 'jspdf'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import 'svg2pdf.js'
import { encode } from 'uqr'
import { ShelfDrawing, type DrawingColors, type DrawingView } from '../components/ShelfDrawing.tsx'
import { TranslationContext } from '../i18n/context.ts'
import { createFormat } from '../i18n/format.ts'
import { messages, type Language } from '../i18n/index.ts'
import type { ShelfConfig } from '../shelf/config.ts'
import { PRICE_ROWS, calculatePrice } from '../shelf/price.ts'
import { needsWallMount } from '../shelf/rules.ts'
import { PDF_FONT, registerFonts } from './fonts.ts'

type ShelfPdfOptions = { config: ShelfConfig; language: Language; link: string }
type TextOptions = { size?: number; color?: string; isBold?: boolean; align?: 'left' | 'right'; maxWidth?: number }

const PAGE_WIDTH = 210
const MARGIN = 18
const RIGHT_EDGE = PAGE_WIDTH - MARGIN
const COLUMN_GAP = 14
const COLUMN_WIDTH = (PAGE_WIDTH - 2 * MARGIN - COLUMN_GAP) / 2
const PRICE_COLUMN = MARGIN + COLUMN_WIDTH + COLUMN_GAP
const ROW_HEIGHT = 6.6
const QR_SIZE = 30

const INK = '#17211d'
const MUTED = '#53605a'
const RULE = '#d9dfdc'
const ACCENT = '#1f6b4f'
const DRAWING_COLORS: DrawingColors = { text: INK, line: MUTED, floor: '#7f8c86' }

function renderDrawing(config: ShelfConfig, view: DrawingView, language: Language) {
  const container = document.createElement('div')
  const root = createRoot(container)
  flushSync(() =>
    root.render(
      <TranslationContext value={{ language, text: messages[language] }}>
        <ShelfDrawing config={config} view={view} colors={DRAWING_COLORS} fontFamily={PDF_FONT} hasGrain={false} />
      </TranslationContext>,
    ),
  )
  return { drawing: container.querySelector('svg')!, dispose: () => root.unmount() }
}

export async function createShelfPdf({ config, language, link }: ShelfPdfOptions): Promise<jsPDF> {
  const text = messages[language]
  const { formatPrice, formatCentimeters, formatMillimeters, formatDate } = createFormat(language)
  const price = calculatePrice(config)
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  await registerFonts(pdf)
  pdf.setProperties({ title: text.meta.title })
  pdf.setLanguage(language === 'pl' ? 'pl' : 'en-GB')

  const write = (content: string, x: number, y: number, options: TextOptions = {}) => {
    const { size = 10, color = INK, isBold = false, align = 'left', maxWidth } = options
    pdf.setFont(PDF_FONT, isBold ? 'bold' : 'normal')
    pdf.setFontSize(size)
    pdf.setTextColor(color)
    pdf.text(content.replaceAll('\u202f', '\u00a0'), x, y, { align, maxWidth })
  }
  const rule = (x: number, y: number, width: number) => {
    pdf.setDrawColor(RULE)
    pdf.setLineWidth(0.25)
    pdf.line(x, y, x + width, y)
  }
  const drawView = async (view: DrawingView, x: number, y: number, width: number, height: number) => {
    const { drawing, dispose } = renderDrawing(config, view, language)
    await pdf.svg(drawing, { x, y, width, height })
    dispose()
  }

  write(text.header.brand, MARGIN, 25, { size: 20, isBold: true })
  write(formatDate(new Date()), RIGHT_EDGE, 25, { color: MUTED, align: 'right' })
  rule(MARGIN, 31, PAGE_WIDTH - 2 * MARGIN)

  await drawView('front', MARGIN - 6, 36, 105, 102)
  await drawView('side', 104, 36, 105, 102)

  const tableTop = 152
  const parameters: [string, string][] = [
    [text.form.width, formatCentimeters(config.widthCm * 10)],
    [text.form.height, formatCentimeters(config.heightCm * 10)],
    [text.form.depth, formatCentimeters(config.depthCm * 10)],
    [text.form.material, text.materials[config.material]],
    [text.form.thickness, formatMillimeters(config.thicknessMm)],
    [text.form.columns, String(config.columns)],
    [text.form.shelves, String(config.shelves)],
    [text.form.back, config.hasBack ? text.form.yes : text.form.no],
  ]
  write(text.form.title, MARGIN, tableTop, { size: 12, isBold: true })
  parameters.forEach(([label, value], position) => {
    const y = tableTop + 8 + position * ROW_HEIGHT
    write(label, MARGIN, y, { color: MUTED })
    write(value, MARGIN + COLUMN_WIDTH, y, { align: 'right' })
  })

  write(text.price.title, PRICE_COLUMN, tableTop, { size: 12, isBold: true })
  write(formatPrice(price.gross), RIGHT_EDGE, tableTop, { size: 16, isBold: true, color: ACCENT, align: 'right' })
  PRICE_ROWS.filter((row) => price[row] > 0).forEach((row, position) => {
    const y = tableTop + 8 + position * ROW_HEIGHT
    write(text.price[row], PRICE_COLUMN, y, { color: MUTED })
    write(formatPrice(price[row]), RIGHT_EDGE, y, { align: 'right' })
  })

  const footerTop = 224
  rule(MARGIN, footerTop, PAGE_WIDTH - 2 * MARGIN)
  const { data, size } = encode(link, { border: 0 })
  const moduleSize = QR_SIZE / size
  pdf.setFillColor(INK)
  data.forEach((cells, row) =>
    cells.forEach((isDark, column) => {
      if (isDark) pdf.rect(MARGIN + column * moduleSize, footerTop + 8 + row * moduleSize, moduleSize, moduleSize, 'F')
    }),
  )
  pdf.link(MARGIN, footerTop + 8, QR_SIZE, QR_SIZE, { url: link })

  const noteLeft = MARGIN + QR_SIZE + 8
  const noteWidth = RIGHT_EDGE - noteLeft
  write(text.pdf.openShelf, noteLeft, footerTop + 12, { isBold: true })
  write(link, noteLeft, footerTop + 18, { size: 8, color: ACCENT, maxWidth: noteWidth })
  pdf.link(noteLeft, footerTop + 14, noteWidth, 9, { url: link })
  write(text.price.demo, noteLeft, footerTop + 31, { size: 9, color: MUTED })
  if (needsWallMount(config)) write(text.notices['wall-mount'], noteLeft, footerTop + 37, { size: 9, color: MUTED })

  return pdf
}

export async function downloadShelfPdf(options: ShelfPdfOptions) {
  const { widthCm, heightCm, depthCm } = options.config
  const pdf = await createShelfPdf(options)
  pdf.save(`${messages[options.language].pdf.fileName}-${widthCm}x${heightCm}x${depthCm}.pdf`)
}
