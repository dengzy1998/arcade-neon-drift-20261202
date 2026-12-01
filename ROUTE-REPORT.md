# ROUTE A — NEON DRIFT: route report

## Deliverable

- **Repo:** https://github.com/dengzy1998/arcade-neon-drift-20261202
- **Commit:** `189510f1f9278073f49191d08da40180c63f58a5` (see note below — re-commit
  after this report is added; final SHA is in the handoff, not this file)
- **Branch:** main, public, MIT license
- **Kit init anchor:** `makefun anchor cf1a095f0d878593db73c26fafa23e5420a7bc49 round 34450795`
  (run in the empty repo before any game code was written; drand round emitted
  2026-12-01T20:09:09Z, after the 20:00Z open)
- **Claim file:** `.makefun/owner.json` names wallet
  `EX1P5xUE6xUGdWBjyLYqpxcmVCansNKRpCeE7KLyfwmg`
- **DO NOT SUBMIT from this route** — the coordinator submits.

## Game concept

**NEON DRIFT** — a fast 2D canvas dodge-and-collect arcade game (no library,
plain Canvas 2D, no network requests, no assets — all art is code, all sound
is synthesized WebAudio).

One rule, learned in ten seconds: **don't touch the red.** Pilot the
drift-ship through a neon arena. Spike mines drift down, laser bars sweep
across, seeker drones hunt you. Collect cyan energy orbs. **Grazing a hazard
(a near miss) builds a combo multiplier up to ×5**, so the closer you fly,
the more every orb is worth — risk pays, visibly, in the combo meter under
the score.

- **3 lives** (ship icons, top-left corner; lost ones dim), **score top-centre**,
  **wave top-right** with a progress bar and "NEXT WAVE Ns" countdown.
- **Waves last 25 s** and escalate: wave 1 mines only; wave 2 adds laser bars
  and mine streams; wave 3 adds storm rings; wave 4 adds seekers; wave 5+
  is a full neon storm. Wave-clear bonus = 50 × wave.
- **Power-ups** (falling, labelled S/M/T): SHIELD (absorbs one hit),
  MAGNET (pulls orbs in, 9 s), SLOW-MO (hazards at 45% speed, 7 s).
- **Clear reason for every death:** the game-over panel names the hazard
  ("DESTROYED BY SEEKER DRONE") plus final score, wave reached, orbs,
  near misses, best score, and "PRESS R OR CLICK TO FLY AGAIN".
- **Instant restart** (R / click / Enter), same-frame steering (arrows/WASD
  set velocity directly; mouse steers by pull), P pause, M mute.
- Death also shows a banner mid-run ("HIT BY SPIKE MINE — 2 LIVES LEFT") and
  2.2 s of invulnerability blink, so the player always knows what happened.

## Controls

Arrows / WASD or mouse — steer · P — pause · R — restart · M — mute ·
Enter / Space / click — launch.

## Files (single-job, named for what they do)

| File | Job |
|---|---|
| `game/index.html` | Page + canvas |
| `game/src/main.js` | Boot, frame loop, state machine, headless self-test (`?selftest=1`) |
| `game/src/world.js` | Entities, waves, spawning patterns, collisions, scoring |
| `game/src/render.js` | Canvas drawing, HUD, title / pause / game-over screens |
| `game/src/input.js` | Keyboard + mouse steering, same-frame response |
| `game/src/particles.js` | Sparks, shockwaves, floating score text |
| `game/src/audio.js` | WebAudio synthesized SFX (no audio files) |
| `game/src/shots.js` | Deterministic staged frames for screenshots (`?shot=`) |
| `main.ts` | make.fun entrypoint (own code; copies game/ + screenshots/, writes dossier.json) |
| `serve.ts` | Local static server for play-testing (own code) |
| `vendor/makefun-game.ts` | Kit file, copied unchanged (verified byte-identical) |

All game code was written by hand in this session; no starter code was copied
(the starter was used only as a layout reference). `shots.js` staging only
sets positions/scores — the screenshots are real renders of the game's own
renderer.

## Screenshots (real renders, headless Chromium, 1280×720)

