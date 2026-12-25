import type { ShelfConfig } from './config.ts'
import { buildParts, type Part } from './parts.ts'
import { DEMO_PRICE_LIST, type PriceList } from './priceList.ts'

export const PRICE_ROWS = ['board', 'edges', 'assembly', 'back', 'fixedFee', 'margin', 'net', 'vat'] as const

export type PriceBreakdown = {
  board: number
  edges: number
  assembly: number
  back: number
  fixedFee: number
  margin: number
  net: number
  vat: number
  gross: number
}

const roundToGrosz = (amount: number) => Math.round(Number(amount.toFixed(6)))
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
const longSide = ({ width, height }: Part) => Math.max(width, height)

export function calculatePrice(config: ShelfConfig, priceList: PriceList = DEMO_PRICE_LIST): PriceBreakdown {
  const parts = buildParts(config)
  const boards = parts.filter(({ kind }) => kind !== 'back')
  const backs = parts.filter(({ kind }) => kind === 'back')

  const boardArea = sum(boards.map((part) => longSide(part) * part.depth)) / 1_000_000
  const edgeLength = sum(boards.map(longSide)) / 1_000
  const backArea = sum(backs.map(({ width, height }) => width * height)) / 1_000_000
  const boardRate = priceList.boardPerSquareMeter[config.material] * priceList.thicknessMultiplier[config.thicknessMm]

  const board = roundToGrosz(boardArea * (1 + priceList.boardWasteRate) * boardRate)
  const edges = roundToGrosz(edgeLength * priceList.edgePerMeter)
  const assembly = roundToGrosz(boards.length * priceList.assemblyPerPart)
  const back = roundToGrosz(backArea * priceList.backPerSquareMeter)
  const { fixedFee } = priceList

  const cost = board + edges + assembly + back + fixedFee
  const margin = roundToGrosz(cost * priceList.marginRate)
  const net = cost + margin
  const vat = roundToGrosz(net * priceList.vatRate)

  return { board, edges, assembly, back, fixedFee, margin, net, vat, gross: net + vat }
}
