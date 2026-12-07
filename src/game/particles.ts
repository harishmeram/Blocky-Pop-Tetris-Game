export type ParticleShape = 'square' | 'star' | 'circle';

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  life: number;
  maxLife: number;
  color: string;
  shape: ParticleShape;
}

export interface FloatingCheer {
  active: boolean;
  text: string;
  subtext: string;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

const MAX_PARTICLES = 180;
const MAX_CHEERS = 8;

const CONFETTI_PALETTE = [
  '#0EA5E9',
  '#FACC15',
  '#A855F7',
  '#22C55E',
  '#F43F5E',
  '#3B82F6',
  '#FB923C',
];

export class EffectsPool {
  public readonly particles: Particle[];
  public readonly cheers: FloatingCheer[];
  private particleCursor = 0;
  private cheerCursor = 0;

  constructor() {
    this.particles = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 6,
      rotation: 0,
      vRot: 0,
      life: 0,
      maxLife: 1,
      color: '#FACC15',
      shape: 'square' as ParticleShape,
    }));

    this.cheers = Array.from({ length: MAX_CHEERS }, () => ({
      active: false,
      text: '',
      subtext: '',
      x: 0,
      y: 0,
      vy: -40,
      life: 0,
      maxLife: 1,
      color: '#FACC15',
    }));
  }

  public clear(): void {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles[i].active = false;
    }
    for (let i = 0; i < MAX_CHEERS; i++) {
      this.cheers[i].active = false;
    }
  }

  public spawnBurst(
    x: number,
    y: number,
    count: number,
    color?: string,
    spreadSpeed: number = 220
  ): void {
    const shapes: ParticleShape[] = ['square', 'star', 'circle'];
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;

      const angle = Math.random() * Math.PI * 2;
      const speed = (0.35 + Math.random() * 0.85) * spreadSpeed;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 14;
      p.y = y + (Math.random() - 0.5) * 10;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 90;
      p.size = 5 + Math.random() * 6;
      p.rotation = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 10;
      p.life = 0;
      p.maxLife = 0.45 + Math.random() * 0.4;
      p.color = color ?? CONFETTI_PALETTE[i % CONFETTI_PALETTE.length];
      p.shape = shapes[i % shapes.length];
    }
  }

  public spawnCheer(
    text: string,
    subtext: string,
    x: number,
    y: number,
    color: string
  ): void {
    const c = this.cheers[this.cheerCursor];
    this.cheerCursor = (this.cheerCursor + 1) % MAX_CHEERS;
    c.active = true;
    c.text = text;
    c.subtext = subtext;
    c.x = x;
    c.y = y;
    c.vy = -52;
    c.life = 0;
    c.maxLife = 1.05;
    c.color = color;
  }

  public update(dtSec: number): void {
    const gravity = 520;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life += dtSec;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.vy += gravity * dtSec;
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.rotation += p.vRot * dtSec;
    }

    for (let i = 0; i < MAX_CHEERS; i++) {
      const c = this.cheers[i];
      if (!c.active) continue;
      c.life += dtSec;
      if (c.life >= c.maxLife) {
        c.active = false;
        continue;
      }
      c.y += c.vy * dtSec;
      c.vy *= Math.pow(0.25, dtSec);
    }
  }
}
