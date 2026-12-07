import React, { useEffect, useRef } from 'react';
import { drawMiniTetromino } from '../game/renderer';
import { PieceType } from '../game/tetrominoes';

interface MiniPiecePreviewProps {
  piece: PieceType | null;
  width?: number;
  height?: number;
  dimmed?: boolean;
  label: string;
}

export const MiniPiecePreview: React.FC<MiniPiecePreviewProps> = ({
  piece,
  width = 104,
  height = 72,
  dimmed = false,
  label,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawMiniTetromino(ctx, piece, width, height);
  }, [piece, width, height]);

  return (
    <div
      className="relative flex items-center justify-center rounded-xl bg-[#17253B] border-2 border-[#1E293B]"
      style={{ width, height }}
      aria-label={label}
    >
      <canvas
        ref={canvasRef}
        style={{ width, height }}
        className={`block ${dimmed ? 'opacity-65' : 'opacity-100'}`}
      />
      {!piece && (
        <span className="absolute text-xs font-bold text-slate-400">Empty</span>
      )}
    </div>
  );
};
