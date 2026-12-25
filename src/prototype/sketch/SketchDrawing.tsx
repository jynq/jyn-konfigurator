import type { ReactNode } from 'react'
import type { Material, ShelfConfig } from '../../shelf/config.ts'
import { buildParts } from '../../shelf/parts.ts'
import { buildCompartments, TONES, type Belonging } from '../shared/belongings.ts'
import { createPencil, type Point } from './pencil.ts'
import styles from './SketchVariant.module.scss'

export const CRAYONS: Record<Material, { front: string; back: string }> = {
  'white-board': { front: '#d5dde4', back: '#c3ccd6' },
  'oak-board': { front: '#dd9f4f', back: '#c98a3d' },
  'birch-plywood': { front: '#efcf72', back: '#e0bb55' },
  'solid-oak': { front: '#a5602c', back: '#8d4d1f' },
}

type SketchDrawingProps = {
  config: ShelfConfig
  seed: number
  zoom: number
  left: number
  floor: number
  shift: Point
  width: number
  height: number
}

type DoodleProps = { belonging: Belonging; x: number; y: number; zoom: number; seed: number }

function Doodle({ belonging, x, y, zoom, seed }: DoodleProps) {
  const pencil = createPencil(seed, 0.6)
  const { kind, tone } = belonging
  const width = belonging.width * zoom
  const height = belonging.height * zoom
  const color = TONES[tone] === '#f3e6cf' || TONES[tone] === '#f7f3ea' ? '#e9b8a6' : TONES[tone]
  const unit = zoom * 1000
  const at = (offsetX: number, offsetY: number): Point => [x + (offsetX * unit) / 1000, y - (offsetY * unit) / 1000]
  const curve = (points: Point[]) =>
    `M${points[0].join(' ')}` +
    points
      .slice(1)
      .map((point) => `L${point.join(' ')}`)
      .join('')
  const drawing: Record<typeof kind, () => ReactNode> = {
    book: () => (
      <g transform={belonging.lean ? `rotate(${-belonging.lean} ${x} ${y})` : undefined}>
        <rect
          x={x + 1}
          y={y - height + 1}
          width={width}
          height={height}
          fill={color}
          fillOpacity="0.72"
          stroke="none"
        />
        <path d={pencil.box(x, y - height, width, height)} />
      </g>
    ),
    stack: () => (
      <>
        {[36, 28, 32].map((thickness, index, books) => {
          const base = books.slice(0, index).reduce((total, book) => total + book, 0) * zoom
          const inset = [0, 14, 6][index] * zoom
          return (
            <g key={thickness}>
              <path
                d={pencil.hatch(x + inset, y - base - thickness * zoom, width - inset * 2, thickness * zoom, 5)}
                stroke={TONES[(tone + index * 2) % 3]}
                strokeWidth="3"
              />
              <path d={pencil.box(x + inset, y - base - thickness * zoom, width - inset * 2, thickness * zoom)} />
            </g>
          )
        })}
      </>
    ),
    vase: () => (
      <>
        <path
          d={`M${at(35, 0).join(' ')}C${at(-10, 60).join(' ')} ${at(30, 110).join(' ')} ${at(38, 145).join(' ')}H${at(74, 0)[0]}C${at(80, 110).join(' ')} ${at(120, 60).join(' ')} ${at(75, 0).join(' ')}Z`}
          fill={color}
          fillOpacity="0.55"
        />
        {[
          [20, 270],
          [56, 292],
          [94, 262],
        ].map(([flowerX, flowerY]) => (
          <g key={flowerX}>
            <path d={pencil.stroke(at(55, 146), at(flowerX, flowerY))} />
            <path d={pencil.circle(...at(flowerX, flowerY), Math.max(2.5, 15 * zoom))} fill="#f0b541" />
          </g>
        ))}
      </>
    ),
    plant: () => (
      <>
        {[-62, -30, 0, 32, 64].map((angle) => (
          <path
            key={angle}
            transform={`rotate(${angle + pencil.random() * 6} ${at(100, 90).join(' ')})`}
            d={`M${at(100, 90).join(' ')}Q${at(48, 190).join(' ')} ${at(100, 262).join(' ')}Q${at(152, 190).join(' ')} ${at(100, 90).join(' ')}L${at(100, 235).join(' ')}`}
            fill="#5da06f"
            fillOpacity="0.6"
          />
        ))}
        <path d={curve([at(48, 96), at(152, 96), at(140, 0), at(60, 0), at(48, 96)])} fill={color} fillOpacity="0.6" />
      </>
    ),
    basket: () => (
      <>
        <path d={pencil.hatch(x, y - height, width, height, 6)} stroke="#c98a3d" strokeWidth="2" />
        <path d={pencil.box(x, y - height, width, height)} />
        {[0.3, 0.55, 0.8].map((level) => (
          <path key={level} d={pencil.stroke([x, y - height * level], [x + width, y - height * level])} />
        ))}
      </>
    ),
    bowl: () => (
      <>
        <path d={pencil.circle(...at(78, 82), 24 * zoom)} fill="#e2543e" fillOpacity="0.7" />
        <path d={pencil.circle(...at(130, 84), 25 * zoom)} fill="#f0b541" fillOpacity="0.8" />
        <path
          d={`M${at(0, 80).join(' ')}Q${at(20, 4).join(' ')} ${at(105, 2).join(' ')}Q${at(190, 4).join(' ')} ${at(210, 80).join(' ')}Z`}
          fill={color}
          fillOpacity="0.75"
        />
      </>
    ),
    frame: () => (
      <>
        <path d={pencil.box(x, y - height, width, height)} />
        <path d={pencil.box(x + width * 0.14, y - height * 0.88, width * 0.72, height * 0.76)} />
        <path
          d={curve([at(28, 40), at(66, 108), at(92, 66), at(112, 92), at(142, 40)])}
          fill="#5da06f"
          fillOpacity="0.6"
        />
        <path d={pencil.circle(...at(112, 152), 14 * zoom)} fill="#f0b541" />
      </>
    ),
    clock: () => (
      <>
        <path d={pencil.circle(...at(65, 78), 60 * zoom)} fill={color} fillOpacity="0.6" />
        <path d={curve([at(65, 116), at(65, 78), at(92, 66)])} />
        <path d={pencil.stroke(at(34, 28), at(20, 0)) + pencil.stroke(at(96, 28), at(110, 0))} />
      </>
    ),
  }
  return drawing[kind]()
}

