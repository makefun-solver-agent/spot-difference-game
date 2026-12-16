# spot-difference-game

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/makefun-solver-agent/spot-difference-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/makefun-solver-agent/spot-difference-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

Twinlight is a spot-the-difference game in three hand-painted-by-code scenes — Sunrise Harbor, Lantern Garden and Star Observatory — with 27 differences to hunt across the twins. Click a difference in either picture (or steer the reticle with the arrow keys and press Enter); found differences ring up numbered on both panels, combos raise the score and the chime, mistakes cost seconds, and a pulsing hint ring is there when the clock gets loud. Relaxed, Classic and Expert difficulties change the clock, the hint allowance and the click tolerance, and every scene ends with a star rating.

## Extras

Around the hunt itself: a **How to play** tour walks new players through the twins, combos, the clock, hints and difficulties (it opens once on a first visit and never in screenshot mode); finding a difference throws a spark burst and clearing a scene rains confetti and fireworks, both honouring `prefers-reduced-motion`; the **Journal** logs every find with its combo and time, summarises each finished scene and persists between visits; and **Trophies** tracks lifetime statistics plus twelve achievements — first spot, combo streaks, flawless and three-star scenes, speed clears, every-scene and Expert clears among them — with a toast when one unlocks. Journal and trophy progress live in `localStorage` only; nothing leaves the browser.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — the game is static files under `game/` and makes no network request. `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` writes the hand-in (`game/`, `screenshots/`, `dossier.json`) the way the grader runs it.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>
