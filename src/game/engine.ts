import {
  clampLevel,
  computeLevelFromLines,
  getLevelConfig,
  getVictoryLinesTarget,
  MAX_LEVEL,
} from './levels';
import {
  getPieceMatrix,
  I_PIECE_KICKS,
  PieceType,
  shuffleBag,
  STANDARD_KICKS,
} from './tetrominoes';

export const BOARD_COLS = 10;
export const BOARD_ROWS = 20;
export const LOCK_DELAY_MS = 500;
export const LINE_CLEAR_ANIM_MS = 220;
export const MAX_LOCK_RESETS = 12;

export type CellValue = PieceType | null;
export type BoardGrid = CellValue[][];

export interface ActivePiece {
  type: PieceType;
  x: number;
  y: number;
  rotation: number;
}

export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover' | 'victory';

export type GameEvent =
  | { type: 'move'; dx: number }
  | { type: 'rotate' }
  | { type: 'softDrop' }
  | { type: 'hardDrop'; rowsDropped: number; landY: number; piece: ActivePiece }
  | { type: 'lock'; piece: ActivePiece }
  | { type: 'hold'; pieceType: PieceType }
  | { type: 'linesClearing'; rows: number[]; count: number }
  | { type: 'linesCleared'; count: number; points: number; combo: number }
  | { type: 'levelUp'; level: number; levelName: string }
  | { type: 'victory' }
  | { type: 'gameOver' };

export interface TetrisState {
  phase: GamePhase;
  board: BoardGrid;
  activePiece: ActivePiece | null;
  nextQueue: PieceType[];
  bag: PieceType[];
  holdPiece: PieceType | null;
  holdUsedThisTurn: boolean;
  startLevel: number;
  level: number;
  score: number;
  lines: number;
  combo: number;
  endlessMode: boolean;
  gravityTimerMs: number;
  lockTimerMs: number;
  lockResets: number;
  clearingRows: number[];
  clearAnimTimerMs: number;
  elapsedSeconds: number;
  piecesPlaced: number;
  lastMoveDir: -1 | 0 | 1;
}

export function createEmptyBoard(): BoardGrid {
  return Array.from({ length: BOARD_ROWS }, () => Array<CellValue>(BOARD_COLS).fill(null));
}

export function cloneBoard(board: BoardGrid): BoardGrid {
  return board.map((row) => [...row]);
}

function drawNextFromBag(
  bag: PieceType[],
  rng: () => number
): { piece: PieceType; bag: PieceType[] } {
  const working = bag.length > 0 ? [...bag] : shuffleBag(rng);
  const piece = working.shift()!;
  return { piece, bag: working };
}

function fillQueue(
  queue: PieceType[],
  bag: PieceType[],
  minLen: number,
  rng: () => number
): { queue: PieceType[]; bag: PieceType[] } {
  const nextQueue = [...queue];
  let nextBag = [...bag];
  while (nextQueue.length < minLen) {
    const drawn = drawNextFromBag(nextBag, rng);
    nextQueue.push(drawn.piece);
    nextBag = drawn.bag;
  }
  return { queue: nextQueue, bag: nextBag };
}

export function createSpawnPiece(type: PieceType): ActivePiece {
  const matrix = getPieceMatrix(type, 0);
  const x = Math.floor((BOARD_COLS - matrix[0].length) / 2);
  const y = type === 'I' ? -1 : 0;
  return { type, x, y, rotation: 0 };
}

export function canPlacePiece(board: BoardGrid, piece: ActivePiece): boolean {
  const matrix = getPieceMatrix(piece.type, piece.rotation);
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (!matrix[r][c]) continue;
      const bx = piece.x + c;
      const by = piece.y + r;
      if (bx < 0 || bx >= BOARD_COLS || by >= BOARD_ROWS) {
        return false;
      }
      if (by >= 0 && board[by][bx] !== null) {
        return false;
      }
    }
  }
  return true;
}

