"use strict";
/* track-data.js — the twenty harbour circuits of the Ledger Grand Prix.
   Each circuit is a closed quay loop described by a seed and a shape recipe;
   buildCenterline() turns the recipe into a smooth sampled centreline that
   physics, AI, rendering and the minimap all share. Every circuit races
   both ways, so twenty quays make forty layouts. */
window.HL = window.HL || {};

HL.WEATHERS = [
  { id: "dawn",    name: "Harbour Dawn",   grip: 1.00, sky: "#f6c177", fog: 0.00 },
  { id: "noon",    name: "Brass Noon",     grip: 1.00, sky: "#bfe3f2", fog: 0.00 },
  { id: "drizzle", name: "Quay Drizzle",   grip: 0.88, sky: "#9fb6c4", fog: 0.12 },
  { id: "storm",   name: "Ledger Storm",   grip: 0.80, sky: "#5d7488", fog: 0.20 },
  { id: "dusk",    name: "Lantern Dusk",   grip: 0.97, sky: "#e8906f", fog: 0.05 },
  { id: "night",   name: "Night Manifest", grip: 0.95, sky: "#16283f", fog: 0.08 },
  { id: "mist",    name: "Customs Mist",   grip: 0.92, sky: "#cfd8d3", fog: 0.34 },
  { id: "gale",    name: "Gale Warning",   grip: 0.85, sky: "#7e97a8", fog: 0.10 }
];

HL.SURFACES = [
  { id: "cobble",  name: "Wet Cobbles",   grip: 0.94, road: "#5b6470", edge: "#e8e3d5" },
  { id: "timber",  name: "Timber Deck",   grip: 0.90, road: "#8a6844", edge: "#f2e2c4" },
  { id: "iron",    name: "Iron Plates",   grip: 0.86, road: "#4c5866", edge: "#ffd166" },
  { id: "stone",   name: "Cut Stone",     grip: 1.00, road: "#6e6a63", edge: "#ffffff" },
  { id: "sand",    name: "Salt Sand",     grip: 0.82, road: "#c2a878", edge: "#fff3d6" },
  { id: "tar",     name: "Fresh Tar",     grip: 1.04, road: "#33383f", edge: "#ffb703" }
];

/* name, port, weather idx, surface idx, seed, lobes, stretch, twist,
   hazard, shortcut, laps — the twenty quays of the season. */
HL.TRACK_DEFS = [
  ["Gullwing Quay",      "Port Ledger",   0, 0, 11, 5, 1.25, 0.30, "fish crates",     "crane yard cut",      3],
  ["Customs Spiral",     "Port Ledger",   6, 3, 23, 7, 1.05, 0.55, "inspection cones","bonded-store alley",  3],
  ["Timberdeck Loop",    "Sawmill Bay",   1, 1, 37, 4, 1.40, 0.20, "loose planks",    "saw shed gap",        3],
  ["Ironplate Ring",     "Foundry Reach", 2, 2, 41, 6, 1.15, 0.40, "oil sheen",       "foundry chute",       3],
  ["Saltmarsh Circuit",  "Brinehaven",    0, 4, 53, 5, 1.50, 0.35, "salt pans",       "reed channel",        3],
  ["Lantern Dusk Run",   "Emberport",     4, 3, 67, 6, 1.20, 0.45, "lantern carts",   "festival lane",       3],
  ["Night Manifest GP",  "Port Ledger",   5, 5, 71, 7, 1.10, 0.60, "dark containers", "midnight ramp",       3],
  ["Gale Point",         "Stormhaven",    7, 0, 83, 5, 1.35, 0.50, "crosswind gusts", "lighthouse apron",    3],
  ["Copperline Quay",    "Foundry Reach", 1, 2, 89, 8, 1.00, 0.65, "copper coils",    "smelter slip",        4],
  ["Tea Chest Terrace",  "Emberport",     4, 1, 97, 6, 1.30, 0.38, "tea chests",      "merchant stair",      3],
  ["Foghorn Fens",       "Brinehaven",    6, 4, 103, 5, 1.45, 0.28, "fog banks",       "fen boardwalk",       3],
  ["Anchorfall Bend",    "Stormhaven",    3, 0, 109, 7, 1.12, 0.52, "dropped anchors", "anchor yard dive",    3],
  ["Brass Noon Oval",    "Sawmill Bay",   1, 5, 113, 4, 1.55, 0.15, "heat shimmer",    "timber stack cut",    4],
  ["Drizzle Dockyards",  "Port Ledger",   2, 0, 127, 8, 1.08, 0.62, "puddles",         "dry-dock drop",       3],
  ["Manifest Mile",      "Emberport",     0, 3, 131, 6, 1.38, 0.33, "cargo trolleys",  "ledger office lane",  3],
  ["Storm Ledger GP",    "Stormhaven",    3, 2, 137, 7, 1.18, 0.58, "wave wash",       "breakwater hop",      3],
  ["Cobble & Crane",     "Foundry Reach", 4, 0, 139, 6, 1.22, 0.44, "crane shadows",   "gantry underpass",    3],
  ["Saltwind Sprint",    "Brinehaven",    7, 4, 149, 5, 1.48, 0.25, "sand drifts",     "dune notch",          4],
  ["The Bonded Spiral",  "Port Ledger",   5, 3, 151, 9, 1.02, 0.70, "sealed crates",   "customs vault cut",   3],
  ["Harbourmaster Final","Port Ledger",   0, 5, 157, 8, 1.28, 0.50, "everything",      "harbourmaster gate",  4]
];

