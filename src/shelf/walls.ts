export const WALL_COLORS = ['petrol', 'rose', 'mustard', 'chalk'] as const

export type WallColor = (typeof WALL_COLORS)[number]

export const DEFAULT_WALL_COLOR: WallColor = 'petrol'

export type RoomPalette = { wall: string; floor: string; rug: string; armchair: string }

export const ROOM_PALETTES: Record<WallColor, RoomPalette> = {
  petrol: { wall: '#2f6468', floor: '#c98f5c', rug: '#e9dcc4', armchair: '#e3a33a' },
  rose: { wall: '#e0a79d', floor: '#b9794c', rug: '#f6ece0', armchair: '#2f6f73' },
  mustard: { wall: '#dfae45', floor: '#a4683f', rug: '#f4ead6', armchair: '#c9523a' },
  chalk: { wall: '#e9e6df', floor: '#cfa273', rug: '#d9694b', armchair: '#33586b' },
}