export function getGhostY(board: BoardGrid, piece: ActivePiece): number {
  let y = piece.y;
  while (canPlacePiece(board, { ...piece, y: y + 1 })) {
    y++;
  }
  return y;
}

export function getPieceCells(piece: ActivePiece): Array<{ x: number; y: number }> {
  const matrix = getPieceMatrix(piece.type, piece.rotation);
  const cells: Array<{ x: number; y: number }> = [];
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c]) {
        cells.push({ x: piece.x + c, y: piece.y + r });
      }
    }
  }
  return cells;
}

export function createInitialGame(
  startLevel: number = 1,
  phase: GamePhase = 'playing',
  rng: () => number = Math.random
): TetrisState {
  const clampedStart = clampLevel(startLevel);
  const board = createEmptyBoard();
  const filled = fillQueue([], [], 4, rng);
  const firstType = filled.queue.shift()!;
  const refilled = fillQueue(filled.queue, filled.bag, 3, rng);
  const activePiece = createSpawnPiece(firstType);

  return {
    phase,
    board,
    activePiece,
    nextQueue: refilled.queue,
    bag: refilled.bag,
    holdPiece: null,
    holdUsedThisTurn: false,
    startLevel: clampedStart,
    level: clampedStart,
    score: 0,
    lines: 0,
    combo: 0,
    endlessMode: false,
    gravityTimerMs: 0,
    lockTimerMs: 0,
    lockResets: 0,
    clearingRows: [],
    clearAnimTimerMs: 0,
    elapsedSeconds: 0,
    piecesPlaced: 0,
    lastMoveDir: 0,
  };
}

export function isPieceGrounded(board: BoardGrid, piece: ActivePiece): boolean {
  return !canPlacePiece(board, { ...piece, y: piece.y + 1 });
}

export function movePiece(
  state: TetrisState,
  dx: -1 | 1
): { state: TetrisState; events: GameEvent[] } {
  if (state.phase !== 'playing' || !state.activePiece || state.clearingRows.length > 0) {
    return { state, events: [] };
  }
  const candidate: ActivePiece = { ...state.activePiece, x: state.activePiece.x + dx };
  if (!canPlacePiece(state.board, candidate)) {
    return { state, events: [] };
  }
  const shouldResetLock =
    state.lockTimerMs > 0 && state.lockResets < MAX_LOCK_RESETS;
  return {
    state: {
      ...state,
      activePiece: candidate,
      lastMoveDir: dx,
      lockTimerMs: shouldResetLock ? 0 : state.lockTimerMs,
      lockResets: shouldResetLock ? state.lockResets + 1 : state.lockResets,
    },
    events: [{ type: 'move', dx }],
  };
}

export function rotatePiece(
  state: TetrisState,
  direction: 1 | -1 = 1
): { state: TetrisState; events: GameEvent[] } {
  if (state.phase !== 'playing' || !state.activePiece || state.clearingRows.length > 0) {
    return { state, events: [] };
  }
  const piece = state.activePiece;
  if (piece.type === 'O') {
    return { state, events: [{ type: 'rotate' }] };
  }
  const nextRotation = (piece.rotation + direction + 4) % 4;
  const kicks = piece.type === 'I' ? I_PIECE_KICKS : STANDARD_KICKS;

  for (const [kx, ky] of kicks) {
    const candidate: ActivePiece = {
      ...piece,
      x: piece.x + kx,
      y: piece.y + ky,
      rotation: nextRotation,
    };
    if (canPlacePiece(state.board, candidate)) {
      const shouldResetLock =
        state.lockTimerMs > 0 && state.lockResets < MAX_LOCK_RESETS;
      return {
        state: {
          ...state,
          activePiece: candidate,
          lockTimerMs: shouldResetLock ? 0 : state.lockTimerMs,
          lockResets: shouldResetLock ? state.lockResets + 1 : state.lockResets,
        },
        events: [{ type: 'rotate' }],
      };
    }
  }
  return { state, events: [] };
}

