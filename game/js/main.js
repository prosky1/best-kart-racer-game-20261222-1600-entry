"use strict";
/* main.js — Harbour Ledger Grand Prix: the race itself. Menu, countdown,
   eight karts on a quay, item crates, manifest gates where PUSH loads
   cargo for points and DIVERT sheds it for speed, laps, knockout strikes,
   the finish line, and the ledger settling every account afterwards. */
window.HL = window.HL || {};

HL.newGame = function (canvas) {
  const game = {
    canvas: canvas, ctx: canvas.getContext("2d"),
    input: HL.newInput(canvas), audio: HL.newAudio(),
    ledger: HL.newLedger(),
    screen: "menu", selTrack: 0, selKart: 0, selMode: 0, reversed: false,
    race: null, uiButtons: [], paused: false, lastTime: 0, now: 0,
    rand: Math.random
  };
  HL.loadSeason(game);
  HL.ledgerWrite(game.ledger, "SEASON",
    "The harbour ledger opens: twenty quays, forty layouts, one manifest", "note");
  return game;
};

HL.loadSeason = function (game) {
  try {
    const raw = window.localStorage.getItem("harbour-ledger-season");
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.season) game.ledger.season = saved.season;
    if (saved.medals) game.ledger.medals = saved.medals;
  } catch (e) { /* private mode: the season simply starts fresh */ }
};

HL.saveSeason = function (game) {
  try {
    window.localStorage.setItem("harbour-ledger-season", JSON.stringify({
      season: game.ledger.season, medals: game.ledger.medals
    }));
  } catch (e) { /* storage unavailable: play on regardless */ }
};

/* Build a race: track, centreline, corners, crates, grid of karts. */
HL.startRace = function (game, trackIndex, kartIndex, modeIndex, reversed) {
  const track = HL.trackByIndex(trackIndex);
  const mode = HL.MODES[modeIndex];
  const centerline = HL.buildCenterline(track.def, reversed);
  const corners = HL.namedCorners(track.def, centerline);
  const rand = HL.seededRandom(track.def[4] * 31 + modeIndex * 7 + 1);
  const karts = [];
  const player = HL.newKartState(HL.kartByIndex(kartIndex), "You", true);
  karts.push(player);
  const brains = [null];
  for (let i = 1; i < mode.karts; i++) {
    const rivalIdx = (trackIndex * 3 + i * 2) % 16;
    const kart = HL.newKartState(
      HL.kartByIndex((kartIndex + i * 2 + 1) % 16),
      HL.rivalByIndex(rivalIdx).name, false);
    karts.push(kart);
    brains.push(HL.newRivalBrain(HL.rivalByIndex(rivalIdx), rand));
  }
  /* Grid: player starts mid-pack, the field must be earned. */
  const slots = karts.map((k, i) => i);
  const order = [3, 0, 5, 1, 6, 2, 7, 4].filter(s => s < karts.length);
  karts.forEach((kart, i) => HL.placeOnGrid(kart, centerline, order[i]));
  karts.forEach(k => { k.position = order[karts.indexOf(k)] + 1; });

  const pts = centerline.points;
  const scA = pts[Math.floor(pts.length * 0.30)];
  const scB = pts[Math.floor(pts.length * 0.42)];
  const race = {
    track: track, trackIndex: trackIndex, mode: mode, reversed: reversed,
    centerline: centerline, corners: corners, karts: karts, brains: brains,
    crates: HL.placeItemCrates(centerline),
    slicks: [], kegs: [], particles: [],
    laps: track.laps, elapsed: 0, countdown: 3.6,
    gateChoice: null, message: null, uiButtons: [],
    ledger: game.ledger, audio: game.audio, showNames: true,
    dressing: null, cameraScale: 0.86, finishedAt: null,
    shortcut: { ax: scA.x, ay: scA.y, bx: scB.x, by: scB.y },
    rand: rand, knockoutLapDone: 0, medalsEarned: []
  };
  game.race = race;
  game.screen = "race";
  game.paused = false;
  HL.ledgerWrite(game.ledger, "GRID",
    track.name + " (" + mode.name + "): " + karts.length
    + " karts on the quay, " + race.laps + " laps, manifest gates armed", "note");
  return race;
};

HL.raceMessage = function (race, text, now, seconds) {
  race.message = { text: text, until: now + (seconds || 2.2) };
};

