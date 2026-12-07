import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GameModals, RunSummary } from './components/GameModals';
import {
  HomeIcon,
  LevelSpeedIcon,
  PauseIcon,
  RestartIcon,
  SoundIcon,
} from './components/Icons';
import { MiniPiecePreview } from './components/MiniPiecePreview';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';
import {
  BOARD_COLS,
  BOARD_ROWS,
  continueEndlessFromVictory,
  createInitialGame,
  GameEvent,
  GamePhase,
  getPieceCells,
  hardDropPiece,
  holdCurrentPiece,
  movePiece,
  rotatePiece,
  softDropStep,
  stepSimulation,
  TetrisState,
} from './game/engine';
import {
  clampLevel,
  getLevelConfig,
  getLinesProgressInCurrentLevel,
  LINES_PER_LEVEL,
  MAX_LEVEL,
} from './game/levels';
import { EffectsPool } from './game/particles';
import { renderTetrisBoard } from './game/renderer';
import { soundEngine } from './game/sound';
import { loadProgress, saveProgress } from './game/storage';
import { PIECE_STYLES, PieceType } from './game/tetrominoes';

interface HudSnapshot {
  phase: GamePhase;
  score: number;
  lines: number;
  level: number;
  startLevel: number;
  holdPiece: PieceType | null;
  holdUsed: boolean;
  nextPieces: PieceType[];
  endlessMode: boolean;
}

function extractHud(s: TetrisState): HudSnapshot {
  return {
    phase: s.phase,
    score: s.score,
    lines: s.lines,
    level: s.level,
    startLevel: s.startLevel,
    holdPiece: s.holdPiece,
    holdUsed: s.holdUsedThisTurn,
    nextPieces: [s.nextQueue[0], s.nextQueue[1]].filter(Boolean),
    endlessMode: s.endlessMode,
  };
}

function getInitialQueryParams(): { autostart: boolean; queryLevel: number | null } {
  if (typeof window === 'undefined') return { autostart: false, queryLevel: null };
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';
  const lvlParam = params.get('level');
  const queryLevel = lvlParam ? clampLevel(Number(lvlParam)) : null;
  return { autostart, queryLevel };
}

