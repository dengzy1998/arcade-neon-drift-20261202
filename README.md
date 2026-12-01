# NEON DRIFT

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/dengzy1998/arcade-neon-drift-20261202/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/dengzy1998/arcade-neon-drift-20261202/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

A fast 2D canvas dodge-and-collect arcade game, built for the
[make.fun best arcade game bounty](https://make.fun/c/best-arcade-game-20261201-2000).

**One rule, learned in ten seconds:** don't touch the red. Pilot the drift-ship
through a neon arena, dodge spike mines, laser bars and seeker drones, and
collect energy orbs. Grazing a hazard — a near miss — builds your combo
multiplier, so the closer you fly, the more every orb is worth. Risk pays.

- **3 lives**, shown as ship icons top-left; **score** top-centre; **wave**
  top-right with a progress bar to the next wave
- **Waves** last 25 seconds and escalate: mine streams, sweeping laser bars,
  hunting seeker drones, full storm rings
- **Power-ups:** shield (absorbs one hit), magnet (pulls orbs in), slow-mo
- **Clear reason for every death** — the game-over panel names the hazard that
  destroyed you, with your final score and run stats
- **Instant restart** with R or a click; controls answer in the same frame
- **Synthesized sound** (WebAudio, no audio files) — M to mute
- Keyboard (arrows / WASD) and mouse steering, plus P to pause

## Play it

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no network requests — `game/` is plain static files.

## Layout

- `game/index.html` — the page and canvas
- `game/src/main.js` — boot, frame loop, state machine, headless self-test
- `game/src/world.js` — entities, waves, spawning, collisions, scoring
- `game/src/render.js` — canvas drawing, HUD, title / pause / game-over screens
- `game/src/input.js` — keyboard + mouse steering, same-frame response
- `game/src/particles.js` — sparks, shockwaves, floating score text
- `game/src/audio.js` — WebAudio synthesized sound effects
- `game/src/shots.js` — deterministic staged frames for screenshots
- `main.ts` — the make.fun entrypoint (copies `game/` + `screenshots/` to
  `/output`, writes `dossier.json`)

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?ref=01wh7qnm&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