HL.spawnParticles = function (race, x, y, colour, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.3 + Math.random() * 0.7) * (speed || 120);
    race.particles.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.5 + Math.random() * 0.6, colour: colour, size: 3 + Math.random() * 5 });
  }
};

/* The manifest gate, priced in the open for whoever is choosing. */
HL.gateOffer = function (kart) {
  const room = Math.max(0, kart.def.cargo - kart.cargo);
  const tonnes = Math.min(2, room);
  return {
    pushTonnes: tonnes,
    pushPoints: tonnes > 0 ? 25 + tonnes * 35 : 10,
    divertPoints: 20
  };
};

HL.applyGateChoice = function (game, kart, choice, lap) {
  const race = game.race;
  const offer = HL.gateOffer(kart);
  if (choice === "PUSH") {
    kart.cargo = Math.min(kart.def.cargo, kart.cargo + offer.pushTonnes);
    kart.manifest += offer.pushPoints;
    kart.pushes += 1;
    kart.cargoPeak = Math.max(kart.cargoPeak, kart.cargo);
    HL.ledgerDecision(race.ledger, kart.name, lap, "PUSH",
      offer.pushPoints, kart.cargo);
    if (kart.isPlayer) {
      HL.soundStamp(game.audio);
      HL.raceMessage(race, "PUSHED +" + offer.pushPoints + " MANIFEST · " + kart.cargo + "t ABOARD", game.now);
      HL.spawnParticles(race, kart.x, kart.y, "#ffd166", 22, 150);
    }
  } else {
    kart.cargo = 0;
    kart.manifest += offer.divertPoints;
    kart.diverts += 1;
    kart.boostUntil = Math.max(kart.boostUntil, game.now + 1.7);
    HL.ledgerDecision(race.ledger, kart.name, lap, "DIVERT",
      offer.divertPoints, 0);
    if (kart.isPlayer) {
      HL.soundBoost(game.audio);
      HL.raceMessage(race, "DIVERTED +20 · CARGO CLEAR · BOOST!", game.now);
      HL.spawnParticles(race, kart.x, kart.y, "#90e0ef", 22, 170);
    }
  }
};

HL.openGateForPlayer = function (game, lap) {
  const offer = HL.gateOffer(game.race.karts[0]);
  game.race.gateChoice = {
    lap: lap, expiresAt: game.now + 7,
    pushPoints: offer.pushPoints, pushTonnes: offer.pushTonnes,
    divertPoints: offer.divertPoints
  };
  HL.soundStamp(game.audio);
};

/* Spending an item: ten harbour tools, each with a visible consequence. */
HL.useItem = function (game, kart) {
  const race = game.race;
  if (!kart.item || kart.finished || kart.eliminated) return false;
  const item = kart.item;
  kart.item = null;
  const now = game.now;
  const order = race.karts.slice().sort((a, b) => a.position - b.position);
  const ahead = order[kart.position - 2] || null;
  switch (item.id) {
    case "boost":
      kart.boostUntil = Math.max(kart.boostUntil, now + 2.1);
      if (kart.isPlayer) HL.soundBoost(game.audio);
      break;
    case "oil":
      race.slicks.push({ x: kart.x - Math.cos(kart.angle) * 44,
        y: kart.y - Math.sin(kart.angle) * 44, angle: kart.angle,
        owner: kart.name, bornAt: now });
      break;
    case "shield":
      kart.shield = true;
      break;
    case "magnet":
      if (ahead && ahead.manifest > 0) {
        const stolen = Math.min(40, Math.floor(ahead.manifest));
        ahead.manifest -= stolen; kart.manifest += stolen;
        HL.ledgerWrite(race.ledger, "ITEM",
          kart.name + "'s cargo magnet stole " + stolen + " manifest from " + ahead.name, "hit");
      } else kart.manifest += 15;
      break;
    case "anchor":
      if (ahead) {
        ahead.slowUntil = Math.max(ahead.slowUntil, now + 2.2);
        HL.ledgerWrite(race.ledger, "ITEM",
          kart.name + " anchored " + ahead.name + " to half speed", "hit");
      }
      break;
    case "flare":
      for (const other of race.karts) {
        if (other === kart || other.eliminated) continue;
        if (Math.hypot(other.x - kart.x, other.y - kart.y) < 620) {
          other.slowUntil = Math.max(other.slowUntil, now + 1.1);
        }
      }
      HL.spawnParticles(race, kart.x, kart.y, "#ffd60a", 36, 260);
      break;
    case "stamp":
      kart.manifest += 60;
      if (kart.isPlayer) HL.soundStamp(game.audio);
      break;
    case "slip":
      kart.slipUntil = Math.max(kart.slipUntil, now + 4.5);
      break;
    case "bomb":
      race.kegs.push({ x: kart.x + Math.cos(kart.angle) * 60,
        y: kart.y + Math.sin(kart.angle) * 60, owner: kart.name,
        explodeAt: now + 0.9 });
      break;
    case "tide":
      for (const other of race.karts) {
        if (other !== kart && !other.eliminated) {
          other.slowUntil = Math.max(other.slowUntil, now + 2.6);
        }
      }
      HL.ledgerWrite(race.ledger, "TIDE",
        kart.name + " called the tide surge — every rival drags", "hit");
      break;
  }
  if (kart.isPlayer) {
    HL.raceMessage(race, item.name.toUpperCase() + "!", now, 1.4);
  }
  return true;
};

