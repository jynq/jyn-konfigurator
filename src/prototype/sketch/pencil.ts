import { createRandom } from '../shared/belongings.ts'

export type Point = [x: number, y: number]

export function createPencil(seed: number, roughness = 1) {
  const random = createRandom(seed)
  const wobble = (amount: number) => (random() - 0.5) * 2 * amount * roughness
  const coordinates = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`

  const stroke = ([startX, startY]: Point, [endX, endY]: Point) => {
    const length = Math.hypot(endX - startX, endY - startY)
    const drift = Math.min(3.2, 0.6 + length / 130)
    const overshoot = Math.min(4, length * 0.03)
    const directionX = (endX - startX) / (length || 1)
    const directionY = (endY - startY) / (length || 1)
    const pass = () => {
      const bow = wobble(drift)
      const from: Point = [
        startX - directionX * overshoot * random() + wobble(0.9),
        startY - directionY * overshoot * random() + wobble(0.9),
      ]
      const to: Point = [
        endX + directionX * overshoot * random() + wobble(0.9),
        endY + directionY * overshoot * random() + wobble(0.9),
      ]
      const first: Point = [
        startX + (endX - startX) * 0.35 - directionY * bow,
        startY + (endY - startY) * 0.35 + directionX * bow,
      ]
      const second: Point = [
        startX + (endX - startX) * 0.7 + directionY * bow * 0.6,
        startY + (endY - startY) * 0.7 - directionX * bow * 0.6,
      ]
      return `M${coordinates(...from)}C${coordinates(...first)} ${coordinates(...second)} ${coordinates(...to)}`
    }
    return pass() + pass()
  }

  const shape = (points: Point[]) =>
    points.map((point, index) => stroke(point, points[(index + 1) % points.length])).join('')

  const box = (x: number, y: number, width: number, height: number) =>
    shape([
      [x, y],
      [x + width, y],
      [x + width, y + height],
      [x, y + height],
    ])

  const hatch = (x: number, y: number, width: number, height: number, gap: number) => {
    const slant = 0.55
    let path = ''
    let isForward = true
    for (let offset = -height * slant; offset < width; offset += gap) {
      const bottom: Point = [x + offset + wobble(1.5), y + height + wobble(1.5)]
      const top: Point = [x + offset + height * slant + wobble(1.5), y + wobble(1.5)]
      const [from, to] = isForward ? [bottom, top] : [top, bottom]
      path += `${path ? 'L' : 'M'}${coordinates(...from)}L${coordinates(...to)}`
      isForward = !isForward
    }
    return path
  }

  const circle = (x: number, y: number, radius: number) => {
    const points = Array.from({ length: 11 }, (_, index) => {
      const angle = (index / 9) * Math.PI * 2 - 1
      return [x + Math.cos(angle) * (radius + wobble(1.2)), y + Math.sin(angle) * (radius + wobble(1.2))] as Point
    })
    return points
      .map((point, index) => {
        if (index === 0) return `M${coordinates(...point)}`
        const previous = points[index - 1]
        const angle = ((index - 0.5) / 9) * Math.PI * 2 - 1
        const control: Point = [x + Math.cos(angle) * radius * 1.07, y + Math.sin(angle) * radius * 1.07]
        return previous ? `Q${coordinates(...control)} ${coordinates(...point)}` : ''
      })
      .join('')
  }

  return { stroke, shape, box, hatch, circle, random }
}
