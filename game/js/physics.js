"use strict";
/* physics.js — one kart, one step. Arcade harbour physics with intent:
   drift is a held slide that charges a boost, cargo weight genuinely
   slows and dulls the kart, a hit spins you exactly once and then grants
   brief immunity, and leaving the quay costs speed, never a reset. */
window.HL = window.HL || {};

HL.BASE_TOP_SPEED = 470;      /* px per second on a clear quay */
HL.BASE_ACCEL = 330;

HL.newKartState = function (kartDef, driverName, isPlayer) {
  return {
    def: kartDef, name: driverName, isPlayer: !!isPlayer,
    x: 0, y: 0, angle: 0, vx: 0, vy: 0, speed: 0,
    lap: 1, sampleIndex: 0, progress: 0, totalProgress: 0,
    position: 1, finished: false, finishTime: null, eliminated: false,
    cargo: 1, manifest: 0, pushes: 0, diverts: 0, cargoPeak: 1,
    item: null, boostUntil: 0, spinUntil: 0, immuneUntil: 0,
    slowUntil: 0, shield: false, slipUntil: 0, spins: 0,
    driftCharge: 0, drifting: false, offRoad: false,
    lastGateLap: 0, lastHalfLap: 0, bestLap: null, lapStart: 0,
    colour: kartDef.colour, accent: kartDef.accent
  };
};

/* Place a kart on the start grid: two columns behind the line, angled
   down the quay, exactly as the cover screenshot promises. */
HL.placeOnGrid = function (kart, centerline, slot) {
  const pts = centerline.points;
  const back = Math.floor(slot / 2) * 26 + 14;
  const idx = ((pts.length - back) % pts.length + pts.length) % pts.length;
  const p = pts[idx];
  const side = (slot % 2 === 0 ? -1 : 1) * centerline.roadHalf * 0.42;
  kart.x = p.x + Math.cos(p.angle + Math.PI / 2) * side;
  kart.y = p.y + Math.sin(p.angle + Math.PI / 2) * side;
  kart.angle = p.angle;
  kart.sampleIndex = idx;
  kart.progress = idx - pts.length;   /* negative until the line */
  kart.totalProgress = kart.progress;
  kart.lap = 1;
};

/* Nearest centreline sample near the last known one — a windowed search,
   so a shortcut across a hairpin cannot teleport your progress. */