HL.CORNER_WORDS = ["Gull", "Anchor", "Lantern", "Customs", "Brass", "Salt", "Copper",
  "Foghorn", "Manifest", "Tide", "Crane", "Ledger", "Harbour", "Ember", "Storm",
  "Timber", "Iron", "Tea", "Bonded", "Breakwater"];
HL.CORNER_KINDS = ["Hairpin", "Sweep", "Elbow", "Kink", "Carousel", "Esses", "Drop", "Rise"];

/* Deterministic small RNG so a circuit is the same every visit. */
HL.seededRandom = function (seed) {
  let s = (seed * 2654435761) >>> 0;
  return function () {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
};

/* Control polygon for one quay: lobes around an ellipse, radius jittered
   by the seed, twisted so no two quays share a silhouette. */
HL.controlPoints = function (def) {
  const rand = HL.seededRandom(def[4]);
  const lobes = def[5], stretch = def[6], twist = def[7];
  const points = [];
  const count = lobes * 2;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const wobble = 1 + (i % 2 === 0 ? twist * 0.45 : -twist * 0.45)
      + (rand() - 0.5) * 0.22;
    points.push({
      x: Math.cos(a) * 980 * stretch * wobble,
      y: Math.sin(a) * 700 * wobble
    });
  }
  return points;
};

/* Catmull-Rom sampling of the closed control polygon. Returns SAMPLES
   points with tangent angle and cumulative length; reversed flips the
   running direction for the return layout of the same quay. */
HL.SAMPLES = 720;
HL.buildCenterline = function (def, reversed) {
  const ctrl = HL.controlPoints(def);
  const n = ctrl.length;
  const pts = [];
  for (let i = 0; i < HL.SAMPLES; i++) {
    const t = (i / HL.SAMPLES) * n;
    const i1 = Math.floor(t) % n;
    const i0 = (i1 + n - 1) % n, i2 = (i1 + 1) % n, i3 = (i1 + 2) % n;
    const f = t - Math.floor(t), f2 = f * f, f3 = f2 * f;
    const cr = (p0, p1, p2, p3) => 0.5 * ((2 * p1) + (-p0 + p2) * f
      + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f2 + (-p0 + 3 * p1 - 3 * p2 + p3) * f3);
    pts.push({
      x: cr(ctrl[i0].x, ctrl[i1].x, ctrl[i2].x, ctrl[i3].x),
      y: cr(ctrl[i0].y, ctrl[i1].y, ctrl[i2].y, ctrl[i3].y)
    });
  }
  if (reversed) pts.reverse();
  let length = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    a.angle = Math.atan2(b.y - a.y, b.x - a.x);
    length += Math.hypot(b.x - a.x, b.y - a.y);
    a.dist = length;
  }
  return { points: pts, length: length, roadHalf: 86 };
};

/* 140 named corners across the season: seven per quay, pinned to
   the sharpest direction changes of its centreline. */
HL.namedCorners = function (def, centerline) {
  const rand = HL.seededRandom(def[4] * 7 + 3);
  const pts = centerline.points;
  const scored = [];
  for (let i = 0; i < pts.length; i += 6) {
    const a = pts[i].angle, b = pts[(i + 36) % pts.length].angle;
    let d = Math.abs(b - a); if (d > Math.PI) d = Math.PI * 2 - d;
    scored.push({ i: i, bend: d });
  }
  scored.sort((p, q) => q.bend - p.bend);
  const picked = [];
  for (const s of scored) {
    if (picked.length >= 7) break;
    if (picked.every(p => Math.abs(p.i - s.i) > 70)) picked.push(s);
  }
  picked.sort((p, q) => p.i - q.i);
  return picked.map((s, k) => ({
    index: s.i,
    name: HL.CORNER_WORDS[Math.floor(rand() * HL.CORNER_WORDS.length)]
      + " " + HL.CORNER_KINDS[Math.floor(rand() * HL.CORNER_KINDS.length)],
    bend: s.bend
  }));
};

HL.trackByIndex = function (i) {
  const def = HL.TRACK_DEFS[((i % 20) + 20) % 20];
  return {
    def: def, name: def[0], port: def[1],
    weather: HL.WEATHERS[def[2]], surface: HL.SURFACES[def[3]],
    hazard: def[8], shortcut: def[9], laps: def[10]
  };
};
