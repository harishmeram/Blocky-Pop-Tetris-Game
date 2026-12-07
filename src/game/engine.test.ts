import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVELS,
  MAX_LEVEL,
  MIN_LEVEL,
  LINES_PER_LEVEL,
  computeLevelFromLines,
  getLevelConfig,
  getVictoryLinesTarget,
} from './levels';
import { PIECE_TYPES, shuffleBag } from './tetrominoes';
import {
  BOARD_COLS,
  BOARD_ROWS,
  LOCK_DELAY_MS,
  createEmptyBoard,
  createInitialGame,
  continueEndlessFromVictory,
  getGhostY,
  hardDropPiece,
  holdCurrentPiece,
  movePiece,
  rotatePiece,
  softDropStep,
  stepSimulation,
  TetrisState,
} from './engine';

const fixedRng = () => 0.42;

test('levels define 10 distinct levels with strictly decreasing drop intervals', () => {
  assert.equal(LEVELS.length, 10);
  assert.equal(getLevelConfig(1).level, MIN_LEVEL);
  assert.equal(getLevelConfig(10).level, MAX_LEVEL);
  assert.equal(getLevelConfig(0).level, 1);
  assert.equal(getLevelConfig(99).level, 10);

  for (let i = 1; i < LEVELS.length; i++) {
    assert.ok(
      LEVELS[i].dropIntervalMs < LEVELS[i - 1].dropIntervalMs,
      `Level ${LEVELS[i].level} should be faster than Level ${LEVELS[i - 1].level}`
    );
  }
});

test('7-bag shuffle contains all 7 unique tetrominoes', () => {
  const bag = shuffleBag(fixedRng);
  assert.equal(bag.length, 7);
  for (const type of PIECE_TYPES) {
    assert.ok(bag.includes(type), `Bag missing ${type}`);
  }
});

test('movement stays within board bounds and respects collisions', () => {
  let state = createInitialGame(1, 'playing', fixedRng);
  // Push far left
  for (let i = 0; i < 15; i++) {
    state = movePiece(state, -1).state;
  }
  const minX = state.activePiece!.x;
  assert.ok(minX >= -1 && minX <= 1);
  const afterBlockedLeft = movePiece(state, -1);
  assert.equal(afterBlockedLeft.events.length, 0);

  // Push far right
  for (let i = 0; i < 20; i++) {
    state = movePiece(state, 1).state;
  }
  const afterBlockedRight = movePiece(state, 1);
  assert.equal(afterBlockedRight.events.length, 0);
});

test('rotation with wall kicks succeeds against left/right wall', () => {
  let state = createInitialGame(1, 'playing', fixedRng);
  state = {
    ...state,
    activePiece: { type: 'I', x: -1, y: 5, rotation: 1 },
  };
  const rotated = rotatePiece(state, 1);
  assert.equal(rotated.events[0]?.type, 'rotate');
  assert.equal(rotated.state.activePiece!.rotation, 2);
  assert.ok(rotated.state.activePiece!.x >= 0);
});

test('ghost drop and hard drop award 2 points per row and lock at bottom', () => {
  const state = createInitialGame(1, 'playing', fixedRng);
  const ghostY = getGhostY(state.board, state.activePiece!);
  assert.ok(ghostY >= BOARD_ROWS - 3);

  const dropped = hardDropPiece(state, fixedRng, true);
  assert.ok(dropped.state.score > 0);
  assert.equal(dropped.state.piecesPlaced, 1);
  assert.ok(dropped.events.some((e) => e.type === 'hardDrop'));
  assert.ok(dropped.events.some((e) => e.type === 'lock'));
});

test('hold piece swaps once per turn and prevents double hold', () => {
  const state = createInitialGame(1, 'playing', fixedRng);
  const firstType = state.activePiece!.type;
  const secondType = state.nextQueue[0];

  const held = holdCurrentPiece(state, fixedRng);
  assert.equal(held.state.holdPiece, firstType);
  assert.equal(held.state.activePiece!.type, secondType);
  assert.equal(held.state.holdUsedThisTurn, true);

  // Second hold in the same turn is ignored
  const blocked = holdCurrentPiece(held.state, fixedRng);
  assert.equal(blocked.events.length, 0);
  assert.equal(blocked.state.holdPiece, firstType);
});

