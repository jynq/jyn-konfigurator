import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  LatheGeometry,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Belonging, BelongingKind } from './belongings.ts'
import { createRandom } from './random.ts'

type Placement = { x?: number; y?: number; z?: number; rotation?: Euler | Quaternion; scale?: Vector3 }
type Model = (belonging: Belonging, reach: number) => BufferGeometry[]

const PAPER = '#f6efdf'
const DARK_WOOD = '#33271d'
const GREENS = ['#2b6b45', '#3f8f5b']
const FRUIT = [
  { x: -38, z: 20, color: '#e9a13b' },
  { x: 6, z: -14, color: '#d8583c' },
  { x: 42, z: 18, color: '#a9b84c' },
]
const STACKED_BOOKS = [
  { length: 230, thickness: 36 },
  { length: 205, thickness: 28 },
  { length: 215, thickness: 32 },
]
const VASE_PROFILE = [0, 0, 30, 0, 50, 35, 52, 70, 34, 118, 17, 135, 20, 152, 14, 150, 12, 130]
const POT_PROFILE = [0, 0, 48, 0, 62, 98, 68, 98, 68, 112, 56, 112, 54, 90, 0, 90]
const BOWL_PROFILE = [0, 0, 42, 0, 42, 8, 90, 42, 104, 82, 97, 82, 82, 46, 0, 14]
const UP = new Vector3(0, 1, 0)
const FACING_FRONT = new Euler(Math.PI / 2, 0, 0)
const MAX_REACH = 190
const MAX_BASKET_DEPTH = 240

function paint(geometry: BufferGeometry, color: string, placement: Placement = {}): BufferGeometry {
  const { x = 0, y = 0, z = 0, rotation = new Euler(), scale = new Vector3(1, 1, 1) } = placement
  const quaternion = rotation instanceof Quaternion ? rotation : new Quaternion().setFromEuler(rotation)
  geometry.applyMatrix4(new Matrix4().compose(new Vector3(x, y, z), quaternion, scale))
  const { r, g, b } = new Color(color)
  const colors = Array.from({ length: geometry.attributes.position.count }, () => [r, g, b]).flat()
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return geometry
}

function turn(profile: number[]) {
  const points = Array.from(
    { length: profile.length / 2 },
    (_, position) => new Vector2(profile[position * 2], profile[position * 2 + 1]),
  )
  return new LatheGeometry(points, 28)
}

function growStems(count: number, baseHeight: number, tipOf: (angle: number) => Vector3) {
  return Array.from({ length: count }, (_, position) => {
    const angle = (position / count) * Math.PI * 3.2
    const base = new Vector3(0, baseHeight, 0)
    const tip = tipOf(angle)
    const length = base.distanceTo(tip)
    const direction = tip.clone().sub(base).normalize()
    return {
      angle,
      tip,
      length,
      middle: base.lerp(tip, 0.5),
      rotation: new Quaternion().setFromUnitVectors(UP, direction),
    }
  })
}

