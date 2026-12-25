import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, DIMENSION_RANGES, type ShelfConfig } from '../shelf/config.ts'
import { buildCompartments, buildParts } from '../shelf/parts.ts'
import { normalizeShelf } from '../shelf/rules.ts'
import { buildBelongingsGeometry } from './belongingGeometry.ts'
import { arrangeBelongings } from './belongings.ts'
import { BACK_THICKNESS, placeBoard, shelfDistanceFromWall, SKIRTING_DEPTH } from './boards.ts'
import { advanceSpring, isSettled, settledAt } from './spring.ts'

const SHELVES: ShelfConfig[] = [
  DEFAULT_CONFIG,
  normalizeShelf({ ...DEFAULT_CONFIG, widthCm: 40, heightCm: 40, depthCm: 20, columns: 1, shelves: 0 }).config,
  normalizeShelf({ ...DEFAULT_CONFIG, widthCm: 240, heightCm: 240, depthCm: 60, columns: 6, shelves: 8 }).config,
]

describe('arrangeBelongings', () => {
  it.each(SHELVES)('fits everything inside $widthCm × $heightCm cm', (config) => {
    for (const compartment of buildCompartments(config)) {
      let previousEnd = 0
      for (const { x, width, height } of arrangeBelongings(compartment)) {
        expect(x).toBeGreaterThanOrEqual(previousEnd)
        expect(x + width).toBeLessThanOrEqual(compartment.width)
        expect(height).toBeLessThan(compartment.height)
        previousEnd = x + width
      }
    }
  })

  it('keeps the same things in a compartment', () => {
    const [compartment] = buildCompartments(DEFAULT_CONFIG)
    expect(arrangeBelongings(compartment)).toEqual(arrangeBelongings(compartment))
  })
})

it.each(SHELVES)('builds one geometry per filled compartment for $widthCm cm', (config) => {
  for (const compartment of buildCompartments(config)) {
    const belongings = arrangeBelongings(compartment)
    if (belongings.length === 0) continue
    const { color, position } = buildBelongingsGeometry(belongings, config.depthCm * 10).attributes
    expect(color.count).toBe(position.count)
  }
})

describe('placeBoard', () => {
  const board = (id: string) => buildParts(DEFAULT_CONFIG).find((part) => part.id === id)!

  it('puts a closed shelf on the floor, centred', () => {
    expect(placeBoard(board('side-left'), DEFAULT_CONFIG, 0)).toEqual({ x: -891, y: 1000, z: 0 })
    expect(placeBoard(board('bottom'), DEFAULT_CONFIG, 0)).toEqual({ x: 0, y: 9, z: 0 })
  })

  it('moves the boards away from each other', () => {
    expect(placeBoard(board('side-left'), DEFAULT_CONFIG, 1).x).toBeLessThan(-891)
    expect(placeBoard(board('top'), DEFAULT_CONFIG, 1).y).toBeGreaterThan(1991)
    expect(placeBoard(board('back'), DEFAULT_CONFIG, 1).z).toBeLessThan(-600)
  })

  it.each([-0.05, 0, 0.05, 1])('keeps the back in front of the skirting board at spread %d', (spread) => {
    const back = placeBoard(board('back'), DEFAULT_CONFIG, spread).z - BACK_THICKNESS / 2
    expect(shelfDistanceFromWall(DEFAULT_CONFIG.depthCm, spread) + back).toBeGreaterThan(SKIRTING_DEPTH)
  })
})

it('settles the spring exactly on its target', () => {
  const { min, max } = DIMENSION_RANGES.widthCm
  let spring = settledAt(min)
  for (let frame = 0; frame < 180; frame += 1) spring = advanceSpring(spring, max, 1 / 60)
  expect(isSettled(spring, max)).toBe(true)
})
