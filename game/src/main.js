// main.js — one job: boot the game and run the frame loop.
//
// Wires input, world, renderer, particles and sound together; owns the
// title → playing → paused → game-over state machine, the instant restart,
// and the ?selftest=1 headless logic check (it plays a scripted run and
// reports pass/fail into document.title, so a headless browser can verify
// the game without a human at the keyboard).

import { ARENA_W, ARENA_H, createWorld } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { createParticleSystem } from './particles.js';
import { createSoundBank } from './audio.js';
import { readShotParam, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');

const sounds = createSoundBank();
const particles = createParticleSystem();
const input = createInput(canvas);
const renderer = createRenderer(canvas);

const world = createWorld({
  onCollect(x, y, points, combo) {
    particles.sparkBurst(x, y, '#2ee6ff', 14, 240);
    particles.floatText(x, y - 14, `+${points}`, '#9ff3ff', 16);
    sounds.collect(combo);
  },
  onNearMiss(x, y, points, combo) {
    particles.sparkBurst(x, y, '#ffffff', 8, 180);
    particles.floatText(x, y - 18, `GRAZE +${points}`, '#ffb347', 15);
    sounds.nearMiss(combo);
  },
  onHit(x, y, label) {
    particles.explosion(x, y);
    sounds.hit();
    announce(`Hit by ${label}. ${world.state.lives} ${world.state.lives === 1 ? 'life' : 'lives'} left.`);
  },
  onShieldSave(x, y) {
    particles.shockRing(x, y, '#7ee7ff', 150);
    particles.floatText(x, y - 22, 'SHIELD SAVED YOU', '#7ee7ff', 16);
    sounds.shieldSave();
  },
  onPowerUp(x, y, kind, points) {
    const names = { shield: 'SHIELD UP', magnet: 'MAGNET UP', slow: 'SLOW-MO UP' };
    particles.shockRing(x, y, '#39ff88', 120);
    particles.floatText(x, y - 18, `${names[kind]}  +${points}`, '#39ff88', 16);
    sounds.powerUp();
  },
  onWaveStart(wave) {
    sounds.waveStart(wave);
  },
  onWaveClear(wave, bonus) {
    particles.shockRing(ARENA_W / 2, ARENA_H / 2, '#39ff88', 320);
    particles.floatText(ARENA_W / 2, ARENA_H / 2 - 40, `WAVE ${wave} CLEAR  +${bonus}`, '#39ff88', 20);
    sounds.waveClear();
  },
  onGameOver(score, wave, reason) {
    sounds.gameOver();
    announce(`Game over. Destroyed by ${reason}. Final score ${score}, wave ${wave}. Press R to fly again.`);
  },
});

// ---- screenshot staging: ?shot=action|storm|gameover freezes a composed frame
const shot = readShotParam();
const frozenShot = shot === 'action' || shot === 'storm' || shot === 'gameover';
if (shot) stageShot(world, shot);

// ---- canvas scaling: keep the 960x640 arena, letterboxed, always crisp
function fitCanvas() {
  const scale = Math.min(window.innerWidth / ARENA_W, window.innerHeight / ARENA_H);
  const cssW = Math.floor(ARENA_W * scale);
  const cssH = Math.floor(ARENA_H * scale);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  canvas.width = Math.floor(ARENA_W * dpr);
  canvas.height = Math.floor(ARENA_H * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function announce(text) {
  statusEl.textContent = text;
}

// ---- state machine ---------------------------------------------------------

function handleActions() {
  const action = input.consumeAction();
  if (action.mute) {
    const muted = sounds.toggleMute();
    announce(muted ? 'Sound off.' : 'Sound on.');
  }
  const s = world.state;
  if (action.start) {
    sounds.unlock();
    if (s.phase === 'title' || s.phase === 'gameover') {
      sounds.launch();
      world.startRun();
      announce('Wave 1. Dodge the red, collect the light, graze for combo.');
    } else if (s.phase === 'paused') {
      world.resume();
    }
  }
  if (action.restart) {
    sounds.unlock();
    if (s.phase !== 'title') {
      sounds.launch();
      world.startRun();
      announce('Restarted. Wave 1.');
    }
  }
  if (action.pause) {
    if (s.phase === 'playing') { world.pause(); announce('Paused.'); }
    else if (s.phase === 'paused') world.resume();
  }
}

// ---- frame loop ------------------------------------------------------------

let lastNow = performance.now();
let statusClock = 0;

function frame(now) {
  const dt = Math.min((now - lastNow) / 1000, 0.1);
  lastNow = now;
  handleActions();
  const s = world.state;
  if (!frozenShot) {
    if (s.phase === 'playing') {
      const steering = input.readSteering(now);
      world.update(steering, dt);
    } else if (s.phase === 'title') {
      world.updateTitleDrift(dt);
    }
    particles.update(dt);
  }
  // Frozen shots render one fixed clock so every frame is the same picture.
  const clock = frozenShot ? s.time : s.time;
  renderer.draw(s, particles, clock);
  statusClock += dt;
  if (statusClock > 0.5 && s.phase === 'playing') {
    statusClock = 0;
    announce(`Score ${s.score}. Wave ${s.wave}. ${s.lives} lives. Combo times ${s.combo.toFixed(2)}.`);
  }
  requestAnimationFrame(frame);
}

// ---- headless self-test: ?selftest=1 plays a scripted run -----------------
// Drives the world directly (no DOM events needed) and reports into
// document.title: SELFTEST PASS/FAIL plus the numbers it observed.
function runSelfTest() {
  const results = [];
  const check = (name, ok) => results.push(`${name}:${ok ? 'PASS' : 'FAIL'}`);
  const steer = { x: 0, y: 0, source: 'keys' };
  world.startRun();
  check('starts-playing', world.state.phase === 'playing');
  // Move: steering must change the ship in one frame.
  const x0 = world.state.ship.x;
  world.update({ x: 1, y: 0, source: 'keys' }, 1 / 60);
  check('ship-moves-same-frame', world.state.ship.x > x0);
  // Collect: put an orb on the ship and step once.
  world.state.orbs.push({ x: world.state.ship.x, y: world.state.ship.y, radius: 10, bob: 0, bornAt: 0 });
  const score0 = world.state.score;
  world.update(steer, 1 / 60);
  check('orb-scores', world.state.score > score0 && world.state.orbsCollected === 1);
  // Near miss: park a mine 40px off the ship — inside the graze ring (30–56px),
  // outside the hit radius (30px).
  world.state.hazards.push({
    kind: 'mine', x: world.state.ship.x + 40, y: world.state.ship.y, vx: 0, vy: 0,
    radius: 17, spin: 0, angle: 0, grazed: false, bornAt: 0, hue: 318,
  });
  const nm0 = world.state.nearMisses;
  world.update(steer, 1 / 60);
  check('graze-builds-combo', world.state.nearMisses > nm0 && world.state.combo > 1);
  // Hit: park a mine on the ship; lives must drop and the reason must be set.
  world.state.invulnerable = 0;
  world.state.hazards.push({
    kind: 'mine', x: world.state.ship.x, y: world.state.ship.y, vx: 0, vy: 0,
    radius: 17, spin: 0, angle: 0, grazed: false, bornAt: 0, hue: 318,
  });
  const lives0 = world.state.lives;
  world.update(steer, 1 / 60);
  check('hit-costs-a-life', world.state.lives === lives0 - 1);
  // Burn the remaining lives the same way: the run must end with a reason.
  world.state.invulnerable = 0;
  world.state.lives = 1;
  world.state.hazards.push({
    kind: 'mine', x: world.state.ship.x, y: world.state.ship.y, vx: 0, vy: 0,
    radius: 17, spin: 0, angle: 0, grazed: false, bornAt: 0, hue: 318,
  });
  world.update(steer, 1 / 60);
  check('last-life-ends-run', world.state.phase === 'gameover');
  check('death-reason-recorded', world.state.deathReason === 'SPIKE MINE');
  check('final-score-kept', world.state.score > 0);
  // Wave advance: force the wave timer past its end (update clamps dt to 1/20,
  // so step three times to cross 25s).
  world.startRun();
  world.state.waveTime = 24.9;
  world.update(steer, 0.2);
  world.update(steer, 0.2);
  world.update(steer, 0.2);
  check('wave-advances', world.state.wave === 2);
  // Instant restart from game over.
  world.state.lives = 1;
  world.state.invulnerable = 0;
  world.state.hazards.push({
    kind: 'mine', x: world.state.ship.x, y: world.state.ship.y, vx: 0, vy: 0,
    radius: 17, spin: 0, angle: 0, grazed: false, bornAt: 0, hue: 318,
  });
  world.update(steer, 1 / 60);
  world.startRun();
  check('instant-restart', world.state.phase === 'playing' && world.state.score === 0 && world.state.lives === 3);
  const failed = results.filter((r) => r.endsWith('FAIL')).length;
  const summary = `SELFTEST ${failed === 0 ? 'PASS' : 'FAIL'} ${results.join(' ')}`;
  document.title = summary;
  statusEl.textContent = summary;
  return summary;
}

if (new URLSearchParams(window.location.search).get('selftest') === '1') {
  runSelfTest();
}

// Expose a small handle for headless play-testing and debugging.
window.__neonDrift = { world, version: 'neon-drift-1.0.0' };

requestAnimationFrame(frame);
