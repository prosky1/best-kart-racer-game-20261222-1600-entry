"use strict";
/* screens.js — the harbour office: title and season menu with all twenty
   quays, sixteen karts and four modes on show; the dossier (manifest
   ledger, season table, item catalogue, medals); and the results sheet
   where position and manifest settle the championship points. */
window.HL = window.HL || {};

HL.MODES = [
  { id: "grandprix", name: "Grand Prix", karts: 8, manifestWeight: 1,
    blurb: "8 karts · season points" },
  { id: "timetrial", name: "Time Trial", karts: 1, manifestWeight: 1,
    blurb: "solo vs the harbour clock" },
  { id: "manifest", name: "Manifest Run", karts: 8, manifestWeight: 3,
    blurb: "manifest counts triple" },
  { id: "knockout", name: "Knockout", karts: 8, manifestWeight: 1,
    blurb: "last each lap is struck off" }
];

HL.drawHarbourBackdrop = function (ctx, now) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, "#f6c177"); grad.addColorStop(0.45, "#7fb2c9");
  grad.addColorStop(1, "#1d4e63");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = "#fff3d6";
  ctx.beginPath(); ctx.arc(1120, 110, 52, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(255,243,214,0.35)";
  ctx.beginPath(); ctx.arc(1120, 110, 84, 0, 7); ctx.fill();
  /* Cranes and container stacks on the skyline. */
  ctx.fillStyle = "#264653";
  ctx.fillRect(0, 560, 1280, 160);
  const stacks = [[60, "#b54434"], [150, "#2a6f97"], [980, "#4c956c"], [1080, "#e0a458"]];
  for (const [x, c] of stacks) {
    ctx.fillStyle = c; ctx.fillRect(x, 492, 120, 40);
    ctx.fillStyle = "#264653"; ctx.fillRect(x + 8, 452, 104, 40);
    ctx.fillStyle = c; ctx.globalAlpha = 0.75; ctx.fillRect(x + 8, 452, 104, 40);
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = "#1b2f3a"; ctx.lineWidth = 9;
  for (const x of [330, 880]) {
    ctx.beginPath(); ctx.moveTo(x, 560); ctx.lineTo(x, 360); ctx.lineTo(x + 190, 360); ctx.stroke();
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 160, 360); ctx.lineTo(x + 160, 430); ctx.stroke();
    ctx.lineWidth = 9;
  }
  ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 3; ctx.lineCap = "round";
  const drift = (now * 16) % 90;
  for (let y = 592; y < 716; y += 30) {
    for (let x = -60; x < 1340; x += 90) {
      const wx = x + drift + ((y / 30) % 2) * 40;
      ctx.beginPath(); ctx.moveTo(wx, y);
      ctx.quadraticCurveTo(wx + 16, y - 6, wx + 34, y); ctx.stroke();
    }
  }
};

HL.menuButton = function (ctx, game, rect, label, sub, action, active, colour) {
  game.uiButtons.push({ rect: rect, action: action });
  const hover = HL.pointInRect(game.input.mouse.x, game.input.mouse.y, rect);
  ctx.fillStyle = active ? (colour || HL.RED) : (hover ? "#1d4266" : "rgba(10,28,48,0.92)");
  HL.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10); ctx.fill();
  ctx.strokeStyle = active ? "#ffd166" : "rgba(201,162,39,0.65)";
  ctx.lineWidth = active ? 3 : 1.6; ctx.stroke();
  HL.text(ctx, label, rect.x + rect.w / 2, rect.y + (sub ? rect.h / 2 - 11 : rect.h / 2),
    sub ? 19 : 17, "#ffffff", "center", "900", "Arial, sans-serif");
  if (sub) HL.text(ctx, sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 16,
    13.5, "#cfe0ee", "center", "600", "Arial, sans-serif");
};

