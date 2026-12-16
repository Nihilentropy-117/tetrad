// All sounds are synthesized locally. Cosmetic randomness never touches match RNG.
export function score() {
  const ctx = new AudioContext();
  const master = ctx.createDynamicsCompressor();
  master.connect(ctx.destination);
  const fx = ctx.createGain(),
    air = ctx.createGain();
  const echo = ctx.createDelay(),
    feedback = ctx.createGain();
  echo.delayTime.value = 0.36;
  feedback.gain.value = 0.28;
  echo.connect(feedback);
  feedback.connect(echo);
  feedback.connect(master);
  air.connect(master);
  air.connect(echo);
  fx.connect(master);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  function wind(bus: AudioNode, frequency: number) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = frequency;
    src.buffer = noise;
    src.loop = true;
    src.connect(filter).connect(bus);
    return { src, filter };
  }
  const breeze = ctx.createGain();
  breeze.gain.value = 0.19;
  breeze.connect(air);
  const bed = wind(breeze, 230);
  bed.src.start();
  function mod(param: AudioParam, rate: number, amount: number) {
    const wave = ctx.createOscillator(),
      depth = ctx.createGain();
    wave.frequency.value = rate;
    depth.gain.value = amount;
    wave.connect(depth).connect(param);
    wave.start();
  }
  mod(bed.filter.frequency, 0.056, 115);
  for (const [i, hz] of [73.42, 110, 146.83, 147.14, 220, 293.66].entries()) {
    const osc = ctx.createOscillator(),
      g = ctx.createGain();
    osc.frequency.value = hz;
    g.gain.value = 0.052;
    mod(g.gain, 0.031 + i * 0.012, 0.045);
    osc.connect(g).connect(air);
    osc.start();
  }
  function note(hz: number, delay = 0, length = 0.5, level = 0.1, end = hz, bus = fx) {
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator(),
      g = ctx.createGain();
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + length * 0.7);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + Math.min(length * 0.12, bus === air ? 0.45 : 0.012));
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(g).connect(bus);
    osc.start(t);
    osc.stop(t + length);
  }
  const melody = [293.66, 440, 523.25, 659.25, 587.33, 440, 349.23, 329.63, 220, 293.66, 440, 392];
  let beat = 0;
  const timer = setInterval(() => {
    if (ctx.state !== "running" || !air.gain.value) return;
    const hz = melody[beat++ % melody.length];
    note(hz, 0, 6, 0.066, hz, air);
    note(hz * 2, 0.08, 3, 0.014, hz * 2, air);
  }, 2950);
  function rush(delay: number, hz: number, len: number, volume: number) {
    const t = ctx.currentTime + delay,
      g = ctx.createGain();
    const { src, filter } = wind(g, hz);
    filter.frequency.exponentialRampToValueAtTime(hz * 0.32, t + len);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume, t + len * 0.24);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    g.connect(fx);
    src.start(t, Math.random() * 2);
    src.stop(t + len);
  }
  function cue(kind: string, signature = "") {
    const roots: Record<string, number> = {
      zerker: 110,
      knight: 146.83,
      warlock: 164.81,
      sorcerer: 220,
      thief: 196,
      scout: 261.63,
      priest: 349.23,
      paladin: 329.63,
    };
    switch (kind) {
      case "tap":
        note(880, 0, 0.09, 0.046, 580);
        rush(0, 3000, 0.05, 0.06);
        break;
      case "deal":
        for (let i = 0; i < 7; i++) rush(i * 0.055, 2300 + i * 90, 0.14, 0.16);
        break;
      case "draw":
        rush(0, 3200, 0.27, 0.25);
        note(220, 0.02, 0.22, 0.09, 520);
        break;
      case "play":
        rush(0, 1250, 0.55, 0.4);
        note(340, 0, 0.44, 0.16, 67);
        note(135, 0.41, 0.43, 0.45, 36);
        break;
      case "dice":
        for (let i = 0; i < 6; i++) {
          rush(0.11 + i * i * 0.018, 4000, 0.065, 0.29);
          note(490 + i * 54, 0.11 + i * i * 0.018, 0.06, 0.12);
        }
        break;
      case "hit":
        rush(0.47, 540, 0.63, 0.8);
        note(96, 0.47, 0.78, 0.52, 27);
        break;
      case "heal":
        [587, 880, 1175].forEach((h, i) => note(h, 0.35 + i * 0.1, 1.6, 0.12));
        break;
      case "magic":
        [1, 1.5, 2, 3].forEach((h, i) =>
          note(h * (roots[signature] ?? 293.66), i * 0.089, 1.3, 0.09),
        );
        break;
      case "win":
        [146.83, 220, 293.66, 369.99, 440, 587.33, 880].forEach((h, i) => {
          note(h, 0.55 + i * 0.145, 3, 0.21);
          note(h * 1.004, 0.58 + i * 0.145, 2, 0.08);
        });
        break;
    }
  }
  return {
    cue,
    update(volume: number, ambience: number) {
      fx.gain.setTargetAtTime(volume / 100, ctx.currentTime, 0.025);
      air.gain.setTargetAtTime(ambience / 100, ctx.currentTime, 0.06);
    },
    wake() {
      if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    },
    pause() {
      void ctx.suspend().catch(() => {});
    },
    destroy() {
      clearInterval(timer);
      void ctx.close();
    },
  };
}
