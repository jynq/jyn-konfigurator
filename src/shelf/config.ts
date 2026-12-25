export const MATERIALS = ['white-board', 'oak-board', 'birch-plywood', 'solid-oak'] as const
export const THICKNESSES = [18, 25] as const

export type Material = (typeof MATERIALS)[number]
export type Thickness = (typeof THICKNESSES)[number]

export type ShelfConfig = {
  widthCm: number
  heightCm: number
  depthCm: number
  thicknessMm: Thickness
  columns: number
  shelves: number
  material: Material
  hasBack: boolean
}

export type Range = { min: number; max: number }

export const DIMENSION_RANGES = {
  widthCm: { min: 40, max: 240 },
  heightCm: { min: 40, max: 240 },
  depthCm: { min: 20, max: 60 },
} satisfies Record<string, Range>

export const DEFAULT_CONFIG: ShelfConfig = {
  widthCm: 180,
  heightCm: 200,
  depthCm: 35,
  thicknessMm: 18,
  columns: 3,
  shelves: 4,
  material: 'oak-board',
  hasBack: true,
}