HL.updatePositions = function (race) {
  const sorted = race.karts.slice().sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    if (a.eliminated && !b.eliminated) return 1;
    if (b.eliminated && !a.eliminated) return -1;
    return b.totalProgress - a.totalProgress;
  });
  sorted.forEach((k, i) => { k.position = i + 1; });
  return sorted;
};

/* Lap and gate crossings, read off unwrapped centreline progress. */
HL.checkCrossings = function (game, kart, brain) {
  const race = game.race;
  const n = race.centerline.points.length;
  const lapFloat = kart.progress / n;
  const newLap = Math.floor(lapFloat) + 1;
  if (newLap > kart.lap && kart.progress > 0) {
    const lapTime = race.elapsed - kart.lapStart;
    if (kart.lap >= 1 && lapTime > 5) {
      if (kart.bestLap == null || lapTime < kart.bestLap) kart.bestLap = lapTime;
    }
    kart.lapStart = race.elapsed;
    kart.lap = newLap;
    if (kart.lap > race.laps && !kart.finished) {
      kart.finished = true;
      kart.finishTime = race.elapsed;
      HL.ledgerWrite(race.ledger, "FINISH",
        kart.name + " crossed the line in " + HL.formatClock(kart.finishTime)
        + " with " + Math.round(kart.manifest) + " manifest", "finish");
      if (kart.isPlayer) {
        HL.soundBell(game.audio);
        race.finishedAt = game.now;
        HL.raceMessage(race, "🏁 FINISH — " + HL.formatClock(kart.finishTime), game.now, 3);
      }
      return;
    }
    if (kart.isPlayer) {
      HL.raceMessage(race, kart.lap === race.laps ? "FINAL LAP!" : "LAP " + kart.lap,
        game.now, 1.8);
      HL.openGateForPlayer(game, kart.lap);
    } else if (brain) {
      HL.applyGateChoice(game, kart, HL.rivalGateChoice(kart, brain, game.rand), kart.lap);
    }
    if (race.mode.id === "knockout") HL.knockoutStrike(game, kart);
  }
  /* Halfway gate: a second decision every lap keeps the ledger busy. */
  const half = Math.floor((kart.progress - n / 2) / n) + 1;
  if (half > kart.lastHalfLap && kart.progress > n / 2 && !kart.finished) {
    kart.lastHalfLap = half;
    if (kart.isPlayer && !race.gateChoice) HL.openGateForPlayer(game, kart.lap);
    else if (brain && !kart.isPlayer) {
      HL.applyGateChoice(game, kart, HL.rivalGateChoice(kart, brain, game.rand), kart.lap);
    }
  }
};

HL.knockoutStrike = function (game, leader) {
  const race = game.race;
  if (leader.position !== 1 || race.knockoutLapDone >= leader.lap) return;
  race.knockoutLapDone = leader.lap;
  const alive = race.karts.filter(k => !k.eliminated && !k.finished);
  if (alive.length <= 2) return;
  const last = alive.slice().sort((a, b) => a.totalProgress - b.totalProgress)[0];
  last.eliminated = true;
  HL.ledgerWrite(race.ledger, "KNOCKOUT",
    last.name + " is struck from the ledger, last at the gate", "hit");
  if (last.isPlayer) {
    race.finishedAt = game.now;
    HL.raceMessage(race, "STRUCK FROM THE LEDGER", game.now, 3);
  }
};

