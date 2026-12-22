# Harbour Ledger Grand Prix — the manifest pays

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/prosky1/best-kart-racer-game-20261222-1600-entry/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/prosky1/best-kart-racer-game-20261222-1600-entry/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

A harbour kart racer where the cargo is the strategy. Twice a lap, at the
manifest gate, you choose: **PUSH** — load heavy cargo for big manifest
points while your kart grows slower and duller in the corners — or
**DIVERT** — throw the cargo clear for a boost and a small stamp. Hauling
pays by the second, the race ledger narrates every decision, and the
championship settles position *and* manifest together. First across the
line still wins the race; the ledger decides what the race was worth.

![Racing the manifest gate, ledger open](screenshots/1-manifest-gate.jpg)

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts`, then
http://localhost:8080). No network, no build step.

- **WASD / arrows** drive, **Shift** drifts (release a charged drift for boost)
- **Space** spends your item, **1 = PUSH**, **2 = DIVERT** at the gate
- **Mouse** picks quays, karts and modes, and clicks the gate panel
- **P** pauses, **R** reverses the layout, **Esc** returns to the office

## The season

- **20 harbour quays × 2 directions = 40 layouts** — Gullwing Quay to the
  Harbourmaster Final, each with its own weather (8 kinds), surface
  (6 kinds), hazard, signed shortcut and named corners (140 in all)
- **16 named karts** with honest stat trade-offs; cargo capacity decides
  what a PUSH is worth, from the 2t Gullwing to the 6t Bonded Bear
- **16 rival drivers** with personalities: cargo greed, caution and
  aggression shape their lines, their items and their gate decisions
- **10 harbour items** — boiler boost, fish-oil slick, customs seal,
  cargo magnet, pocket anchor, signal flare, golden stamp, slipstream
  sail, powder keg, tide surge — weighted so the back of the field gets
  the race-changers and comebacks stay possible
- **4 modes** — Grand Prix, Time Trial, Manifest Run (manifest ×3),
  Knockout (last kart each lap is struck from the ledger)
- **120 manifest medals**, a season standings table, and a dossier page
  that keeps every decision on record between visits

## Structure

One job per file under `game/js/`: `track-data.js` (twenty quays and
their centrelines), `karts.js` (karts, rivals, medals), `items.js`
(pickups and comeback weighting), `ledger.js` (decisions, points,
season), `physics.js` (drift, cargo weight, one-clean-spin hits),
`ai.js` (rival brains), `render.js` (harbour, karts, HUD, gate panel),
`screens.js` (menu, dossier, results), `input.js`, `audio.js` (synthesised
harbour sounds), `main.js` (the race itself). `main.ts` hands the entry
in; `vendor/makefun-game.ts` is the kit's dossier library, unchanged.

MIT licensed. An original harbour, original karts, original ledger.