HL.drawMenu = function (ctx, game, now) {
  HL.drawHarbourBackdrop(ctx, now);
  game.uiButtons = [];
  HL.panel(ctx, 90, 26, 1100, 128, "rgba(10,28,48,0.94)");
  HL.text(ctx, "HARBOUR LEDGER GRAND PRIX", 640, 66, 52, "#ffd166", "center", "900", "Georgia, serif");
  HL.text(ctx, "Load heavy and bank the manifest, or throw the cargo clear and fly — the ledger pays either way, differently.",
    640, 108, 19, HL.PAPER, "center", "600", "Georgia, serif");
  HL.text(ctx, "20 quays × 2 directions = 40 layouts · 16 karts · 16 rival drivers · 10 items · 140 named corners · 120 medals",
    640, 134, 16, "#9db8d2", "center", "800", "Arial, sans-serif");

  /* Track grid: all twenty quays, click to choose. */
  HL.panel(ctx, 36, 170, 640, 330);
  HL.text(ctx, "CHOOSE YOUR QUAY  (R = reverse layout)", 56, 194, 17, "#9db8d2", "left", "800", "Arial, sans-serif");
  for (let i = 0; i < 20; i++) {
    const col = i % 4, row = Math.floor(i / 4);
    const rect = { x: 52 + col * 154, y: 212 + row * 56, w: 146, h: 50 };
    const def = HL.TRACK_DEFS[i];
    game.uiButtons.push({ rect: rect, action: "track:" + i });
    const active = game.selTrack === i;
    ctx.fillStyle = active ? HL.RED : "rgba(255,255,255,0.07)";
    HL.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8); ctx.fill();
    ctx.strokeStyle = active ? "#ffd166" : "rgba(201,162,39,0.4)";
    ctx.lineWidth = active ? 2.6 : 1.2; ctx.stroke();
    HL.text(ctx, def[0], rect.x + rect.w / 2, rect.y + 17, 14.5, "#ffffff",
      "center", "800", "Arial, sans-serif");
    HL.text(ctx, def[1], rect.x + rect.w / 2,
      rect.y + 36, 11.5, "#cfe0ee", "center", "600", "Arial, sans-serif");
  }

  /* Kart choice: sixteen named karts with honest stat bars. */
  HL.panel(ctx, 696, 170, 548, 330);
  const kart = HL.kartByIndex(game.selKart);
  HL.text(ctx, "YOUR KART  (◀ ▶ to change)", 716, 194, 17, "#9db8d2", "left", "800", "Arial, sans-serif");
  ctx.fillStyle = kart.colour; HL.roundRect(ctx, 716, 214, 150, 74, 14); ctx.fill();
  ctx.fillStyle = kart.accent;
  ctx.beginPath(); ctx.moveTo(866, 251); ctx.lineTo(806, 222); ctx.lineTo(806, 280);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#16181d";
  for (const [wx, wy] of [[736, 208], [736, 286], [836, 208], [836, 286]]) {
    HL.roundRect(ctx, wx, wy, 26, 14, 5); ctx.fill();
  }
  HL.text(ctx, kart.name, 890, 232, 30, "#ffd166", "left", "900", "Georgia, serif");
  HL.text(ctx, kart.blurb, 890, 262, 15, HL.PAPER, "left", "600", "Georgia, serif");
  const bars = [["SPEED", kart.topSpeed], ["ACCEL", kart.accel],
    ["GRIP", kart.grip], ["CARGO " + kart.cargo + "t", 0.7 + kart.cargo * 0.09]];
  bars.forEach(([label, v], i) => {
    const y = 312 + i * 34;
    HL.text(ctx, label, 716, y, 14, "#9db8d2", "left", "800", "Arial, sans-serif");
    ctx.fillStyle = "rgba(255,255,255,0.15)"; HL.roundRect(ctx, 820, y - 8, 300, 16, 8); ctx.fill();
    ctx.fillStyle = "#ffd166"; HL.roundRect(ctx, 820, y - 8, 300 * Math.min(1, v / 1.25), 16, 8); ctx.fill();
  });
  HL.text(ctx, "Cargo capacity decides what a PUSH is worth. Heavy karts bank more, fly less.",
    970, 462, 14.5, "#cfe0ee", "center", "600", "Georgia, serif");

  /* Modes + start + dossier. */
  HL.MODES.forEach((mode, i) => {
    HL.menuButton(ctx, game, { x: 36 + i * 226, y: 516, w: 214, h: 66 },
      mode.name.toUpperCase(), mode.blurb, "mode:" + i,
      game.selMode === i, HL.TEAL);
  });
  HL.menuButton(ctx, game, { x: 950, y: 516, w: 294, h: 66 },
    "DOSSIER & LEDGER", "season table · items · medals", "dossier", false, "#5b4a8a");
  const track = HL.trackByIndex(game.selTrack);
  HL.menuButton(ctx, game, { x: 330, y: 600, w: 620, h: 76 },
    "▶  START — " + track.name.toUpperCase() + (game.reversed ? " (REVERSE)" : ""),
    "WASD drive · SHIFT drift · SPACE item · 1 PUSH / 2 DIVERT at the gate · mouse works too",
    "start", true, HL.RED);
  HL.text(ctx, "Season: " + game.ledger.medals.length + " / 120 medals banked",
    640, 700, 15, "rgba(255,255,255,0.9)", "center", "700", "Arial, sans-serif");
};

