import React from 'react';
import { getLevelConfig } from '../game/levels';
import { TrophyIcon } from './Icons';

export interface RunSummary {
  score: number;
  highScore: number;
  level: number;
  lines: number;
  isNewBest: boolean;
}

interface GameModalsProps {
  phase: 'paused' | 'gameover' | 'victory';
  summary: RunSummary;
  onResume: () => void;
  onRestart: () => void;
  onContinueEndless: () => void;
  onGoTitle: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  phase,
  summary,
  onResume,
  onRestart,
  onContinueEndless,
  onGoTitle,
}) => {
  const levelCfg = getLevelConfig(summary.level);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0F172A]/60"
    >
      <div className="toy-card w-full max-w-sm rounded-3xl p-6 flex flex-col items-center text-center gap-5">
        {phase === 'paused' && (
          <>
            <h2
              id="modal-title"
              className="font-display text-3xl font-bold text-[#1E293B]"
            >
              Game Paused
            </h2>
            <p className="text-sm font-bold text-slate-600">
              Level {summary.level} · {levelCfg.name}
            </p>

            <div className="w-full grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#FFFBF2] border-2 border-[#1E293B] p-3">
                <div className="text-xs font-extrabold text-slate-500">SCORE</div>
                <div className="font-display text-2xl font-bold text-[#1E293B] tabular-nums">
                  {summary.score.toLocaleString()}
                </div>
              </div>
              <div className="rounded-2xl bg-[#FFFBF2] border-2 border-[#1E293B] p-3">
                <div className="text-xs font-extrabold text-slate-500">LINES</div>
                <div className="font-display text-2xl font-bold text-[#1E293B] tabular-nums">
                  {summary.lines}
                </div>
              </div>
            </div>

            <div className="w-full flex flex-col gap-2.5">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onResume();
                }}
                className="toy-btn w-full h-12 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-white font-display text-xl font-bold cursor-pointer whitespace-nowrap"
              >
                Resume
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onRestart();
                  }}
                  className="toy-btn h-11 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#1E293B] font-display text-base font-bold cursor-pointer whitespace-nowrap"
                >
                  Restart
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onGoTitle();
                  }}
                  className="toy-btn h-11 rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#1E293B] font-display text-base font-bold cursor-pointer whitespace-nowrap"
                >
                  Levels
                </button>
              </div>
            </div>
          </>
        )}

        {phase === 'victory' && (
          <>
            <TrophyIcon className="w-14 h-14" />
            <div>
              <h2
                id="modal-title"
                className="font-display text-3xl font-bold text-[#1E293B]"
              >
                Super Champion!
              </h2>
              <p className="text-sm font-bold text-slate-600 mt-1">
                You beat all 10 speeds!
              </p>
            </div>

            <div className="w-full grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-[#FEF9C3] border-2 border-[#1E293B] p-2.5">
                <div className="text-[11px] font-extrabold text-slate-600">SCORE</div>
                <div className="font-display text-xl font-bold text-[#1E293B] tabular-nums">
                  {summary.score.toLocaleString()}
                </div>
              </div>
              <div className="rounded-2xl bg-[#E0F2FE] border-2 border-[#1E293B] p-2.5">
                <div className="text-[11px] font-extrabold text-slate-600">BEST</div>
                <div className="font-display text-xl font-bold text-[#1E293B] tabular-nums">
                  {summary.highScore.toLocaleString()}
                </div>
              </div>
              <div className="rounded-2xl bg-[#DCFCE7] border-2 border-[#1E293B] p-2.5">
                <div className="text-[11px] font-extrabold text-slate-600">LINES</div>
                <div className="font-display text-xl font-bold text-[#1E293B] tabular-nums">
                  {summary.lines}
                </div>
              </div>
            </div>

            <div className="w-full flex flex-col gap-2.5">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onContinueEndless();
                }}
                className="toy-btn w-full h-12 rounded-xl bg-[#0EA5E9] hover:bg-[#0284C7] text-white font-display text-lg font-bold cursor-pointer whitespace-nowrap"
              >
                Keep Playing Endless!
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  data-start="true"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onRestart();
                  }}
                  className="toy-btn h-11 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-white font-display text-base font-bold cursor-pointer whitespace-nowrap"
                >
                  Play Again
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onGoTitle();
                  }}
                  className="toy-btn h-11 rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#1E293B] font-display text-base font-bold cursor-pointer whitespace-nowrap"
                >
                  Levels
                </button>
              </div>
            </div>
          </>
        )}

        {phase === 'gameover' && (
          <>
            <div>
              <h2
                id="modal-title"
                className="font-display text-3xl font-bold text-[#1E293B]"
              >
                Great Stacking!
              </h2>
              <p className="text-sm font-bold text-slate-600 mt-1">
                {summary.isNewBest
                  ? 'New Best Score!'
                  : `Reached Level ${summary.level} · ${levelCfg.name}`}
              </p>
            </div>

            <div className="w-full grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-[#FFFBF2] border-2 border-[#1E293B] p-2.5">
                <div className="text-[11px] font-extrabold text-slate-500">SCORE</div>
                <div className="font-display text-xl font-bold text-[#1E293B] tabular-nums">
                  {summary.score.toLocaleString()}
                </div>
              </div>
              <div className="rounded-2xl bg-[#FEF9C3] border-2 border-[#1E293B] p-2.5">
                <div className="text-[11px] font-extrabold text-slate-600">BEST</div>
                <div className="font-display text-xl font-bold text-[#1E293B] tabular-nums">
                  {summary.highScore.toLocaleString()}
                </div>
              </div>
              <div className="rounded-2xl bg-[#E0F2FE] border-2 border-[#1E293B] p-2.5">
                <div className="text-[11px] font-extrabold text-slate-600">LEVEL</div>
                <div className="font-display text-xl font-bold text-[#1E293B] tabular-nums">
                  {summary.level}/10
                </div>
              </div>
            </div>

            <div className="w-full flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRestart();
                }}
                className="toy-btn w-full h-12 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-white font-display text-xl font-bold cursor-pointer whitespace-nowrap"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onGoTitle();
                }}
                className="toy-btn w-full h-11 rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#1E293B] font-display text-base font-bold cursor-pointer whitespace-nowrap"
              >
                Change Level
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