test('clearing 1 line awards score and advances level every 5 lines', () => {
  const board = createEmptyBoard();
  // Fill bottom row except columns 3..6 for an I-piece
  for (let c = 0; c < BOARD_COLS; c++) {
    if (c < 3 || c > 6) {
      board[BOARD_ROWS - 1][c] = 'O';
    }
  }

  const base = createInitialGame(1, 'playing', fixedRng);
  const ready: TetrisState = {
    ...base,
    board,
    lines: LINES_PER_LEVEL - 1, // 4 lines already cleared -> 5th line levels up to 2!
    activePiece: { type: 'I', x: 3, y: 0, rotation: 0 },
  };

  const result = hardDropPiece(ready, fixedRng, true);
  assert.equal(result.state.lines, LINES_PER_LEVEL);
  assert.equal(result.state.level, 2);
  assert.ok(result.events.some((e) => e.type === 'linesCleared' && e.count === 1));
  assert.ok(result.events.some((e) => e.type === 'levelUp' && e.level === 2));
});

test('completing Level 10 target triggers victory and allows endless continuation', () => {
  const board = createEmptyBoard();
  for (let c = 0; c < BOARD_COLS; c++) {
    if (c < 3 || c > 6) {
      board[BOARD_ROWS - 1][c] = 'T';
    }
  }

  const base = createInitialGame(10, 'playing', fixedRng);
  const target = getVictoryLinesTarget(10); // 5 lines when starting at level 10
  assert.equal(target, 5);

  const ready: TetrisState = {
    ...base,
    board,
    lines: target - 1,
    activePiece: { type: 'I', x: 3, y: 0, rotation: 0 },
  };

  const result = hardDropPiece(ready, fixedRng, true);
  assert.equal(result.state.phase, 'victory');
  assert.ok(result.events.some((e) => e.type === 'victory'));

  const endless = continueEndlessFromVictory(result.state, fixedRng);
  assert.equal(endless.state.phase, 'playing');
  assert.equal(endless.state.endlessMode, true);
  assert.equal(endless.state.level, 10);
  assert.ok(endless.state.activePiece !== null);
});

test('simulation steps gravity according to level speed and locks after lock delay', () => {
  let state = createInitialGame(10, 'playing', fixedRng);
  const startY = state.activePiece!.y;
  const interval = getLevelConfig(10).dropIntervalMs; // 170ms

  // Step 4 frames of 50ms = 200ms (> 170ms)
  for (let i = 0; i < 4; i++) {
    state = stepSimulation(state, 50, fixedRng).state;
  }
  assert.equal(state.activePiece!.y, startY + 1);

  // Move to grounded position and verify lock delay
  const groundedY = getGhostY(state.board, state.activePiece!);
  state = { ...state, activePiece: { ...state.activePiece!, y: groundedY }, lockTimerMs: 0 };

  // Step less than LOCK_DELAY_MS -> still active
  state = stepSimulation(state, 50, fixedRng).state;
  assert.equal(state.piecesPlaced, 0);

  // Step past LOCK_DELAY_MS -> locks
  const stepsNeeded = Math.ceil(LOCK_DELAY_MS / 50) + 1;
  for (let i = 0; i < stepsNeeded; i++) {
    state = stepSimulation(state, 50, fixedRng).state;
  }
  assert.equal(state.piecesPlaced, 1);
});

test('computeLevelFromLines clamps to 10', () => {
  assert.equal(computeLevelFromLines(1, 0), 1);
  assert.equal(computeLevelFromLines(1, 4), 1);
  assert.equal(computeLevelFromLines(1, 5), 2);
  assert.equal(computeLevelFromLines(1, 45), 10);
  assert.equal(computeLevelFromLines(1, 200), 10);
  assert.equal(computeLevelFromLines(7, 10), 9);
});

test('soft drop increments score by 1 per row', () => {
  const state = createInitialGame(1, 'playing', fixedRng);
  const startY = state.activePiece!.y;
  const res = softDropStep(state, fixedRng);
  assert.equal(res.state.activePiece!.y, startY + 1);
  assert.equal(res.state.score, 1);
});

test('topping out triggers gameover phase', () => {
  let state = createInitialGame(1, 'playing', fixedRng);
  // Rapidly hard drop pieces until top-out
  let safety = 0;
  while (state.phase === 'playing' && safety < 40) {
    state = hardDropPiece(state, fixedRng, true).state;
    safety++;
  }
  assert.equal(state.phase, 'gameover');
});
