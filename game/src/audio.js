// Twinlight sound: tiny WebAudio chimes, synthesized — no audio files, no network.
let context = null;

function ensureContext() {
  if (typeof window === 'undefined') return null;
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(frequency, start, duration, type = 'sine', gainValue = 0.16) {
  const ctx = ensureContext();
  if (!ctx) return;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  const at = ctx.currentTime + start;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(gainValue, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(at);
  oscillator.stop(at + duration + 0.05);
}

export function playFound(combo, muted) {
  if (muted) return;
  const base = 523.25 * Math.pow(2, Math.min(combo - 1, 7) / 12);
  tone(base, 0, 0.28, 'sine', 0.18);
  tone(base * 1.5, 0.07, 0.34, 'sine', 0.14);
  tone(base * 2, 0.14, 0.4, 'triangle', 0.1);
}

export function playMiss(muted) {
  if (muted) return;
  tone(196, 0, 0.22, 'triangle', 0.14);
  tone(147, 0.09, 0.3, 'triangle', 0.12);
}

export function playHint(muted) {
  if (muted) return;
  tone(880, 0, 0.2, 'sine', 0.1);
  tone(1174.66, 0.12, 0.3, 'sine', 0.1);
}

export function playFanfare(muted) {
  if (muted) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((note, i) => tone(note, i * 0.13, 0.5, 'triangle', 0.15));
}

export function playTick(muted) {
  if (muted) return;
  tone(1046.5, 0, 0.07, 'square', 0.045);
}
