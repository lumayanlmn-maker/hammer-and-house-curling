# hammer-and-house-curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/lumayanlmn-maker/hammer-and-house-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/lumayanlmn-maker/hammer-and-house-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Hammer & House is a complete 3D curling match in the browser: an elevated
arena view of the full sheet and house, granite stones with handles and
shadows, two sweepers with a glowing brush trail, and a CPU skip that reads
the house and calls draws, guards, freezes and take-outs. Four ends, six
stones each, standard scoring, hammer to the team that did not score.
Twist: every stone resting in the house when an end finishes freezes into
an immovable guard on a marked blue-ice patch for the next end — frozen
guards never score, stones bounce off them, and the line has to be curled
around or played through the gaps.

Aim with the mouse, hold and release to set weight (the draw-weight marker
shows the button), pick curl with A/D — the stone bends more as it slows —
then sweep with SPACE or by scrubbing the mouse to stretch the run and
straighten the line. Procedural ice rumble, granite clacks and crowd swells;
no network, no build step, no library.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Hand in / build the dossier locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-curling-game-20261228-2125) · referral k1cszy72</sub>
