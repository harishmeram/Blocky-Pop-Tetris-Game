export interface LevelConfig {
  level: number;
  name: string;
  speedLabel: string;
  dropIntervalMs: number;
  accentHex: string;
  badgeBgHex: string;
  iconKey:
    | 'snail'
    | 'duck'
    | 'frog'
    | 'bunny'
    | 'puppy'
    | 'fox'
    | 'cheetah'
    | 'eagle'
    | 'star'
    | 'rocket';
}

export const MIN_LEVEL = 1;
export const MAX_LEVEL = 10;
export const LINES_PER_LEVEL = 5;

export const LEVELS: readonly LevelConfig[] = [
  {
    level: 1,
    name: 'Sleepy Snail',
    speedLabel: 'Speed 1',
    dropIntervalMs: 1100,
    accentHex: '#22C55E',
    badgeBgHex: '#DCFCE7',
    iconKey: 'snail',
  },
  {
    level: 2,
    name: 'Waddle Duck',
    speedLabel: 'Speed 2',
    dropIntervalMs: 950,
    accentHex: '#84CC16',
    badgeBgHex: '#ECFCCB',
    iconKey: 'duck',
  },
  {
    level: 3,
    name: 'Hoppy Frog',
    speedLabel: 'Speed 3',
    dropIntervalMs: 820,
    accentHex: '#10B981',
    badgeBgHex: '#D1FAE5',
    iconKey: 'frog',
  },
  {
    level: 4,
    name: 'Bouncy Bunny',
    speedLabel: 'Speed 4',
    dropIntervalMs: 700,
    accentHex: '#0EA5E9',
    badgeBgHex: '#E0F2FE',
    iconKey: 'bunny',
  },
  {
    level: 5,
    name: 'Happy Puppy',
    speedLabel: 'Speed 5',
    dropIntervalMs: 590,
    accentHex: '#3B82F6',
    badgeBgHex: '#DBEAFE',
    iconKey: 'puppy',
  },
  {
    level: 6,
    name: 'Speedy Fox',
    speedLabel: 'Speed 6',
    dropIntervalMs: 490,
    accentHex: '#F97316',
    badgeBgHex: '#FFEDD5',
    iconKey: 'fox',
  },
  {
    level: 7,
    name: 'Zoomy Cheetah',
    speedLabel: 'Speed 7',
    dropIntervalMs: 400,
    accentHex: '#F59E0B',
    badgeBgHex: '#FEF3C7',
    iconKey: 'cheetah',
  },
  {
    level: 8,
    name: 'Flying Eagle',
    speedLabel: 'Speed 8',
    dropIntervalMs: 320,
    accentHex: '#A855F7',
    badgeBgHex: '#F3E8FF',
    iconKey: 'eagle',
  },
  {
    level: 9,
    name: 'Shooting Star',
    speedLabel: 'Speed 9',
    dropIntervalMs: 240,
    accentHex: '#EC4899',
    badgeBgHex: '#FCE7F3',
    iconKey: 'star',
  },
  {
    level: 10,
    name: 'Super Rocket',
    speedLabel: 'Speed 10',
    dropIntervalMs: 170,
    accentHex: '#F43F5E',
    badgeBgHex: '#FFE4E6',
    iconKey: 'rocket',
  },
] as const;

export function clampLevel(level: number): number {
  if (!Number.isFinite(level)) return MIN_LEVEL;
  return Math.max(MIN_LEVEL, Math.min(MAX_LEVEL, Math.floor(level)));
}

export function getLevelConfig(level: number): LevelConfig {
  const clamped = clampLevel(level);
  return LEVELS[clamped - 1];
}

export function computeLevelFromLines(startLevel: number, totalLinesCleared: number): number {
  const base = clampLevel(startLevel);
  const gained = Math.floor(Math.max(0, totalLinesCleared) / LINES_PER_LEVEL);
  return clampLevel(base + gained);
}

export function getLinesProgressInCurrentLevel(totalLinesCleared: number): number {
  return Math.max(0, totalLinesCleared) % LINES_PER_LEVEL;
}

export function getVictoryLinesTarget(startLevel: number): number {
  const base = clampLevel(startLevel);
  const levelsToClear = MAX_LEVEL - base + 1;
  return levelsToClear * LINES_PER_LEVEL;
}
