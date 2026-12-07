import React from 'react';
import { LevelConfig } from '../game/levels';

/**
 * Custom hand-crafted SVG toy-block title emblem ("BLOCKY POP")
 * Crisp flat toy-block tiles with dark outlines and top specular bevels — no CSS gradients.
 */
export function BlockyPopTitleEmblem({ className = '' }: { className?: string }) {
  const topLetters = [
    { ch: 'B', fill: '#F43F5E', hi: '#FDA4AF', rot: -4 },
    { ch: 'L', fill: '#FB923C', hi: '#FED7AA', rot: 2 },
    { ch: 'O', fill: '#FACC15', hi: '#FEF08A', rot: -2 },
    { ch: 'C', fill: '#22C55E', hi: '#86EFAC', rot: 3 },
    { ch: 'K', fill: '#0EA5E9', hi: '#7DD3FC', rot: -3 },
    { ch: 'Y', fill: '#A855F7', hi: '#E9D5FF', rot: 3 },
  ];

  const popLetters = [
    { ch: 'P', fill: '#3B82F6', hi: '#93C5FD', rot: -3 },
    { ch: 'O', fill: '#FACC15', hi: '#FEF08A', rot: 2 },
    { ch: 'P', fill: '#F43F5E', hi: '#FDA4AF', rot: -2 },
    { ch: '!', fill: '#22C55E', hi: '#86EFAC', rot: 5 },
  ];

  return (
    <svg
      viewBox="0 0 540 168"
      className={className}
      role="img"
      aria-label="Blocky Pop"
    >
      {/* Decorative playful 4-point toy stars */}
      <path
        d="M32 34 L36 44 L46 48 L36 52 L32 62 L28 52 L18 48 L28 44 Z"
        fill="#FACC15"
        stroke="#1E293B"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M508 26 L511 34 L519 37 L511 40 L508 48 L505 40 L497 37 L505 34 Z"
        fill="#0EA5E9"
        stroke="#1E293B"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M474 128 L478 136 L486 140 L478 144 L474 152 L470 144 L462 140 L470 136 Z"
        fill="#FB923C"
        stroke="#1E293B"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Row 1: BLOCKY */}
      {topLetters.map((item, i) => {
        const x = 62 + i * 71;
        const y = 14;
        return (
          <g key={item.ch + i} transform={`translate(${x + 31}, ${y + 33}) rotate(${item.rot})`}>
            {/* Drop shadow */}
            <rect x="-29" y="-25" width="60" height="62" rx="14" fill="#1E293B" />
            {/* Block tile */}
            <rect
              x="-31"
              y="-31"
              width="60"
              height="60"
              rx="14"
              fill={item.fill}
              stroke="#1E293B"
              strokeWidth="4.5"
            />
            {/* Top gloss */}
            <rect x="-22" y="-24" width="42" height="10" rx="5" fill={item.hi} opacity="0.8" />
            {/* Letter */}
            <text
              x="-1"
              y="13"
              textAnchor="middle"
              fontFamily="Fredoka, ui-rounded, sans-serif"
              fontWeight="700"
              fontSize="40"
              fill="#FFFFFF"
              stroke="#1E293B"
              strokeWidth="5"
              paintOrder="stroke fill"
            >
              {item.ch}
            </text>
          </g>
        );
      })}

      {/* Row 2: POP! */}
      {popLetters.map((item, i) => {
        const x = 136 + i * 70;
        const y = 86;
        return (
          <g key={item.ch + i} transform={`translate(${x + 30}, ${y + 31}) rotate(${item.rot})`}>
            <rect x="-28" y="-23" width="58" height="60" rx="14" fill="#1E293B" />
            <rect
              x="-30"
              y="-29"
              width="58"
              height="58"
              rx="14"
              fill={item.fill}
              stroke="#1E293B"
              strokeWidth="4.5"
            />
            <rect x="-21" y="-22" width="40" height="9" rx="4.5" fill={item.hi} opacity="0.8" />
            <text
              x="-1"
              y="13"
              textAnchor="middle"
              fontFamily="Fredoka, ui-rounded, sans-serif"
              fontWeight="700"
              fontSize="38"
              fill="#FFFFFF"
              stroke="#1E293B"
              strokeWidth="5"
              paintOrder="stroke fill"
            >
              {item.ch}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function LevelSpeedIcon({
  iconKey,
  color,
  className = 'w-6 h-6',
}: {
  iconKey: LevelConfig['iconKey'];
  color: string;
  className?: string;
}) {
  switch (iconKey) {
    case 'snail':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M3 17h15a3 3 0 0 0 3-3c0-1.1-.9-2-2-2h-1" fill="none" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="10.5" cy="12" r="5" fill={color} stroke="#1E293B" strokeWidth="2.2" />
          <circle cx="10.5" cy="12" r="2" fill="#FFFFFF" />
          <path d="M18 12l1.5-3M20 12.5l2-2" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'duck':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M5 14c0-3 2.5-5 6-5h2a4 4 0 1 0-3-6.6A3.8 3.8 0 0 0 13 9" fill={color} stroke="#1E293B" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M4 15c0 3 2.8 5 7 5s7-2 7-5v-1H4v1z" fill={color} stroke="#1E293B" strokeWidth="2.2" />
          <path d="M17 7.5l3 1-3 1" fill="#FB923C" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="14.5" cy="6.8" r="1.1" fill="#1E293B" />
        </svg>
      );
    case 'frog':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="8" cy="8" r="3" fill={color} stroke="#1E293B" strokeWidth="2.2" />
          <circle cx="16" cy="8" r="3" fill={color} stroke="#1E293B" strokeWidth="2.2" />
          <ellipse cx="12" cy="14.5" rx="8" ry="5.5" fill={color} stroke="#1E293B" strokeWidth="2.2" />
          <circle cx="8" cy="8" r="1.1" fill="#1E293B" />
          <circle cx="16" cy="8" r="1.1" fill="#1E293B" />
          <path d="M8.5 15.2c1.2 1.2 5.8 1.2 7 0" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'bunny':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="7" y="3" width="3.5" height="8" rx="1.7" fill={color} stroke="#1E293B" strokeWidth="2" />
          <rect x="13.5" y="3" width="3.5" height="8" rx="1.7" fill={color} stroke="#1E293B" strokeWidth="2" />
          <circle cx="12" cy="14.8" r="6" fill={color} stroke="#1E293B" strokeWidth="2.2" />
          <circle cx="9.8" cy="14" r="1" fill="#1E293B" />
          <circle cx="14.2" cy="14" r="1" fill="#1E293B" />
          <path d="M11 16.5h2" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'puppy':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M5 10l-1.5 5a2 2 0 0 0 2 2.5h1" fill={color} stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M19 10l1.5 5a2 2 0 0 1-2 2.5h-1" fill={color} stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="5.5" y="6.5" width="13" height="12.5" rx="5.5" fill={color} stroke="#1E293B" strokeWidth="2.2" />
          <circle cx="9.5" cy="12" r="1.1" fill="#1E293B" />
          <circle cx="14.5" cy="12" r="1.1" fill="#1E293B" />
          <ellipse cx="12" cy="15" rx="2" ry="1.3" fill="#1E293B" />
        </svg>
      );
    case 'fox':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M5 5l4 5h6l4-5 1 9-8 6-8-6 1-9z" fill={color} stroke="#1E293B" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="9.5" cy="13" r="1.1" fill="#1E293B" />
          <circle cx="14.5" cy="13" r="1.1" fill="#1E293B" />
          <circle cx="12" cy="16.5" r="1.3" fill="#1E293B" />
        </svg>
      );
    case 'cheetah':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M13 3L5 14h6l-1 7 9-11h-6l0-7z" fill={color} stroke="#1E293B" strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      );
    case 'eagle':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M3 10c4-4 7-3 9 0 2-3 5-4 9 0-2 5-5 7-9 9-4-2-7-4-9-9z" fill={color} stroke="#1E293B" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M12 10v6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3z" fill={color} stroke="#1E293B" strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      );
    case 'rocket':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M14 4c3 0 6 0 6 6-2 4-5 7-9 9l-6-6c2-4 5-7 9-9z" fill={color} stroke="#1E293B" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="14.5" cy="9.5" r="2" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" />
          <path d="M5 19l3-3M7 20l2-2" stroke="#FACC15" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
  }
}

export function SoundIcon({ muted, className = 'w-5 h-5' }: { muted: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M4 9.5h4l5-4v13l-5-4H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1z"
        fill={muted ? '#94A3B8' : '#0EA5E9'}
        stroke="#1E293B"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {muted ? (
        <path d="M16.5 9.5l4 5m0-5l-4 5" stroke="#F43F5E" strokeWidth="2.4" strokeLinecap="round" />
      ) : (
        <>
          <path d="M16.5 9a4.5 4.5 0 0 1 0 6" fill="none" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M19 6.5a8 8 0 0 1 0 11" fill="none" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export function PauseIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="5" y="4" width="5" height="16" rx="1.5" fill="#FACC15" stroke="#1E293B" strokeWidth="2.2" />
      <rect x="14" y="4" width="5" height="16" rx="1.5" fill="#FACC15" stroke="#1E293B" strokeWidth="2.2" />
    </svg>
  );
}

export function RestartIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M19 12a7 7 0 1 1-2.05-4.95L19 9"
        fill="none"
        stroke="#1E293B"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19 4v5h-5"
        fill="none"
        stroke="#1E293B"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HomeIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1v-9z"
        fill="#FB923C"
        stroke="#1E293B"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TrophyIcon({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path
        d="M14 8h20v12c0 6-4.5 10.5-10 10.5S14 26 14 20V8z"
        fill="#FACC15"
        stroke="#1E293B"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path
        d="M14 12H8c0 5.5 2.5 8.5 6 9M34 12h6c0 5.5-2.5 8.5-6 9"
        fill="none"
        stroke="#1E293B"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path d="M24 30.5V38M16 40h16" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
      <path
        d="M24 13l1.8 3.6 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6z"
        fill="#FFFFFF"
        stroke="#1E293B"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}
