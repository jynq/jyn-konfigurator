import type { Belonging } from '../shared/belongings.ts'
import { TONES } from '../shared/belongings.ts'

const shade = (color: string, amount: number) => `color-mix(in oklab, ${color}, black ${amount}%)`
const tint = (color: string, amount: number) => `color-mix(in oklab, ${color}, white ${amount}%)`

const LEAVES = [
  [-58, 0.8],
  [-32, 1.05],
  [-8, 1.2],
  [18, 1.1],
  [44, 0.95],
  [66, 0.7],
]

function Book({ width, height, tone }: Belonging) {
  const color = TONES[tone]
  const band = tone % 2 === 0
  return (
    <>
      <rect y={-height} width={width} height={height} rx="3" fill={color} />
      <rect x={width * 0.72} y={-height} width={width * 0.28} height={height} fill="#000" opacity="0.14" />
      <rect x={2} y={-height} width={3} height={height} fill="#fff" opacity="0.28" />
      {band ? (
        <path
          d={`M0 ${-height * 0.84}h${width}M0 ${-height * 0.79}h${width}M0 ${-height * 0.14}h${width}`}
          stroke={tint(color, 65)}
          strokeWidth="4"
        />
      ) : (
        <rect
          x={width * 0.22}
          y={-height * 0.82}
          width={width * 0.52}
          height={height * 0.42}
          rx="2"
          fill={tint(color, 60)}
          opacity="0.85"
        />
      )}
    </>
  )
}

function Stack({ tone }: Belonging) {
  return (
    <>
      {[
        [0, 230, 36],
        [14, 200, 28],
        [6, 212, 32],
      ].map(([x, width, height], index, books) => {
        const y = -books.slice(0, index + 1).reduce((total, book) => total + book[2], 0)
        const color = TONES[(tone + index * 3) % TONES.length]
        return (
          <g key={x}>
            <rect x={x} y={y} width={width} height={height} rx="4" fill={color} />
            <rect x={x} y={y + height * 0.7} width={width} height={height * 0.3} fill="#000" opacity="0.14" />
            <rect x={x + 26} y={y + 8} width={70} height={height * 0.3} rx="2" fill={tint(color, 60)} />
          </g>
        )
      })}
      <circle cx="120" cy="-111" r="15" fill={TONES[(tone + 1) % TONES.length]} />
    </>
  )
}

function Vase({ tone }: Belonging) {
  const color = TONES[tone]
  return (
    <>
      <path
        d="M55-130C50-190 22-215 26-282M55-130C60-200 86-205 82-290M55-130C54-190 58-220 54-298"
        fill="none"
        stroke="#7a5a3a"
        strokeWidth="4"
      />
      {[
        [26, -282],
        [38, -232],
        [82, -290],
        [76, -240],
        [54, -298],
        [60, -262],
        [22, -254],
      ].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="11" fill="#f7e8dc" />
      ))}
      <path d="M38-150h34c-4 26 32 40 32 86c0 38-18 64-30 64H36C24 0 6-26 6-64c0-46 36-60 32-86Z" fill={color} />
      <path d="M72-150c-4 26 32 40 32 86c0 38-18 64-30 64H60c26-40 26-96 2-150Z" fill="#000" opacity="0.16" />
      <path d="M24-90c-8 16-8 40 2 56" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity="0.4" />
    </>
  )
}

function Plant({ tone }: Belonging) {
  const color = TONES[tone]
  return (
    <>
      {LEAVES.map(([angle, size], index) => (
        <g key={angle} transform={`translate(100 -88) rotate(${angle}) scale(${size})`}>
          <path d="M0 0C-44-40-42-100 0-150C42-100 44-40 0 0Z" fill={index % 2 ? '#3f8a57' : '#2c6d47'} />
          <path d="M0 0C44-40 42-100 0-150Z" fill="#000" opacity="0.12" />
          <path d="M0 0V-136" stroke="#8cc48f" strokeWidth="3" />
        </g>
      ))}
      <path d="M44-100h112l-12 100H56Z" fill={color} />
      <path d="M116-100h40l-12 100h-34Z" fill="#000" opacity="0.15" />
      <rect x="38" y="-108" width="124" height="22" rx="5" fill={shade(color, 12)} />
    </>
  )
}

function Basket() {
  return (
    <>
      <path d="M8-170h284l-18 170H26Z" fill="#c99a5b" />
      {[-140, -105, -70, -35].map((y, index) => (
        <path
          key={y}
          d={`M${14 + index * 4} ${y}h${272 - index * 8}`}
          stroke="#8f6430"
          strokeWidth="14"
          strokeDasharray="20 16"
          strokeDashoffset={index % 2 ? 18 : 0}
        />
      ))}
      <path d="M210-170h82L274 0h-70Z" fill="#000" opacity="0.13" />
      <rect y="-190" width="300" height="28" rx="12" fill="#dfb478" />
      <path d="M116-128q34 26 68 0" fill="none" stroke="#70471f" strokeWidth="13" strokeLinecap="round" />
    </>
  )
}

function Bowl({ tone }: Belonging) {
  const color = TONES[tone]
  return (
    <>
      <circle cx="72" cy="-84" r="26" fill="#e9a13b" />
      <circle cx="116" cy="-92" r="28" fill="#d8583c" />
      <circle cx="152" cy="-80" r="24" fill="#a9b84c" />
      <path d="M0-82h210c-6 54-46 70-66 74v8H66v-8C46-12 6-28 0-82Z" fill={color} />
      <path d="M210-82c-6 54-46 70-66 74v8h-34c44-16 58-50 58-82Z" fill="#000" opacity="0.14" />
    </>
  )
}

function Frame({ tone }: Belonging) {
  return (
    <>
      <rect y="-220" width="170" height="220" rx="3" fill="#33271d" />
      <rect x="12" y="-208" width="146" height="196" fill="#f7f1e4" />
      <rect x="32" y="-188" width="106" height="156" fill={tint(TONES[tone], 45)} />
      <circle cx="102" cy="-146" r="20" fill={TONES[(tone + 1) % TONES.length]} />
      <path d="M32-32v-46q26-46 54-12q24-34 52-4v62Z" fill={TONES[2]} />
      <path d="M12-12L110-208h30L42-12Z" fill="#fff" opacity="0.22" />
    </>
  )
}

function Clock({ tone }: Belonging) {
  return (
    <>
      <path d="M30 0l16-24M100 0L84-24" stroke="#33271d" strokeWidth="9" strokeLinecap="round" />
      <circle cx="65" cy="-76" r="64" fill={TONES[tone]} />
      <circle cx="65" cy="-76" r="49" fill="#fffaf0" />
      <path d="M65-76v-32M65-76l24 14" stroke="#33271d" strokeWidth="6" strokeLinecap="round" />
      <circle cx="65" cy="-76" r="5" fill="#33271d" />
    </>
  )
}

const DRAWINGS = {
  book: Book,
  stack: Stack,
  vase: Vase,
  plant: Plant,
  basket: Basket,
  bowl: Bowl,
  frame: Frame,
  clock: Clock,
}

export function RoomBelonging({ belonging }: { belonging: Belonging }) {
  const Drawing = DRAWINGS[belonging.kind]
  return <Drawing {...belonging} />
}
