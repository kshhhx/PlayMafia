let audioCtx: AudioContext | null = null;
let muted = false;
let hasInteracted = false;

export function setMuted(value: boolean) {
  muted = value;
}

export function getMuted(): boolean {
  return muted;
}

export function markInteracted() {
  hasInteracted = true;
}

function getCtx(): AudioContext | null {
  if (!hasInteracted) return null;
  if (!audioCtx || audioCtx.state === "closed") {
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

function addDelayReverb(ctx: AudioContext, node: AudioNode, output: AudioNode) {
  const delay = ctx.createDelay(0.6);
  delay.delayTime.value = 0.35;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.25;
  const wetGain = ctx.createGain();
  wetGain.gain.value = 0.3;

  node.connect(delay);
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(wetGain);
  wetGain.connect(output);
}

export function playNightStart() {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0, now);
  master.gain.linearRampToValueAtTime(0.0, now);
  master.gain.linearRampToValueAtTime(0.38, now + 1.8);
  master.gain.linearRampToValueAtTime(0.0, now + 7);
  master.connect(ctx.destination);

  const notes = [65.41, 82.41, 97.99];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0, now + i * 0.6);
    gain.gain.linearRampToValueAtTime(1.0 / notes.length, now + i * 0.6 + 1.2);
    gain.gain.linearRampToValueAtTime(0, now + 6.5);
    osc.connect(gain);
    gain.connect(master);
    addDelayReverb(ctx, gain, master);
    osc.start(now + i * 0.6);
    osc.stop(now + 7.5);
  });

  const sub = ctx.createOscillator();
  const subGain = ctx.createGain();
  sub.type = "sine";
  sub.frequency.setValueAtTime(32.7, now);
  subGain.gain.setValueAtTime(0, now);
  subGain.gain.linearRampToValueAtTime(0.5, now + 0.8);
  subGain.gain.linearRampToValueAtTime(0, now + 7);
  sub.connect(subGain);
  subGain.connect(master);
  sub.start(now);
  sub.stop(now + 7.5);
}

export function playDayStart() {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0, now);
  master.gain.linearRampToValueAtTime(0.32, now + 0.5);
  master.gain.linearRampToValueAtTime(0.0, now + 5.5);
  master.connect(ctx.destination);

  const notes = [174.61, 220.0, 261.63, 293.66];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now + i * 0.18);
    gain.gain.setValueAtTime(0, now + i * 0.18);
    gain.gain.linearRampToValueAtTime(0.9 / notes.length, now + i * 0.18 + 0.3);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 5.0);
    osc.connect(gain);
    gain.connect(master);
    addDelayReverb(ctx, gain, master);
    osc.start(now + i * 0.18);
    osc.stop(now + 5.5);
  });
}

export function playElimination() {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.connect(ctx.destination);

  const stingFreqs = [220.0, 185.0, 155.56];
  stingFreqs.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, now + i * 0.12);
    osc.frequency.linearRampToValueAtTime(freq * 0.85, now + i * 0.12 + 0.4);
    gain.gain.setValueAtTime(0.45, now + i * 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.55);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1800, now + i * 0.12);
    filter.frequency.exponentialRampToValueAtTime(400, now + i * 0.12 + 0.5);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    osc.start(now + i * 0.12);
    osc.stop(now + i * 0.12 + 0.7);
  });

  const impact = ctx.createOscillator();
  const impactGain = ctx.createGain();
  impact.type = "sine";
  impact.frequency.setValueAtTime(55, now);
  impact.frequency.exponentialRampToValueAtTime(30, now + 0.3);
  impactGain.gain.setValueAtTime(0.7, now);
  impactGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
  impact.connect(impactGain);
  impactGain.connect(master);
  impact.start(now);
  impact.stop(now + 0.5);
}

export function playGameEnd(winner: "mafia" | "civilian") {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.4, now);
  master.gain.linearRampToValueAtTime(0, now + 8);
  master.connect(ctx.destination);

  if (winner === "civilian") {
    const jazzNotes = [261.63, 311.13, 369.99, 415.3, 493.88, 415.3, 369.99];
    const times = [0, 0.3, 0.6, 0.9, 1.3, 1.8, 2.4];
    jazzNotes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + times[i]);
      gain.gain.setValueAtTime(0, now + times[i]);
      gain.gain.linearRampToValueAtTime(0.5, now + times[i] + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + times[i] + 1.0);
      osc.connect(gain);
      gain.connect(master);
      addDelayReverb(ctx, gain, master);
      osc.start(now + times[i]);
      osc.stop(now + times[i] + 1.5);
    });

    const bass = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bass.type = "sine";
    bass.frequency.setValueAtTime(130.81, now);
    bassGain.gain.setValueAtTime(0.6, now);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 4);
    bass.connect(bassGain);
    bassGain.connect(master);
    bass.start(now);
    bass.stop(now + 4.5);
  } else {
    const menaceFreqs = [73.42, 69.3, 65.41, 61.74, 55.0];
    menaceFreqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      const t = now + i * 0.22;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.55, t + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(600, t);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      addDelayReverb(ctx, gain, master);
      osc.start(t);
      osc.stop(t + 1.2);
    });

    const stab = ctx.createOscillator();
    const stabGain = ctx.createGain();
    stab.type = "square";
    stab.frequency.setValueAtTime(27.5, now + 1.4);
    stabGain.gain.setValueAtTime(0, now + 1.4);
    stabGain.gain.linearRampToValueAtTime(0.8, now + 1.45);
    stabGain.gain.exponentialRampToValueAtTime(0.001, now + 3.5);
    stab.connect(stabGain);
    stabGain.connect(master);
    stab.start(now + 1.4);
    stab.stop(now + 4);
  }
}