HL.updateRace = function (game, dt) {
  const race = game.race;
  const now = game.now;
  if (race.countdown > 0) {
    const before = Math.ceil(race.countdown - 0.6);
    race.countdown -= dt;
    const after = Math.ceil(race.countdown - 0.6);
    if (after !== before && after >= 0) HL.soundCount(game.audio, after === 0);
    return;
  }
  race.elapsed += dt;
  const input = HL.pollDriving(game.input);
  const player = race.karts[0];

  /* Gate choice: keys, clicks, or the harbourmaster decides DIVERT. */
  if (race.gateChoice) {
    if (HL.takePress(game.input, ["Digit1", "Numpad1"])) {
      HL.applyGateChoice(game, player, "PUSH", race.gateChoice.lap);
      race.gateChoice = null;
    } else if (HL.takePress(game.input, ["Digit2", "Numpad2"])) {
      HL.applyGateChoice(game, player, "DIVERT", race.gateChoice.lap);
      race.gateChoice = null;
    } else if (now > race.gateChoice.expiresAt) {
      HL.applyGateChoice(game, player, "DIVERT", race.gateChoice.lap);
      race.gateChoice = null;
    }
  }
  if (HL.takePress(game.input, ["Space", "KeyE"])) HL.useItem(game, player);

  race.karts.forEach((kart, i) => {
    let controls;
    if (kart.isPlayer) {
      controls = game.autopilot
        ? HL.rivalControls(kart, game.autopilot, race, dt, now)
        : { steer: input.steer, throttle: input.throttle,
            brake: input.brake, drift: input.drift };
      if (game.autopilot && race.gateChoice) {
        HL.applyGateChoice(game, kart,
          HL.rivalGateChoice(kart, game.autopilot, game.rand), race.gateChoice.lap);
        race.gateChoice = null;
      }
      if (game.autopilot && kart.item && game.rand() < dt * 0.25) HL.useItem(game, kart);
    } else {
      controls = HL.rivalControls(kart, race.brains[i], race, dt, now);
      if (HL.rivalItemMoment(kart, race.brains[i], race, dt, game.rand)) {
        HL.useItem(game, kart);
      }
    }
    HL.stepKart(kart, controls, race, dt, now);
    HL.trackProgress(kart, race.centerline);
    kart.totalProgress = kart.progress;
    /* Hauling pays by the second: heavy and moving is the whole game. */
    if (!kart.finished && !kart.eliminated && kart.speed > 60) {
      kart.manifest += kart.cargo * dt * 1.6;
    }
    if ((now < kart.boostUntil || kart.drifting) && game.rand() < 0.6) {
      HL.spawnParticles(race, kart.x - Math.cos(kart.angle) * 34,
        kart.y - Math.sin(kart.angle) * 34,
        kart.drifting ? "#ffffff" : "#ff8500", 1, 40);
    }
  });
  for (let i = 0; i < race.karts.length; i++) {
    for (let j = i + 1; j < race.karts.length; j++) {
      HL.collideKarts(race.karts[i], race.karts[j]);
    }
  }
  HL.updatePositions(race);
  race.karts.forEach((kart, i) => HL.checkCrossings(game, kart, race.brains[i]));

  /* Item crates. */
  for (const crate of race.crates) {
    if (now < crate.readyAt) continue;
    for (const kart of race.karts) {
      if (kart.item || kart.finished || kart.eliminated) continue;
      if (Math.hypot(kart.x - crate.x, kart.y - crate.y) < 52) {
        const frac = race.karts.length > 1
          ? (kart.position - 1) / (race.karts.length - 1) : 0.5;
        kart.item = HL.drawItem(frac, game.rand);
        crate.readyAt = now + 7;
        HL.spawnParticles(race, crate.x, crate.y, "#ffd166", 14, 130);
        if (kart.isPlayer) {
          HL.soundItem(game.audio);
          HL.raceMessage(race, "★ " + kart.item.name.toUpperCase() + " — SPACE", now, 1.6);
        }
        break;
      }
    }
  }
  /* Oil slicks spin exactly once, then they are spent. */
  race.slicks = race.slicks.filter(slick => {
    if (now - slick.bornAt > 14) return false;
    for (const kart of race.karts) {
      if (kart.name === slick.owner && now - slick.bornAt < 1.2) continue;
      if (Math.hypot(kart.x - slick.x, kart.y - slick.y) < 40) {
        if (HL.hitKart(kart, now, race, slick.owner, "fish-oil slick")) return false;
        if (kart.shield === false && now >= kart.immuneUntil) return false;
      }
    }
    return true;
  });
  /* Powder kegs burst in a ring. */
  race.kegs = race.kegs.filter(keg => {
    if (now < keg.explodeAt) return true;
    HL.spawnParticles(race, keg.x, keg.y, "#ff8500", 42, 320);
    HL.spawnParticles(race, keg.x, keg.y, "#ffd60a", 24, 220);
    for (const kart of race.karts) {
      if (Math.hypot(kart.x - keg.x, kart.y - keg.y) < 150) {
        HL.hitKart(kart, now, race, keg.owner, "powder keg");
      }
    }
    return false;
  });
  race.particles = race.particles.filter(p => {
    p.life -= dt * 1.4; p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= 0.92; p.vy *= 0.92;
    return p.life > 0;
  });

  if (race.finishedAt && now - race.finishedAt > 2.6 && game.screen === "race") {
    HL.settleRace(game);
  }
};

