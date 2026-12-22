"use strict";
/* ai.js — rival drivers with personalities. Each rival follows a racing
   line offset by temperament, brakes for bends by caution, drifts when
   aggression says so, spends items, and answers the manifest gate by
   cargo greed — so the ledger fills with sixteen different strategies. */
window.HL = window.HL || {};

HL.newRivalBrain = function (rivalDef, rand) {
  return {
    def: rivalDef,
    lineOffset: (rand() - 0.5) * 0.9,        /* fraction of road half */
    skill: 0.90 + rand() * 0.13,             /* pace multiplier */
    wobblePhase: rand() * Math.PI * 2,
    itemTimer: 2 + rand() * 5
  };
};

/* Steering toward a lookahead point on the centreline. Lookahead grows
   with speed; caution shrinks the target speed for the bend ahead. */
HL.rivalControls = function (kart, brain, race, dt, now) {
  const pts = race.centerline.points, n = pts.length;
  const look = Math.floor(26 + kart.speed * 0.16);
  const targetIdx = (kart.sampleIndex + look) % n;
  const tp = pts[targetIdx];
  const wobble = Math.sin(now * 0.7 + brain.wobblePhase) * 0.12;
  const side = (brain.lineOffset + wobble) * race.centerline.roadHalf;
  const tx = tp.x + Math.cos(tp.angle + Math.PI / 2) * side;
  const ty = tp.y + Math.sin(tp.angle + Math.PI / 2) * side;
  let want = Math.atan2(ty - kart.y, tx - kart.x) - kart.angle;
  while (want > Math.PI) want -= Math.PI * 2;
  while (want < -Math.PI) want += Math.PI * 2;

  /* Bend ahead: angle change over the next stretch caps target speed. */
  const ahead = pts[(kart.sampleIndex + 70) % n].angle;
  let bend = Math.abs(ahead - pts[kart.sampleIndex].angle);
  if (bend > Math.PI) bend = Math.PI * 2 - bend;
  const limits = HL.kartLimits(kart, race, now);
  const bendCap = limits.top * (1 - Math.min(0.62, bend * (0.55 + brain.def.caution * 0.5)));
  /* Gentle rubber-banding keeps the field honest but beatable: rivals
     far ahead ease off a touch, rivals far behind press on. */
  const player = race.karts[0];
  const gap = (kart.totalProgress - player.totalProgress) / n;
  const band = 1 - Math.max(-0.06, Math.min(0.07, gap * 0.05));
  const targetSpeed = Math.min(limits.top, bendCap) * brain.skill * band;

  return {
    steer: Math.max(-1, Math.min(1, want * 2.4)),
    throttle: kart.forwardSpeed < targetSpeed ? 1 : 0,
    brake: kart.forwardSpeed > targetSpeed * 1.22,
    drift: Math.abs(want) > 0.55 && kart.speed > 260
      && brain.def.aggression > 0.55
  };
};

/* A rival's answer at the manifest gate: greed pushes, caution diverts,
   and a kart already heavy almost always throws cargo clear. */
HL.rivalGateChoice = function (kart, brain, rand) {
  if (kart.cargo >= kart.def.cargo) return "DIVERT";
  const p = brain.def.greed * 0.75 + (kart.position > 4 ? 0.15 : -0.05);
  return rand() < p ? "PUSH" : "DIVERT";
};

/* Rivals spend items on a timer when the moment suits the item. */
HL.rivalItemMoment = function (kart, brain, race, dt, rand) {
  if (!kart.item) return false;
  brain.itemTimer -= dt;
  if (brain.itemTimer > 0) return false;
  brain.itemTimer = 3 + rand() * 6;
  if (kart.item.id === "boost" || kart.item.id === "stamp"
      || kart.item.id === "shield") return true;
  return rand() < 0.45 + brain.def.aggression * 0.4;
};
