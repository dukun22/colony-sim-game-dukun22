// Synthesised sound, Web Audio only — no audio files.
// Gamelan-ish pentatonic plucks for actions, a soft wave wash underneath.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let waveGain = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      // Gentle looping wave noise: filtered noise, slow LFO on the gain.
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 420;
      waveGain = ctx.createGain();
      waveGain.gain.value = 0.035;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.12;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.02;
      lfo.connect(lfoGain);
      lfoGain.connect(waveGain.gain);
      src.connect(filt);
      filt.connect(waveGain);
      waveGain.connect(ctx.destination);
      src.start();
      lfo.start();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function pluck(freq, when, dur, vol) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(when);
    o.stop(when + dur + 0.05);
  }

  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; // pentatonic-ish

  return {
    unlock() {
      ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume();
    },
    setMuted(m) {
      muted = m;
      if (waveGain) waveGain.gain.value = m ? 0 : 0.035;
    },
    isMuted() {
      return muted;
    },
    click() {
      const c = ensure();
      if (!c) return;
      pluck(660, c.currentTime, 0.18, 0.12);
    },
    build() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      pluck(523.25, t, 0.3, 0.16);
      pluck(659.25, t + 0.07, 0.3, 0.14);
      pluck(783.99, t + 0.14, 0.4, 0.14);
    },
    coin() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      pluck(987.77, t, 0.25, 0.14);
      pluck(1318.5, t + 0.08, 0.35, 0.12);
    },
    mission() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => pluck(f, t + i * 0.09, 0.4, 0.15));
    },
    bad() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      pluck(220, t, 0.5, 0.16);
      pluck(207.65, t + 0.12, 0.5, 0.14);
    },
    win() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) =>
        pluck(f, t + i * 0.11, 0.5, 0.15),
      );
    },
    note(step) {
      const c = ensure();
      if (!c) return;
      const f = 440 * Math.pow(2, SCALE[step % SCALE.length] / 12);
      pluck(f, c.currentTime, 0.5, 0.06);
    },
  };
}