/* Settle the accounts: points, medals, season table, results screen. */
HL.settleRace = function (game) {
  const race = game.race;
  HL.updatePositions(race);
  race.karts.forEach(kart => {
    const pts = HL.championshipPoints(kart.position,
      Math.round(kart.manifest), race.mode.manifestWeight);
    const row = HL.ledgerSeasonAdd(game.ledger, kart.name, pts, Math.round(kart.manifest));
    if (kart.position === 1) row.wins += 1;
  });
  const p = race.karts[0];
  race.medalsEarned = HL.awardMedals(game.ledger, race.trackIndex, {
    finished: p.finished, spins: p.spins, cargoPeak: p.cargoPeak,
    pushes: p.pushes, weatherGrip: race.track.weather.grip,
    position: p.position, manifest: Math.round(p.manifest)
  });
  HL.saveSeason(game);
  game.screen = "results";
};

HL.handleAction = function (game, action) {
  HL.audioUnlock(game.audio);
  if (action.startsWith("track:")) {
    game.selTrack = parseInt(action.slice(6), 10);
  } else if (action.startsWith("mode:")) {
    game.selMode = parseInt(action.slice(5), 10);
  } else if (action === "start") {
    HL.startRace(game, game.selTrack, game.selKart, game.selMode, game.reversed);
  } else if (action === "dossier") {
    game.screen = "dossier";
  } else if (action === "menu") {
    game.screen = "menu";
  } else if (action === "next") {
    game.selTrack = (game.selTrack + 1) % 20;
    HL.startRace(game, game.selTrack, game.selKart, game.selMode, game.reversed);
  } else if (action === "push" && game.race && game.race.gateChoice) {
    HL.applyGateChoice(game, game.race.karts[0], "PUSH", game.race.gateChoice.lap);
    game.race.gateChoice = null;
  } else if (action === "divert" && game.race && game.race.gateChoice) {
    HL.applyGateChoice(game, game.race.karts[0], "DIVERT", game.race.gateChoice.lap);
    game.race.gateChoice = null;
  }
};

HL.frame = function (game, timestamp) {
  const dt = Math.min(0.05, (timestamp - game.lastTime) / 1000 || 0.016);
  game.lastTime = timestamp;
  game.now += dt;
  const ctx = game.ctx, input = game.input;

  if (input.mouse.clicked) {
    HL.audioUnlock(game.audio);
    const buttons = (game.screen === "race" && game.race)
      ? game.race.uiButtons : game.uiButtons;
    for (const b of buttons || []) {
      if (HL.pointInRect(input.mouse.x, input.mouse.y, b.rect)) {
        HL.handleAction(game, b.action);
        break;
      }
    }
  }

  if (game.screen === "menu") {
    if (HL.takePress(input, ["ArrowLeft", "KeyA"])) game.selKart = (game.selKart + 15) % 16;
    if (HL.takePress(input, ["ArrowRight", "KeyD"])) game.selKart = (game.selKart + 1) % 16;
    if (HL.takePress(input, ["KeyR"])) game.reversed = !game.reversed;
    if (HL.takePress(input, ["Enter", "Space"])) HL.handleAction(game, "start");
    HL.drawMenu(ctx, game, game.now);
  } else if (game.screen === "dossier") {
    if (HL.takePress(input, ["Escape", "Enter"])) game.screen = "menu";
    HL.drawDossier(ctx, game, game.now);
  } else if (game.screen === "race") {
    if (HL.takePress(input, ["KeyP", "Escape"])) game.paused = !game.paused;
    if (game.paused && HL.takePress(input, ["KeyQ"])) {
      game.paused = false; game.screen = "menu";
    }
    if (!game.paused && !game.frozen) HL.updateRace(game, dt);
    HL.drawRaceWorld(ctx, game.race, game.now);
    HL.drawHud(ctx, game.race, game.now);
    if (game.paused) HL.drawPaused(ctx, game);
  } else if (game.screen === "results") {
    if (HL.takePress(input, ["Enter"])) HL.handleAction(game, "next");
    if (HL.takePress(input, ["Escape"])) game.screen = "menu";
    HL.drawResults(ctx, game, game.now);
  }
  HL.clearPresses(input);
  if (!game.frozen) {
    window.requestAnimationFrame(t => HL.frame(game, t));
  }
};

