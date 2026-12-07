import React, { useEffect, useRef, useState } from 'react';
import { LEVELS, getLevelConfig } from '../game/levels';
import { drawToyBlockCell } from '../game/renderer';
import { getPieceMatrix, PIECE_TYPES, PieceType } from '../game/tetrominoes';
import { BlockyPopTitleEmblem, LevelSpeedIcon } from './Icons';

const TITLE_BG_SRC = '/src/assets/images/title_playroom_bg_1796678919640.jpg';

interface FloatingBlock {
  type: PieceType;
  x: number;
  y: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  alpha: number;
}

interface TitleScreenProps {
  selectedLevel: number;
  onSelectLevel: (level: number) => void;
  onStart: () => void;
  highScore: number;
  bestLevel: number;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedLevel,
  onSelectLevel,
  onStart,
  highScore,
  bestLevel,
}) => {
  const ambientCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const currentCfg = getLevelConfig(selectedLevel);

  // Subtle ambient falling toy blocks in the sunny sky background
  useEffect(() => {
    const canvas = ambientCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // Keep blocks along outer left/right thirds so center negative space stays clean
    const blocks: FloatingBlock[] = Array.from({ length: 10 }, (_, idx) => {
      const leftSide = idx % 2 === 0;
      const xFrac = leftSide ? 0.04 + (idx * 0.025) % 0.16 : 0.8 + (idx * 0.025) % 0.14;
      return {
        type: PIECE_TYPES[idx % PIECE_TYPES.length],
        x: xFrac * width,
        y: ((idx * 117) % Math.max(400, height)) - 80,
        vy: 18 + (idx % 4) * 9,
        size: 18 + (idx % 3) * 5,
        rot: (idx * 0.6) % (Math.PI * 2),
        vRot: (idx % 2 === 0 ? 1 : -1) * (0.18 + (idx % 3) * 0.08),
        alpha: 0.88,
      };
    });

    let rafId = 0;
    let lastTs = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;
      ctx.clearRect(0, 0, width, height);

      for (const b of blocks) {
        if (!prefersReduced) {
          b.y += b.vy * dt;
          b.rot += b.vRot * dt;
          if (b.y > height + 110) {
            b.y = -100;
          }
        }
        const matrix = getPieceMatrix(b.type, 0);
        const half = (matrix.length * b.size) / 2;
        ctx.save();
        ctx.globalAlpha = b.alpha;
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        for (let r = 0; r < matrix.length; r++) {
          for (let c = 0; c < matrix[r].length; c++) {
            if (matrix[r][c]) {
              drawToyBlockCell(
                ctx,
                c * b.size - half,
                r * b.size - half,
                b.size,
                b.type
              );
            }
          }
        }
        ctx.restore();
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="relative h-dvh w-screen overflow-hidden flex flex-col items-center justify-between px-4 py-4 sm:py-6 bg-[#DDF4FA]">
      {/* Illustrated Sunny Storybook Sky Backdrop */}
      {!imgFailed && (
        <img
          src={TITLE_BG_SRC}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover scale-[1.06]"
        />
      )}

      {/* Subtle bright sky tint so the custom title emblem and toy card stay crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#FFFDF7]/35"
      />

      {/* Ambient Floating Toy Blocks Canvas */}
      <canvas
        ref={ambientCanvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Top Spacer / Best Score Readout (quiet unboxed text, zero pills) */}
      <div className="relative z-10 w-full max-w-2xl flex items-center justify-center min-h-[24px]">
        {highScore > 0 && (
          <p className="text-sm font-extrabold text-[#1E293B] tabular-nums drop-shadow-[0_1px_0_rgba(255,255,255,0.95)]">
            Best Score: {highScore.toLocaleString()} · Top Level: {bestLevel}/10
          </p>
        )}
      </div>

      {/* Center Hero Composition */}
      <main className="relative z-10 flex flex-col items-center justify-center w-full max-w-[540px] gap-4 sm:gap-5 my-auto">
        <h1 className="sr-only">Blocky Pop — Kids 10-Level Tetris</h1>
        <BlockyPopTitleEmblem className="w-[310px] sm:w-[440px] h-auto drop-shadow-[0_6px_0_rgba(30,41,59,0.22)]" />

        {/* Level & Speed Picker Toy Card */}
        <section
          aria-label="Choose Starting Level and Speed"
          className="toy-card w-full rounded-3xl p-4 sm:p-5 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-10 h-10 rounded-xl border-2 border-[#1E293B] flex items-center justify-center shrink-0"
                style={{ backgroundColor: currentCfg.badgeBgHex }}
              >
                <LevelSpeedIcon
                  iconKey={currentCfg.iconKey}
                  color={currentCfg.accentHex}
                  className="w-6 h-6"
                />
              </div>
              <div className="min-w-0">
                <p className="font-display text-lg sm:text-xl font-bold leading-tight text-[#1E293B] truncate">
                  Level {currentCfg.level}: {currentCfg.name}
                </p>
                <p className="text-xs sm:text-sm font-bold text-slate-600 tabular-nums">
                  {currentCfg.speedLabel} of 10 · 5 lines per level
                </p>
              </div>
            </div>

            {/* 10-bar Speedometer Visual */}
            <div
              className="flex items-end gap-1 shrink-0"
              aria-label={`Speed ${currentCfg.level} out of 10`}
            >
              {LEVELS.map((lvl) => {
                const filled = lvl.level <= selectedLevel;
                const barH = 8 + lvl.level * 2;
                return (
                  <span
                    key={lvl.level}
                    className="w-1.5 rounded-sm border border-[#1E293B]"
                    style={{
                      height: `${barH}px`,
                      backgroundColor: filled ? lvl.accentHex : '#E2E8F0',
                    }}
                  />
                );
              })}
            </div>
          </div>

          {/* 10 Clickable Level & Speed Buttons */}
          <div
            role="radiogroup"
            aria-label="Select Starting Level 1 to 10"
            className="grid grid-cols-5 gap-2"
          >
            {LEVELS.map((lvl) => {
              const isSelected = lvl.level === selectedLevel;
              return (
                <button
                  key={lvl.level}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={`Level ${lvl.level}, ${lvl.name}`}
                  onClick={() => onSelectLevel(lvl.level)}
                  className={`toy-btn h-11 sm:h-12 rounded-xl font-display text-lg font-bold flex items-center justify-center cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                    isSelected
                      ? 'text-white'
                      : 'bg-[#FFFBF2] text-[#1E293B] hover:bg-[#FEF3C7]'
                  }`}
                  style={
                    isSelected
                      ? { backgroundColor: lvl.accentHex }
                      : undefined
                  }
                >
                  {lvl.level}
                </button>
              );
            })}
          </div>

          {/* Single Primary CTA */}
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="toy-btn w-full h-14 rounded-2xl bg-[#22C55E] hover:bg-[#16A34A] text-white font-display text-2xl font-bold tracking-wide cursor-pointer whitespace-nowrap shrink-0"
          >
            Play Now!
          </button>
        </section>
      </main>

      {/* Clean Single-Line Control Hint in Bottom Safe Margin */}
      <p className="relative z-10 text-xs sm:text-sm font-extrabold text-[#1E293B] text-center drop-shadow-[0_1px_0_rgba(255,255,255,0.95)]">
        Arrows Move &amp; Turn · Space Drop · C Hold · P Pause
      </p>
    </div>
  );
};
