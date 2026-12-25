import { useMemo } from 'react'
import { APPEARANCE } from '../../shelf/appearance.ts'
import type { ShelfConfig } from '../../shelf/config.ts'
import { buildParts } from '../../shelf/parts.ts'
import { buildCompartments } from '../shared/belongings.ts'
import { woodUrl } from '../shared/woodTexture.ts'
import { RoomBelonging } from './RoomBelongings.tsx'
import styles from './RoomVariant.module.scss'

export const CAMERA_DISTANCE = 4200
export const EYE_HEIGHT = 1350
export const EYE_X = 260

export const WALLS = {
  petrol: { wall: '#2f6468', floor: '#c98f5c', rug: '#e9dcc4', chair: '#e3a33a' },
  rose: { wall: '#e0a79d', floor: '#b9794c', rug: '#f6ece0', chair: '#2f6f73' },
  mustard: { wall: '#dfae45', floor: '#a4683f', rug: '#f4ead6', chair: '#c9523a' },
  chalk: { wall: '#e9e6df', floor: '#cfa273', rug: '#d9694b', chair: '#33586b' },
} as const
export type WallName = keyof typeof WALLS

type RoomSceneProps = {
  config: ShelfConfig
  wallName: WallName
  hasBelongings: boolean
  isEvening: boolean
  centerX: number
  floorY: number
  zoom: number
  width: number
  height: number
}
type Point = [x: number, y: number, z: number]

export function project([x, y, z]: Point): [number, number] {
  const scale = CAMERA_DISTANCE / (CAMERA_DISTANCE + z)
  return [EYE_X + (x - EYE_X) * scale, -(EYE_HEIGHT + (y - EYE_HEIGHT) * scale)]
}

const polygon = (points: Point[]) =>
  points
    .map((point) =>
      project(point)
        .map((value) => value.toFixed(1))
        .join(),
    )
    .join(' ')
const shade = (color: string, amount: number) => `color-mix(in oklab, ${color}, black ${amount}%)`
const tint = (color: string, amount: number) => `color-mix(in oklab, ${color}, white ${amount}%)`

const FLOOR_FRONT = -3100
const FLOOR_BOARDS = Array.from({ length: 27 }, (_, index) => -3900 + index * 300)
const FLOOR_JOINTS = FLOOR_BOARDS.map((x, index) => ({ x, z: -((index * 733) % 1500) - 120 }))
const WINDOW = { left: -2960, right: -1880, bottom: 780, top: 2180 }
const PLANT_LEAVES = [
  [-74, 0.8, 0],
  [-48, 1.15, 1],
  [-22, 1.35, 0],
  [4, 1.5, 1],
  [28, 1.3, 0],
  [52, 1.1, 1],
  [78, 0.75, 0],
]

export function Window({ isEvening }: { isEvening: boolean }) {
  const { left, right, bottom, top } = WINDOW
  const width = right - left
  const height = top - bottom
  const middle = left + width / 2
  return (
    <g>
      <rect x={left - 60} y={-top - 60} width={width + 120} height={height + 120} fill="#000" opacity="0.12" />
      <rect x={left - 45} y={-top - 45} width={width + 90} height={height + 90} fill="#f4efe6" />
      <rect x={left} y={-top} width={width} height={height} fill="url(#room-sky)" />
      <svg x={left} y={-top} width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {isEvening ? (
          <>
            <circle cx="760" cy="300" r="95" fill="#fdf1cf" />
            <circle cx="800" cy="275" r="82" fill="#27376a" />
            {[
              [150, 200],
              [330, 380],
              [480, 150],
              [620, 520],
              [230, 610],
              [930, 560],
            ].map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="8" fill="#fff" />
            ))}
          </>
        ) : (
          <>
            <circle cx="800" cy="300" r="110" fill="#fff3c4" />
            <path d="M90 420q30-80 110-60q50-80 140-20q90-10 90 80Z" fill="#fff" opacity="0.9" />
          </>
        )}
        <path d={`M0 1010q260-190 560-60t520-60V${height}H0Z`} fill={isEvening ? '#22365a' : '#8fc3a0'} />
        <path d={`M0 1180q340-150 640-40t440-70V${height}H0Z`} fill={isEvening ? '#182846' : '#5d9f78'} />
      </svg>
      <path
        d={`M${middle} ${-top}v${height}M${left} ${-top + height * 0.34}h${width}`}
        stroke="#f4efe6"
        strokeWidth="38"
      />
      <rect x={left - 90} y={-bottom + 10} width={width + 180} height="52" rx="8" fill="#fffaf0" />
      <path d={`M${left - 190} ${-top - 130}h${width + 380}`} stroke="#8a5a34" strokeWidth="26" strokeLinecap="round" />
      {[left - 160, right - 120].map((x, side) => (
        <g key={x} className={styles.curtain}>
          <path
            d={`M${x} ${-top - 130}h280q${side ? 40 : -30} 900 0 ${height + 560}H${x}q-24 -900 0 ${-height - 560}Z`}
            fill="#f6e9d8"
          />
          <path
            d={`M${x + 70} ${-top - 125}q14 900-4 ${height + 550}M${x + 150} ${-top - 125}q-16 900 6 ${height + 550}M${x + 220} ${-top - 125}q20 900 0 ${height + 550}`}
            fill="none"
            stroke="#d9c3a6"
            strokeWidth="16"
          />
        </g>
      ))}
    </g>
  )
}

