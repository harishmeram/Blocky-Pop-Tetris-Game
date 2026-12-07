import {
  BOARD_COLS,
  BOARD_ROWS,
  getGhostY,
  getPieceCells,
  LINE_CLEAR_ANIM_MS,
  TetrisState,
} from './engine';
import { EffectsPool } from './particles';
import { getPieceMatrix, PIECE_STYLES, PieceType } from './tetrominoes';

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawStarShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawToyBlockCell(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  size: number,
  type: PieceType,
  options?: {
    showFace?: boolean;
    lookDir?: -1 | 0 | 1;
    blink?: boolean;
    flashWhite?: number;
  }
): void {
  const style = PIECE_STYLES[type];
  const pad = Math.max(1, Math.round(size * 0.055));
  const x = px + pad;
  const y = py + pad;
  const s = size - pad * 2;
  const rad = Math.max(4, Math.round(s * 0.22));

  // Main body fill
  roundRectPath(ctx, x, y, s, s, rad);
  ctx.fillStyle = style.fill;
  ctx.fill();

  // Bottom shadow bevel inside block
  ctx.save();
  roundRectPath(ctx, x, y, s, s, rad);
  ctx.clip();

  ctx.fillStyle = style.shadow;
  ctx.fillRect(x, y + s * 0.78, s, s * 0.25);
  ctx.fillRect(x + s * 0.84, y, s * 0.2, s);

  // Top glossy highlight bevel
  ctx.fillStyle = style.highlight;
  ctx.globalAlpha = 0.65;
  roundRectPath(ctx, x + s * 0.12, y + s * 0.1, s * 0.76, s * 0.22, rad * 0.5);
  ctx.fill();

  // Subtle geometric center stud/mark for color-blind distinctiveness
  ctx.globalAlpha = 0.24;
  ctx.fillStyle = '#FFFFFF';
  const cx = x + s / 2;
  const cy = y + s * 0.54;
  const markR = s * 0.16;
  if (!options?.showFace) {
    if (style.pattern === 'dots') {
      ctx.beginPath();
      ctx.arc(cx, cy, markR, 0, Math.PI * 2);
      ctx.fill();
    } else if (style.pattern === 'diamond') {
      ctx.beginPath();
      ctx.moveTo(cx, cy - markR);
      ctx.lineTo(cx + markR, cy);
      ctx.lineTo(cx, cy + markR);
      ctx.lineTo(cx - markR, cy);
      ctx.closePath();
      ctx.fill();
    } else if (style.pattern === 'star') {
      drawStarShape(ctx, cx, cy, markR * 1.15, markR * 0.5);
      ctx.fill();
    } else if (style.pattern === 'ring') {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(1.5, s * 0.08);
      ctx.beginPath();
      ctx.arc(cx, cy, markR, 0, Math.PI * 2);
      ctx.stroke();
    } else if (style.pattern === 'plus') {
      const t = markR * 0.55;
      ctx.fillRect(cx - t / 2, cy - markR, t, markR * 2);
      ctx.fillRect(cx - markR, cy - t / 2, markR * 2, t);
    } else if (style.pattern === 'stripes') {
      ctx.fillRect(cx - markR, cy - markR * 0.35, markR * 2, markR * 0.7);
    } else {
      ctx.beginPath();
      ctx.arc(cx - markR * 0.45, cy - markR * 0.1, markR * 0.55, 0, Math.PI * 2);
      ctx.arc(cx + markR * 0.45, cy - markR * 0.1, markR * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cute friendly eyes on active falling piece lead block
  if (options?.showFace && size >= 18) {
    ctx.globalAlpha = 1;
    const eyeY = y + s * 0.48;
    const eyeOffsetX = s * 0.18;
    const glance = (options.lookDir ?? 0) * s * 0.05;
    const eyeR = Math.max(2, s * 0.095);

    if (options.blink) {
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = Math.max(1.8, s * 0.075);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - eyeOffsetX - eyeR, eyeY);
      ctx.lineTo(cx - eyeOffsetX + eyeR, eyeY);
      ctx.moveTo(cx + eyeOffsetX - eyeR, eyeY);
      ctx.lineTo(cx + eyeOffsetX + eyeR, eyeY);
      ctx.stroke();
    } else {
      // Eye whites
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx - eyeOffsetX, eyeY, eyeR * 1.15, 0, Math.PI * 2);
      ctx.arc(cx + eyeOffsetX, eyeY, eyeR * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Pupils
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(cx - eyeOffsetX + glance, eyeY, eyeR * 0.65, 0, Math.PI * 2);
      ctx.arc(cx + eyeOffsetX + glance, eyeY, eyeR * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }

    // Little happy smile
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = Math.max(1.5, s * 0.065);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, y + s * 0.61, s * 0.11, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  // White flash overlay for row clearing
  if (options?.flashWhite && options.flashWhite > 0) {
    ctx.globalAlpha = Math.min(1, options.flashWhite);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x, y, s, s);
  }

  ctx.restore();

  // Crisp dark toy-block outline
  roundRectPath(ctx, x, y, s, s, rad);
  ctx.strokeStyle = style.stroke;
  ctx.lineWidth = Math.max(1.5, Math.round(size * 0.06));
  ctx.stroke();
}

export function drawGhostCell(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  size: number,
  type: PieceType
): void {
  const style = PIECE_STYLES[type];
  const pad = Math.max(2, Math.round(size * 0.09));
  const x = px + pad;
  const y = py + pad;
  const s = size - pad * 2;
  const rad = Math.max(4, Math.round(s * 0.2));

  ctx.save();
  roundRectPath(ctx, x, y, s, s, rad);
  ctx.fillStyle = style.fill;
  ctx.globalAlpha = 0.2;
  ctx.fill();

  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = style.highlight;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 3]);
  ctx.stroke();
  ctx.restore();
}

export interface RenderBoardParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  state: TetrisState;
  effects: EffectsPool;
  timeSec: number;
  bounceY: number;
  shakeX: number;
}

