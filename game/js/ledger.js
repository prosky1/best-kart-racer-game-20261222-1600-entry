"use strict";
/* ledger.js — the race ledger: every PUSH and DIVERT decision, every
   item hit and every lap is written down as a narrated line, the way the
   harbourmaster would stamp it. The ledger is the game's memory: the
   HUD feed, the dossier page and the results table all read from it. */
window.HL = window.HL || {};

HL.newLedger = function () {
  return { lines: [], decisions: [], medals: [], season: {} };
};

HL.ledgerWrite = function (ledger, stamp, text, kind) {
  ledger.lines.push({ stamp: stamp, text: text, kind: kind || "note" });
  if (ledger.lines.length > 220) ledger.lines.splice(0, ledger.lines.length - 220);
};

/* A manifest-gate decision, recorded with its numbers so the results
   table can show exactly what each call earned or cost. */
HL.ledgerDecision = function (ledger, who, lap, choice, manifestDelta, cargoAfter) {
  const entry = { who: who, lap: lap, choice: choice,
    manifestDelta: manifestDelta, cargoAfter: cargoAfter };
  ledger.decisions.push(entry);
  const verb = choice === "PUSH" ? "loaded heavy" : "threw the cargo clear";
  HL.ledgerWrite(ledger, "LAP " + lap,
    who + " " + verb + " at the gate (" + (manifestDelta >= 0 ? "+" : "")
    + manifestDelta + " manifest, " + cargoAfter + "t aboard)", "decision");
  return entry;
};

HL.ledgerHit = function (ledger, attacker, victim, itemName) {
  HL.ledgerWrite(ledger, "ITEM",
    attacker + "'s " + itemName + " caught " + victim + " — one clean spin", "hit");
};

/* Season points: the classic harbour scale, plus manifest converted at
   ten points to one championship point so the ledger truly pays. */
HL.POSITION_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0, 0, 0, 0, 0, 0];
HL.championshipPoints = function (position, manifest, manifestWeight) {
  const base = HL.POSITION_POINTS[Math.min(position - 1, 15)] || 0;
  return base + Math.round(manifest / 10) * (manifestWeight || 1);
};

HL.ledgerSeasonAdd = function (ledger, name, points, manifest) {
  const row = ledger.season[name] || { name: name, points: 0, manifest: 0, races: 0, wins: 0 };
  row.points += points; row.manifest += manifest; row.races += 1;
  ledger.season[name] = row;
  return row;
};

HL.seasonTable = function (ledger) {
  return Object.values(ledger.season)
    .sort((a, b) => b.points - a.points || b.manifest - a.manifest);
};

/* Medal checks at the finish: six honours per quay, 120 in the season. */
HL.awardMedals = function (ledger, trackIndex, summary) {
  const earned = [];
  const checks = [
    summary.finished,
    summary.spins === 0,
    summary.cargoPeak >= 5,
    summary.pushes >= 3,
    summary.weatherGrip <= 0.88 && summary.finished,
    summary.position === 1 && summary.manifest >= 300
  ];
  checks.forEach((ok, kind) => {
    if (!ok) return;
    const name = HL.medalName(trackIndex, kind);
    if (!ledger.medals.includes(name)) {
      ledger.medals.push(name); earned.push(name);
      HL.ledgerWrite(ledger, "MEDAL", "Earned: " + name, "medal");
    }
  });
  return earned;
};

HL.formatClock = function (seconds) {
  if (!isFinite(seconds) || seconds == null) return "--:--.-";
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return m + ":" + (s < 10 ? "0" : "") + s.toFixed(1);
};