/* Deterministic staged scenes for the maker's screenshots: real game
   state, real rendering, arranged so each frame shows its system. */
HL.stageShot = function (game, shot) {
  const place = (kart, race, sampleIdx, side, speed) => {
    const pts = race.centerline.points;
    const p = pts[((sampleIdx % pts.length) + pts.length) % pts.length];
    kart.x = p.x + Math.cos(p.angle + Math.PI / 2) * side;
    kart.y = p.y + Math.sin(p.angle + Math.PI / 2) * side;
    kart.angle = p.angle;
    kart.vx = Math.cos(p.angle) * speed;
    kart.vy = Math.sin(p.angle) * speed;
    kart.speed = speed; kart.forwardSpeed = speed;
    kart.sampleIndex = ((sampleIdx % pts.length) + pts.length) % pts.length;
    kart.progress = kart.sampleIndex;
    kart.totalProgress = kart.progress;
  };
  if (shot === 1) {
    const race = HL.startRace(game, 0, 0, 0, false);
    race.countdown = 0; race.elapsed = 47.3;
    const p = race.karts[0];
    p.lap = 2; p.manifest = 342; p.cargo = 1; p.cargoPeak = 3;
    p.pushes = 2; p.diverts = 1; p.item = HL.itemById("bomb");
    place(p, race, 150, -30, 410);
    const manifests = [388, 301, 276, 240, 198, 165, 121];
    race.karts.slice(1).forEach((k, i) => {
      k.lap = 2; k.manifest = manifests[i]; k.cargo = i % 4;
      place(k, race, 150 + [38, -34, 82, -76, 128, -118, 172][i],
        [-52, 44, 20, -18, 56, -58, 8][i], 395 - i * 9);
    });
    race.karts[1].item = HL.itemById("boost");
    race.karts[1].boostUntil = game.now + 2;
    HL.updatePositions(race);
    HL.ledgerWrite(game.ledger, "LAP 2", "Mabel Quill loaded heavy at the gate (+95 manifest, 4t aboard)", "decision");
    HL.ledgerWrite(game.ledger, "ITEM", "Tomas Rook's powder keg caught Ines Vale — one clean spin", "hit");
    HL.ledgerWrite(game.ledger, "LAP 2", "You loaded heavy at the gate (+95 manifest, 3t aboard)", "decision");
    HL.ledgerWrite(game.ledger, "ITEM", "Your cargo magnet stole 40 manifest from Bram Holt", "hit");
    HL.openGateForPlayer(game, 2);
    game.now += 0.01;
  } else if (shot === 2) {
    const race = HL.startRace(game, 12, 4, 0, false);
    race.countdown = 0; race.elapsed = 0;
    race.cameraScale = 0.64;
    const p = race.karts[0];
    p.manifest = 0; p.cargo = 1; p.item = HL.itemById("boost");
    HL.ledgerWrite(game.ledger, "GRID", "Brass Noon Oval: eight karts on the grid", "note");
    HL.raceMessage(race, "ON THE GRID — 8 KARTS · 4 LAPS · FIRST ACROSS THE LINE WINS", game.now, 30);
  } else if (shot === 3) {
    const race = HL.startRace(game, 11, 7, 2, false);
    race.countdown = 0; race.elapsed = 83.6;
    const p = race.karts[0];
    p.lap = 3; p.manifest = 512; p.cargo = 3; p.cargoPeak = 5;
    p.pushes = 4; p.diverts = 1; p.item = HL.itemById("tide");
    p.boostUntil = game.now + 1.6; p.shield = true;
    place(p, race, 430, 10, 560);
    race.karts.slice(1).forEach((k, i) => {
      k.lap = 3; k.manifest = 470 - i * 44; k.cargo = (i + 1) % 5;
      place(k, race, 430 + [34, -30, 78, -72, 124, -118, 176][i],
        [40, -46, -14, 30, -56, 52, -6][i], 430 - i * 12);
    });
    race.karts[2].spinUntil = game.now + 0.7;
    race.karts[2].angle += 1.9;
    race.slicks.push({ x: race.karts[3].x - 60, y: race.karts[3].y + 30,
      angle: race.karts[3].angle, owner: "You", bornAt: game.now });
    race.kegs.push({ x: p.x + Math.cos(p.angle) * 170,
      y: p.y + Math.sin(p.angle) * 170, owner: "Petra Gale",
      explodeAt: game.now + 30 });
    HL.spawnParticles(race, race.karts[2].x, race.karts[2].y, "#ff8500", 30, 240);
    HL.spawnParticles(race, p.x, p.y, "#ffd166", 18, 160);
    HL.updatePositions(race);
    HL.ledgerWrite(game.ledger, "LAP 3", "You loaded heavy at the gate (+95 manifest, 5t aboard)", "decision");
    HL.ledgerWrite(game.ledger, "ITEM", "Your fish-oil slick caught Petra Gale — one clean spin", "hit");
    HL.ledgerWrite(game.ledger, "TIDE", "Wren Halloway called the tide surge — every rival drags", "hit");
    HL.raceMessage(race, "FINAL LAP — MANIFEST 512 · HOLD THE LINE!", game.now, 30);
  } else if (shot === 4) {
    const names = ["You", "Mabel Quill", "Old Fenwick", "Agnes Tern",
      "Wren Halloway", "Ines Vale", "Captain Ysolde", "Tomas Rook"];
    names.forEach((name, i) => {
      const row = HL.ledgerSeasonAdd(game.ledger, name, 96 - i * 9, 1240 - i * 130);
      row.wins = Math.max(0, 3 - i);
    });
    game.ledger.medals = [
      HL.medalName(0, 0), HL.medalName(0, 2), HL.medalName(6, 4), HL.medalName(11, 3)];
    HL.ledgerWrite(game.ledger, "LAP 3", "You loaded heavy at the gate (+95 manifest, 5t aboard)", "decision");
    HL.ledgerWrite(game.ledger, "MEDAL", "Earned: " + HL.medalName(11, 3), "medal");
    HL.ledgerWrite(game.ledger, "FINISH", "You crossed the line in 1:24.6 with 512 manifest", "finish");
    game.screen = "dossier";
  }
};

