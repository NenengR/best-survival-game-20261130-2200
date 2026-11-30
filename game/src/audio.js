// Emberfall Vale: sounds. Every sound is synthesized with WebAudio, so
// the game ships no audio files and plays fully offline.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** Unlock audio on the first click or key, the way browsers require. */
export function unlockAudio() {
  ensure();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function blip(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, gain, low) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = low || 900;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(ac.destination);
  src.start(t);
}

export const sfx = {
  chop() { noise(0.09, 0.25, 700); blip(160, 0.08, 'triangle', 0.12, 90); },
  mine() { noise(0.07, 0.2, 1800); blip(320, 0.06, 'square', 0.05, 200); },
  pickup() { blip(620, 0.09, 'sine', 0.14, 920); },
  eat() { blip(300, 0.12, 'sine', 0.14, 180); blip(420, 0.1, 'sine', 0.1, 260); },
  craft() { blip(220, 0.16, 'triangle', 0.14, 440); blip(440, 0.2, 'triangle', 0.1, 660); },
  fire() { noise(0.5, 0.12, 500); blip(90, 0.4, 'sawtooth', 0.05, 60); },
  hit() { noise(0.1, 0.22, 500); blip(120, 0.12, 'sawtooth', 0.1, 70); },
  hurt() { blip(200, 0.25, 'sawtooth', 0.16, 70); },
  wolfDie() { blip(300, 0.4, 'sawtooth', 0.12, 50); },
  dawn() { blip(392, 0.3, 'sine', 0.1, 523); blip(523, 0.4, 'sine', 0.08, 659); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.35, 'triangle', 0.12), i * 140)); },
  lose() { [330, 262, 196].forEach((f, i) => setTimeout(() => blip(f, 0.4, 'triangle', 0.1), i * 180)); },
};
