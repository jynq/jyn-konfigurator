import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, DIMENSION_RANGES, MATERIALS, THICKNESSES, type ShelfConfig } from './config.ts'
import { buildParts } from './parts.ts'
import { calculatePrice } from './price.ts'
import { MAX_SPAN_MM, columnRange, needsWallMount, normalizeShelf, shelfRange } from './rules.ts'

const configWith = (changes: Partial<ShelfConfig>): ShelfConfig => ({ ...DEFAULT_CONFIG, ...changes })
const grossOf = (changes: Partial<ShelfConfig>) => calculatePrice(configWith(changes)).gross

describe('normalizeShelf', () => {
  it('leaves the default shelf untouched', () => {
    expect(normalizeShelf(DEFAULT_CONFIG)).toEqual({ config: DEFAULT_CONFIG, adjustments: [] })
  })

  it('adds a column when a shelf would be too long', () => {
    const { config, adjustments } = normalizeShelf(configWith({ widthCm: 200, columns: 2 }))
    expect(config.columns).toBe(3)
    expect(adjustments).toEqual(['columns-added-for-span'])
  })

  it('allows longer shelves on a thicker board', () => {
    expect(normalizeShelf(configWith({ widthCm: 200, columns: 2, thicknessMm: 25 })).config.columns).toBe(2)
  })

  it('removes columns and shelves that no longer fit', () => {
    const { config, adjustments } = normalizeShelf(configWith({ widthCm: 45, heightCm: 40 }))
    expect(config).toMatchObject({ columns: 1, shelves: 1 })
    expect(adjustments).toEqual(['columns-removed-for-width', 'shelves-removed-for-height'])
  })

  it('brings dimensions back into range', () => {
    const { config, adjustments } = normalizeShelf(configWith({ widthCm: 999, heightCm: -5, depthCm: 30.4 }))
    expect(config).toMatchObject({ widthCm: 240, heightCm: 40, depthCm: 30 })
    expect(adjustments).toContain('value-out-of-range')
  })

  it('rounds fractions without reporting an adjustment', () => {
    const { config, adjustments } = normalizeShelf(configWith({ widthCm: 100.4, columns: 1.6, shelves: 3.2 }))
    expect(config).toMatchObject({ widthCm: 100, columns: 2, shelves: 3 })
    expect(adjustments).toEqual([])
  })

  it('keeps every size within the span and gap limits', () => {
    const { widthCm, heightCm } = DIMENSION_RANGES
    const violations: string[] = []
    for (const thicknessMm of THICKNESSES) {
      for (let width = widthCm.min; width <= widthCm.max; width++) {
        const range = columnRange({ widthCm: width, thicknessMm })
        if (range.min < 1 || range.min > range.max) violations.push(`range ${width}/${thicknessMm}`)
        for (const columns of [range.min, range.max]) {
          const columnWidth = (width * 10 - (columns + 1) * thicknessMm) / columns
          if (columnWidth > MAX_SPAN_MM[thicknessMm] || columnWidth < 200)
            violations.push(`column ${width}/${thicknessMm}`)
        }
      }
      for (let height = heightCm.min; height <= heightCm.max; height++) {
        const { max } = shelfRange({ heightCm: height, thicknessMm })
        const gap = (height * 10 - (max + 2) * thicknessMm) / (max + 1)
        if (max < 0 || gap < 150) violations.push(`gap ${height}/${thicknessMm}`)
      }
    }
    expect(violations).toEqual([])
  })
})

it('asks for a wall mount only above 120 cm', () => {
  expect(needsWallMount({ heightCm: 120 })).toBe(false)
  expect(needsWallMount({ heightCm: 121 })).toBe(true)
})

describe('buildParts', () => {
  it('builds the default shelf from 18 boards and a back panel', () => {
    const parts = buildParts(DEFAULT_CONFIG)
    expect(parts.filter(({ kind }) => kind !== 'back')).toHaveLength(18)
    expect(parts.filter(({ kind }) => kind === 'back')).toHaveLength(1)
    expect(parts.find(({ id }) => id === 'shelf-1-1')).toMatchObject({ x: 18, width: 576 })
  })

  it('fills the full width without gaps', () => {
    const lastShelf = buildParts(DEFAULT_CONFIG).find(({ id }) => id === 'shelf-3-4')!
    expect(lastShelf.x + lastShelf.width).toBeCloseTo(1800 - 18)
  })
})

describe('calculatePrice', () => {
  it('prices the default shelf', () => {
    expect(calculatePrice(DEFAULT_CONFIG)).toEqual({
      board: 601_09,
      edges: 110_21,
      assembly: 216_00,
      back: 100_80,
      fixedFee: 180_00,
      margin: 362_43,
      net: 1570_53,
      vat: 361_22,
      gross: 1931_75,
    })
  })

  it('charges nothing for a missing back', () => {
    expect(calculatePrice(configWith({ hasBack: false })).back).toBe(0)
  })

  it('grows with size, thickness and material class', () => {
    expect(grossOf({ widthCm: 181 })).toBeGreaterThan(grossOf({}))
    expect(grossOf({ thicknessMm: 25 })).toBeGreaterThan(grossOf({}))
    const pricesByMaterial = MATERIALS.map((material) => grossOf({ material }))
    expect(pricesByMaterial).toEqual(pricesByMaterial.toSorted((first, second) => first - second))
  })

  it.each([
    { widthCm: 40, heightCm: 40, depthCm: 20, columns: 1, shelves: 0 },
    { widthCm: 240, heightCm: 240, depthCm: 60, columns: 6, shelves: 8 },
  ])('adds up to whole grosze at $widthCm cm', (changes) => {
    const { net, vat, gross, margin, ...costs } = calculatePrice(configWith(changes))
    const cost = costs.board + costs.edges + costs.assembly + costs.back + costs.fixedFee
    expect(cost + margin).toBe(net)
    expect(net + vat).toBe(gross)
    expect(Object.values(costs).every(Number.isInteger)).toBe(true)
  })
})
