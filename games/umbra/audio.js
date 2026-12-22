// Procedural Web Audio Synthesizer (zero external assets)
(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = false;
      this.initialized = false;

      // Continuous layers
      this.droneGain = null;
      this.droneFilter = null;
      this.sizzleGain = null;
      this.sizzleFilter = null;
      this.sizzleOsc = null;
      this.sizzleOscGain = null;
      this.dragGain = null;
      this.dragOsc = null;
      this.dragOsc2 = null;
      this.stoneGain = null;
      this.noiseBuffer = null;
    }

    init() {
      if (this.initialized) {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;

      try {
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.72;
        this.master.connect(this.ctx.destination);

        // Create reusable 2-second white noise buffer
        const len = this.ctx.sampleRate * 2;
        this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        this._setupDrone();
        this._setupSizzle();
        this._setupDragHum();
        this._setupStoneGrind();

        this.initialized = true;
      } catch (_) {
        // Silently ignore if Web Audio unavailable
      }
    }

    _setupDrone() {
      const ctx = this.ctx;
      this.droneFilter = ctx.createBiquadFilter();
      this.droneFilter.type = 'lowpass';
      this.droneFilter.frequency.value = 340;
      this.droneFilter.Q.value = 0.7;

      this.droneGain = ctx.createGain();
      this.droneGain.gain.value = 0.0;

      const freqs = [146.83, 220.0, 293.66]; // D3, A3, D4
      const vols = [0.055, 0.036, 0.018];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 2 ? 'sine' : 'triangle';
        osc.frequency.value = f + (idx === 1 ? 0.35 : 0);
        const g = ctx.createGain();
        g.gain.value = vols[idx];
        osc.connect(g);
        g.connect(this.droneFilter);
        osc.start();
      });

      this.droneFilter.connect(this.droneGain);
      this.droneGain.connect(this.master);

      // Gentle fade in
      this.droneGain.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 2.0);
    }

    _setupSizzle() {
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      this.sizzleFilter = ctx.createBiquadFilter();
      this.sizzleFilter.type = 'bandpass';
      this.sizzleFilter.frequency.value = 2600;
      this.sizzleFilter.Q.value = 1.6;

      this.sizzleGain = ctx.createGain();
      this.sizzleGain.gain.value = 0;

      src.connect(this.sizzleFilter);
      this.sizzleFilter.connect(this.sizzleGain);
      this.sizzleGain.connect(this.master);
      src.start();

      // Subtle rising heat shimmer tone
      this.sizzleOsc = ctx.createOscillator();
      this.sizzleOsc.type = 'sine';
      this.sizzleOsc.frequency.value = 520;
      this.sizzleOscGain = ctx.createGain();
      this.sizzleOscGain.gain.value = 0;
      this.sizzleOsc.connect(this.sizzleOscGain);
      this.sizzleOscGain.connect(this.master);
      this.sizzleOsc.start();
    }

    _setupDragHum() {
      const ctx = this.ctx;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;

      this.dragGain = ctx.createGain();
      this.dragGain.gain.value = 0;

      this.dragOsc = ctx.createOscillator();
      this.dragOsc.type = 'triangle';
      this.dragOsc.frequency.value = 185;

      this.dragOsc2 = ctx.createOscillator();
      this.dragOsc2.type = 'sine';
      this.dragOsc2.frequency.value = 277.5;

      this.dragOsc.connect(filter);
      this.dragOsc2.connect(filter);
      filter.connect(this.dragGain);
      this.dragGain.connect(this.master);

      this.dragOsc.start();
      this.dragOsc2.start();
    }

    _setupStoneGrind() {
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 190;
      filter.Q.value = 1.8;

      this.stoneGain = ctx.createGain();
      this.stoneGain.gain.value = 0;

      src.connect(filter);
      filter.connect(this.stoneGain);
      this.stoneGain.connect(this.master);
      src.start();
    }

    setMuted(muted) {
      this.muted = !!muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.04);
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    updateContinuous(exposure, burnFrac, dragSpeed, dragPosNorm, stoneSpeed) {
      if (!this.initialized || !this.ctx) return;
      const now = this.ctx.currentTime;

      // Sizzle scales with exposure and burn urgency
      const sizzleVol = exposure > 0.05 ? Math.min(0.22, 0.05 + exposure * 0.07 + burnFrac * 0.14) : 0;
      this.sizzleGain.gain.setTargetAtTime(sizzleVol, now, 0.04);
      this.sizzleFilter.frequency.setTargetAtTime(2200 + burnFrac * 2600, now, 0.05);

      const oscVol = exposure > 0.05 ? Math.min(0.065, burnFrac * 0.065) : 0;
      this.sizzleOscGain.gain.setTargetAtTime(oscVol, now, 0.05);
      this.sizzleOsc.frequency.setTargetAtTime(440 + burnFrac * 420, now, 0.06);

      // Brass orrery hum when dragging a sun
      const dragVol = dragSpeed > 0.001 ? Math.min(0.075, 0.02 + dragSpeed * 0.055) : 0;
      this.dragGain.gain.setTargetAtTime(dragVol, now, 0.04);
      const baseFreq = 165 + (dragPosNorm || 0.5) * 95;
      this.dragOsc.frequency.setTargetAtTime(baseFreq, now, 0.05);
      this.dragOsc2.frequency.setTargetAtTime(baseFreq * 1.5, now, 0.05);

      // Stone push rumble
      const stoneVol = stoneSpeed > 4 ? Math.min(0.18, (stoneSpeed / 140) * 0.18) : 0;
      this.stoneGain.gain.setTargetAtTime(stoneVol, now, 0.04);

      // Subtle drone brightness modulation
      const droneCut = 300 + (exposure > 0.05 ? 240 : 0) + (dragVol > 0 ? 180 : 0);
      this.droneFilter.frequency.setTargetAtTime(droneCut, now, 0.12);
    }

    _playTone(freq, duration, type, volume, delay, slideTo) {
      if (!this.initialized || !this.ctx || this.muted) return;
      const ctx = this.ctx;
      const start = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, start);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
      }

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(start);
      osc.stop(start + duration + 0.03);
    }

    _playNoiseBurst(duration, freq, q, volume) {
      if (!this.initialized || !this.ctx || this.muted || !this.noiseBuffer) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq, now);
      filter.frequency.exponentialRampToValueAtTime(freq * 0.45, now + duration);
      filter.Q.value = q;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(now);
      src.stop(now + duration + 0.02);
    }

    playDash() {
      this._playNoiseBurst(0.18, 950, 1.1, 0.14);
      this._playTone(220, 0.16, 'sine', 0.11, 0, 110);
    }

    playPearl(count) {
      const scale = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66];
      const base = scale[(count || 0) % scale.length];
      this._playTone(base, 0.55, 'sine', 0.14, 0);
      this._playTone(base * 1.5, 0.65, 'triangle', 0.08, 0.06);
      this._playTone(base * 2.0, 0.7, 'sine', 0.06, 0.12);
    }

    playMoonEye(active) {
      if (active) {
        this._playTone(440, 0.45, 'sine', 0.1, 0);
        this._playTone(554.37, 0.5, 'sine', 0.09, 0.06);
        this._playTone(659.25, 0.65, 'triangle', 0.07, 0.12);
      } else {
        this._playTone(392, 0.28, 'sine', 0.06, 0, 311);
      }
    }

    playSunCrystal(active) {
      if (active) {
        this._playTone(369.99, 0.4, 'triangle', 0.11, 0);
        this._playTone(554.37, 0.5, 'sine', 0.09, 0.05);
        this._playTone(739.99, 0.55, 'sine', 0.07, 0.11);
      } else {
        this._playTone(329.63, 0.25, 'triangle', 0.055, 0, 261.63);
      }
    }

    playGate(open) {
      if (open) {
        this._playTone(196, 0.45, 'triangle', 0.12, 0, 293.66);
        this._playTone(587.33, 0.55, 'sine', 0.07, 0.08);
      } else {
        this._playTone(261.63, 0.3, 'triangle', 0.09, 0, 174.61);
      }
    }

    playLever() {
      this._playTone(310, 0.12, 'triangle', 0.12, 0, 465);
      this._playNoiseBurst(0.08, 1600, 2.0, 0.09);
    }

    playBurnOut() {
      this._playNoiseBurst(0.38, 2200, 0.9, 0.18);
      this._playTone(392, 0.42, 'sine', 0.11, 0, 165);
    }

    playRespawn() {
      this._playTone(293.66, 0.35, 'sine', 0.08, 0, 440);
      this._playTone(440, 0.42, 'sine', 0.06, 0.07);
    }

    playPortalWin() {
      const notes = [293.66, 369.99, 440.0, 554.37, 659.25, 880.0];
      notes.forEach((n, i) => {
        this._playTone(n, 0.95, i % 2 === 0 ? 'sine' : 'triangle', 0.105, i * 0.075);
      });
    }

    playEclipseFinale() {
      const chord = [146.83, 220.0, 293.66, 369.99, 440.0, 554.37, 659.25, 880.0, 1174.66];
      chord.forEach((n, i) => {
        this._playTone(n, 2.6, 'sine', 0.08, i * 0.11);
      });
    }
  }

  global.SoundEngine = SoundEngine;
})(window);