HL.drawDossier = function (ctx, game, now) {
  HL.drawHarbourBackdrop(ctx, now);
  game.uiButtons = [];
  HL.panel(ctx, 40, 24, 1200, 88, "rgba(10,28,48,0.95)");
  HL.text(ctx, "THE HARBOUR DOSSIER", 640, 56, 40, "#ffd166", "center", "900", "Georgia, serif");
  HL.text(ctx, "Manifest ledger · season standings · item catalogue · 120 medals · every decision on record",
    640, 92, 16, "#9db8d2", "center", "700", "Arial, sans-serif");

  HL.panel(ctx, 40, 128, 560, 430);
  HL.text(ctx, "SEASON STANDINGS", 62, 154, 18, "#9db8d2", "left", "800", "Arial, sans-serif");
  const table = HL.seasonTable(game.ledger);
  if (!table.length) {
    HL.text(ctx, "No races stamped yet — the ledger awaits its first manifest.",
      62, 196, 16, HL.PAPER, "left", "600", "Georgia, serif");
  }
  table.slice(0, 10).forEach((row, i) => {
    const y = 190 + i * 34;
    HL.text(ctx, (i + 1) + ". " + row.name, 62, y, 18,
      i === 0 ? "#ffd166" : HL.PAPER, "left", i === 0 ? "900" : "600", "Arial, sans-serif");
    HL.text(ctx, row.points + " pts", 400, y, 17, "#ffd166", "right", "800", "Arial, sans-serif");
    HL.text(ctx, "manifest " + row.manifest, 578, y, 15, "#9db8d2", "right", "600", "Arial, sans-serif");
  });
  HL.text(ctx, "MEDALS  " + game.ledger.medals.length + " / 120", 62, 528, 18,
    "#ffd166", "left", "900", "Arial, sans-serif");
  const lastMedal = game.ledger.medals[game.ledger.medals.length - 1];
  if (lastMedal) {
    HL.text(ctx, "★ latest: " + lastMedal, 240, 528, 14, HL.PAPER, "left", "600", "Arial, sans-serif");
  }

  HL.panel(ctx, 620, 128, 620, 430);
  HL.text(ctx, "ITEM CATALOGUE — ten harbour pickups", 642, 154, 18, "#9db8d2", "left", "800", "Arial, sans-serif");
  HL.ITEM_DEFS.forEach((d, i) => {
    const y = 188 + i * 36;
    ctx.fillStyle = d[3]; HL.roundRect(ctx, 642, y - 13, 34, 26, 6); ctx.fill();
    HL.text(ctx, d[2], 659, y + 1, 17, "#ffffff", "center", "900", "Arial, sans-serif");
    HL.text(ctx, d[1], 688, y, 17, "#ffd166", "left", "800", "Arial, sans-serif");
    const sent = d[5].length > 52 ? d[5].slice(0, 51) + "…" : d[5];
    HL.text(ctx, sent, 862, y, 13.5, HL.PAPER, "left", "600", "Arial, sans-serif");
  });

  HL.panel(ctx, 40, 574, 820, 122);
  HL.text(ctx, "LATEST LEDGER LINES", 62, 598, 16, "#9db8d2", "left", "800", "Arial, sans-serif");
  game.ledger.lines.slice(-3).forEach((line, i) => {
    HL.text(ctx, line.stamp + "  " + line.text, 62, 628 + i * 26, 15.5,
      HL.PAPER, "left", "600", "Arial, sans-serif");
  });
  HL.menuButton(ctx, game, { x: 884, y: 574, w: 356, h: 122 },
    "◀ BACK TO THE QUAY", "Esc or click", "menu", true, HL.RED);
};

