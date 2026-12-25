import { Shape } from 'three'

const FLOOR_SIZE = 1024
const FLOOR_BOARDS = 8
const RUG_WIDTH = 640
const RUG_HEIGHT = 256
const RUG_STRIPES = [22, 46, 198, 222]

export function drawFloor(canvas: HTMLCanvasElement, color: string) {
  canvas.width = FLOOR_SIZE
  canvas.height = FLOOR_SIZE
  const context = canvas.getContext('2d')!
  const boardWidth = FLOOR_SIZE / FLOOR_BOARDS
  for (let board = 0; board < FLOOR_BOARDS; board += 1) {
    const joint = (board * 397) % FLOOR_SIZE
    const starts = [joint - FLOOR_SIZE, joint - FLOOR_SIZE / 2, joint, joint + FLOOR_SIZE / 2]
    starts.forEach((start, plank) => {
      const tint = (board + plank) % 2 ? 'white' : 'black'
      const strength = ((board * 5 + (plank % 2) * 3) % 7) + 1
      context.fillStyle = `color-mix(in oklab, ${color}, ${tint} ${strength}%)`
      context.fillRect(board * boardWidth, start, boardWidth, FLOOR_SIZE / 2)
      context.fillStyle = `color-mix(in oklab, ${color}, black 32%)`
      context.fillRect(board * boardWidth, start, boardWidth, 3)
    })
    context.fillRect(board * boardWidth, 0, 3, FLOOR_SIZE)
  }
}

export function drawRug(canvas: HTMLCanvasElement, color: string) {
  canvas.width = RUG_WIDTH
  canvas.height = RUG_HEIGHT
  const context = canvas.getContext('2d')!
  context.fillStyle = color
  context.fillRect(0, 0, RUG_WIDTH, RUG_HEIGHT)
  context.fillStyle = `color-mix(in oklab, ${color}, black 22%)`
  for (const top of RUG_STRIPES) context.fillRect(0, top, RUG_WIDTH, 11)
}

export function buildSunPatch(): Shape[] {
  const columns = [
    { left: 0, drop: 0 },
    { left: 0.53, drop: 0.14 },
  ]
  const panes = [
    { top: 0, height: 0.52 },
    { top: 0.57, height: 0.68 },
  ]
  return columns.flatMap(({ left, drop }) =>
    panes.map(({ top, height }) => {
      const shape = new Shape()
      shape.moveTo(left, -drop - top)
      shape.lineTo(left + 0.47, -drop - top - 0.14)
      shape.lineTo(left + 0.47, -drop - top - 0.14 - height)
      shape.lineTo(left, -drop - top - height)
      return shape
    }),
  )
}
