// audio.js — one job: every sound in the game, synthesized live with WebAudio.
//
// No audio files, no network: short oscillator + noise bursts, built on the
// first user gesture (browsers block audio before one). M toggles mute.

export function createSoundBank() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return true;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freqFrom, freqTo, duration, type, volume, delay = 0) {
    if (muted || !ensureContext()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + duration);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function noiseBurst(duration, volume, delay = 0) {
    if (muted || !ensureContext()) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() { ensureContext(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },

    // Bright two-note chime, pitch climbs with the combo multiplier.
    collect(combo) {
      const base = 620 + Math.min(combo, 5) * 70;
      tone(base, base * 1.5, 0.09, 'sine', 0.9);
      tone(base * 1.5, base * 2, 0.12, 'sine', 0.7, 0.05);
    },
    // A near miss is a quick rising zip — the sound of getting away with it.
    nearMiss(combo) {
      const base = 300 + Math.min(combo, 5) * 60;
      tone(base, base * 3.2, 0.14, 'sawtooth', 0.35);
    },
    // A hard low thud plus noise: the ship took a hit.
    hit() {
      tone(180, 42, 0.35, 'square', 0.9);
      noiseBurst(0.28, 0.8);
    },
    // Shield absorbs the blow: a glassy ping instead of the thud.
    shieldSave() {
      tone(1200, 2400, 0.22, 'triangle', 0.8);
      tone(2400, 1200, 0.3, 'sine', 0.5, 0.08);
    },
    powerUp() {
      tone(440, 880, 0.12, 'triangle', 0.8);
      tone(660, 1320, 0.14, 'triangle', 0.7, 0.09);
      tone(880, 1760, 0.18, 'sine', 0.6, 0.18);
    },
    waveStart(wave) {
      const base = 220 + Math.min(wave, 10) * 18;
      tone(base, base * 2, 0.25, 'square', 0.4);
      tone(base * 1.5, base * 3, 0.3, 'square', 0.35, 0.12);
    },
    waveClear() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.6, i * 0.07));
    },
    gameOver() {
      tone(392, 392, 0.3, 'triangle', 0.7);
      tone(311, 311, 0.3, 'triangle', 0.7, 0.28);
      tone(233, 110, 0.7, 'triangle', 0.8, 0.56);
    },
    launch() {
      tone(220, 880, 0.3, 'sawtooth', 0.4);
      noiseBurst(0.2, 0.3, 0.05);
    },
  };
}
