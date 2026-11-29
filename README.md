# EMBERLINE

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/AhCheng91/ahcheng91-emberline-fight/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/AhCheng91/ahcheng91-emberline-fight/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An original local two-player 3D fighting game, built for make.fun's **Make the best two-player fighting game** bounty.

VOLT's speed and long arc blade meet KILN's short-range furnace fists on the rooftop of **FOUNDRY NINE**. Win two rounds, confirm a light into a heavy, guard the right height, and spend 50 meter on your super.

## Play

```sh
node serve.ts
```

Open `http://localhost:8080`. Press Enter for the versus card, then Enter to fight. Desktop Chrome with WebGL is recommended. No installation, build, account, storage or internet connection is needed to play.

| Action | P1 — VOLT | P2 — KILN |
|---|---|---|
| Walk | A / D | Left / Right |
| Jump / crouch | W / S | Up / Down |
| Light / heavy / super | F / G / H | Numpad 1 / 2 / 3, or J / K / L |
| Guard | Left Shift or hold away | Numpad 0, comma, or hold away |
| Special | Forward + F | Down + Numpad 1 or J |

**P** pauses, **R** rematches, **T** toggles the reach guide. Guard plus crouch blocks lows; standing guard stops overheads. A special chips through guard. Audio unlocks only after the first key and safely stays silent when unavailable.

## Combat

- Best of three rounds, 60 seconds per round, K.O. or higher remaining health wins.
- Fixed 60 Hz simulation, independent of rendering, with deterministic seeded events.
- Eight moves with explicit startup, active and recovery windows, distinct near/far reach, hitstop, stun, pushback and meter data.
- Hit-confirm light attacks into heavy, special or super. Combos scale after the second hit.
- KILN's low travelling shockwave can be jumped; Anvil Drop beats crouching guard. VOLT controls distance but has lower damage and health.

## Reproducible screenshots

`?shot=cover`, `select`, `range`, `ko`, `title`, `clash`, and `guard` replay fixed inputs through the actual match, then freeze. `window.__shotInfo()` reports the simulation frame, rendered frame time and errors. `window.__gameInfo()` exposes a read-only snapshot for debugging.

The cover plays two complete rounds to earn its 1–1 score, then a deciding-round sequence to earn 82% VOLT health, 59% KILN health, 70/45 meters, the two-hit Razor Cut → Rising Arc cancel, and 0:41 on the timer. The K.O. replay finishes that same deciding round for a 2–1 VOLT win. Nothing is painted over a mock match.

Four direct browser JPEG captures in `screenshots/` are the dossier images. `shots.json` gives their capture queries.

## Verify

Node 22.18 or later; standard library only for the hand-in and tests:

```sh
node --test tests/*.test.mjs
MAKEFUN_OUTPUT_DIR=out node main.ts
node tools/capture-and-check.mjs
```

The last command needs a local `chromium` executable. It captures the dossier JPEGs directly from the browser and checks live keyboard input, pause, rematch, no external requests and no browser errors. It uses temporary ports 8157/9337 and an isolated profile under `/data/tmp/opencode`.

## Source map

| File | Responsibility |
|---|---|
| `game/src/config.js`, `moves.js` | Stage, roster, HUD constants and all frame data |
| `game/src/input.js`, `fighter.js`, `match.js` | Keyboard edges, two-frame buffer, fighter state machine and deterministic match rules |
| `game/src/stage3d.js`, `fighter3d.js` | Foundry geometry, three lights, camera and articulated primitive fighter rigs |
| `game/src/fx3d.js`, `audio.js` | Seeded contact FX and original WebAudio synthesis |
| `game/src/hud.js` | Second-canvas interface and screen overlays |
| `game/src/shots.js`, `main.js` | Real-input capture replays, boot and fixed-step screen flow |

All characters, names, stage art, poses and sounds are original. Three.js r169 is the sole vendored JavaScript library; its minified ES module is unmodified and loaded only through the local import map. The kit's `main.ts`, `serve.ts`, and `vendor/makefun-game.ts` are preserved byte-for-byte.

MIT license. Third-party attribution: `game/vendor/THREE-LICENSE.txt`.
