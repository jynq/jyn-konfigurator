import * as z from 'zod/mini'
import { DEFAULT_CONFIG, MATERIALS, THICKNESSES, type ShelfConfig, type Thickness } from './config.ts'
import { DEFAULT_WALL_COLOR, WALL_COLORS, type WallColor } from './walls.ts'

const LINK_VERSION = '1'

const numberOr = (fallback: number) =>
  z.catch(
    z.pipe(
      z.string().check(z.regex(/^-?\d+(\.\d+)?$/)),
      z.pipe(
        z.transform((value: string) => Number(value)),
        z.number(),
      ),
    ),
    fallback,
  )

const linkSchema = z.object({
  w: numberOr(DEFAULT_CONFIG.widthCm),
  h: numberOr(DEFAULT_CONFIG.heightCm),
  d: numberOr(DEFAULT_CONFIG.depthCm),
  t: numberOr(DEFAULT_CONFIG.thicknessMm),
  c: numberOr(DEFAULT_CONFIG.columns),
  s: numberOr(DEFAULT_CONFIG.shelves),
  m: z.catch(z.enum(MATERIALS), DEFAULT_CONFIG.material),
  b: z.catch(z.enum(['0', '1']), DEFAULT_CONFIG.hasBack ? '1' : '0'),
  r: z.catch(z.enum(WALL_COLORS), DEFAULT_WALL_COLOR),
})

const isThickness = (value: number): value is Thickness => THICKNESSES.some((thickness) => thickness === value)

const readLink = (search: string) => linkSchema.parse(Object.fromEntries(new URLSearchParams(search)))

export function configToSearch(config: ShelfConfig, wallColor: WallColor): string {
  const parameters = new URLSearchParams({
    v: LINK_VERSION,
    w: String(config.widthCm),
    h: String(config.heightCm),
    d: String(config.depthCm),
    t: String(config.thicknessMm),
    c: String(config.columns),
    s: String(config.shelves),
    m: config.material,
    b: config.hasBack ? '1' : '0',
    r: wallColor,
  })
  return `?${parameters}`
}

export function configFromSearch(search: string): ShelfConfig {
  const link = readLink(search)
  return {
    widthCm: link.w,
    heightCm: link.h,
    depthCm: link.d,
    thicknessMm: isThickness(link.t) ? link.t : DEFAULT_CONFIG.thicknessMm,
    columns: link.c,
    shelves: link.s,
    material: link.m,
    hasBack: link.b === '1',
  }
}

export function wallColorFromSearch(search: string): WallColor {
  return readLink(search).r
}