export function holdCurrentPiece(
  state: TetrisState,
  rng: () => number = Math.random
): { state: TetrisState; events: GameEvent[] } {
  if (
    state.phase !== 'playing' ||
    !state.activePiece ||
    state.holdUsedThisTurn ||
    state.clearingRows.length > 0
  ) {
    return { state, events: [] };
  }

  const currentType = state.activePiece.type;
  let nextType: PieceType;
  let nextQueue = [...state.nextQueue];
  let nextBag = [...state.bag];

  if (state.holdPiece !== null) {
    nextType = state.holdPiece;
  } else {
    nextType = nextQueue.shift()!;
    const refilled = fillQueue(nextQueue, nextBag, 3, rng);
    nextQueue = refilled.queue;
    nextBag = refilled.bag;
  }

  const spawned = createSpawnPiece(nextType);
  if (!canPlacePiece(state.board, spawned)) {
    return { state, events: [] };
  }

  return {
    state: {
      ...state,
      activePiece: spawned,
      holdPiece: currentType,
      holdUsedThisTurn: true,
      nextQueue,
      bag: nextBag,
      gravityTimerMs: 0,
      lockTimerMs: 0,
      lockResets: 0,
      lastMoveDir: 0,
    },
    events: [{ type: 'hold', pieceType: currentType }],
  };
}

export function calculateLineClearScore(linesCount: number, level: number, combo: number): number {
  const basePoints: Record<number, number> = {
    1: 100,
    2: 300,
    3: 500,
    4: 800,
  };
  const base = (basePoints[linesCount] ?? 0) * level;
  const comboBonus = combo > 1 ? (combo - 1) * 50 * level : 0;
  return base + comboBonus;
}

export function findCompletedRows(board: BoardGrid): number[] {
  const fullRows: number[] = [];
  for (let r = 0; r < BOARD_ROWS; r++) {
    if (board[r].every((cell) => cell !== null)) {
      fullRows.push(r);
    }
  }
  return fullRows;
}

function removeRows(board: BoardGrid, rowsToClear: number[]): BoardGrid {
  const clearSet = new Set(rowsToClear);
  const remaining = board.filter((_, idx) => !clearSet.has(idx));
  const emptyCount = BOARD_ROWS - remaining.length;
  const freshRows: BoardGrid = Array.from({ length: emptyCount }, () =>
    Array<CellValue>(BOARD_COLS).fill(null)
  );
  return [...freshRows, ...remaining];
}

function spawnNextPiece(
  state: TetrisState,
  rng: () => number
): { state: TetrisState; events: GameEvent[] } {
  const queueCopy = [...state.nextQueue];
  const nextType = queueCopy.shift()!;
  const refilled = fillQueue(queueCopy, state.bag, 3, rng);
  let spawned = createSpawnPiece(nextType);

  // If the piece collides on spawn, try nudging up 1 row if clear, else Game Over
  if (!canPlacePiece(state.board, spawned)) {
    const nudged = { ...spawned, y: spawned.y - 1 };
    if (canPlacePiece(state.board, nudged)) {
      spawned = nudged;
    } else {
      return {
        state: {
          ...state,
          phase: 'gameover',
          activePiece: null,
          nextQueue: refilled.queue,
          bag: refilled.bag,
        },
        events: [{ type: 'gameOver' }],
      };
    }
  }

  return {
    state: {
      ...state,
      activePiece: spawned,
      nextQueue: refilled.queue,
      bag: refilled.bag,
      holdUsedThisTurn: false,
      gravityTimerMs: 0,
      lockTimerMs: 0,
      lockResets: 0,
      lastMoveDir: 0,
    },
    events: [],
  };
}

