export type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

export interface PieceStyle {
  type: PieceType;
  name: string;
  fill: string;
  highlight: string;
  shadow: string;
  stroke: string;
  pattern: 'dots' | 'stripes' | 'star' | 'diamond' | 'heart' | 'ring' | 'plus';
}

export type CellMatrix = number[][];

export const PIECE_TYPES: readonly PieceType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'] as const;

export const PIECE_STYLES: Record<PieceType, PieceStyle> = {
  I: {
    type: 'I',
    name: 'Sky Stick',
    fill: '#0EA5E9',
    highlight: '#7DD3FC',
    shadow: '#0369A1',
    stroke: '#0C4A6E',
    pattern: 'stripes',
  },
  O: {
    type: 'O',
    name: 'Sunny Square',
    fill: '#FACC15',
    highlight: '#FEF08A',
    shadow: '#CA8A04',
    stroke: '#713F12',
    pattern: 'star',
  },
  T: {
    type: 'T',
    name: 'Berry Tee',
    fill: '#A855F7',
    highlight: '#E9D5FF',
    shadow: '#7E22CE',
    stroke: '#4C1D95',
    pattern: 'diamond',
  },
  S: {
    type: 'S',
    name: 'Apple Zig',
    fill: '#22C55E',
    highlight: '#86EFAC',
    shadow: '#15803D',
    stroke: '#14532D',
    pattern: 'dots',
  },
  Z: {
    type: 'Z',
    name: 'Cherry Zag',
    fill: '#F43F5E',
    highlight: '#FDA4AF',
    shadow: '#BE123C',
    stroke: '#881337',
    pattern: 'heart',
  },
  J: {
    type: 'J',
    name: 'Ocean Hook',
    fill: '#3B82F6',
    highlight: '#93C5FD',
    shadow: '#1D4ED8',
    stroke: '#1E3A8A',
    pattern: 'ring',
  },
  L: {
    type: 'L',
    name: 'Tangerine Step',
    fill: '#FB923C',
    highlight: '#FED7AA',
    shadow: '#C2410C',
    stroke: '#7C2D12',
    pattern: 'plus',
  },
};

// Base spawn shapes in 4x4 or 3x3 matrices (rotation index 0)
const BASE_SHAPES: Record<PieceType, CellMatrix> = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

function rotateMatrixCW(matrix: CellMatrix): CellMatrix {
  const n = matrix.length;
  const result: CellMatrix = Array.from({ length: n }, () => Array(n).fill(0));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      result[c][n - 1 - r] = matrix[r][c];
    }
  }
  return result;
}

export const PIECE_ROTATIONS: Record<PieceType, CellMatrix[]> = {
  I: buildRotations(BASE_SHAPES.I),
  O: [BASE_SHAPES.O, BASE_SHAPES.O, BASE_SHAPES.O, BASE_SHAPES.O],
  T: buildRotations(BASE_SHAPES.T),
  S: buildRotations(BASE_SHAPES.S),
  Z: buildRotations(BASE_SHAPES.Z),
  J: buildRotations(BASE_SHAPES.J),
  L: buildRotations(BASE_SHAPES.L),
};

function buildRotations(base: CellMatrix): CellMatrix[] {
  const r0 = base;
  const r1 = rotateMatrixCW(r0);
  const r2 = rotateMatrixCW(r1);
  const r3 = rotateMatrixCW(r2);
  return [r0, r1, r2, r3];
}

export function getPieceMatrix(type: PieceType, rotation: number): CellMatrix {
  const idx = ((rotation % 4) + 4) % 4;
  return PIECE_ROTATIONS[type][idx];
}

// Generous kid-friendly wall kicks when rotating near walls or floor
export const STANDARD_KICKS: readonly [number, number][] = [
  [0, 0],
  [-1, 0],
  [1, 0],
  [0, -1],
  [-1, -1],
  [1, -1],
  [-2, 0],
  [2, 0],
];

export const I_PIECE_KICKS: readonly [number, number][] = [
  [0, 0],
  [-1, 0],
  [1, 0],
  [-2, 0],
  [2, 0],
  [0, -1],
  [0, -2],
];

export function shuffleBag(rng: () => number = Math.random): PieceType[] {
  const bag: PieceType[] = [...PIECE_TYPES];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = bag[i];
    bag[i] = bag[j];
    bag[j] = tmp;
  }
  return bag;
}
