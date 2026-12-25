import type { Material, Thickness } from './config.ts'

export type PriceList = {
  boardPerSquareMeter: Record<Material, number>
  thicknessMultiplier: Record<Thickness, number>
  boardWasteRate: number
  edgePerMeter: number
  assemblyPerPart: number
  backPerSquareMeter: number
  fixedFee: number
  marginRate: number
  vatRate: number
}

export const DEMO_PRICE_LIST: PriceList = {
  boardPerSquareMeter: {
    'white-board': 60_00,
    'oak-board': 85_00,
    'birch-plywood': 140_00,
    'solid-oak': 420_00,
  },
  thicknessMultiplier: { 18: 1, 25: 1.35 },
  boardWasteRate: 0.1,
  edgePerMeter: 6_00,
  assemblyPerPart: 12_00,
  backPerSquareMeter: 28_00,
  fixedFee: 180_00,
  marginRate: 0.3,
  vatRate: 0.23,
}