let cachedBgCanvas: HTMLCanvasElement | null = null;
let cachedBgW = 0;
let cachedBgH = 0;

function getBoardBackgroundCanvas(boardW: number, boardH: number, cellSize: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const w = Math.round(boardW);
  const h = Math.round(boardH);
  if (cachedBgCanvas && cachedBgW === w && cachedBgH === h) {
    return cachedBgCanvas;
  }
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');
  if (!octx) return null;

  roundRectPath(octx, 0, 0, w, h, 10);
  octx.fillStyle = '#17253B';
  octx.fill();

  octx.save();
  roundRectPath(octx, 0, 0, w, h, 10);
  octx.clip();

  for (let c = 0; c < BOARD_COLS; c++) {
    if (c % 2 === 1) {
      octx.fillStyle = 'rgba(255, 255, 255, 0.028)';
      octx.fillRect(c * cellSize, 0, cellSize, h);
    }
  }

  octx.fillStyle = 'rgba(148, 163, 184, 0.22)';
  for (let r = 1; r < BOARD_ROWS; r++) {
    for (let c = 1; c < BOARD_COLS; c++) {
      octx.beginPath();
      octx.arc(c * cellSize, r * cellSize, 1.35, 0, Math.PI * 2);
      octx.fill();
    }
  }
  octx.restore();

  cachedBgCanvas = off;
  cachedBgW = w;
  cachedBgH = h;
  return cachedBgCanvas;
}

