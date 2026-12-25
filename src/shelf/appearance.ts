import type { Material } from './config.ts'

type Appearance = { face: string; grain: string; outline: string; back: string }

export const APPEARANCE: Record<Material, Appearance> = {
  'white-board': { face: '#f6f5f1', grain: '#f6f5f1', outline: '#8d938f', back: '#dcdeda' },
  'oak-board': { face: '#d1a878', grain: '#bd915f', outline: '#6f4f2d', back: '#a98257' },
  'birch-plywood': { face: '#ecd9b4', grain: '#dcc495', outline: '#8a734a', back: '#cbb58c' },
  'solid-oak': { face: '#ad7844', grain: '#925f30', outline: '#4f3216', back: '#835630' },
}
