// Tiny synthesized sound effects (no audio files): soft chimes for
// pickups, a warm chord when a beacon lights, a thud for staff swings.
// Sound starts on the first key press or click, per browser rules.

let context = null;
let muted = false;

export function ensureAudio() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioCtor) context = new AudioCtor();
  }
  if (context && context.state === 'suspended') context.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, start, length, type = 'sine', gain = 0.08) {
  if (!context || muted) return;
  const osc = context.createOscillator();
  const amp = context.createGain();
  const t = context.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(amp).connect(context.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

export function playPickup() {
  tone(880, 0, 0.16);
  tone(1318, 0.07, 0.2);
}

export function playBeaconLit() {
  [392, 523, 659, 784].forEach((freq, i) => tone(freq, i * 0.11, 0.55, 'triangle', 0.09));
}

export function playSwing() {
  tone(190, 0, 0.1, 'triangle', 0.05);
}

export function playHurt() {
  tone(140, 0, 0.22, 'sawtooth', 0.05);
}

export function playBoard() {
  tone(523, 0, 0.14, 'triangle');
  tone(659, 0.08, 0.18, 'triangle');
}

export function playWinFanfare() {
  [523, 659, 784, 1046, 784, 1046].forEach((freq, i) => tone(freq, i * 0.14, 0.5, 'triangle', 0.09));
}