const MODELS: Record<BelongingKind, Model> = {
  book: ({ width, height, color }, reach) => [
    paint(new BoxGeometry(width, height, reach), color, { y: height / 2 }),
    paint(new BoxGeometry(width - 6, height, reach - 12), PAPER, { y: height / 2 + 0.5, z: -7 }),
    paint(new BoxGeometry(width + 0.6, 8, reach + 0.6), PAPER, { y: height * 0.82 }),
  ],
  stack: ({ color, accent }, reach) =>
    STACKED_BOOKS.map(({ length, thickness }, position) => {
      const below = STACKED_BOOKS.slice(0, position).reduce((total, book) => total + book.thickness, 0)
      return paint(new BoxGeometry(length, thickness, reach - 20), [color, accent, PAPER][position], {
        y: below + thickness / 2,
        rotation: new Euler(0, (position - 1) * 0.09, 0),
      })
    }),
  vase: ({ color, height }) => {
    const random = createRandom(height)
    const stems = growStems(
      6,
      130,
      (angle) => new Vector3(Math.cos(angle) * 28, 225 + random() * 65, Math.sin(angle) * 28),
    )
    return [
      paint(turn(VASE_PROFILE), color),
      ...stems.flatMap(({ tip, length, middle, rotation }) => [
        paint(new CylinderGeometry(1.6, 1.6, length, 6), '#7a5a3a', { ...middle, rotation }),
        paint(new SphereGeometry(9, 12, 8), '#fbeee2', { ...tip }),
      ]),
    ]
  },
  plant: ({ color, height }) => {
    const random = createRandom(height)
    const stems = growStems(13, 90, (angle) => {
      const distance = 30 + random() * 34
      return new Vector3(Math.cos(angle) * distance, 160 + random() * 60, Math.sin(angle) * distance)
    })
    return [
      paint(turn(POT_PROFILE), color),
      ...stems.flatMap(({ angle, tip, length, middle, rotation }, position) => [
        paint(new CylinderGeometry(1.6, 1.6, length, 6), GREENS[0], { ...middle, rotation }),
        paint(new SphereGeometry(34, 14, 10), GREENS[position % 2], {
          ...tip,
          rotation: rotation.clone().multiply(new Quaternion().setFromAxisAngle(UP, angle)),
          scale: new Vector3(0.72, 1.45, 0.16),
        }),
      ]),
    ]
  },
  basket: ({ width }, reach) => {
    const depth = Math.min(reach + 50, MAX_BASKET_DEPTH)
    const rows = Array.from({ length: 7 }, (_, row) =>
      paint(new BoxGeometry(width - 26 + row * 4, 25, depth - 16 + row * 3), row % 2 ? '#c4924f' : '#d9ac6c', {
        y: 14 + row * 26,
      }),
    )
    const handle = paint(new TorusGeometry(30, 6, 8, 20, Math.PI), '#70471f', {
      y: 150,
      z: depth / 2,
      rotation: new Euler(0, 0, Math.PI),
    })
    return [...rows, handle]
  },
  bowl: ({ color }) => [
    paint(turn(BOWL_PROFILE), color),
    ...FRUIT.map(({ x, z, color: fruitColor }) => paint(new SphereGeometry(30, 18, 12), fruitColor, { x, y: 66, z })),
  ],
  frame: ({ width, height, color, accent }) => {
    const layers = [
      paint(new BoxGeometry(width, height, 8), DARK_WOOD, { y: height / 2 }),
      paint(new BoxGeometry(width - 24, height - 24, 8), PAPER, { y: height / 2, z: 2 }),
      paint(new BoxGeometry(width - 62, height - 62, 8), color, { y: height / 2, z: 4 }),
      paint(new CylinderGeometry(22, 22, 8, 24), accent, { x: 14, y: height * 0.6, z: 6, rotation: FACING_FRONT }),
    ]
    return layers.map((layer) => layer.rotateX(-0.12))
  },
  clock: ({ color }) => [
    paint(new CylinderGeometry(62, 62, 44, 32), color, { y: 76, rotation: FACING_FRONT }),
    paint(new CylinderGeometry(49, 49, 4, 32), PAPER, { y: 76, z: 22, rotation: FACING_FRONT }),
    paint(new BoxGeometry(5, 34, 3), DARK_WOOD, { y: 90, z: 26 }),
    paint(new BoxGeometry(25, 5, 3), DARK_WOOD, { x: 11, y: 76, z: 26 }),
    ...[-1, 1].map((side) =>
      paint(new CylinderGeometry(5, 5, 34, 8), DARK_WOOD, {
        x: side * 36,
        y: 14,
        rotation: new Euler(0, 0, side * 0.5),
      }),
    ),
  ],
}

export function buildBelongingsGeometry(belongings: Belonging[], shelfDepth: number): BufferGeometry {
  const reach = Math.min(shelfDepth - 60, MAX_REACH)
  const pieces = belongings.flatMap((belonging) =>
    MODELS[belonging.kind](belonging, reach).map((piece) =>
      piece
        .translate(belonging.width / 2, 0, 0)
        .rotateZ((belonging.leanDegrees * Math.PI) / 180)
        .translate(belonging.x, 0, 0),
    ),
  )
  const merged = mergeGeometries(pieces)
  pieces.forEach((piece) => piece.dispose())
  return merged
}
