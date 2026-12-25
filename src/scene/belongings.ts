import type { Compartment } from '../shelf/parts.ts'
import { createRandom } from './random.ts'

const SIZES = {
  stack: { width: 230, height: 125 },
  vase: { width: 110, height: 300 },
  plant: { width: 200, height: 270 },
  basket: { width: 300, height: 195 },
  bowl: { width: 210, height: 95 },
  frame: { width: 170, height: 220 },
  clock: { width: 130, height: 145 },
}

type OrnamentKind = keyof typeof SIZES
export type BelongingKind = 'book' | OrnamentKind
export type Belonging = {
  kind: BelongingKind
  x: number
  width: number
  height: number
  color: string
  accent: string
  leanDegrees: number
}

const COLORS = ['#e2543e', '#f0b541', '#2f7f80', '#f3e6cf', '#2b3a55', '#8fb8a4', '#dc8fa0', '#f7f3ea']
const ORNAMENTS = Object.keys(SIZES) as OrnamentKind[]
const SIDE_MARGIN = 28
const HEADROOM = 24
const ITEM_GAP = 46
const BOOK_GAP = 1.5
const LEANING_BOOK = { degrees: 9, shift: 34, room: 70 }

export function arrangeBelongings({ column, row, width, height }: Compartment): Belonging[] {
  const random = createRandom(column * 31 + row * 7 + 5)
  const belongings: Belonging[] = []
  const end = width - SIDE_MARGIN
  let cursor = SIDE_MARGIN

  const pickColors = () => {
    const position = Math.floor(random() * COLORS.length)
    return { color: COLORS[position], accent: COLORS[(position + 3) % COLORS.length] }
  }

  const addBooks = () => {
    const limit = cursor + (end - cursor) * (0.42 + random() * 0.25)
    while (true) {
      const bookWidth = 20 + random() * 26
      const bookHeight = Math.min(height - HEADROOM, 175 + random() * 110)
      const colors = pickColors()
      if (cursor + bookWidth > limit) break
      belongings.push({ kind: 'book', x: cursor, width: bookWidth, height: bookHeight, leanDegrees: 0, ...colors })
      cursor += bookWidth + BOOK_GAP
    }
    const lastBook = belongings.at(-1)
    if (lastBook && cursor + LEANING_BOOK.room < end) {
      lastBook.leanDegrees = LEANING_BOOK.degrees
      lastBook.x += LEANING_BOOK.shift
      cursor += LEANING_BOOK.shift
    }
    cursor += ITEM_GAP
  }

  const addOrnament = () => {
    const offset = Math.floor(random() * ORNAMENTS.length)
    const colors = pickColors()
    const kind = ORNAMENTS.map((_, position) => ORNAMENTS[(position + offset) % ORNAMENTS.length]).find(
      (candidate) =>
        SIZES[candidate].height <= height - HEADROOM &&
        cursor + SIZES[candidate].width <= end &&
        belongings.every((belonging) => belonging.kind !== candidate),
    )
    if (!kind) return
    belongings.push({ kind, x: cursor, leanDegrees: 0, ...SIZES[kind], ...colors })
    cursor += SIZES[kind].width + ITEM_GAP
  }

  if ((column + row) % 2 === 0) {
    addBooks()
    addOrnament()
    return belongings
  }

  addOrnament()
  if (random() > 0.35) addOrnament()
  const freeSpace = Math.max(0, end - (cursor - ITEM_GAP))
  const shift = freeSpace * random() * 0.8
  return belongings.map((belonging) => ({ ...belonging, x: belonging.x + shift }))
}
