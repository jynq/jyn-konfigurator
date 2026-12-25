import { BoxGeometry } from 'three'
import type { ShelfConfig } from '../shelf/config.ts'
import type { Part } from '../shelf/parts.ts'
import { TEXTURE_LENGTH_MM, TEXTURE_WIDTH_MM } from './woodTexture.ts'

export const BACK_THICKNESS = 4
export const SKIRTING_DEPTH = 18
const WALL_GAP = SKIRTING_DEPTH + 14
const SPREAD_FORWARD = 640
const FRONT_FACE_START = 16
const BACK_FACE_END = 24
const GOLDEN_RATIO = 0.618

const isUpright = ({ width, height }: Part) => height > width

export function buildBoardGeometry(part: Part, position: number): BoxGeometry {
  const geometry = new BoxGeometry(part.width, part.height, part.kind === 'back' ? BACK_THICKNESS : part.depth)
  const { position: points, normal, uv } = geometry.attributes
  const offset = (position * GOLDEN_RATIO) % 1
  for (let vertex = 0; vertex < points.count; vertex += 1) {
    const [x, y, z] = [points.getX(vertex), points.getY(vertex), points.getZ(vertex)]
    const facesFront = Math.abs(normal.getZ(vertex)) > 0.5
    const along = isUpright(part) ? y : x
    const across = facesFront ? (isUpright(part) ? x : y) : z
    uv.setXY(vertex, along / TEXTURE_LENGTH_MM + offset, across / TEXTURE_WIDTH_MM + offset)
  }
  return geometry
}

export function layPlywoodEdge(geometry: BoxGeometry, part: Part) {
  const { position: points, uv } = geometry.attributes
  for (let vertex = FRONT_FACE_START; vertex < BACK_FACE_END; vertex += 1) {
    const across = isUpright(part) ? points.getX(vertex) / part.width : points.getY(vertex) / part.height
    uv.setXY(vertex, 0, across + 0.5)
  }
}

export const shelfDistanceFromWall = (depthCm: number, spread: number) =>
  depthCm * 5 + WALL_GAP + spread * SPREAD_FORWARD

export function placeBoard(part: Part, config: ShelfConfig, spread: number) {
  const { widthCm, heightCm, depthCm, columns, shelves } = config
  const x = part.x + part.width / 2 - widthCm * 5
  const y = heightCm * 10 - part.y - part.height / 2
  const forward = part.kind === 'divider' ? 260 : 0
  return {
    x: x * (1 + spread * (0.22 + columns * 0.05)),
    y: y * (1 + spread * (0.12 + shelves * 0.02)),
    z: part.kind === 'back' ? -depthCm * 5 - BACK_THICKNESS / 2 - spread * 480 : spread * forward,
  }
}
