"use strict";
/* audio.js — tiny WebAudio harbour sounds, synthesised, no files:
   gate stamp, item chime, boost hiss, spin thud, finish bell. Everything
   is optional and silent until the first user gesture unlocks audio. */
window.HL = window.HL || {};

HL.newAudio = function () {
  return { ctx: null, muted: false };
};

HL.audioUnlock = function (audio) {
  if (audio.ctx || typeof window.AudioContext === "undefined") return;
  try { audio.ctx = new window.AudioContext(); } catch (e) { audio.ctx = null; }
};

HL.tone = function (audio, freq, dur, type, gain, slideTo) {
  if (!audio.ctx || audio.muted) return;
  const t = audio.ctx.currentTime;
  const osc = audio.ctx.createOscillator();
  const amp = audio.ctx.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain || 0.08, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp); amp.connect(audio.ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
};

HL.soundStamp = a => { HL.tone(a, 180, 0.16, "square", 0.10, 70); HL.tone(a, 720, 0.10, "triangle", 0.06); };
HL.soundItem = a => { HL.tone(a, 880, 0.12, "triangle", 0.08); HL.tone(a, 1320, 0.16, "triangle", 0.07); };
HL.soundBoost = a => HL.tone(a, 220, 0.5, "sawtooth", 0.05, 880);
HL.soundSpin = a => HL.tone(a, 500, 0.45, "square", 0.07, 90);
HL.soundBell = a => { HL.tone(a, 1046, 0.6, "sine", 0.10); HL.tone(a, 1568, 0.8, "sine", 0.07); };
HL.soundCount = (a, last) => HL.tone(a, last ? 990 : 440, last ? 0.5 : 0.18, "square", 0.09);