export function lockActivePiece(
  state: TetrisState,
  rng: () => number = Math.random,
  immediateClear: boolean = false
): { state: TetrisState; events: GameEvent[] } {
  if (!state.activePiece) return { state, events: [] };

  const piece = state.activePiece;
  const nextBoard = cloneBoard(state.board);
  const cells = getPieceCells(piece);
  let lockedAboveTop = false;

  for (const cell of cells) {
    if (cell.y < 0) {
      lockedAboveTop = true;
    } else if (cell.y < BOARD_ROWS && cell.x >= 0 && cell.x < BOARD_COLS) {
      nextBoard[cell.y][cell.x] = piece.type;
    }
  }

  const events: GameEvent[] = [{ type: 'lock', piece }];

  if (lockedAboveTop) {
    return {
      state: {
        ...state,
        board: nextBoard,
        activePiece: null,
        phase: 'gameover',
        piecesPlaced: state.piecesPlaced + 1,
      },
      events: [...events, { type: 'gameOver' }],
    };
  }

  const fullRows = findCompletedRows(nextBoard);
  if (fullRows.length > 0) {
    const clearingState: TetrisState = {
      ...state,
      board: nextBoard,
      activePiece: null,
      piecesPlaced: state.piecesPlaced + 1,
      clearingRows: fullRows,
      clearAnimTimerMs: immediateClear ? 0 : LINE_CLEAR_ANIM_MS,
      gravityTimerMs: 0,
      lockTimerMs: 0,
      lockResets: 0,
    };
    events.push({ type: 'linesClearing', rows: fullRows, count: fullRows.length });

    if (immediateClear) {
      const resolved = finishLineClear(clearingState, rng);
      return { state: resolved.state, events: [...events, ...resolved.events] };
    }
    return { state: clearingState, events };
  }

  // No lines cleared -> reset combo and spawn next piece
  const afterLock: TetrisState = {
    ...state,
    board: nextBoard,
    activePiece: null,
    combo: 0,
    piecesPlaced: state.piecesPlaced + 1,
  };
  const spawned = spawnNextPiece(afterLock, rng);
  return {
    state: spawned.state,
    events: [...events, ...spawned.events],
  };
}

export function finishLineClear(
  state: TetrisState,
  rng: () => number = Math.random
): { state: TetrisState; events: GameEvent[] } {
  if (state.clearingRows.length === 0) {
    return { state, events: [] };
  }

  const count = state.clearingRows.length;
  const newBoard = removeRows(state.board, state.clearingRows);
  const newCombo = state.combo + 1;
  const newLines = state.lines + count;
  const newLevel = computeLevelFromLines(state.startLevel, newLines);
  const points = calculateLineClearScore(count, state.level, newCombo);
  const events: GameEvent[] = [{ type: 'linesCleared', count, points, combo: newCombo }];

  const leveledUp = newLevel > state.level;
  if (leveledUp) {
    const cfg = getLevelConfig(newLevel);
    events.push({ type: 'levelUp', level: newLevel, levelName: cfg.name });
  }

  const victoryTarget = getVictoryLinesTarget(state.startLevel);
  const reachedVictory = !state.endlessMode && newLines >= victoryTarget && newLevel >= MAX_LEVEL;

  const updatedState: TetrisState = {
    ...state,
    board: newBoard,
    score: state.score + points,
    lines: newLines,
    level: newLevel,
    combo: newCombo,
    clearingRows: [],
    clearAnimTimerMs: 0,
  };

  if (reachedVictory) {
    events.push({ type: 'victory' });
    return {
      state: {
        ...updatedState,
        phase: 'victory',
        activePiece: null,
      },
      events,
    };
  }

  const spawned = spawnNextPiece(updatedState, rng);
  return {
    state: spawned.state,
    events: [...events, ...spawned.events],
  };
}

export function continueEndlessFromVictory(
  state: TetrisState,
  rng: () => number = Math.random
): { state: TetrisState; events: GameEvent[] } {
  if (state.phase !== 'victory') return { state, events: [] };
  const resumed: TetrisState = {
    ...state,
    phase: 'playing',
    endlessMode: true,
    level: MAX_LEVEL,
  };
  return spawnNextPiece(resumed, rng);
}

