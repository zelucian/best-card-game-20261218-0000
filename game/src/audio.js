'use strict';
/* EMBERLANTERN DUELS — procedural WebAudio: paper, wood, bells, sparks.
   No audio files; every sound is synthesized. M toggles mute. */

const Sound = (() => {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, gain, slideTo, delay) {
    if (muted) return;
    const ac = ensure(); if (!ac) return;
    const t0 = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(gain || 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }
  function noise(dur, gain, filterFreq, delay) {
    if (muted) return;
    const ac = ensure(); if (!ac) return;
    const t0 = ac.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource(); src.buffer = buffer;
    const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = filterFreq || 1200;
    const g = ac.createGain(); g.gain.value = gain || 0.08;
    src.connect(filter).connect(g).connect(ac.destination);
    src.start(t0);
  }

  return {
    get muted() { return muted; },
    toggle() { muted = !muted; if (!muted) this.select(); return muted; },
    select() { tone(660, 0.07, 'triangle', 0.06, 880); },
    play() { noise(0.16, 0.10, 900); tone(196, 0.14, 'triangle', 0.10, 147); tone(523, 0.10, 'sine', 0.05, null, 0.05); },
    clash() { noise(0.20, 0.16, 500); tone(110, 0.22, 'square', 0.05, 55); tone(1244, 0.12, 'triangle', 0.04, 932, 0.02); },
    face() { tone(392, 0.16, 'sawtooth', 0.07, 196); noise(0.14, 0.10, 700); },
    spark() { tone(1568, 0.10, 'square', 0.04, 2093); noise(0.08, 0.06, 3200); },
    heal() { tone(523, 0.18, 'sine', 0.07); tone(659, 0.18, 'sine', 0.07, null, 0.09); tone(784, 0.24, 'sine', 0.07, null, 0.18); },
    draw() { noise(0.10, 0.05, 2400); },
    error() { tone(160, 0.16, 'square', 0.05, 120); },
    bell() { tone(880, 0.5, 'sine', 0.09); tone(1318, 0.4, 'sine', 0.04); tone(1760, 0.3, 'sine', 0.02); },
    win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.09, null, i * 0.13)); this.bell(); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.08, null, i * 0.16)); },
    coin() { tone(1318, 0.08, 'square', 0.04); tone(1760, 0.16, 'square', 0.04, null, 0.07); },
  };
})();
if (typeof window !== 'undefined') window.Sound = Sound;
