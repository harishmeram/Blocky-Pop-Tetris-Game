import React from 'react';

interface TouchControlsProps {
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onRotate: () => void;
  onSoftDrop: () => void;
  onHardDrop: () => void;
  onHold: () => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  onMoveLeft,
  onMoveRight,
  onRotate,
  onSoftDrop,
  onHardDrop,
  onHold,
}) => {
  return (
    <div
      aria-label="Game Controls"
      className="w-full max-w-[440px] flex items-center justify-between gap-1.5 sm:gap-2 px-0.5"
    >
      {/* Left / Down / Right cluster */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          tabIndex={-1}
          aria-label="Move Left"
          onClick={(e) => {
            e.currentTarget.blur();
            onMoveLeft();
          }}
          className="toy-btn w-11 h-12 sm:w-14 sm:h-12 rounded-2xl bg-[#FFFFFF] hover:bg-[#FEF3C7] text-[#1E293B] flex items-center justify-center cursor-pointer shrink-0"
        >
          <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" fill="none" stroke="#1E293B" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Soft Drop"
          onClick={(e) => {
            e.currentTarget.blur();
            onSoftDrop();
          }}
          className="toy-btn w-11 h-12 sm:w-14 sm:h-12 rounded-2xl bg-[#FFFFFF] hover:bg-[#FEF3C7] text-[#1E293B] flex items-center justify-center cursor-pointer shrink-0"
        >
          <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
            <path d="M5 9l7 7 7-7" fill="none" stroke="#1E293B" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Move Right"
          onClick={(e) => {
            e.currentTarget.blur();
            onMoveRight();
          }}
          className="toy-btn w-11 h-12 sm:w-14 sm:h-12 rounded-2xl bg-[#FFFFFF] hover:bg-[#FEF3C7] text-[#1E293B] flex items-center justify-center cursor-pointer shrink-0"
        >
          <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
            <path d="M9 5l7 7-7 7" fill="none" stroke="#1E293B" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      {/* Hold / Rotate / Drop action cluster */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          tabIndex={-1}
          aria-label="Hold Piece"
          onClick={(e) => {
            e.currentTarget.blur();
            onHold();
          }}
          className="toy-btn h-12 px-2.5 sm:px-3 rounded-2xl bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#1E293B] font-display text-sm font-bold flex items-center justify-center cursor-pointer whitespace-nowrap shrink-0"
        >
          Hold
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Rotate Piece"
          onClick={(e) => {
            e.currentTarget.blur();
            onRotate();
          }}
          className="toy-btn w-11 h-12 sm:w-14 sm:h-12 rounded-2xl bg-[#FACC15] hover:bg-[#EAB308] text-[#1E293B] flex items-center justify-center cursor-pointer shrink-0"
        >
          <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
            <path d="M18 12a6 6 0 1 1-1.7-4.2L18 9.5" fill="none" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M18 4.5v5h-5" fill="none" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Instant Drop"
          onClick={(e) => {
            e.currentTarget.blur();
            onHardDrop();
          }}
          className="toy-btn h-12 px-3 sm:px-3.5 rounded-2xl bg-[#FB923C] hover:bg-[#F97316] text-white font-display text-sm font-bold flex items-center justify-center cursor-pointer whitespace-nowrap shrink-0"
        >
          Drop!
        </button>
      </div>
    </div>
  );
};