export function softDropStep(
  state: TetrisState,
  rng: () => number = Math.random
): { state: TetrisState; events: GameEvent[] } {
  if (state.phase !== 'playing' || !state.activePiece || state.clearingRows.length > 0) {
    return { state, events: [] };
  }
  const moved: ActivePiece = { ...state.activePiece, y: state.activePiece.y + 1 };
  if (canPlacePiece(state.board, moved)) {
    return {
      state: {
        ...state,
        activePiece: moved,
        score: state.score + 1,
        gravityTimerMs: 0,
      },
      events: [{ type: 'softDrop' }],
    };
  }
  return lockActivePiece(state, rng);
}

export function hardDropPiece(
  state: TetrisState,
  rng: () => number = Math.random,
  immediateClear: boolean = false
): { state: TetrisState; events: GameEvent[] } {
  if (state.phase !== 'playing' || !state.activePiece || state.clearingRows.length > 0) {
    return { state, events: [] };
  }
  const piece = state.activePiece;
  const landY = getGhostY(state.board, piece);
  const rowsDropped = Math.max(0, landY - piece.y);
  const droppedPiece: ActivePiece = { ...piece, y: landY };
  const preLockState: TetrisState = {
    ...state,
    activePiece: droppedPiece,
    score: state.score + rowsDropped * 2,
  };
  const locked = lockActivePiece(preLockState, rng, immediateClear);
  return {
    state: locked.state,
    events: [
      { type: 'hardDrop', rowsDropped, landY, piece: droppedPiece },
      ...locked.events,
    ],
  };
}

export function stepSimulation(
  state: TetrisState,
  dtMs: number,
  rng: () => number = Math.random
): { state: TetrisState; events: GameEvent[] } {
  if (state.phase !== 'playing') {
    return { state, events: [] };
  }

  // Clamp dt to 50ms max so tab switches never tunnel or skip multiple rows
  const clampedDt = Math.max(0, Math.min(dtMs, 50));
  const nextElapsed = state.elapsedSeconds + clampedDt / 1000;

  // Handle line clear sweep animation
  if (state.clearingRows.length > 0) {
    const remaining = state.clearAnimTimerMs - clampedDt;
    if (remaining <= 0) {
      return finishLineClear({ ...state, elapsedSeconds: nextElapsed, clearAnimTimerMs: 0 }, rng);
    }
    return {
      state: {
        ...state,
        elapsedSeconds: nextElapsed,
        clearAnimTimerMs: remaining,
      },
      events: [],
    };
  }

  if (!state.activePiece) {
    return { state: { ...state, elapsedSeconds: nextElapsed }, events: [] };
  }

  const levelCfg = getLevelConfig(state.level);
  const grounded = isPieceGrounded(state.board, state.activePiece);

  if (grounded) {
    const nextLockTimer = state.lockTimerMs + clampedDt;
    if (nextLockTimer >= LOCK_DELAY_MS) {
      return lockActivePiece({ ...state, elapsedSeconds: nextElapsed }, rng);
    }
    return {
      state: {
        ...state,
        elapsedSeconds: nextElapsed,
        lockTimerMs: nextLockTimer,
        gravityTimerMs: 0,
      },
      events: [],
    };
  }

  const nextGravity = state.gravityTimerMs + clampedDt;
  if (nextGravity >= levelCfg.dropIntervalMs) {
    const dropped: ActivePiece = { ...state.activePiece, y: state.activePiece.y + 1 };
    if (canPlacePiece(state.board, dropped)) {
      return {
        state: {
          ...state,
          elapsedSeconds: nextElapsed,
          activePiece: dropped,
          gravityTimerMs: nextGravity - levelCfg.dropIntervalMs,
          lockTimerMs: 0,
        },
        events: [],
      };
    }
  }

  return {
    state: {
      ...state,
      elapsedSeconds: nextElapsed,
      gravityTimerMs: nextGravity,
      lockTimerMs: 0,
    },
    events: [],
  };
}