HL.drawResults = function (ctx, game, now) {
  const race = game.race;
  HL.drawRaceWorld(ctx, race, now);
  ctx.fillStyle = "rgba(7,17,32,0.62)"; ctx.fillRect(0, 0, 1280, 720);
  game.uiButtons = [];
  HL.panel(ctx, 150, 44, 980, 560, "rgba(10,28,48,0.97)");
  const p = race.karts[0];
  HL.text(ctx, p.position === 1 ? "🏆 FIRST ACROSS THE LINE" : "FINISHED " + p.position + " OF " + race.karts.length,
    640, 88, 40, "#ffd166", "center", "900", "Georgia, serif");
  HL.text(ctx, race.track.name + " · " + race.mode.name + " · manifest " + p.manifest
    + " · " + p.pushes + " PUSH / " + p.diverts + " DIVERT · best lap " + HL.formatClock(p.bestLap),
    640, 126, 18, HL.PAPER, "center", "700", "Arial, sans-serif");
  HL.text(ctx, "POS", 200, 162, 15, "#9db8d2", "left", "800", "Arial, sans-serif");
  HL.text(ctx, "DRIVER", 280, 162, 15, "#9db8d2", "left", "800", "Arial, sans-serif");
  HL.text(ctx, "TIME", 560, 162, 15, "#9db8d2", "right", "800", "Arial, sans-serif");
  HL.text(ctx, "MANIFEST", 700, 162, 15, "#9db8d2", "right", "800", "Arial, sans-serif");
  HL.text(ctx, "PUSH/DIVERT", 850, 162, 15, "#9db8d2", "right", "800", "Arial, sans-serif");
  HL.text(ctx, "POINTS", 1050, 162, 15, "#9db8d2", "right", "800", "Arial, sans-serif");
  const order = race.karts.slice().sort((a, b) => a.position - b.position);
  order.forEach((k, i) => {
    const y = 196 + i * 38;
    if (k.isPlayer) {
      ctx.fillStyle = "rgba(201,162,39,0.22)";
      HL.roundRect(ctx, 182, y - 17, 916, 34, 8); ctx.fill();
    }
    ctx.fillStyle = k.colour; HL.roundRect(ctx, 200, y - 11, 26, 22, 6); ctx.fill();
    HL.text(ctx, String(i + 1), 244, y, 20, "#ffd166", "left", "900", "Arial, sans-serif");
    HL.text(ctx, k.name + (k.eliminated ? " (struck off)" : ""), 280, y, 19,
      k.isPlayer ? "#ffd166" : HL.PAPER, "left", k.isPlayer ? "900" : "600", "Arial, sans-serif");
    HL.text(ctx, k.finishTime != null ? HL.formatClock(k.finishTime) : "—",
      560, y, 18, HL.PAPER, "right", "700", "Arial, sans-serif");
    HL.text(ctx, String(k.manifest), 700, y, 19, "#ffd166", "right", "800", "Arial, sans-serif");
    HL.text(ctx, k.pushes + " / " + k.diverts, 850, y, 18, HL.PAPER, "right", "700", "Arial, sans-serif");
    HL.text(ctx, String(HL.championshipPoints(i + 1, k.manifest, race.mode.manifestWeight)),
      1050, y, 19, "#ffffff", "right", "900", "Arial, sans-serif");
  });
  if (race.medalsEarned && race.medalsEarned.length) {
    HL.text(ctx, "★ " + race.medalsEarned.join("   ★ "), 640, 566, 16,
      "#ffd166", "center", "800", "Arial, sans-serif");
  }
  HL.menuButton(ctx, game, { x: 240, y: 622, w: 380, h: 66 },
    "NEXT QUAY ▶", "season continues", "next", true, HL.RED);
  HL.menuButton(ctx, game, { x: 660, y: 622, w: 380, h: 66 },
    "HARBOUR OFFICE", "menu & dossier", "menu", false, HL.TEAL);
};

HL.drawPaused = function (ctx, game) {
  ctx.fillStyle = "rgba(7,17,32,0.66)"; ctx.fillRect(0, 0, 1280, 720);
  HL.panel(ctx, 390, 240, 500, 240);
  HL.text(ctx, "PAUSED AT THE GATE", 640, 300, 34, "#ffd166", "center", "900", "Georgia, serif");
  HL.text(ctx, "P or Esc to race on · Q to abandon to the harbour office",
    640, 352, 17, HL.PAPER, "center", "600", "Arial, sans-serif");
  HL.text(ctx, "WASD drive · SHIFT drift (release for boost) · SPACE item",
    640, 392, 16, "#9db8d2", "center", "600", "Arial, sans-serif");
  HL.text(ctx, "1 PUSH loads cargo for manifest · 2 DIVERT sheds it for boost",
    640, 424, 16, "#9db8d2", "center", "600", "Arial, sans-serif");
};
