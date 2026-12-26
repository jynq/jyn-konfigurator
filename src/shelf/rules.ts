import { DIMENSION_RANGES, type Range, type ShelfConfig, type Thickness } from './config.ts'

const MAX_COLUMNS = 6
const MAX_SHELVES = 8
const MIN_COLUMN_WIDTH_MM = 200
const MIN_SHELF_GAP_MM = 150
const WALL_MOUNT_HEIGHT_CM = 120

export const MAX_SPAN_MM: Record<Thickness, number> = { 18: 800, 25: 1000 }

export type Adjustment =
  'columns-added-for-span' | 'columns-removed-for-width' | 'shelves-removed-for-height' | 'value-out-of-range'

export type NormalizedShelf = { config: ShelfConfig; adjustments: Adjustment[] }

const clamp = (value: number, { min, max }: Range) => Math.min(max, Math.max(min, value))

export function columnRange({ widthCm, thicknessMm }: Pick<ShelfConfig, 'widthCm' | 'thicknessMm'>): Range {
  const usableWidth = widthCm * 10 - thicknessMm
  return {
    min: Math.ceil(usableWidth / (MAX_SPAN_MM[thicknessMm] + thicknessMm)),
    max: Math.min(MAX_COLUMNS, Math.floor(usableWidth / (MIN_COLUMN_WIDTH_MM + thicknessMm))),
  }
}

export function shelfRange({ heightCm, thicknessMm }: Pick<ShelfConfig, 'heightCm' | 'thicknessMm'>): Range {
  const usableHeight = heightCm * 10 - thicknessMm
  return {
    min: 0,
    max: Math.min(MAX_SHELVES, Math.floor(usableHeight / (MIN_SHELF_GAP_MM + thicknessMm)) - 1),
  }
}

export const needsWallMount = ({ heightCm }: Pick<ShelfConfig, 'heightCm'>) => heightCm > WALL_MOUNT_HEIGHT_CM

function roundSizes(config: ShelfConfig): ShelfConfig {
  return {
    ...config,
    widthCm: Math.round(config.widthCm),
    heightCm: Math.round(config.heightCm),
    depthCm: Math.round(config.depthCm),
    columns: Math.round(config.columns),
    shelves: Math.round(config.shelves),
  }
}

export function normalizeShelf(config: ShelfConfig): NormalizedShelf {
  const requested = roundSizes(config)
  const widthCm = clamp(requested.widthCm, DIMENSION_RANGES.widthCm)
  const heightCm = clamp(requested.heightCm, DIMENSION_RANGES.heightCm)
  const depthCm = clamp(requested.depthCm, DIMENSION_RANGES.depthCm)
  const sized = { ...requested, widthCm, heightCm, depthCm }
  const columns = clamp(requested.columns, columnRange(sized))
  const shelves = clamp(requested.shelves, shelfRange(sized))

  const adjustments: Adjustment[] = []
  if (widthCm !== requested.widthCm || heightCm !== requested.heightCm || depthCm !== requested.depthCm)
    adjustments.push('value-out-of-range')
  if (columns > requested.columns) adjustments.push('columns-added-for-span')
  if (columns < requested.columns) adjustments.push('columns-removed-for-width')
  if (shelves < requested.shelves) adjustments.push('shelves-removed-for-height')

  return { config: { ...sized, columns, shelves }, adjustments }
}
