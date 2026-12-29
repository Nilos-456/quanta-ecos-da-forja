// ============================================================================
// Quanta: Ecos da Forja — Motor de Áudio Procedural (Web Audio API)
// ============================================================================
import { isAudioMuted, setAudioMuted } from '../data/cards.js';

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = isAudioMuted();
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    setAudioMuted(this.muted);
    return this.muted;
  }

  tone(freq, duration = 0.14, type = 'triangle', gainVal = 0.12, delay = 0, endFreq = null) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.tone(540, 0.05, 'sine', 0.06, 0, 680);
  }

  playPillar() {
    this.tone(260, 0.18, 'triangle', 0.12, 0, 390);
    this.tone(520, 0.22, 'sine', 0.08, 0.07, 660);
  }

  playSummon() {
    this.tone(180, 0.2, 'sawtooth', 0.08, 0, 320);
    this.tone(360, 0.24, 'triangle', 0.1, 0.06, 480);
  }

  playAttack() {
    this.tone(220, 0.12, 'sawtooth', 0.13, 0, 75);
    this.tone(110, 0.16, 'square', 0.07, 0.04, 55);
  }

  playDamage() {
    this.tone(140, 0.18, 'sawtooth', 0.11, 0, 62);
  }

  playHeal() {
    this.tone(523.25, 0.16, 'sine', 0.09, 0);
    this.tone(659.25, 0.18, 'sine', 0.09, 0.08);
    this.tone(783.99, 0.24, 'sine', 0.09, 0.16);
  }

  playAbility() {
    this.tone(440, 0.14, 'triangle', 0.09, 0, 740);
    this.tone(660, 0.18, 'sine', 0.08, 0.07, 980);
  }

  playWeather() {
    this.tone(220, 0.35, 'sine', 0.1, 0, 440);
    this.tone(330, 0.4, 'triangle', 0.09, 0.09, 554);
    this.tone(440, 0.45, 'sine', 0.08, 0.18, 659);
  }

  playSynthesis() {
    const notes = [261.6, 329.6, 392.0, 523.25, 659.25];
    notes.forEach((n, idx) => {
      this.tone(n, 0.32, 'triangle', 0.1, idx * 0.065);
    });
  }

  playEcho() {
    this.tone(620, 0.14, 'sine', 0.09, 0, 420);
    this.tone(420, 0.2, 'triangle', 0.08, 0.1, 720);
  }

  playTurn() {
    this.tone(340, 0.12, 'triangle', 0.07, 0, 440);
  }

  playVictory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, 0.35, 'triangle', 0.11, i * 0.11);
    });
  }

  playDefeat() {
    [330, 293.66, 261.63, 196].forEach((f, i) => {
      this.tone(f, 0.32, 'sawtooth', 0.08, i * 0.13);
    });
  }
}

export const sound = new SoundEngine();