/* Boot. ?shot=1..4 stages a screenshot scene; ?auto=1 lets the harbour
   autopilot drive (used by the maker's playtest, handy for demos). */
HL.boot = function () {
  const canvas = document.getElementById("game");
  const game = HL.newGame(canvas);
  const params = new URLSearchParams(window.location.search);
  if (params.get("auto") === "1") {
    game.autopilot = HL.newRivalBrain(
      { aggression: 0.7, caution: 0.45, greed: 0.75 }, Math.random);
    game.autopilot.skill = 1.0;
  }
  const shot = parseInt(params.get("shot") || "0", 10);
  if (shot >= 1 && shot <= 4) {
    game.frozen = params.get("freeze") === "1";
    HL.stageShot(game, shot);
  }
  window.HLGame = {
    game: game,
    startRace: (t, k, m, r) => HL.startRace(game, t || 0, k || 0, m || 0, !!r),
    summary: () => {
      const race = game.race;
      if (!race) return { screen: game.screen };
      const p = race.karts[0];
      return { screen: game.screen, track: race.track.name,
        lap: p.lap, laps: race.laps, position: p.position,
        manifest: Math.round(p.manifest), cargo: p.cargo,
        pushes: p.pushes, diverts: p.diverts, finished: p.finished,
        finishTime: p.finishTime, elapsed: race.elapsed,
        item: p.item ? p.item.id : null, speed: Math.round(p.speed),
        gateOpen: !!race.gateChoice,
        ledgerLines: game.ledger.lines.length };
    }
  };
  window.requestAnimationFrame(t => HL.frame(game, t));
  return game;
};

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", HL.boot);
  } else {
    HL.boot();
  }
}