export function renderTetrisBoard({
  ctx,
  width,
  height,
  state,
  effects,
  timeSec,
  bounceY,
  shakeX,
}: RenderBoardParams): void {
  const cellSize = Math.min(width / BOARD_COLS, height / BOARD_ROWS);
  const boardW = cellSize * BOARD_COLS;
  const boardH = cellSize * BOARD_ROWS;
  const offsetX = (width - boardW) / 2 + shakeX;
  const offsetY = (height - boardH) / 2 + bounceY;

  ctx.clearRect(0, 0, width, height);

  ctx.save();
  ctx.translate(offsetX, offsetY);

  // Draw cached static deep indigo-slate play well + grid dots
  const bg = getBoardBackgroundCanvas(boardW, boardH, cellSize);
  if (bg) {
    ctx.drawImage(bg, 0, 0, boardW, boardH);
  } else {
    roundRectPath(ctx, 0, 0, boardW, boardH, 10);
    ctx.fillStyle = '#17253B';
    ctx.fill();
  }

  ctx.save();
  roundRectPath(ctx, 0, 0, boardW, boardH, 10);
  ctx.clip();

  // Subtle warning shimmer at top 2 rows if any locked blocks reach row 4 or higher
  let highestFilledRow = BOARD_ROWS;
  for (let r = 0; r < BOARD_ROWS; r++) {
    if (state.board[r].some((cell) => cell !== null)) {
      highestFilledRow = r;
      break;
    }
  }
  if (highestFilledRow <= 4) {
    const pulse = 0.08 + 0.07 * Math.sin(timeSec * 6);
    ctx.fillStyle = `rgba(244, 63, 94, ${pulse.toFixed(3)})`;
    ctx.fillRect(0, 0, boardW, cellSize * 2);
  }

  const clearingSet = new Set(state.clearingRows);
  const clearProgress =
    state.clearingRows.length > 0
      ? 1 - Math.max(0, state.clearAnimTimerMs) / LINE_CLEAR_ANIM_MS
      : 0;

  // Draw locked board blocks
  for (let r = 0; r < BOARD_ROWS; r++) {
    const isClearing = clearingSet.has(r);
    for (let c = 0; c < BOARD_COLS; c++) {
      const cell = state.board[r][c];
      if (!cell) continue;
      const px = c * cellSize;
      const py = r * cellSize;
      if (isClearing) {
        const shrink = 1 - clearProgress * 0.35;
        ctx.save();
        ctx.translate(px + cellSize / 2, py + cellSize / 2);
        ctx.scale(shrink, shrink);
        drawToyBlockCell(ctx, -cellSize / 2, -cellSize / 2, cellSize, cell, {
          flashWhite: Math.min(1, clearProgress * 1.4),
        });
        ctx.restore();
      } else {
        drawToyBlockCell(ctx, px, py, cellSize, cell);
      }
    }
  }

  // Draw ghost landing shadow and active falling piece
  if (state.activePiece && state.clearingRows.length === 0) {
    const ghostY = getGhostY(state.board, state.activePiece);
    const ghostPiece = { ...state.activePiece, y: ghostY };
    const ghostCells = getPieceCells(ghostPiece);

    if (ghostY !== state.activePiece.y) {
      for (const cell of ghostCells) {
        if (cell.y >= 0 && cell.y < BOARD_ROWS) {
          drawGhostCell(
            ctx,
            cell.x * cellSize,
            cell.y * cellSize,
            cellSize,
            state.activePiece.type
          );
        }
      }
    }

    const activeCells = getPieceCells(state.activePiece);
    // Pick a stable visible block to carry the cute friendly eyes
    const blink = Math.sin(timeSec * 1.7) > 0.97;
    const faceIdx = Math.min(1, activeCells.length - 1);
    activeCells.forEach((cell, idx) => {
      if (cell.y >= 0 && cell.y < BOARD_ROWS) {
        drawToyBlockCell(
          ctx,
          cell.x * cellSize,
          cell.y * cellSize,
          cellSize,
          state.activePiece!.type,
          {
            showFace: idx === faceIdx,
            lookDir: state.lastMoveDir,
            blink,
          }
        );
      }
    });
  }

  // Render pooled confetti & star particles
  for (let i = 0; i < effects.particles.length; i++) {
    const p = effects.particles[i];
    if (!p.active) continue;
    const alpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.fillStyle = p.color;
    if (p.shape === 'star') {
      drawStarShape(ctx, 0, 0, p.size * 0.75, p.size * 0.35);
      ctx.fill();
    } else if (p.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.72);
    }
    ctx.restore();
  }

  // Render bouncy floating cheer callouts ("DOUBLE!", "LEVEL 3!")
  for (let i = 0; i < effects.cheers.length; i++) {
    const ch = effects.cheers[i];
    if (!ch.active) continue;
    const t = ch.life / ch.maxLife;
    const alpha = t < 0.7 ? 1 : Math.max(0, (1 - t) / 0.3);
    const popScale = t < 0.15 ? 0.65 + (t / 0.15) * 0.45 : 1.05 - Math.min(0.05, (t - 0.15) * 0.2);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(ch.x, ch.y);
    ctx.scale(popScale, popScale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.round(cellSize * 0.88)}px "Fredoka", sans-serif`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#0F172A';
    ctx.strokeText(ch.text, 0, 0);
    ctx.fillStyle = ch.color;
    ctx.fillText(ch.text, 0, 0);

    if (ch.subtext) {
      ctx.font = `700 ${Math.round(cellSize * 0.46)}px "Nunito", sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0F172A';
      ctx.strokeText(ch.subtext, 0, cellSize * 0.62);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(ch.subtext, 0, cellSize * 0.62);
    }
    ctx.restore();
  }

  ctx.restore(); // end clip
  ctx.restore(); // end offset
}

export function drawMiniTetromino(
  ctx: CanvasRenderingContext2D,
  type: PieceType | null,
  width: number,
  height: number
): void {
  ctx.clearRect(0, 0, width, height);
  if (!type) return;

  const matrix = getPieceMatrix(type, 0);
  // Compute tight bounding box of filled cells so piece sits dead-center
  let minR = matrix.length;
  let maxR = -1;
  let minC = matrix[0].length;
  let maxC = -1;
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c]) {
        minR = Math.min(minR, r);
        maxR = Math.max(maxR, r);
        minC = Math.min(minC, c);
        maxC = Math.max(maxC, c);
      }
    }
  }

  const cols = maxC - minC + 1;
  const rows = maxR - minR + 1;
  const pad = 10;
  const cellSize = Math.min((width - pad * 2) / Math.max(cols, 3), (height - pad * 2) / Math.max(rows, 2));
  const totalW = cols * cellSize;
  const totalH = rows * cellSize;
  const startX = (width - totalW) / 2;
  const startY = (height - totalH) / 2;

  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      if (!matrix[r][c]) continue;
      drawToyBlockCell(
        ctx,
        startX + (c - minC) * cellSize,
        startY + (r - minR) * cellSize,
        cellSize,
        type
      );
    }
  }
}