export function FloorPlant({ hasShadow = true }: { hasShadow?: boolean }) {
  return (
    <g>
      {hasShadow && <ellipse cx="20" cy="0" rx="270" ry="38" fill="#000" opacity="0.2" />}
      <g className={styles.sway}>
        {PLANT_LEAVES.map(([angle, size, tone]) => (
          <g key={angle} transform={`translate(0 -330) rotate(${angle}) scale(${size})`}>
            <path d="M0 0V-300" stroke="#2a6242" strokeWidth="16" />
            <path
              d="M0-190C-150-230-190-420-70-560C-30-600 0-640 0-640C0-640 30-600 70-560C190-420 150-230 0-190Z"
              fill={tone ? '#3c8a5a' : '#286746'}
            />
            <path d="M0-190C150-230 190-420 70-560C30-600 0-640 0-640Z" fill="#000" opacity="0.13" />
            <path
              d="M0-190V-600M0-300l-84-60M0-300l84-60M0-390l-84-64M0-390l84-64M0-480l-52-46M0-480l52-46"
              stroke="#8cc692"
              strokeWidth="9"
              fill="none"
            />
          </g>
        ))}
      </g>
      <path d="M-170-360h340L132 0h-264Z" fill="#f2ebdf" />
      <path d="M60-360h110L132 0H40Z" fill="#000" opacity="0.12" />
      <rect x="-186" y="-384" width="372" height="58" rx="14" fill="#fffaf0" />
    </g>
  )
}

export function Armchair({ color, hasShadow = true }: { color: string; hasShadow?: boolean }) {
  return (
    <g>
      {hasShadow && <ellipse cx="430" cy="0" rx="560" ry="52" fill="#000" opacity="0.22" />}
      <path d="M110-150L70 0M750-150l40 150" stroke="#5b371d" strokeWidth="40" strokeLinecap="round" />
      <path d="M90-420C60-820 120-980 430-980S800-820 770-420V-200H90Z" fill={color} />
      <path d="M430-980C740-980 800-820 770-420V-200H610C680-500 670-880 430-980Z" fill="#000" opacity="0.1" />
      <path d="M190-520C180-780 230-880 430-880S680-780 670-520Z" fill={tint(color, 12)} />
      <rect x="130" y="-460" width="600" height="190" rx="70" fill={tint(color, 18)} />
      <rect x="120" y="-300" width="620" height="170" rx="40" fill={shade(color, 14)} />
      <rect x="0" y="-560" width="190" height="430" rx="85" fill={shade(color, 6)} />
      <rect x="670" y="-560" width="190" height="430" rx="85" fill={shade(color, 20)} />
      <g transform="rotate(-9 330 -560)">
        <rect x="230" y="-690" width="270" height="250" rx="50" fill="#f3e6cf" />
        <path d="M262-620h206M262-565h206M262-510h206" stroke="#c9523a" strokeWidth="15" />
      </g>
    </g>
  )
}