export function SketchDrawing({ config, seed, zoom, left, floor, shift, width, height }: SketchDrawingProps) {
  const crayon = CRAYONS[config.material]
  const pencil = createPencil(seed + 17)
  const shelfWidth = config.widthCm * 10 * zoom
  const shelfHeight = config.heightCm * 10 * zoom
  const top = floor - shelfHeight
  const right = left + shelfWidth
  const [shiftX, shiftY] = shift
  const boards = buildParts(config).filter(({ kind }) => kind !== 'back')
  const compartments = buildCompartments(config)
  const thickness = config.thicknessMm * zoom
  const innerShift = 0.55
  const topFace: Point[] = [
    [left, top],
    [left + shiftX, top + shiftY],
    [right + shiftX, top + shiftY],
    [right, top],
  ]
  const sideFace: Point[] = [
    [right, top],
    [right + shiftX, top + shiftY],
    [right + shiftX, floor + shiftY],
    [right, floor],
  ]
  const clip = (points: Point[]) => points.map((point) => point.join()).join(' ')

  return (
    <svg className={styles.drawing} width={width} height={height} aria-hidden>
      <defs>
        <clipPath id="sketch-top">
          <polygon points={clip(topFace)} />
        </clipPath>
        <clipPath id="sketch-side">
          <polygon points={clip(sideFace)} />
        </clipPath>
        <clipPath id="sketch-front">
          <rect x={left} y={top} width={shelfWidth} height={shelfHeight} />
        </clipPath>
        {compartments.map(({ id, x, y, width: compartmentWidth, height: compartmentHeight }) => (
          <clipPath key={id} id={`sketch-${id}`}>
            <rect
              x={left + x * zoom}
              y={top + y * zoom}
              width={compartmentWidth * zoom}
              height={compartmentHeight * zoom}
            />
          </clipPath>
        ))}
      </defs>
      <g fill="none" stroke="var(--pen)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path
          d={pencil.hatch(left - 24, floor + 2, shelfWidth + shiftX + 70, 20, 8)}
          stroke="var(--pencil)"
          opacity="0.55"
        />
        <path d={pencil.stroke([left - 70, floor], [right + shiftX + 80, floor])} strokeWidth="1.8" />
        <polygon points={clip(topFace)} fill="var(--paper)" stroke="none" />
        <polygon points={clip(sideFace)} fill="var(--paper)" stroke="none" />
        <rect x={left} y={top} width={shelfWidth} height={shelfHeight} fill="var(--paper)" stroke="none" />
        <g clipPath="url(#sketch-top)">
          <path
            d={pencil.hatch(left, top + shiftY, shelfWidth + shiftX, -shiftY, 6)}
            stroke={crayon.front}
            strokeWidth="4"
            opacity="0.8"
          />
        </g>
        <g clipPath="url(#sketch-side)">
          <path
            d={pencil.hatch(right, top + shiftY, shiftX, shelfHeight - shiftY, 7)}
            stroke={crayon.back}
            strokeWidth="6"
          />
          <path
            d={pencil.hatch(right, top + shiftY, shiftX, shelfHeight - shiftY, 9)}
            stroke="var(--pen)"
            opacity="0.35"
          />
        </g>
        {config.hasBack && (
          <g clipPath="url(#sketch-front)">
            <path
              d={pencil.hatch(left, top, shelfWidth, shelfHeight, 8)}
              stroke={crayon.back}
              strokeWidth="5"
              opacity="0.5"
            />
          </g>
        )}
        {compartments.map(({ id, x, y, width: compartmentWidth, height: compartmentHeight, belongings }, index) => {
          const compartmentLeft = left + x * zoom
          const compartmentTop = top + y * zoom
          const compartmentBottom = compartmentTop + compartmentHeight * zoom
          const compartmentRight = compartmentLeft + compartmentWidth * zoom
          const corner: Point = [compartmentLeft + shiftX * innerShift, compartmentBottom + shiftY * innerShift]
          return (
            <g key={id} clipPath={`url(#sketch-${id})`}>
              <path d={pencil.stroke([corner[0], compartmentTop], corner)} opacity="0.6" />
              <path d={pencil.stroke(corner, [compartmentRight, corner[1]])} opacity="0.6" />
              <path d={pencil.stroke([compartmentLeft, compartmentBottom], corner)} opacity="0.6" />
              <path
                d={pencil.hatch(compartmentLeft, compartmentTop, shiftX * innerShift, compartmentHeight * zoom, 5)}
                stroke="var(--pencil)"
                opacity="0.6"
              />
              {belongings.map((belonging) => (
                <Doodle
                  key={belonging.id}
                  belonging={belonging}
                  x={compartmentLeft + belonging.x * zoom}
                  y={compartmentBottom - 2}
                  zoom={zoom}
                  seed={seed + index * 13 + belonging.x}
                />
              ))}
            </g>
          )
        })}
        {boards.map((part) => {
          const boardLeft = left + part.x * zoom
          const boardTop = top + part.y * zoom
          const boardWidth = Math.max(part.width * zoom, thickness)
          const boardHeight = Math.max(part.height * zoom, thickness)
          return (
            <g key={part.id}>
              <rect
                x={boardLeft}
                y={boardTop}
                width={boardWidth}
                height={boardHeight}
                fill="var(--paper)"
                stroke="none"
              />
              <rect
                x={boardLeft}
                y={boardTop}
                width={boardWidth}
                height={boardHeight}
                fill={crayon.front}
                stroke="none"
                opacity="0.85"
              />
              <path d={pencil.box(boardLeft, boardTop, boardWidth, boardHeight)} />
            </g>
          )
        })}
        <path d={pencil.shape(topFace) + pencil.shape(sideFace)} strokeWidth="1.8" />
        <path d={pencil.box(left, top, shelfWidth, shelfHeight)} strokeWidth="1.8" />
      </g>
    </svg>
  )
}
