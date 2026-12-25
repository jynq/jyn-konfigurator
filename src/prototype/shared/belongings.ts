import type { ShelfConfig } from '../../shelf/config.ts'

export type BelongingKind = 'book' | 'stack' | 'vase' | 'plant' | 'basket' | 'bowl' | 'frame' | 'clock'
export type Belonging = {
  id: string
  kind: BelongingKind
  x: number
  width: number
  height: number
  tone: number
  lean: number
}
export type Compartment = { id: string; x: number; y: number; width: number; height: number; belongings: Belonging[] }

export const TONES = ['#e2543e', '#f0b541', '#2f7f80', '#f3e6cf', '#2b3a55', '#8fb8a4', '#dc8fa0', '#f7f3ea']

const SIZES: Record<Exclude<BelongingKind, 'book'>, { width: number; height: number }> = {
  stack: { width: 230, height: 125 },
  vase: { width: 110, height: 300 },
  plant: { width: 200, height: 270 },
  basket: { width: 300, height: 195 },
  bowl: { width: 210, height: 95 },
  frame: { width: 170, height: 220 },
  clock: { width: 130, height: 145 },
}
const KINDS = Object.keys(SIZES) as (keyof typeof SIZES)[]
const SIDE_MARGIN = 28

export function createRandom(seed: number) {
  let state = (seed * 2654435761) >>> 0 || 1
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

function arrange(column: number, row: number, width: number, height: number): Belonging[] {
  const random = createRandom(column * 31 + row * 7 + 5)
  const belongings: Belonging[] = []
  let cursor = SIDE_MARGIN
  const end = width - SIDE_MARGIN
  const startsWithBooks = (column + row) % 2 === 0

  const addBooks = (share: number) => {
    const limit = Math.min(end, cursor + (end - SIDE_MARGIN) * share)
    let position = 0
    while (position < 24) {
      const bookWidth = 20 + random() * 26
      const bookHeight = Math.min(height - 24, 175 + random() * 110)
      const tone = Math.floor(random() * TONES.length)
      if (cursor + bookWidth > limit) break
      belongings.push({
        id: `book-${belongings.length}`,
        kind: 'book',
        x: cursor,
        width: bookWidth,
        height: bookHeight,
        tone,
        lean: 0,
      })
      cursor += bookWidth + 1.5
      position += 1
    }
    const last = belongings.at(-1)
    if (last && cursor + 60 < end) {
      last.lean = 9
      last.x += 34
      cursor += 44
    }
    cursor += 34
  }

  const addThing = () => {
    const offset = Math.floor(random() * KINDS.length)
    const tone = Math.floor(random() * TONES.length)
    const kind = KINDS.map((_, index) => KINDS[(index + offset) % KINDS.length]).find(
      (candidate) =>
        SIZES[candidate].height < height - 14 &&
        cursor + SIZES[candidate].width <= end &&
        !belongings.some((belonging) => belonging.kind === candidate),
    )
    if (!kind) return
    const size = SIZES[kind]
    belongings.push({ id: `${kind}-${belongings.length}`, kind, x: cursor, ...size, tone, lean: 0 })
    cursor += size.width + 46
  }

  if (startsWithBooks) {
    addBooks(0.42 + random() * 0.25)
    addThing()
  } else {
    addThing()
    if (random() > 0.35) addThing()
  }
  if (!startsWithBooks) {
    const shift = Math.max(0, end - (cursor - 46)) * random() * 0.8
    belongings.forEach((belonging) => (belonging.x += shift))
  }
  return belongings
}

export function buildCompartments(config: ShelfConfig): Compartment[] {
  const { thicknessMm: thickness, columns, shelves } = config
  const innerWidth = config.widthCm * 10 - 2 * thickness
  const innerHeight = config.heightCm * 10 - 2 * thickness
  const width = (innerWidth - (columns - 1) * thickness) / columns
  const height = (innerHeight - shelves * thickness) / (shelves + 1)
  return Array.from({ length: columns * (shelves + 1) }, (_, index) => {
    const column = index % columns
    const row = shelves - Math.floor(index / columns)
    return {
      id: `${column}-${row}`,
      x: thickness + column * (width + thickness),
      y: thickness + row * (height + thickness),
      width,
      height,
      belongings: arrange(column, row, width, height),
    }
  })
}
