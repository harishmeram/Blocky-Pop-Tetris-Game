class ToySoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'triangle',
    gainPeak: number = 0.12,
    delaySec: number = 0,
    endFreq?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playMove(): void {
    const pitchJitter = 0.94 + Math.random() * 0.12;
    this.tone(330 * pitchJitter, 0.055, 'triangle', 0.07, 0, 290 * pitchJitter);
  }

  public playRotate(): void {
    const pitchJitter = 0.96 + Math.random() * 0.08;
    this.tone(440 * pitchJitter, 0.08, 'sine', 0.1, 0, 620 * pitchJitter);
  }

  public playSoftDrop(): void {
    this.tone(240, 0.04, 'triangle', 0.05, 0, 200);
  }

  public playHardDrop(): void {
    this.tone(190, 0.09, 'triangle', 0.15, 0, 95);
    this.tone(392, 0.07, 'sine', 0.08, 0.02, 523);
  }

  public playLock(): void {
    this.tone(210, 0.065, 'triangle', 0.09, 0, 150);
  }

  public playHold(): void {
    this.tone(392, 0.07, 'sine', 0.09, 0, 523);
    this.tone(523, 0.07, 'sine', 0.08, 0.06, 659);
  }

  public playLineClear(count: number, combo: number): void {
    const boost = Math.min(1.25, 1 + Math.max(0, combo - 1) * 0.06);
    const notesByCount: Record<number, number[]> = {
      1: [523.25, 659.25],
      2: [523.25, 659.25, 783.99],
      3: [523.25, 659.25, 783.99, 1046.5],
      4: [523.25, 659.25, 783.99, 1046.5, 1318.5],
    };
    const seq = notesByCount[Math.min(4, Math.max(1, count))] ?? notesByCount[1];
    seq.forEach((n, idx) => {
      this.tone(n * boost, 0.16, 'triangle', 0.14, idx * 0.055);
    });
  }

  public playLevelUp(): void {
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1174.66];
    fanfare.forEach((n, i) => {
      this.tone(n, 0.2, 'triangle', 0.14, i * 0.07);
    });
  }

  public playVictory(): void {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    chord.forEach((n, i) => {
      this.tone(n, 0.28, 'triangle', 0.15, i * 0.085);
    });
  }

  public playGameOver(): void {
    const notes = [440, 392, 349.23, 293.66];
    notes.forEach((n, i) => {
      this.tone(n, 0.22, 'sine', 0.11, i * 0.11, n * 0.92);
    });
  }
}

export const soundEngine = new ToySoundEngine();
