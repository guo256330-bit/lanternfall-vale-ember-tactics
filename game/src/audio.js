// Tiny procedural sounds via WebAudio — no audio files, no network. Guarded so a muted or
// headless browser never breaks the game.
export function createAudio() {
  let ctx = null; let muted = false;
  function ensure() {
    if (ctx || muted) return ctx;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    return ctx;
  }
  function tone(freq, dur, type = 'sine', vol = 0.08, when = 0) {
    if (muted) return;
    const ac = ensure(); if (!ac) return;
    try {
      const o = ac.createOscillator(); const g = ac.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, ac.currentTime + when);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + dur);
      o.connect(g); g.connect(ac.destination);
      o.start(ac.currentTime + when); o.stop(ac.currentTime + when + dur);
    } catch { /* sound is cosmetic */ }
  }
  return {
    get muted() { return muted; },
    toggle() { muted = !muted; return muted; },
    select() { tone(660, 0.07, 'sine', 0.06); },
    move() { tone(440, 0.08, 'triangle', 0.06); tone(560, 0.08, 'triangle', 0.05, 0.06); },
    attack() { tone(180, 0.12, 'sawtooth', 0.07); tone(120, 0.15, 'square', 0.05, 0.05); },
    heal() { tone(520, 0.1, 'sine', 0.06); tone(780, 0.14, 'sine', 0.06, 0.08); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'sine', 0.07, i * 0.12)); },
    lose() { [400, 320, 240].forEach((f, i) => tone(f, 0.2, 'triangle', 0.06, i * 0.14)); },
  };
}