HL.trackProgress = function (kart, centerline) {
  const pts = centerline.points, n = pts.length;
  let best = kart.sampleIndex, bestD = Infinity;
  for (let off = -40; off <= 90; off++) {
    const i = ((kart.sampleIndex + off) % n + n) % n;
    const dx = kart.x - pts[i].x, dy = kart.y - pts[i].y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  let delta = best - kart.sampleIndex;
  if (delta > n / 2) delta -= n;
  if (delta < -n / 2) delta += n;
  kart.progress += delta;
  kart.sampleIndex = best;
  kart.offRoad = Math.sqrt(bestD) > centerline.roadHalf;
  kart.roadDist = Math.sqrt(bestD);
  return kart;
};

/* Effective limits after cargo, weather, surface and effects. This is
   where a PUSH decision is felt in the hands, not just in the ledger. */
HL.kartLimits = function (kart, race, now) {
  const cargoPenalty = 1 - Math.min(0.30, kart.cargo * 0.045);
  let top = HL.BASE_TOP_SPEED * kart.def.topSpeed * cargoPenalty;
  let accel = HL.BASE_ACCEL * kart.def.accel * (1 - Math.min(0.35, kart.cargo * 0.05));
  if (now < kart.boostUntil) { top *= 1.55; accel *= 1.8; }
  if (now < kart.slipUntil) top *= 1.18;
  if (now < kart.slowUntil) { top *= 0.5; accel *= 0.55; }
  if (kart.offRoad) { top *= 0.55; accel *= 0.6; }
  const grip = kart.def.grip * race.track.weather.grip * race.track.surface.grip
    * (1 - Math.min(0.22, kart.cargo * 0.03));
  return { top: top, accel: accel, grip: grip };
};

HL.stepKart = function (kart, controls, race, dt, now) {
  if (kart.finished || kart.eliminated) {
    kart.vx *= 0.98; kart.vy *= 0.98;
    kart.x += kart.vx * dt; kart.y += kart.vy * dt;
    return kart;
  }
  const limits = HL.kartLimits(kart, race, now);
  const spinning = now < kart.spinUntil;
  const forwardX = Math.cos(kart.angle), forwardY = Math.sin(kart.angle);
  let fSpeed = kart.vx * forwardX + kart.vy * forwardY;
  let latX = kart.vx - forwardX * fSpeed, latY = kart.vy - forwardY * fSpeed;

  if (spinning) {
    kart.angle += dt * 11;               /* one full, readable spin */
    fSpeed *= Math.pow(0.25, dt);
  } else {
    const steerAuthority = Math.min(1, Math.abs(fSpeed) / 130);
    const wantDrift = controls.drift && Math.abs(controls.steer) > 0 && fSpeed > 190;
    kart.drifting = wantDrift;
    const turnRate = (wantDrift ? 3.1 : 2.15) * limits.grip;
    kart.angle += controls.steer * turnRate * steerAuthority * dt
      * (fSpeed < 0 ? -1 : 1);
    if (wantDrift) {
      kart.driftCharge = Math.min(1, kart.driftCharge + dt * 0.55);
      fSpeed *= Math.pow(0.72, dt);
    } else if (kart.driftCharge > 0.35) {
      /* Releasing a charged drift pays out as boost — drift with intent. */
      kart.boostUntil = Math.max(kart.boostUntil, now + 0.5 + kart.driftCharge * 0.9);
      kart.driftCharge = 0;
      if (kart.isPlayer) HL.soundBoost(race.audio);
    } else {
      kart.driftCharge = Math.max(0, kart.driftCharge - dt * 2);
    }
    if (controls.throttle > 0) fSpeed += limits.accel * dt;
    if (controls.brake) fSpeed -= (fSpeed > 30 ? 520 : 190) * dt;
  }

  /* Grip kills lateral slide; drifting keeps some of it alive. */
  const latKeep = Math.pow(kart.drifting ? 0.30 : 0.0015, dt * limits.grip);
  latX *= latKeep; latY *= latKeep;
  fSpeed = Math.max(-130, Math.min(limits.top, fSpeed));
  if (!controls.throttle && !spinning) fSpeed *= Math.pow(0.55, dt);

  const nfx = Math.cos(kart.angle), nfy = Math.sin(kart.angle);
  kart.vx = nfx * fSpeed + latX;
  kart.vy = nfy * fSpeed + latY;
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.speed = Math.hypot(kart.vx, kart.vy);
  kart.forwardSpeed = fSpeed;
  return kart;
};

/* A hit spins exactly once: shield eats it, immunity prevents chains. */
HL.hitKart = function (kart, now, race, attackerName, itemName) {
  if (now < kart.immuneUntil || kart.finished || kart.eliminated) return false;
  if (kart.shield) {
    kart.shield = false;
    kart.immuneUntil = now + 1.2;
    HL.ledgerWrite(race.ledger, "SEAL",
      kart.name + "'s customs seal ate the " + itemName, "note");
    return false;
  }
  kart.spinUntil = now + 0.85;
  kart.immuneUntil = now + 2.4;
  kart.spins += 1;
  if (attackerName) HL.ledgerHit(race.ledger, attackerName, kart.name, itemName);
  if (kart.isPlayer) HL.soundSpin(race.audio);
  return true;
};

/* Kart-to-kart contact: a soft shove apart, heavier cargo wins. */
HL.collideKarts = function (a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d2 = dx * dx + dy * dy;
  if (d2 > 46 * 46 || d2 === 0) return;
  const d = Math.sqrt(d2), push = (46 - d) / 2;
  const ux = dx / d, uy = dy / d;
  const aShare = (b.cargo + 1) / (a.cargo + b.cargo + 2);
  a.x -= ux * push * (1 - aShare + 0.5); a.y -= uy * push * (1 - aShare + 0.5);
  b.x += ux * push * (aShare + 0.5);     b.y += uy * push * (aShare + 0.5);
};
