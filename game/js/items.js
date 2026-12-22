"use strict";
/* items.js — the ten harbour pickups. Every item reads before it hits:
   a named icon, a colour, and one sentence the dossier catalogue repeats.
   Comeback weighting lives here too: the further back you run, the
   stronger the crate the quay hands you. */
window.HL = window.HL || {};

/* id, name, icon, colour, power (1 gentle .. 5 race-changing), sentence */
HL.ITEM_DEFS = [
  ["boost",   "Boiler Boost",    "»", "#ff8500", 2, "A lungful of boiler steam: +55% speed for two seconds."],
  ["oil",     "Fish-Oil Slick",  "●", "#3a506b", 2, "Drop a shining slick; the next kart through spins once."],
  ["shield",  "Customs Seal",    "⬢", "#2a9d8f", 2, "A wax seal that eats one hit, spin or slick."],
  ["magnet",  "Cargo Magnet",    "U", "#e63946", 3, "Steal 40 manifest points from the kart ahead of you."],
  ["anchor",  "Pocket Anchor",   "⚓", "#6c757d", 3, "The kart ahead drags anchor: half speed for two seconds."],
  ["flare",   "Signal Flare",    "✦", "#ffd60a", 3, "Every rival within sight lifts off, dazzled, for a breath."],
  ["stamp",   "Golden Stamp",    "★", "#c9a227", 2, "The harbourmaster stamps your manifest: +60 points now."],
  ["slip",    "Slipstream Sail", "~", "#90e0ef", 2, "Catch the wash: speed grows the longer you follow a rival."],
  ["bomb",    "Powder Keg",      "✸", "#9d0208", 4, "A keg that bursts in a ring; unshielded karts spin once."],
  ["tide",    "Tide Surge",      "≈", "#0077b6", 5, "The tide turns for everyone but you: all rivals slow hard."]
];

HL.itemById = function (id) {
  for (const d of HL.ITEM_DEFS) {
    if (d[0] === id) return { id: d[0], name: d[1], icon: d[2],
      colour: d[3], power: d[4], sentence: d[5] };
  }
  return null;
};

/* Weighted draw. positionFrac 0 = leading, 1 = last. Leaders get gentle
   tools; the tail of the field gets the race-changers, which is how a
   kart race stays a race. */
HL.drawItem = function (positionFrac, rand) {
  const weights = HL.ITEM_DEFS.map(d => {
    const p = d[4];
    if (positionFrac < 0.25) return p <= 2 ? 10 : 1;
    if (positionFrac < 0.6) return p === 3 ? 10 : (p <= 2 ? 6 : 2);
    return p >= 4 ? 12 : (p === 3 ? 8 : 3);
  });
  let total = 0; for (const w of weights) total += w;
  let roll = rand() * total;
  for (let i = 0; i < weights.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return HL.itemById(HL.ITEM_DEFS[i][0]);
  }
  return HL.itemById("boost");
};

/* Pickup crates sit in two staggered rows on the racing line so taking
   one is a line choice, not a detour. */
HL.placeItemCrates = function (centerline) {
  const crates = [];
  const pts = centerline.points;
  for (let k = 0; k < 14; k++) {
    const idx = Math.floor((k + 0.5) / 14 * pts.length);
    const p = pts[idx];
    const side = (k % 2 === 0 ? -1 : 1) * centerline.roadHalf * 0.45;
    crates.push({
      index: idx,
      x: p.x + Math.cos(p.angle + Math.PI / 2) * side,
      y: p.y + Math.sin(p.angle + Math.PI / 2) * side,
      readyAt: 0
    });
  }
  return crates;
};
