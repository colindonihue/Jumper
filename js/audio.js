/*
 * Jumper — sound effects.
 * All SFX are synthesized with WebAudio so the game needs no audio assets,
 * in the spirit of the original which shipped as a handful of files.
 */
(function () {
  'use strict';

  var ctx = null;
  var muted = false;

  function ac() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // One quick oscillator sweep: type, start/end frequency, duration, volume.
  function blip(type, f0, f1, dur, vol, delay) {
    var a = ac();
    if (!a || muted) return;
    var t = a.currentTime + (delay || 0);
    var o = a.createOscillator();
    var g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(a.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  // Short burst of white noise, for thuds and explosions.
  function noise(dur, vol, low, delay) {
    var a = ac();
    if (!a || muted) return;
    var t = a.currentTime + (delay || 0);
    var len = Math.floor(a.sampleRate * dur);
    var buf = a.createBuffer(1, len, a.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = a.createBufferSource();
    src.buffer = buf;
    var g = a.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var fl = a.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.value = low || 1200;
    src.connect(fl);
    fl.connect(g);
    g.connect(a.destination);
    src.start(t);
  }

  window.SFX = {
    unlock: function () { ac(); },
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; },

    jump: function () { blip('square', 220, 520, 0.12, 0.12); },
    doubleJump: function () { blip('square', 330, 760, 0.13, 0.12); },
    land: function () { noise(0.06, 0.10, 700); },
    step: function () { noise(0.025, 0.03, 900); },
    die: function () {
      blip('sawtooth', 600, 60, 0.5, 0.18);
      noise(0.3, 0.12, 500, 0.05);
    },
    win: function () {
      blip('square', 392, 392, 0.10, 0.12);
      blip('square', 523, 523, 0.10, 0.12, 0.10);
      blip('square', 659, 659, 0.10, 0.12, 0.20);
      blip('square', 784, 784, 0.22, 0.14, 0.30);
    },
    turretFire: function () { blip('triangle', 900, 250, 0.10, 0.10); },
    blockLand: function () { noise(0.09, 0.16, 450); },
    zap: function () {
      blip('sawtooth', 1400, 200, 0.15, 0.10);
      noise(0.08, 0.08, 3000);
    },
    menuMove: function () { blip('square', 700, 700, 0.05, 0.06); },
    menuPick: function () { blip('square', 520, 1040, 0.10, 0.10); },
    worldFanfare: function () {
      blip('triangle', 262, 262, 0.12, 0.12);
      blip('triangle', 330, 330, 0.12, 0.12, 0.12);
      blip('triangle', 392, 392, 0.12, 0.12, 0.24);
      blip('triangle', 523, 523, 0.30, 0.14, 0.36);
    },
    gameComplete: function () {
      var seq = [523, 587, 659, 784, 880, 1047];
      for (var i = 0; i < seq.length; i++) blip('square', seq[i], seq[i], 0.14, 0.12, i * 0.13);
      blip('square', 1319, 1319, 0.5, 0.14, seq.length * 0.13);
    }
  };
})();
