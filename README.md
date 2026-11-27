[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/zavonlame/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/zavonlame/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# Gobble Run — The Great Thanksgiving Escape

A turkey is running for its life. The farmer wants dinner. You are dinner. **RUN.**

Gobble Run is a side-scrolling auto-runner for the desktop browser, built
from plain static files with no network requests. The turkey sprints right
through three stages — the **Farmyard** (0–400 m), **the Barn** (400–800 m)
and **the Kitchen** (800–1,200 m) — and if it survives all three it reaches
the woods and Thanksgiving is cancelled.

## How to play

Open `game/index.html` in a desktop browser, or serve the folder with
`node serve.ts` and open http://localhost:8080.

| Key / mouse | Action |
| --- | --- |
| Space / ↑ / click | Jump — over hay bales, fences, pumpkins and the oven's flame |
| ↓ | Slide — under the washing lines (jumping into one hurts) |
| Shift | Dash — a short burst of speed and invulnerability, costs 40 meter |
| P | Pause |
| M | Sound on / off |
| R / Space on an end screen | Run again |

## The chase

The farmer never stops. A gap meter at the bottom left shows how far behind
he is: clean running widens it, getting hit or wading through mud shrinks it,
and when it hits zero he catches the turkey. He also throws his carving
knife — a red target marks where it will land, so time the jump. In the
kitchen the oven fires a jet of flame on a rhythm; jump it, don't stand in
it. Corn is +100, gold corn +300, and a slice of pie is +250 and a life back.

## The run

- **Score** — distance × 2 per metre, plus pickups, plus a 500-point bonus
  for escaping.
- **Lives** — three hearts; a hit costs one and a short invulnerable flash.
- **HUD** — score and best on the left, stage and distance in the middle,
  lives and dash meter on the right, the farmer's gap at the bottom left.
- **Screens** — title, play, paused, caught, escaped, each with a restart.
- **Sound** — synthesized with WebAudio: gobbles, jumps, corn, the farmer's
  shouts ("COME BACK HERE!", "MY DINNER!"), the oven's "HOT!".

## Layout

```
game/
  index.html      the page: a canvas, a title, nothing else
  src/
    tuning.js     every number in the game, in one place
    rng.js        seeded random numbers (deterministic runs)
    keys.js       keyboard + mouse, turned into actions
    sound.js      WebAudio bleeps, gobbles and shouts
    farm.js       the world: spawning, physics, collisions, scoring
    paint.js      everything drawn on the canvas
    pilot.js      the autopilot used for the screenshots
    stage.js      the four staged scenes (title / farm / kitchen / escaped)
    boot.js       the loop, the screens, ?shot=…&seed=…
screenshots/     1-cover.jpg (title) · 2-farmyard.jpg · 3-kitchen.jpg · 4-escaped.jpg
main.ts           copies game/ + screenshots/ to /output and writes dossier.json
serve.ts          a tiny static server for local play (node serve.ts)
```

The screenshots are pre-rendered from the game itself (`notes/shoot.mjs`
drives headless Chrome over the staged scenes) and committed here, because
the grader runs without a browser: `main.ts` only copies files and writes
the dossier. Nothing in the game reaches the network — every script is a
file inside `game/`.

## Competition

Built for [turkey-run-game-01](https://make.fun/bounty/turkey-run-game-01)
on make.fun — a $250 bounty, top 20 paid, judged pairwise by an AI judge
from the screenshots and a source outline. The starter "Turkey Dodge" was
read for the rules and the gate only; this game is written from scratch.
