let ctx: AudioContext | undefined;
export const audio = { on: true };
const TONES = { pop: [680, 930, .055], click: [500, 600, .08], throw: [300, 800, .2], hit: [180, 50, .25], win: [400, 1200, .6] };
// Synthesised sounds; the context starts after the first tap, as browsers require.
export function sfx(name: keyof typeof TONES) {
  if (!audio.on) return;
  ctx ??= new AudioContext(); void ctx.resume();
  const [from, to, len] = TONES[name], o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = 'triangle';
  o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(name === 'pop' ? .045 : .15, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
}
