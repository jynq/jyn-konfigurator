import type { ShelfConfig } from './config.ts'

export type PartKind = 'side' | 'top' | 'bottom' | 'divider' | 'shelf' | 'back'

export type Part = {
  id: string
  kind: PartKind
  x: number
  y: number
  width: number
  height: number
  depth: number
}

export type Compartment = {
  id: string
  column: number
  row: number
  x: number
  y: number
  width: number
  height: number
}

const sequence = (length: number) => Array.from({ length }, (_, position) => position)

function measure(config: ShelfConfig) {
  const { thicknessMm: thickness, columns, shelves } = config
  const width = config.widthCm * 10
  const height = config.heightCm * 10
  const innerWidth = width - 2 * thickness
  const innerHeight = height - 2 * thickness
  const columnWidth = (innerWidth - (columns - 1) * thickness) / columns
  const shelfGap = (innerHeight - shelves * thickness) / (shelves + 1)
  const columnLeft = (column: number) => thickness + column * (columnWidth + thickness)
  const rowTop = (row: number) => thickness + row * (shelfGap + thickness)
  return { width, height, innerWidth, innerHeight, columnWidth, shelfGap, columnLeft, rowTop }
}

export function buildCompartments(config: ShelfConfig): Compartment[] {
  const { columnWidth, shelfGap, columnLeft, rowTop } = measure(config)
  return sequence(config.columns).flatMap((column) =>
    sequence(config.shelves + 1).map((row) => ({
      id: `${column + 1}-${row + 1}`,
      column,
      row,
      x: columnLeft(column),
      y: rowTop(row),
      width: columnWidth,
      height: shelfGap,
    })),
  )
}

export function buildParts(config: ShelfConfig): Part[] {
  const { thicknessMm: thickness, columns, shelves, hasBack } = config
  const depth = config.depthCm * 10
  const { width, height, innerWidth, innerHeight, columnWidth, shelfGap, columnLeft, rowTop } = measure(config)

  const parts: Part[] = [
    { id: 'side-left', kind: 'side', x: 0, y: 0, width: thickness, height, depth },
    { id: 'side-right', kind: 'side', x: width - thickness, y: 0, width: thickness, height, depth },
    { id: 'top', kind: 'top', x: thickness, y: 0, width: innerWidth, height: thickness, depth },
    { id: 'bottom', kind: 'bottom', x: thickness, y: height - thickness, width: innerWidth, height: thickness, depth },
  ]

  for (const divider of sequence(columns - 1))
    parts.push({
      id: `divider-${divider + 1}`,
      kind: 'divider',
      x: columnLeft(divider) + columnWidth,
      y: thickness,
      width: thickness,
      height: innerHeight,
      depth,
    })

  for (const column of sequence(columns))
    for (const shelf of sequence(shelves))
      parts.push({
        id: `shelf-${column + 1}-${shelf + 1}`,
        kind: 'shelf',
        x: columnLeft(column),
        y: rowTop(shelf) + shelfGap,
        width: columnWidth,
        height: thickness,
        depth,
      })

  if (hasBack) parts.push({ id: 'back', kind: 'back', x: 0, y: 0, width, height, depth: 0 })

  return parts
}