export function FloorLamp({ isEvening }: { isEvening: boolean }) {
  return (
    <g>
      <ellipse rx="190" ry="26" fill="#22201f" />
      <path d="M0-10V-1540" stroke="#22201f" strokeWidth="24" />
      <path d="M-150-1900h300l90 370h-480Z" fill={isEvening ? '#ffe2a1' : '#f8efdd'} />
      <path d="M60-1900h90l90 370H110Z" fill={isEvening ? '#f7b955' : '#000'} opacity={isEvening ? 0.5 : 0.1} />
    </g>
  )
}

export function Cat() {
  return (
    <g>
      <path
        className={styles.tail}
        d="M74-34C160-40 190 20 160 92S196 190 150 210"
        fill="none"
        stroke="#2b2a33"
        strokeWidth="30"
        strokeLinecap="round"
      />
      <path
        d="M-92 0C-122-110-72-180-42-212C-64-252-54-300-48-330L-20-296Q0-302 20-296L48-330C54-300 64-252 42-212C72-180 122-110 92 0Z"
        fill="#2b2a33"
      />
      <g className={styles.eyes} fill="#f3c74a">
        <ellipse cx="-20" cy="-256" rx="9" ry="11" />
        <ellipse cx="20" cy="-256" rx="9" ry="11" />
      </g>
      <path d="M-6-238h12l-6 8Z" fill="#e8a0a0" />
      <path d="M-34 0q0-46 34-46t34 46Z" fill="#3a3944" />
    </g>
  )
}

function Shelf({ config, hasBelongings }: { config: ShelfConfig; hasBelongings: boolean }) {
  const appearance = APPEARANCE[config.material]
  const width = config.widthCm * 10
  const height = config.heightCm * 10
  const depth = config.depthCm * 10
  const boards = buildParts(config)
    .filter(({ kind }) => kind !== 'back')
    .map((part) => {
      const left = part.x - width / 2
      const top = height - part.y
      return {
        id: part.id,
        isUpright: part.kind === 'side' || part.kind === 'divider',
        left,
        right: left + part.width,
        top,
        bottom: top - part.height,
      }
    })
  const compartments = buildCompartments(config).map((compartment) => {
    const left = compartment.x - width / 2
    const top = height - compartment.y
    return { ...compartment, left, right: left + compartment.width, top, bottom: top - compartment.height }
  })
  const half = width / 2
  const objectDepth = -depth + Math.min(45, depth * 0.15)
  const objectScale = CAMERA_DISTANCE / (CAMERA_DISTANCE + objectDepth)

  return (
    <g>
      {[210, 140, 70].map((spread) => (
        <polygon
          key={spread}
          points={polygon([
            [half - 30, height - spread * 0.7, 0],
            [half + spread * (depth / 350), height - spread * 1.5, 0],
            [half + spread * (depth / 350), 0, 0],
            [half + spread * (depth / 350) + 60, 0, -depth],
            [-half, 0, -depth - 40],
            [-half, 0, 0],
          ])}
          fill="#0b1416"
          opacity="0.13"
        />
      ))}
      {config.hasBack && (
        <>
          <polygon
            points={polygon([
              [-half, height, 0],
              [half, height, 0],
              [half, 0, 0],
              [-half, 0, 0],
            ])}
            fill="url(#room-wood-back)"
          />
          <polygon
            points={polygon([
              [-half, height, 0],
              [half, height, 0],
              [half, 0, 0],
              [-half, 0, 0],
            ])}
            fill={shade(appearance.back, 22)}
            opacity="0.42"
          />
        </>
      )}
      {boards.map(({ id, left, right, top, bottom }) => (
        <g key={id}>
          {EYE_X > right && (
            <polygon
              fill={tint(appearance.face, 6)}
              points={polygon([
                [right, top, -depth],
                [right, top, 0],
                [right, bottom, 0],
                [right, bottom, -depth],
              ])}
            />
          )}
          {EYE_X < left && (
            <polygon
              fill={shade(appearance.face, 26)}
              points={polygon([
                [left, top, -depth],
                [left, top, 0],
                [left, bottom, 0],
                [left, bottom, -depth],
              ])}
            />
          )}
          {EYE_HEIGHT > top && (
            <polygon
              fill={tint(appearance.face, 14)}
              points={polygon([
                [left, top, -depth],
                [right, top, -depth],
                [right, top, 0],
                [left, top, 0],
              ])}
            />
          )}
          {EYE_HEIGHT < bottom && (
            <polygon
              fill={shade(appearance.face, 36)}
              points={polygon([
                [left, bottom, -depth],
                [right, bottom, -depth],
                [right, bottom, 0],
                [left, bottom, 0],
              ])}
            />
          )}
        </g>
      ))}
      {compartments.map(({ id, left, right, top, bottom }) => (
        <g key={id}>
          <polygon
            fill="url(#room-shade-top)"
            points={polygon([
              [left, top, 0],
              [right, top, 0],
              [right, bottom, 0],
              [left, bottom, 0],
            ])}
          />
          <polygon
            fill="url(#room-shade-side)"
            points={polygon([
              [left, top, 0],
              [right, top, 0],
              [right, bottom, 0],
              [left, bottom, 0],
            ])}
          />
        </g>
      ))}
      {hasBelongings &&
        compartments.flatMap((compartment) =>
          compartment.belongings.map((belonging, index) => {
            const [x, y] = project([compartment.left + belonging.x, compartment.bottom, objectDepth])
            return (
              <g key={`${compartment.id}-${belonging.id}`} transform={`translate(${x} ${y}) scale(${objectScale})`}>
                <g className={styles.pop} style={{ animationDelay: `${index * 25}ms` }}>
                  <ellipse
                    cx={belonging.width / 2 + 10}
                    rx={belonging.width / 2 + 14}
                    ry="7"
                    fill="#000"
                    opacity="0.28"
                  />
                  <g transform={belonging.lean ? `rotate(${-belonging.lean})` : undefined}>
                    <RoomBelonging belonging={belonging} />
                  </g>
                </g>
              </g>
            )
          }),
        )}
      {boards.map(({ id, isUpright, left, right, top, bottom }) => {
        const [x, y] = project([left, top, -depth])
        const [endX, endY] = project([right, bottom, -depth])
        return (
          <g key={id}>
            <rect
              x={x}
              y={y}
              width={endX - x}
              height={endY - y}
              rx="2"
              fill={isUpright ? 'url(#room-wood-vertical)' : 'url(#room-wood)'}
            />
            <rect
              x={x}
              y={y}
              width={isUpright ? 4 : endX - x}
              height={isUpright ? endY - y : 4}
              fill="#fff"
              opacity="0.45"
            />
          </g>
        )
      })}
    </g>
  )
}

