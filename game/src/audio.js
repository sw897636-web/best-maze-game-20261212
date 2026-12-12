// Original synth sounds, made with oscillators: no audio files, no network.

let context = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === "suspended") context.resume();
  return context;
}

function tone(freq, seconds, type, gain, slideTo, delay) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  amp.gain.setValueAtTime(gain || 0.08, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

function thud() {
  tone(90, 0.18, "triangle", 0.22, 45);
  tone(55, 0.24, "sine", 0.2, 32, 0.02);
}

export function playEvent(name) {
  if (muted) return;
  if (name === "step") tone(210 + Math.random() * 40, 0.045, "triangle", 0.018);
  else if (name === "bump") tone(120, 0.07, "square", 0.035, 80);
  else if (name === "crumb") {
    tone(880, 0.09, "sine", 0.07, 1320);
    tone(1320, 0.12, "sine", 0.05, 1760, 0.07);
  } else if (name === "seal") thud();
  else if (name === "smash") {
    tone(180, 0.16, "sawtooth", 0.12, 60);
    thud();
  } else if (name === "jam") {
    tone(659, 0.1, "triangle", 0.09);
    tone(880, 0.12, "triangle", 0.09, null, 0.09);
    tone(1175, 0.18, "triangle", 0.09, null, 0.18);
  } else if (name === "catch") tone(740, 0.4, "sawtooth", 0.1, 180);
  else if (name === "gnaw") tone(320, 0.25, "square", 0.06, 140);
  else if (name === "refuse") tone(196, 0.16, "square", 0.06, 147);
  else if (name === "win") {
    [523, 659, 784, 1047].forEach((freq, i) => tone(freq, 0.22, "triangle", 0.1, null, i * 0.13));
  } else if (name === "level" || name === "restart") tone(440, 0.14, "triangle", 0.07, 660);
}
