# Ember Clash — Two-Player Fighting

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/homsinsahaja/two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/homsinsahaja/two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

An entry for the [make.fun bounty "Make the best two-player fighting game"](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).

**Ember Clash** is a complete two-player fighting game set in a volcano arena.
Pyra, the ember fighter, faces Glacia, the frost fighter, in a best-of-three
match: health bars, a 60-second round timer, round pips, a special meter,
and a winner's screen with a rematch.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network, no build step, no files outside `game/`.

| | Player 1 — Pyra | Player 2 — Glacia |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Punch (fast, short) | F | K |
| Kick (slow, long) | G | L |
| Special (fireball / ice shard, costs 50 meter) | H | ; |

Meter builds when you land hits and when you take them. Blocking soaks a
hit down to 1 chip damage. First to 2 rounds wins the match; a round ends
by K.O. or on time, and the higher health takes it. Press Enter to start,
P to pause.

## How it is built

Plain ES modules under `game/src/`, one job per file, no library:

- `config.js` — every tuning number: moves, ranges, damage, arena size
- `random.js` — seeded random for the arena embers and the screenshot scenes
- `input.js` — two players on one keyboard, edge-triggered attacks
- `fighter.js` — one fighter's state machine: idle, walk, jump, attack,
  block, hit, blockstun, K.O.
- `world.js` — the match: rounds, timer, projectiles, hit resolution,
  hit-stop and screen shake
- `render.js` — the volcano arena and both fighters, drawn from their state
- `audio.js` — synthesized sound effects (Web Audio, no audio files)
- `shots.js` — deterministic screenshot scenes (`?shot=title|fight|ko|victory`)
- `main.js` — boot and the fixed-step game loop

`main.ts` (Node 22, standard library only) hands the entry in: it copies
`game/` and `screenshots/` to `/output` and writes `/output/dossier.json`
with the vendored make.fun library.

## Screenshots

Real renders of the game's own code, taken in headless Chrome:

1. `1-title.png` — title screen with both fighters and the controls
2. `2-fight.png` — mid-fight: health bars dropping, meters charging
3. `3-ko.png` — K.O., Glacia down, "PYRA takes round 1"
4. `4-victory.png` — "PYRA WINS!" with the rematch prompt
