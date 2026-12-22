"use strict";
/* karts.js — sixteen named harbour karts and the sixteen rival drivers
   who race them. Stats are honest numbers: top speed, acceleration, grip
   and cargo capacity trade against each other, and cargo capacity is what
   makes a PUSH decision pay differently per kart. */
window.HL = window.HL || {};

/* name, colour, accent, topSpeed, accel, grip, cargoTonnes, blurb */
HL.KART_DEFS = [
  ["Ledger Lark",    "#e63946", "#ffd166", 0.96, 1.05, 1.00, 3, "The harbourmaster's own runabout"],
  ["Brass Badger",   "#f4a261", "#264653", 0.94, 1.10, 0.98, 4, "Digs out of every corner"],
  ["Customs Cutter", "#2a9d8f", "#e9c46a", 1.00, 0.98, 1.02, 3, "Sealed, stamped, suspiciously quick"],
  ["Gullwing",       "#e9ecef", "#e63946", 1.04, 0.94, 0.94, 2, "Light as a gull, greedy as one too"],
  ["Iron Tortoise",  "#606c38", "#dda15e", 0.90, 0.92, 1.08, 6, "Carries the whole manifest, slowly"],
  ["Lantern Moth",   "#bc6c25", "#fefae0", 0.98, 1.02, 1.04, 3, "Drawn to every lit corner"],
  ["Salt Sprinter",  "#90e0ef", "#03045e", 1.06, 0.90, 0.90, 2, "Fastest on the quay, worst in a storm"],
  ["Copper Crab",    "#b5651d", "#ffe5b4", 0.92, 1.08, 1.06, 5, "Sideways is a direction too"],
  ["Foghorn",        "#6d6875", "#ffb4a2", 0.95, 1.00, 1.00, 4, "You hear it before the mist shows it"],
  ["Tea Clipper",    "#40916c", "#d8f3dc", 1.02, 0.96, 0.97, 3, "First tea home, every season"],
  ["Anchor Annie",   "#1d3557", "#f1faee", 0.93, 0.95, 1.10, 5, "Nothing moves her off her line"],
  ["Ember Fox",      "#d00000", "#ffba08", 1.03, 1.06, 0.92, 2, "Burns bright, drifts brighter"],
  ["Bonded Bear",    "#7f5539", "#ede0d4", 0.91, 0.98, 1.05, 6, "Six tonnes of sealed cargo, no questions"],
  ["Tide Runner",    "#0077b6", "#caf0f8", 1.01, 1.01, 0.99, 3, "Rides the wash off the breakwater"],
  ["Manifest Mule",  "#9c6644", "#fff1e6", 0.89, 0.94, 1.07, 6, "The ledger's favourite workhorse"],
  ["Storm Petrel",   "#343a40", "#ffd60a", 1.05, 0.99, 0.93, 2, "Small, dark, and gone before the gale"]
];

/* name, home port, aggression, caution, cargoGreed, catchphrase */
HL.RIVAL_DEFS = [
  ["Mabel Quill",    "Port Ledger",   0.55, 0.70, 0.85, "Every crate accounted for."],
  ["Tomas Rook",     "Stormhaven",    0.90, 0.30, 0.40, "Brake later. Regret never."],
  ["Ines Vale",      "Emberport",     0.65, 0.60, 0.70, "The lanterns show the line."],
  ["Bram Holt",      "Foundry Reach", 0.75, 0.45, 0.55, "Iron remembers every hit."],
  ["Suki Maru",      "Brinehaven",    0.60, 0.75, 0.65, "Salt on the wind, patience in hand."],
  ["Old Fenwick",    "Brinehaven",    0.40, 0.85, 0.95, "Forty seasons. One ledger."],
  ["Petra Gale",     "Stormhaven",    0.95, 0.25, 0.35, "The gale is just free speed."],
  ["Hugo Brandt",    "Foundry Reach", 0.70, 0.50, 0.60, "Copper does not bend. Neither do I."],
  ["Lena Marsh",     "Sawmill Bay",   0.58, 0.68, 0.78, "Timber talks if you listen."],
  ["Caspian Rey",    "Emberport",     0.82, 0.38, 0.48, "First tea home. Always."],
  ["Agnes Tern",     "Port Ledger",   0.50, 0.80, 0.88, "Stamp it, seal it, ship it."],
  ["Rurik Vane",     "Stormhaven",    0.88, 0.33, 0.42, "Anchors are for other people."],
  ["Mina Solace",    "Sawmill Bay",   0.62, 0.62, 0.72, "A clean line is a kind line."],
  ["Dario Flint",    "Foundry Reach", 0.78, 0.42, 0.52, "Sparks mean it is working."],
  ["Wren Halloway",  "Port Ledger",   0.66, 0.58, 0.80, "Small kart, enormous manifest."],
  ["Captain Ysolde", "Emberport",     0.72, 0.52, 0.66, "The harbourmaster answers to me."]
];

HL.kartByIndex = function (i) {
  const d = HL.KART_DEFS[((i % 16) + 16) % 16];
  return { name: d[0], colour: d[1], accent: d[2], topSpeed: d[3],
    accel: d[4], grip: d[5], cargo: d[6], blurb: d[7] };
};

HL.rivalByIndex = function (i) {
  const d = HL.RIVAL_DEFS[((i % 16) + 16) % 16];
  return { name: d[0], port: d[1], aggression: d[2], caution: d[3],
    greed: d[4], line: d[5] };
};

/* 120 manifest medals: twenty quays x six honours, earned in the dossier. */
HL.MEDAL_KINDS = ["First Manifest", "Clean Ledger", "Heavy Haul",
  "Gate Gambler", "Storm Stamp", "Harbourmaster's Seal"];
HL.medalName = function (trackIndex, kindIndex) {
  return HL.TRACK_DEFS[trackIndex % 20][0] + " — " + HL.MEDAL_KINDS[kindIndex % 6];
};
