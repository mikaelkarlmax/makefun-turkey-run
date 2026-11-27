// sound.js — all sound is synthesized with WebAudio. No audio files, no
// network: a gobble (rapid low blips), a squawk (a falling sawtooth) when
// Pardon is hit, an oven ding, a coin-like corn pluck, a level-up chirp and
// a little escape fanfare. Created lazily on the first user gesture.
export function createSound() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    const ac = ensure();
    if (!ac || muted) return;
    try {
      const t0 = ac.currentTime + when;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // Sound is garnish: never break the game.
    }
  }

  function noiseBurst(dur, vol, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    try {
      const t0 = ac.currentTime + when;
      const len = Math.max(1, Math.floor(ac.sampleRate * dur));
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1400;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start(t0);
    } catch {
      // Ignore audio failures.
    }
  }

  return {
    unlock() { const ac = ensure(); if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); },
    toggleMute() { muted = !muted; return muted; },
    gobble() {
      // "gobble-gobble": six quick low blips, pitch bobbing up and down.
      for (let i = 0; i < 6; i++) {
        tone(i % 2 === 0 ? 190 : 150, 0.07, 'square', 0.12, i * 0.075, i % 2 === 0 ? 120 : 210);
      }
    },
    jump() { tone(280, 0.16, 'sine', 0.1, 0, 560); },
    corn() { tone(880, 0.09, 'sine', 0.14); tone(1320, 0.12, 'sine', 0.1, 0.06); },
    feather() { tone(660, 0.12, 'triangle', 0.12); tone(990, 0.18, 'triangle', 0.12, 0.1); },
    boots() { tone(440, 0.1, 'square', 0.08, 0, 880); tone(880, 0.14, 'square', 0.08, 0.09, 1320); },
    squawk() {
      tone(900, 0.28, 'sawtooth', 0.16, 0, 240);
      noiseBurst(0.2, 0.14);
    },
    shield() { tone(520, 0.2, 'triangle', 0.12, 0, 780); },
    levelup() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'triangle', 0.12, i * 0.09));
    },
    grabbed() { tone(160, 0.4, 'sawtooth', 0.18, 0, 60); noiseBurst(0.3, 0.16, 0.05); },
    caught() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, i * 0.16));
    },
    escaped() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.2, 'triangle', 0.14, i * 0.11));
      tone(1568, 0.5, 'sine', 0.1, 0.55);
    },
    ding() { tone(1245, 0.5, 'sine', 0.1); tone(1864, 0.4, 'sine', 0.06, 0.02); },
  };
}