| File | Bytes | Content |
|---|---|---|
| `screenshots/1-action.png` (cover) | 201,571 | Busy wave-4 mid-action: score 001280, combo ×3.5, 2 lives + shield, wave 4, banner, mines, seekers, laser bars, orb trail, magnet power-up |
| `screenshots/2-storm.png` | 247,146 | Wave-6 storm: score 004820, combo ×5.0, 3 lives, shield, magnet + slow-mo timers, 12-mine ring, seekers, lasers |
| `screenshots/3-gameover.png` | 120,941 | Game over: FINAL SCORE 4,820, DESTROYED BY SEEKER DRONE, wave 7, orbs 58, near misses 34, NEW BEST SCORE |
| `screenshots/4-title.png` | 159,989 | Title screen: NEON DRIFT, rules, controls, launch prompt, drifting mines/orbs behind |

All ≤ 256 KiB, long side 1280, short side 720. Taken with the Playwright-cached
`chrome-headless-shell` (`--headless --screenshot --window-size=1280,720
--virtual-time-budget=5000`) against `node serve.ts` on localhost:8091
(port 8080 was already in use by a sibling route's server — "GRAVITY FLIP").

## Check results

- **Headless self-test** (`?selftest=1`): `SELFTEST PASS` — all 11 checks
  (starts-playing, ship-moves-same-frame, orb-scores, graze-builds-combo,
  hit-costs-a-life, last-life-ends-run, death-reason-recorded,
  final-score-kept, wave-advances, instant-restart). Two checks initially
  failed on test-placement bugs (graze mine parked inside the hit radius;
  wave timer advanced less than the clamped dt) — both were test bugs, fixed
  in the test, game logic untouched.
- **`node --check`** on all 7 game sources: OK.
- **`MAKEFUN_OUTPUT_DIR=out node main.ts`**: dossier written,
  1,033,663 bytes (cap 1.5 MiB); dossier text 58,383 bytes (cap 160 KiB);
  4 images, cover = `1-action.png`. **Two runs byte-identical**
  (determinism: `diff -r out out2` clean).
- **Kit check** (`cli/makefun.mjs check --kit . --repo .` at the submitted
  commit): PASS competition_open, snapshot (19 files, 851,082 bytes),
  license_osi (MIT), entrypoint (main.ts → node22), repo_created_after_open
  (beacon root round 34450795, 20:09:09Z). Only FAIL is
  **transcripts_present — expected**: transcripts are bundled by the
  coordinator/top-level agent from the parent session (a subagent cannot
  attach its own Muse usage rows). All transcript-gate rows skip for the
  same reason.
- **No network references** in `game/` (grep for `http://`/`https://`: none).
- Git identity: dengzy1998 / 308131382+dengzy1998@users.noreply.github.com.

## Known weaknesses / honest notes

1. **No live play-test by a human.** The game was verified by the scripted
   headless self-test and by inspecting real renders. A human play-through
   (feel of the difficulty curve, whether wave 1 is too easy / wave 4 too
   hard) has not happened; the spawn numbers are reasoned, not play-tuned.
2. **Seeker lifetime ring** (7 s) and the "wait it out" tactic are subtle —
   a first-time player may not notice the ring. The drones are the hardest
   hazard to read at a glance.
3. **Cover is strong but the arena's left-center is comparatively empty**
   in the action shot (the mine stream sits right-of-centre); the storm shot
   fills the frame better.
4. **Sound requires a user gesture** (browser rule) — the title screen is
   silent until launch, by design.
5. **No persistence of best score across page loads** (no localStorage —
   the hosted site may block storage; best score lives in memory only).
   The title screen therefore shows BEST only after a run in the same session.
6. **README badges** use the make.fun badge URLs with owner/repo filled in;
   the GitHub repo **About (website on make.fun + topic `makefun`)** still
   needs setting by whoever owns the GitHub account (coordinator step at
   submit time — the `repo_about` check is done by the site).

## For the coordinator

- Submit commit `189510f1f9278073f49191d08da40180c63f58a5` (or the later SHA
  if this report was committed after it — see handoff) with title
  **"NEON DRIFT"**.
- Bundle transcripts from the parent session + this subagent's session
  (agent_id in the handoff); attach usage rows with `--muse-usage`.
- Blind-round cutoff is 2026-12-02T02:00Z (Dec 2 10:00 CST); this v1 was
  ready ~20:20 UTC Dec 1, well inside the window.
