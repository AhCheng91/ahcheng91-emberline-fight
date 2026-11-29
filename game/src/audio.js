// All-original WebAudio synthesis. Construction is silent; only the first keyboard gesture unlocks it.
export function createAudio() {
  let context = null, master = null, noise = null, failed = false;
  function tone(frequency, duration, volume, type = 'sine', end = frequency, delay = 0) {
    if (!context || context.state !== 'running') return;
    const now = context.currentTime + delay, oscillator = context.createOscillator(), gain = context.createGain();
    oscillator.type = type; oscillator.frequency.setValueAtTime(frequency, now); oscillator.frequency.exponentialRampToValueAtTime(Math.max(10, end), now + duration);
    gain.gain.setValueAtTime(.0001, now); gain.gain.exponentialRampToValueAtTime(Math.max(.0002, volume), now + .006); gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
    oscillator.connect(gain); gain.connect(master); oscillator.start(now); oscillator.stop(now + duration + .01); oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
  function hiss(duration, volume, cutoff) {
    if (!context || !noise || context.state !== 'running') return;
    const source = context.createBufferSource(), gain = context.createGain(), filter = context.createBiquadFilter(), now = context.currentTime;
    source.buffer = noise; filter.type = 'lowpass'; filter.frequency.value = cutoff; gain.gain.setValueAtTime(volume, now); gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
    source.connect(filter); filter.connect(gain); gain.connect(master); source.start(now); source.stop(now + duration);
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
  }
  async function unlock() {
    if (failed) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext; if (!AudioContext) { failed = true; return; }
      if (!context) {
        context = new AudioContext(); master = context.createGain(); master.gain.value = .38; master.connect(context.destination);
        noise = context.createBuffer(1, context.sampleRate, context.sampleRate); const data = noise.getChannelData(0); let seed = 91827;
        for (let i = 0; i < data.length; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; data[i] = (seed >>> 0) / 2147483648 - 1; }
        for (const f of [42, 63]) { const o = context.createOscillator(), g = context.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.value = .018; o.connect(g); g.connect(master); o.start(); }
      }
      if (context.state === 'suspended') await context.resume();
    } catch { failed = true; }
  }
  function play(event) {
    if (!context || failed || context.state !== 'running') return;
    try {
      switch (typeof event === 'string' ? event : event.type) {
        case 'whoosh': tone(210, .1, .035, 'sawtooth', 70); hiss(.1, .08, 1600); break;
        case 'hit': tone(event.move?.key === 'heavy' ? 85 : 135, .19, .24, 'square', 32); hiss(.12, .2, 4200); tone(1200, .045, .06, 'sine', 500); break;
        case 'block': tone(620, .14, .13, 'triangle', 400); tone(1280, .08, .06, 'sine', 1100); hiss(.07, .1, 6300); break;
        case 'super': [112, 225, 450].forEach((f, i) => tone(f, .4, .12, 'sawtooth', f * 1.9, i * .06)); hiss(.5, .13, 2200); break;
        case 'shockwave': tone(63, .45, .18, 'sawtooth', 25); hiss(.45, .13, 950); break;
        case 'ko': tone(180, .7, .15, 'square', 35); tone(64, .85, .14, 'sine', 30); break;
        case 'menu': tone(330, .09, .12, 'triangle', 660); tone(660, .14, .07, 'sine', 880, .07); break;
        case 'fight': tone(110, .22, .12, 'square', 220); break;
      }
    } catch { /* Audio devices can disappear between gestures; combat must continue. */ }
  }
  return { unlock, play, available: () => Boolean(context && !failed) };
}
