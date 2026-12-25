import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, type ShelfConfig } from './config.ts'
import { configFromSearch, configToSearch, wallColorFromSearch } from './link.ts'
import { normalizeShelf } from './rules.ts'
import { DEFAULT_WALL_COLOR } from './walls.ts'

describe('shelf link', () => {
  it('writes readable parameters', () => {
    expect(configToSearch(DEFAULT_CONFIG, 'rose')).toBe('?v=1&w=180&h=200&d=35&t=18&c=3&s=4&m=oak-board&b=1&r=rose')
  })

  it('restores exactly the same shelf', () => {
    const config: ShelfConfig = {
      widthCm: 97,
      heightCm: 143,
      depthCm: 28,
      thicknessMm: 25,
      columns: 2,
      shelves: 0,
      material: 'birch-plywood',
      hasBack: false,
    }
    expect(configFromSearch(configToSearch(config, DEFAULT_WALL_COLOR))).toEqual(config)
  })

  it.each(['', '?w=&h=abc&d=NaN&t=19&c=Infinity&s=1e9&m=gold&b=maybe', '?utm_source=portfolio'])(
    'falls back to the default shelf for "%s"',
    (search) => {
      expect(configFromSearch(search)).toEqual(DEFAULT_CONFIG)
    },
  )

  it.each([
    ['?r=chalk', 'chalk'],
    ['?w=100', DEFAULT_WALL_COLOR],
    ['?r=neon', DEFAULT_WALL_COLOR],
  ])('reads the wall color from "%s"', (search, wallColor) => {
    expect(wallColorFromSearch(search)).toBe(wallColor)
  })

  it('keeps out-of-range values safe after normalizing', () => {
    const { config } = normalizeShelf(configFromSearch('?w=99999&h=-3&c=500&s=77'))
    expect(config).toMatchObject({ widthCm: 240, heightCm: 40, columns: 6, shelves: 1 })
  })
})
