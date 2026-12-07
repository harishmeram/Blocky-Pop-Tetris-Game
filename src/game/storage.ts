import { clampLevel } from './levels';

const STORAGE_KEY = 'blocky_pop_kids_tetris_v1';

export interface SavedProgress {
  highScore: number;
  bestLevel: number;
  muted: boolean;
  startLevel: number;
}

const DEFAULT_PROGRESS: SavedProgress = {
  highScore: 0,
  bestLevel: 1,
  muted: false,
  startLevel: 1,
};

export function loadProgress(): SavedProgress {
  if (typeof window === 'undefined') return { ...DEFAULT_PROGRESS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      highScore:
        typeof parsed.highScore === 'number' && Number.isFinite(parsed.highScore)
          ? Math.max(0, Math.floor(parsed.highScore))
          : 0,
      bestLevel:
        typeof parsed.bestLevel === 'number' ? clampLevel(parsed.bestLevel) : 1,
      muted: Boolean(parsed.muted),
      startLevel:
        typeof parsed.startLevel === 'number' ? clampLevel(parsed.startLevel) : 1,
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(next: SavedProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode errors cleanly
  }
}