export function RoomScene(props: RoomSceneProps) {
  const { config, wallName, hasBelongings, isEvening, centerX, floorY, zoom, width, height } = props
  const colors = WALLS[wallName]
  const url = woodUrl(config.material)
  const shelfTop = config.heightCm * 10
  const depth = config.depthCm * 10
  const [catX, catY] = project([config.widthCm * -2.4, shelfTop, -depth * 0.85])
  const lampX = 2620

  const surroundings = useMemo(
    () => (
      <>
        <rect x="-9000" y="-9000" width="18000" height="9000" fill={colors.wall} />
        <rect x="-9000" y="-9000" width="18000" height="9000" fill="url(#room-wall-light)" />
        {!isEvening && (
          <path
            d="M-1560-1980L-1090-1840V-1330L-1560-1470ZM-1030-1822L-560-1682V-1172L-1030-1312ZM-1560-1410L-1090-1270V-600L-1560-740ZM-1030-1252L-560-1112V-442L-1030-582Z"
            fill="#fff4d2"
            opacity="0.2"
          />
        )}
        <Window isEvening={isEvening} />
        <polygon
          points={polygon([
            [-9000, 0, 0],
            [9000, 0, 0],
            [9000, 0, FLOOR_FRONT],
            [-9000, 0, FLOOR_FRONT],
          ])}
          fill={colors.floor}
        />
        <g stroke={shade(colors.floor, 26)} strokeWidth="7" opacity="0.6">
          {FLOOR_JOINTS.map(({ x, z }) => {
            const [startX, startY] = project([x, 0, 0])
            const [endX, endY] = project([x, 0, FLOOR_FRONT])
            const [jointX, jointY] = project([x, 0, z])
            const [jointEndX] = project([x + 300, 0, z])
            return (
              <path key={x} d={`M${startX} ${startY}L${endX} ${endY}M${jointX} ${jointY}H${jointEndX}`} fill="none" />
            )
          })}
        </g>
        <rect x="-9000" y="-130" width="18000" height="130" fill={tint(colors.wall, 70)} />
        <rect x="-9000" y="-130" width="18000" height="14" fill="#fff" opacity="0.6" />
        <rect x="-9000" y="0" width="18000" height="60" fill="url(#room-floor-shade)" />
        <polygon
          points={polygon([
            [-1500, 0, -720],
            [1700, 0, -720],
            [1700, 0, -1750],
            [-1500, 0, -1750],
          ])}
          fill={colors.rug}
        />
        <g fill={shade(colors.rug, 20)}>
          {[-860, -1010, -1500, -1640].map((z) => (
            <polygon
              key={z}
              points={polygon([
                [-1500, 0, z],
                [1700, 0, z],
                [1700, 0, z - 50],
                [-1500, 0, z - 50],
              ])}
            />
          ))}
        </g>
      </>
    ),
    [colors, isEvening],
  )

  const furniture = useMemo(() => {
    const [plantX, plantY] = project([-1640, 0, -330])
    const [chairX, chairY] = project([1510, 0, -520])
    const [lampBaseX, lampBaseY] = project([lampX, 0, -160])
    return (
      <>
        <g transform={`translate(${lampBaseX} ${lampBaseY})`}>
          <FloorLamp isEvening={isEvening} />
        </g>
        <g transform={`translate(${plantX} ${plantY}) scale(0.92)`}>
          <FloorPlant />
        </g>
        <g transform={`translate(${chairX} ${chairY}) scale(1.08)`}>
          <Armchair color={colors.chair} />
        </g>
      </>
    )
  }, [colors, isEvening])

  return (
    <svg className={styles.scene} width={width} height={height} aria-hidden>
      <defs>
        <pattern id="room-wood" width="1200" height="600" patternUnits="userSpaceOnUse">
          <image href={url} width="1200" height="600" preserveAspectRatio="none" />
        </pattern>
        <pattern
          id="room-wood-vertical"
          width="1200"
          height="600"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(90)"
        >
          <image href={url} width="1200" height="600" preserveAspectRatio="none" />
        </pattern>
        <pattern
          id="room-wood-back"
          width="2200"
          height="700"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(90)"
        >
          <image href={url} width="2200" height="700" preserveAspectRatio="none" />
        </pattern>
        <linearGradient id="room-sky" x2="0" y2="1">
          <stop stopColor={isEvening ? '#141f45' : '#79bfe0'} />
          <stop offset="1" stopColor={isEvening ? '#4c4a83' : '#dff1ee'} />
        </linearGradient>
        <linearGradient id="room-shade-top" x2="0" y2="1">
          <stop stopColor="#1a0e04" stopOpacity="0.5" />
          <stop offset="0.55" stopColor="#1a0e04" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="room-shade-side">
          <stop stopColor="#1a0e04" stopOpacity="0.36" />
          <stop offset="0.35" stopColor="#1a0e04" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="room-floor-shade" x2="0" y2="1">
          <stop stopColor="#000" stopOpacity="0.3" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="room-wall-light" gradientUnits="userSpaceOnUse" cx="-900" cy="-1900" r="3600">
          <stop stopColor="#fff" stopOpacity="0.2" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.16" />
        </radialGradient>
        <radialGradient
          id="room-evening"
          gradientUnits="userSpaceOnUse"
          cx={width < 800 ? 900 : lampX - 260}
          cy="-1500"
          r="4300"
        >
          <stop stopColor="#ffd890" />
          <stop offset="0.28" stopColor="#d99a68" />
          <stop offset="0.65" stopColor="#6a5b80" />
          <stop offset="1" stopColor="#30355f" />
        </radialGradient>
      </defs>
      <g transform={`translate(${centerX} ${floorY}) scale(${zoom})`}>
        {surroundings}
        <Shelf config={config} hasBelongings={hasBelongings} />
        {hasBelongings && (
          <g transform={`translate(${catX} ${catY}) scale(1.05)`}>
            <Cat />
          </g>
        )}
        {furniture}
        {isEvening && (
          <rect x="-9000" y="-9000" width="18000" height="18000" fill="url(#room-evening)" className={styles.evening} />
        )}
      </g>
    </svg>
  )
}
