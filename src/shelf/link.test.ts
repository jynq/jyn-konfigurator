import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, type ShelfConfig } from './config.ts'
import { configFromSearch, configToSearch } from './link.ts'
import { normalizeShelf } from './rules.ts'

describe('shelf link', () => {
  it('writes readable parameters', () => {
    expect(configToSearch(DEFAULT_CONFIG)).toBe('?v=1&w=180&h=200&d=35&t=18&c=3&s=4&m=oak-board&b=1')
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
    expect(configFromSearch(configToSearch(config))).toEqual(config)
  })

  it.each(['', '?w=&h=abc&d=NaN&t=19&c=Infinity&s=1e9&m=gold&b=maybe', '?utm_source=portfolio'])(
    'falls back to the default shelf for "%s"',
    (search) => {
      expect(configFromSearch(search)).toEqual(DEFAULT_CONFIG)
    },
  )

  it('keeps out-of-range values safe after normalizing', () => {
    const { config } = normalizeShelf(configFromSearch('?w=99999&h=-3&c=500&s=77'))
    expect(config).toMatchObject({ widthCm: 240, heightCm: 40, columns: 6, shelves: 1 })
  })
})