export default function App() {
  const saved = useRef(loadProgress());
  const queryInit = useRef(getInitialQueryParams());

  const initialLevel = queryInit.current.queryLevel ?? saved.current.startLevel;
  const initialPhase: GamePhase = queryInit.current.autostart ? 'playing' : 'title';

  const [selectedStartLevel, setSelectedStartLevel] = useState<number>(initialLevel);
  const [highScore, setHighScore] = useState<number>(saved.current.highScore);
  const [bestLevel, setBestLevel] = useState<number>(saved.current.bestLevel);
  const [muted, setMuted] = useState<boolean>(saved.current.muted);
  const [frozenSummary, setFrozenSummary] = useState<RunSummary | null>(null);

  const gameRef = useRef<TetrisState>(createInitialGame(initialLevel, initialPhase));
  const [hud, setHud] = useState<HudSnapshot>(() => extractHud(gameRef.current));

  const effectsRef = useRef<EffectsPool>(new EffectsPool());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const boardBoxRef = useRef<HTMLDivElement | null>(null);
  const boardSizeRef = useRef<{ width: number; height: number }>({ width: 320, height: 640 });

  // Juice timers (hitstop, board bounce, trauma shake) kept in refs so 60Hz loop never triggers React renders
  const hitstopRef = useRef<number>(0);
  const bounceVelRef = useRef<number>(0);
  const bounceYRef = useRef<number>(0);
  const traumaRef = useRef<number>(0);

  // DAS / ARR keyboard repeat state
  const keysHeldRef = useRef<Set<string>>(new Set());
  const dasDirRef = useRef<-1 | 0 | 1>(0);
  const dasTimerRef = useRef<number>(0);
  const arrTimerRef = useRef<number>(0);
  const softDropTimerRef = useRef<number>(0);

  const highScoreRef = useRef<number>(highScore);
  const bestLevelRef = useRef<number>(bestLevel);
  const mutedRef = useRef<boolean>(muted);
  const selectedStartLevelRef = useRef<number>(selectedStartLevel);

  useEffect(() => {
    highScoreRef.current = highScore;
  }, [highScore]);

  useEffect(() => {
    bestLevelRef.current = bestLevel;
  }, [bestLevel]);

  useEffect(() => {
    mutedRef.current = muted;
    soundEngine.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    selectedStartLevelRef.current = selectedStartLevel;
  }, [selectedStartLevel]);

  // Sync mute on mount
  useEffect(() => {
    soundEngine.setMuted(saved.current.muted);
  }, []);

  // Mirror state machine to document.body.dataset.state ('title' | 'playing' | 'paused' | 'gameover')
  useEffect(() => {
    const bodyState = hud.phase === 'victory' ? 'gameover' : hud.phase;
    document.body.dataset.state = bodyState;
  }, [hud.phase]);

  const persistStats = useCallback((nextHigh: number, nextBestLvl: number, nextMuted: boolean, nextStart: number) => {
    saveProgress({
      highScore: nextHigh,
      bestLevel: nextBestLvl,
      muted: nextMuted,
      startLevel: nextStart,
    });
  }, []);

  const syncHudFromRef = useCallback(() => {
    const s = gameRef.current;
    setHud((prev) => {
      const next0 = s.nextQueue[0];
      const next1 = s.nextQueue[1];
      if (
        prev.phase === s.phase &&
        prev.score === s.score &&
        prev.lines === s.lines &&
        prev.level === s.level &&
        prev.startLevel === s.startLevel &&
        prev.holdPiece === s.holdPiece &&
        prev.holdUsed === s.holdUsedThisTurn &&
        prev.nextPieces[0] === next0 &&
        prev.nextPieces[1] === next1 &&
        prev.endlessMode === s.endlessMode
      ) {
        return prev;
      }
      return extractHud(s);
    });
  }, []);

  const handleEvents = useCallback(
    (events: GameEvent[], currentState: TetrisState) => {
      if (events.length === 0) return;

      const { width, height } = boardSizeRef.current;
      const cellSize = Math.min(width / BOARD_COLS, height / BOARD_ROWS);
      const boardW = cellSize * BOARD_COLS;

      for (const ev of events) {
        switch (ev.type) {
          case 'move':
            soundEngine.playMove();
            break;
          case 'rotate':
            soundEngine.playRotate();
            break;
          case 'softDrop':
            soundEngine.playSoftDrop();
            break;
          case 'hardDrop': {
            soundEngine.playHardDrop();
            bounceVelRef.current = 110;
            hitstopRef.current = 0.032;
            const cells = getPieceCells(ev.piece);
            const style = PIECE_STYLES[ev.piece.type];
            for (const c of cells) {
              effectsRef.current.spawnBurst(
                (c.x + 0.5) * cellSize,
                (c.y + 0.8) * cellSize,
                3,
                style.fill,
                140
              );
            }
            break;
          }
          case 'lock':
            soundEngine.playLock();
            break;
          case 'hold':
            soundEngine.playHold();
            break;
          case 'linesClearing': {
            hitstopRef.current = ev.count >= 4 ? 0.065 : 0.04;
            traumaRef.current = Math.min(1, traumaRef.current + (ev.count >= 4 ? 0.65 : 0.35));
            for (const row of ev.rows) {
              for (let c = 0; c < BOARD_COLS; c += 2) {
                effectsRef.current.spawnBurst(
                  (c + 1) * cellSize,
                  (row + 0.5) * cellSize,
                  ev.count >= 4 ? 6 : 4,
                  undefined,
                  250
                );
              }
            }
            break;
          }
          case 'linesCleared': {
            soundEngine.playLineClear(ev.count, ev.combo);
            const cheerWords = ['', 'NICE!', 'DOUBLE!', 'TRIPLE!', 'SUPER 4!'];
            const cheerColors = ['', '#22C55E', '#0EA5E9', '#A855F7', '#FACC15'];
            const label = cheerWords[Math.min(4, ev.count)] || 'AWESOME!';
            const sub = ev.combo > 1 ? `+${ev.points} · ${ev.combo}x COMBO!` : `+${ev.points}`;
            effectsRef.current.spawnCheer(
              label,
              sub,
              boardW / 2,
              cellSize * 8,
              cheerColors[Math.min(4, ev.count)] || '#FACC15'
            );
            break;
          }
          case 'levelUp': {
            soundEngine.playLevelUp();
            const cfg = getLevelConfig(ev.level);
            effectsRef.current.spawnBurst(boardW / 2, cellSize * 6, 30, undefined, 320);
            effectsRef.current.spawnCheer(
              `LEVEL ${ev.level}!`,
              cfg.name,
              boardW / 2,
              cellSize * 5.2,
              '#FACC15'
            );
            break;
          }
          case 'victory': {
            soundEngine.playVictory();
            effectsRef.current.spawnBurst(boardW / 2, cellSize * 6, 48, undefined, 360);
            const isNewBest = currentState.score > highScoreRef.current;
            const nextHigh = Math.max(highScoreRef.current, currentState.score);
            const nextBestLvl = MAX_LEVEL;
            setHighScore(nextHigh);
            setBestLevel(nextBestLvl);
            persistStats(nextHigh, nextBestLvl, mutedRef.current, selectedStartLevelRef.current);
            setFrozenSummary({
              score: currentState.score,
              highScore: nextHigh,
              level: currentState.level,
              lines: currentState.lines,
              isNewBest,
            });
            break;
          }
          case 'gameOver': {
            soundEngine.playGameOver();
            const isNewBest = currentState.score > highScoreRef.current && currentState.score > 0;
            const nextHigh = Math.max(highScoreRef.current, currentState.score);
            const nextBestLvl = Math.max(bestLevelRef.current, currentState.level);
            setHighScore(nextHigh);
            setBestLevel(nextBestLvl);
            persistStats(nextHigh, nextBestLvl, mutedRef.current, selectedStartLevelRef.current);
            setFrozenSummary({
              score: currentState.score,
              highScore: nextHigh,
              level: currentState.level,
              lines: currentState.lines,
              isNewBest,
            });
            break;
          }
        }
      }

      // Live high-score & best-level tracking during play
      if (currentState.score > highScoreRef.current || currentState.level > bestLevelRef.current) {
        const nextHigh = Math.max(highScoreRef.current, currentState.score);
        const nextBestLvl = Math.max(bestLevelRef.current, currentState.level);
        if (nextHigh !== highScoreRef.current) setHighScore(nextHigh);
        if (nextBestLvl !== bestLevelRef.current) setBestLevel(nextBestLvl);
        persistStats(nextHigh, nextBestLvl, mutedRef.current, selectedStartLevelRef.current);
      }
    },
    [persistStats]
  );

  const applyAction = useCallback(
    (action: (s: TetrisState) => { state: TetrisState; events: GameEvent[] }) => {
      const res = action(gameRef.current);
      gameRef.current = res.state;
      handleEvents(res.events, res.state);
      syncHudFromRef();
    },
    [handleEvents, syncHudFromRef]
  );

  const startGame = useCallback(
    (levelOverride?: number) => {
      const lvl = clampLevel(levelOverride ?? selectedStartLevelRef.current);
      keysHeldRef.current.clear();
      dasDirRef.current = 0;
      dasTimerRef.current = 0;
      arrTimerRef.current = 0;
      effectsRef.current.clear();
      hitstopRef.current = 0;
      bounceYRef.current = 0;
      bounceVelRef.current = 0;
      traumaRef.current = 0;
      setFrozenSummary(null);

      gameRef.current = createInitialGame(lvl, 'playing');
      document.body.dataset.state = 'playing';
      syncHudFromRef();
      persistStats(highScoreRef.current, Math.max(bestLevelRef.current, lvl), mutedRef.current, lvl);
    },
    [persistStats, syncHudFromRef]
  );

  const togglePause = useCallback(() => {
    const s = gameRef.current;
    if (s.phase === 'playing') {
      keysHeldRef.current.clear();
      dasDirRef.current = 0;
      gameRef.current = { ...s, phase: 'paused' };
      setFrozenSummary({
        score: s.score,
        highScore: Math.max(highScoreRef.current, s.score),
        level: s.level,
        lines: s.lines,
        isNewBest: false,
      });
      syncHudFromRef();
    } else if (s.phase === 'paused') {
      keysHeldRef.current.clear();
      dasDirRef.current = 0;
      gameRef.current = { ...s, phase: 'playing' };
      setFrozenSummary(null);
      syncHudFromRef();
    }
  }, [syncHudFromRef]);

  const continueEndless = useCallback(() => {
    keysHeldRef.current.clear();
    setFrozenSummary(null);
    applyAction((s) => continueEndlessFromVictory(s));
  }, [applyAction]);

  const goToTitle = useCallback(() => {
    keysHeldRef.current.clear();
    dasDirRef.current = 0;
    effectsRef.current.clear();
    setFrozenSummary(null);
    gameRef.current = createInitialGame(selectedStartLevelRef.current, 'title');
    syncHudFromRef();
  }, [syncHudFromRef]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      persistStats(highScoreRef.current, bestLevelRef.current, next, selectedStartLevelRef.current);
      return next;
    });
  }, [persistStats]);

  const handleSelectStartLevel = useCallback(
    (lvl: number) => {
      const clamped = clampLevel(lvl);
      setSelectedStartLevel(clamped);
      soundEngine.playMove();
      persistStats(highScoreRef.current, bestLevelRef.current, mutedRef.current, clamped);
    },
    [persistStats]
  );

  // Unified Keyboard Input Hub with focus-loss key clearing
  useEffect(() => {
    const clearHeld = () => {
      keysHeldRef.current.clear();
      dasDirRef.current = 0;
      dasTimerRef.current = 0;
      arrTimerRef.current = 0;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const phase = gameRef.current.phase;
      const code = e.code;

      if (phase === 'title') {
        if (code === 'Enter' || code === 'Space') {
          e.preventDefault();
          startGame();
        } else if (code === 'ArrowRight') {
          e.preventDefault();
          handleSelectStartLevel(selectedStartLevelRef.current + 1);
        } else if (code === 'ArrowLeft') {
          e.preventDefault();
          handleSelectStartLevel(selectedStartLevelRef.current - 1);
        }
        return;
      }

      if (code === 'KeyM') {
        e.preventDefault();
        toggleMute();
        return;
      }

      if (code === 'Escape' || code === 'KeyP') {
        if (phase === 'playing' || phase === 'paused') {
          e.preventDefault();
          togglePause();
        }
        return;
      }

      if (code === 'KeyR' && (phase === 'playing' || phase === 'paused')) {
        e.preventDefault();
        startGame(gameRef.current.startLevel);
        return;
      }

      if (phase === 'gameover' || phase === 'victory') {
        if (code === 'Enter' || code === 'Space') {
          e.preventDefault();
          startGame(gameRef.current.startLevel);
        }
        return;
      }

      if (phase !== 'playing') return;

      if (
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }

      const alreadyHeld = keysHeldRef.current.has(code);
      keysHeldRef.current.add(code);

      // Edge-triggered one-shots
      if (!alreadyHeld) {
        if (code === 'ArrowLeft' || code === 'KeyA') {
          applyAction((s) => movePiece(s, -1));
          dasDirRef.current = -1;
          dasTimerRef.current = 0;
          arrTimerRef.current = 0;
        } else if (code === 'ArrowRight' || code === 'KeyD') {
          applyAction((s) => movePiece(s, 1));
          dasDirRef.current = 1;
          dasTimerRef.current = 0;
          arrTimerRef.current = 0;
        } else if (code === 'ArrowUp' || code === 'KeyW' || code === 'KeyX') {
          applyAction((s) => rotatePiece(s, 1));
        } else if (code === 'KeyZ') {
          applyAction((s) => rotatePiece(s, -1));
        } else if (code === 'ArrowDown' || code === 'KeyS') {
          applyAction((s) => softDropStep(s));
          softDropTimerRef.current = 0;
        } else if (code === 'Space') {
          applyAction((s) => hardDropPiece(s));
        } else if (code === 'KeyC' || code === 'ShiftLeft' || code === 'ShiftRight') {
          applyAction((s) => holdCurrentPiece(s));
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      keysHeldRef.current.delete(code);

      const leftHeld = keysHeldRef.current.has('ArrowLeft') || keysHeldRef.current.has('KeyA');
      const rightHeld = keysHeldRef.current.has('ArrowRight') || keysHeldRef.current.has('KeyD');
      if (leftHeld && !rightHeld) {
        dasDirRef.current = -1;
      } else if (rightHeld && !leftHeld) {
        dasDirRef.current = 1;
      } else {
        dasDirRef.current = 0;
      }
    };

    const onVisibility = () => {
      if (document.hidden) clearHeld();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearHeld);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearHeld);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [applyAction, handleSelectStartLevel, startGame, toggleMute, togglePause]);

  // Responsive ResizeObserver for crisp Canvas2D board sizing (observes outer container to prevent feedback loops)
  useEffect(() => {
    if (hud.phase === 'title') return;
    const box = boardBoxRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return;

    const updateCanvasSize = () => {
      const rect = box.getBoundingClientRect();
      // Account for the wooden toy frame padding (28px total)
      const availW = Math.max(160, rect.width - 28);
      const availH = Math.max(320, rect.height - 28);
      if (availW <= 0 || availH <= 0) return;

      // Fit exact 1:2 aspect ratio inside available outer arena space
      const cell = Math.floor(Math.min(availW / BOARD_COLS, availH / BOARD_ROWS));
      const w = Math.max(160, cell * BOARD_COLS);
      const h = Math.max(320, cell * BOARD_ROWS);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetPxW = Math.round(w * dpr);
      const targetPxH = Math.round(h * dpr);
      if (canvas.width === targetPxW && canvas.height === targetPxH && boardSizeRef.current.width === w) {
        return;
      }
      boardSizeRef.current = { width: w, height: h };
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      canvas.width = targetPxW;
      canvas.height = targetPxH;
    };

    updateCanvasSize();
    const ro = new ResizeObserver(updateCanvasSize);
    ro.observe(box);
    return () => {
      ro.disconnect();
    };
  }, [hud.phase]);

  // Decoupled 60 FPS Simulation & Canvas2D Render Loop (automatically idles when paused/ended and effects finish)
  useEffect(() => {
    if (hud.phase === 'title') return;

    let rafId = 0;
    let lastTs = performance.now();
    let cancelled = false;

    const drawCurrentBoard = (now: number, shakeX: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { width, height } = boardSizeRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderTetrisBoard({
        ctx,
        width,
        height,
        state: gameRef.current,
        effects: effectsRef.current,
        timeSec: now / 1000,
        bounceY: bounceYRef.current,
        shakeX,
      });
    };

    const hasActiveEffects = () => {
      if (Math.abs(bounceYRef.current) > 0.1 || traumaRef.current > 0.01) return true;
      for (let i = 0; i < effectsRef.current.particles.length; i++) {
        if (effectsRef.current.particles[i].active) return true;
      }
      for (let i = 0; i < effectsRef.current.cheers.length; i++) {
        if (effectsRef.current.cheers[i].active) return true;
      }
      return false;
    };

    const loop = (now: number) => {
      if (cancelled) return;
      const rawDtSec = Math.max(0, (now - lastTs) / 1000);
      lastTs = now;
      const dtSec = Math.min(rawDtSec, 0.05);
      const dtMs = dtSec * 1000;

      const phase = gameRef.current.phase;

      // Update visual particles, bounce spring, and shake when playing or winding down
      if (phase === 'playing' || hasActiveEffects()) {
        effectsRef.current.update(dtSec);

        const springK = 260;
        const damping = 18;
        const accel = -springK * bounceYRef.current - damping * bounceVelRef.current;
        bounceVelRef.current += accel * dtSec;
        bounceYRef.current += bounceVelRef.current * dtSec;
        if (Math.abs(bounceYRef.current) < 0.1 && Math.abs(bounceVelRef.current) < 0.5) {
          bounceYRef.current = 0;
          bounceVelRef.current = 0;
        }

        traumaRef.current = Math.max(0, traumaRef.current - dtSec * 2.4);
      }

      const shakeMag = traumaRef.current * traumaRef.current * 7;
      const shakeX = shakeMag > 0.1 ? Math.sin(now * 0.08) * shakeMag : 0;

      // Advance gameplay simulation only when actively playing
      if (phase === 'playing') {
        if (hitstopRef.current > 0) {
          hitstopRef.current = Math.max(0, hitstopRef.current - dtSec);
        } else {
          // Held horizontal DAS / ARR
          if (dasDirRef.current !== 0) {
            dasTimerRef.current += dtMs;
            if (dasTimerRef.current >= 165) {
              arrTimerRef.current += dtMs;
              if (arrTimerRef.current >= 58) {
                arrTimerRef.current = 0;
                const dir = dasDirRef.current;
                const res = movePiece(gameRef.current, dir);
                gameRef.current = res.state;
                handleEvents(res.events, res.state);
              }
            }
          }

          // Held soft drop
          if (keysHeldRef.current.has('ArrowDown') || keysHeldRef.current.has('KeyS')) {
            softDropTimerRef.current += dtMs;
            if (softDropTimerRef.current >= 60) {
              softDropTimerRef.current = 0;
              const res = softDropStep(gameRef.current);
              gameRef.current = res.state;
              handleEvents(res.events, res.state);
            }
          }

          // Gravity & lock delay step
          const stepped = stepSimulation(gameRef.current, dtMs);
          gameRef.current = stepped.state;
          handleEvents(stepped.events, stepped.state);
          syncHudFromRef();
        }
      }

      drawCurrentBoard(now, shakeX);

      // Keep ticking while playing or while particles/shake are finishing; idle cleanly when paused/ended
      if (gameRef.current.phase === 'playing' || hasActiveEffects()) {
        rafId = requestAnimationFrame(loop);
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [handleEvents, hud.phase, syncHudFromRef]);

  if (hud.phase === 'title') {
    return (
      <TitleScreen
        selectedLevel={selectedStartLevel}
        onSelectLevel={handleSelectStartLevel}
        onStart={() => startGame(selectedStartLevel)}
        highScore={highScore}
        bestLevel={bestLevel}
      />
    );
  }

  const levelCfg = getLevelConfig(hud.level);
  const progressInLevel = getLinesProgressInCurrentLevel(hud.lines);

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#FFF9EC] flex flex-col items-center justify-between px-3 py-2.5 sm:px-6 sm:py-4 select-none">
      {/* Subtle playful pastel sky dot texture in background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage: 'radial-gradient(#BAE6FD 2px, transparent 2px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Compact Top Utility Strip (Mobile shows Score/Level + utility buttons; Desktop keeps utility buttons clean top-right) */}
      <div className="relative z-10 w-full max-w-[1040px] flex items-center justify-between gap-2 shrink-0">
        {/* Compact Game Mark */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Back to Level Select"
            onClick={(e) => {
              e.currentTarget.blur();
              goToTitle();
            }}
            className="toy-btn w-10 h-10 rounded-xl bg-[#FFFFFF] hover:bg-[#FEF3C7] flex items-center justify-center cursor-pointer shrink-0"
          >
            <HomeIcon className="w-5 h-5" />
          </button>
          <span className="hidden sm:inline font-display text-xl sm:text-2xl font-bold text-[#1E293B] whitespace-nowrap">
            Blocky Pop
          </span>
        </div>

        {/* Mobile Compact Score & Level Readout (hidden on md+ where full side docks show) */}
        <div className="flex md:hidden items-center gap-3 text-right">
          <div>
            <div className="text-[10px] font-extrabold text-slate-500 leading-none">LEVEL</div>
            <div className="font-display text-lg font-bold text-[#1E293B] leading-tight tabular-nums">
              {hud.level}/10
            </div>
          </div>
          <div>
            <div className="text-[10px] font-extrabold text-slate-500 leading-none">SCORE</div>
            <div
              data-testid="mobile-score"
              className="font-display text-lg font-bold text-[#1E293B] leading-tight tabular-nums"
            >
              {hud.score.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Top-Right Utility Controls (Mute [M], Pause [P], Restart [R]) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
            title="Sound (M)"
            onClick={(e) => {
              e.currentTarget.blur();
              toggleMute();
            }}
            className="toy-btn w-10 h-10 rounded-xl bg-[#FFFFFF] hover:bg-[#E0F2FE] flex items-center justify-center cursor-pointer shrink-0"
          >
            <SoundIcon muted={muted} className="w-5 h-5" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause Game"
            title="Pause (P)"
            onClick={(e) => {
              e.currentTarget.blur();
              togglePause();
            }}
            className="toy-btn w-10 h-10 rounded-xl bg-[#FFFFFF] hover:bg-[#FEF3C7] flex items-center justify-center cursor-pointer shrink-0"
          >
            <PauseIcon className="w-5 h-5" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Restart Game"
            title="Restart (R)"
            onClick={(e) => {
              e.currentTarget.blur();
              startGame(hud.startLevel);
            }}
            className="toy-btn w-10 h-10 rounded-xl bg-[#FFFFFF] hover:bg-[#DCFCE7] flex items-center justify-center cursor-pointer shrink-0"
          >
            <RestartIcon className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Playfield Arena: Left Dock | Center Tall Board | Right Dock */}
      <main className="relative z-10 flex-1 min-h-0 w-full max-w-[1040px] flex items-stretch justify-center gap-4 sm:gap-6 py-2 sm:py-3">
        {/* Left Perimeter Dock (Desktop/Tablet md+) */}
        <aside
          aria-label="Hold and Level Speed"
          className="hidden md:flex flex-col justify-center w-[232px] shrink-0 gap-4"
        >
          {/* Hold Piece Card */}
          <div className="toy-card rounded-3xl p-4 flex flex-col items-center gap-2.5">
            <div className="w-full flex items-center justify-between">
              <span className="font-display text-base font-bold text-[#1E293B]">Hold</span>
              <span className="text-xs font-extrabold text-slate-500">[C]</span>
            </div>
            <MiniPiecePreview
              piece={hud.holdPiece}
              width={156}
              height={82}
              dimmed={hud.holdUsed}
              label={hud.holdPiece ? `Held ${hud.holdPiece} piece` : 'Hold pocket empty'}
            />
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                applyAction((s) => holdCurrentPiece(s));
              }}
              disabled={hud.holdUsed || hud.phase !== 'playing'}
              className="toy-btn w-full h-9 rounded-xl bg-[#E0F2FE] hover:bg-[#BAE6FD] disabled:opacity-50 text-[#1E293B] font-display text-sm font-bold cursor-pointer whitespace-nowrap"
            >
              Swap Block
            </button>
          </div>

          {/* Level & Speed Journey Card */}
          <div
            data-level={hud.level}
            className="toy-card rounded-3xl p-4 flex flex-col gap-3.5"
          >
            <div className="flex items-center gap-2.5">
              <div
                className="w-11 h-11 rounded-2xl border-2 border-[#1E293B] flex items-center justify-center shrink-0"
                style={{ backgroundColor: levelCfg.badgeBgHex }}
              >
                <LevelSpeedIcon
                  iconKey={levelCfg.iconKey}
                  color={levelCfg.accentHex}
                  className="w-7 h-7"
                />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-extrabold text-slate-500 leading-tight">
                  {hud.endlessMode ? 'ENDLESS TURBO' : 'LEVEL & SPEED'}
                </div>
                <div
                  data-testid="hud-level"
                  className="font-display text-2xl font-bold text-[#1E293B] leading-tight tabular-nums"
                >
                  {hud.level} / {MAX_LEVEL}
                </div>
              </div>
            </div>

            <div>
              <div
                data-testid="hud-speed-name"
                className="font-display text-base font-bold text-[#1E293B]"
              >
                {levelCfg.name}
              </div>
              <div className="text-xs font-bold text-slate-500 tabular-nums mt-0.5">
                {levelCfg.speedLabel} · {(1000 / levelCfg.dropIntervalMs).toFixed(1)} rows/sec
              </div>
            </div>

            {/* 5-Line Progress Bar to Next Level */}
            <div>
              <div className="flex items-center justify-between text-xs font-extrabold text-slate-600 mb-1.5">
                <span>{hud.level >= MAX_LEVEL ? 'Final Goal' : 'Next Speed'}</span>
                <span className="tabular-nums">
                  {progressInLevel} / {LINES_PER_LEVEL}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {Array.from({ length: LINES_PER_LEVEL }, (_, i) => {
                  const filled = i < progressInLevel;
                  return (
                    <div
                      key={i}
                      className="h-3.5 rounded-md border-2 border-[#1E293B]"
                      style={{
                        backgroundColor: filled ? levelCfg.accentHex : '#E2E8F0',
                      }}
                    />
                  );
                })}
              </div>
            </div>

            {/* 10-Level Speed Track Badges (1 to 10) */}
            <div>
              <div className="text-[11px] font-extrabold text-slate-500 mb-1.5">
                10-SPEED TRACK
              </div>
              <div
                className="grid grid-cols-5 gap-1.5"
                aria-label={`Speed level ${hud.level} of 10`}
              >
                {Array.from({ length: MAX_LEVEL }, (_, i) => {
                  const step = i + 1;
                  const reached = step <= hud.level;
                  const isCurrent = step === hud.level;
                  const stepCfg = getLevelConfig(step);
                  return (
                    <div
                      key={step}
                      className={`h-7 rounded-lg border-2 border-[#1E293B] font-display text-xs font-bold flex items-center justify-center tabular-nums ${
                        reached ? 'text-white' : 'bg-[#F8FAFC] text-slate-400'
                      } ${isCurrent ? 'ring-2 ring-[#FACC15] ring-offset-1' : ''}`}
                      style={
                        reached
                          ? { backgroundColor: stepCfg.accentHex }
                          : undefined
                      }
                    >
                      {step}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>

        {/* Center Tactile Wooden-Framed Tetris Canvas */}
        <div
          ref={boardBoxRef}
          className="flex-1 min-w-0 min-h-0 flex items-center justify-center"
        >
          <div className="flex items-center justify-center rounded-[26px] bg-[#FDE68A] border-4 border-[#1E293B] shadow-[0_7px_0_#1E293B] p-2 sm:p-2.5">
            <canvas
              ref={canvasRef}
              data-testid="game-canvas"
              aria-label="Blocky Pop Tetris Playboard"
              className="block rounded-xl"
            />
          </div>
        </div>

        {/* Right Perimeter Dock (Desktop/Tablet md+) */}
        <aside
          aria-label="Next Blocks and Score"
          className="hidden md:flex flex-col justify-center w-[232px] shrink-0 gap-4"
        >
          {/* Next Pieces Card */}
          <div className="toy-card rounded-3xl p-4 flex flex-col items-center gap-2.5">
            <div className="w-full flex items-center justify-between">
              <span className="font-display text-base font-bold text-[#1E293B]">Next Up</span>
              <span className="text-xs font-extrabold text-slate-500">Queue</span>
            </div>
            <MiniPiecePreview
              piece={hud.nextPieces[0] ?? null}
              width={156}
              height={82}
              label="Next piece"
            />
            <MiniPiecePreview
              piece={hud.nextPieces[1] ?? null}
              width={156}
              height={62}
              dimmed
              label="Following piece"
            />
          </div>

          {/* Score / Best / Lines Card */}
          <div className="toy-card rounded-3xl p-4 flex flex-col gap-3">
            <div>
              <div className="text-[11px] font-extrabold text-slate-500">SCORE</div>
              <div
                data-testid="hud-score"
                data-score={hud.score}
                className="font-display text-3xl font-bold text-[#1E293B] leading-tight tabular-nums"
              >
                {hud.score.toLocaleString()}
              </div>
            </div>

            <div className="h-[2px] bg-[#1E293B]/10 rounded-full" />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[11px] font-extrabold text-slate-500">LINES</div>
                <div
                  data-testid="hud-lines"
                  data-lines={hud.lines}
                  className="font-display text-2xl font-bold text-[#0EA5E9] leading-tight tabular-nums"
                >
                  {hud.lines}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-extrabold text-slate-500">BEST</div>
                <div className="font-display text-2xl font-bold text-[#F59E0B] leading-tight tabular-nums">
                  {highScore.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          {/* Clickable Quick Toy Pad for Mouse / Touch Laptops */}
          <div className="toy-card rounded-3xl p-3.5 flex flex-col gap-2">
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                tabIndex={-1}
                aria-label="Move Left"
                onClick={(e) => {
                  e.currentTarget.blur();
                  applyAction((s) => movePiece(s, -1));
                }}
                className="toy-btn h-10 rounded-xl bg-[#FFFBF2] hover:bg-[#FEF3C7] font-display text-lg font-bold text-[#1E293B] flex items-center justify-center cursor-pointer"
              >
                ←
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Rotate Piece"
                onClick={(e) => {
                  e.currentTarget.blur();
                  applyAction((s) => rotatePiece(s, 1));
                }}
                className="toy-btn h-10 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] font-display text-lg font-bold text-[#1E293B] flex items-center justify-center cursor-pointer"
              >
                ↻
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Move Right"
                onClick={(e) => {
                  e.currentTarget.blur();
                  applyAction((s) => movePiece(s, 1));
                }}
                className="toy-btn h-10 rounded-xl bg-[#FFFBF2] hover:bg-[#FEF3C7] font-display text-lg font-bold text-[#1E293B] flex items-center justify-center cursor-pointer"
              >
                →
              </button>
            </div>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Instant Drop"
              onClick={(e) => {
                e.currentTarget.blur();
                applyAction((s) => hardDropPiece(s));
              }}
              className="toy-btn w-full h-10 rounded-xl bg-[#FB923C] hover:bg-[#F97316] text-white font-display text-sm font-bold cursor-pointer whitespace-nowrap"
            >
              Drop Block!
            </button>
          </div>
        </aside>
      </main>

      {/* Bottom Controls Strip: Big Touch/Mouse Buttons on Mobile & Compact Clickable Hint Bar on Desktop */}
      <footer className="relative z-10 w-full flex flex-col items-center shrink-0 pt-1">
        <div className="w-full flex justify-center md:hidden">
          <TouchControls
            onMoveLeft={() => applyAction((s) => movePiece(s, -1))}
            onMoveRight={() => applyAction((s) => movePiece(s, 1))}
            onRotate={() => applyAction((s) => rotatePiece(s, 1))}
            onSoftDrop={() => applyAction((s) => softDropStep(s))}
            onHardDrop={() => applyAction((s) => hardDropPiece(s))}
            onHold={() => applyAction((s) => holdCurrentPiece(s))}
          />
        </div>
        <p className="hidden md:block text-xs font-extrabold text-slate-600 text-center">
          ← → Move · ↑ Rotate · ↓ Soft Drop · Space Instant Drop · C Hold · P Pause · M Sound
        </p>
      </footer>

      {/* Focused Status Modals (Pause, Victory, Game Over) */}
      {(hud.phase === 'paused' || hud.phase === 'gameover' || hud.phase === 'victory') && (
        <GameModals
          phase={hud.phase}
          summary={
            frozenSummary ?? {
              score: hud.score,
              highScore: Math.max(highScore, hud.score),
              level: hud.level,
              lines: hud.lines,
              isNewBest: false,
            }
          }
          onResume={togglePause}
          onRestart={() => startGame(hud.startLevel)}
          onContinueEndless={continueEndless}
          onGoTitle={goToTitle}
        />
      )}
    </div>
  );
}
