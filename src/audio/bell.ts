/**
 * A soft séance bell, synthesised with WebAudio so no audio files (or
 * copyrighted sounds) are needed. Inharmonic partials with a slow decay
 * give it a small-handbell character.
 */

let ctx: AudioContext | null = null;

/** Call from a user gesture so the bell may play later (autoplay rules). */
export function prime(): void {
  if (typeof AudioContext === 'undefined') return;
  ctx ??= new AudioContext();
  void ctx.resume();
}

export function ring(): void {
  if (!ctx) return;
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.value = 0.18;
  master.connect(ctx.destination);

  // Partials of a small bell, relative to the fundamental.
  const fundamental = 659; // E5
  const partials: Array<[ratio: number, gain: number, decay: number]> = [
    [1, 1, 2.4],
    [2.76, 0.45, 1.4],
    [5.4, 0.25, 0.8],
    [8.93, 0.12, 0.5],
  ];

  for (const [ratio, gain, decay] of partials) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = fundamental * ratio;
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + decay);
    osc.connect(g).connect(master);
    osc.start(now);
    osc.stop(now + decay + 0.05);
  }
}
