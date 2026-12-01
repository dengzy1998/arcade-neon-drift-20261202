// shots.js — one job: stage deterministic frames for real-render screenshots.
//
// ?shot=action | storm | gameover freezes the world in a composed, busy state
// so a screenshot captures the game at its best. These are real renders of
// the game's own code — the stager only sets positions and scores, then the
// normal renderer draws the frame. No shot parameter: the game plays normally.

import { ARENA_W, ARENA_H } from './world.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function stageMine(hazards, rnd, x, y, vx, vy) {
  hazards.push({
    kind: 'mine', x, y, vx, vy, radius: 17,
    spin: rnd() * 4 - 2, angle: rnd() * Math.PI * 2,
    grazed: false, bornAt: 0, hue: 318,
  });
}

function stageSeeker(hazards, x, y, vx, vy) {
  hazards.push({
    kind: 'seeker', x, y, vx, vy, radius: 15,
    angle: Math.atan2(vy, vx), spin: 0, grazed: false, bornAt: 0, hue: 265, life: 5.5,
  });
}

function stageLaser(hazards, x, y, vx, length) {
  hazards.push({
    kind: 'laser', x, y, vx, vy: 0, radius: 15, length,
    angle: 0, grazed: false, bornAt: 0, hue: 0,
  });
}

function stageOrb(orbs, x, y, i) {
  orbs.push({ x, y, radius: 10, bob: i * 0.9, bornAt: 0 });
}

// Stage a busy mid-action frame: wave 4, combo live, shield banked, mines,
// lasers and seekers all on screen, orbs in reach, one power-up falling.
export function stageActionFrame(world) {
  const s = world.state;
  world.startRun();
  s.wave = 4;
  s.waveTime = 11.4;
  s.score = 1280;
  s.combo = 3.5;
  s.comboTimer = 3.1;
  s.lives = 2;
  s.shield = true;
  s.orbsCollected = 31;
  s.nearMisses = 17;
  const rnd = mulberry32(20261202);
  s.ship.x = ARENA_W / 2 - 40;
  s.ship.y = ARENA_H - 150;
  s.ship.vx = 180;
  s.ship.vy = -60;
  s.ship.angle = -0.4;
  // A mine stream the ship just threaded, one mine a hair away (graze!).
  stageMine(s.hazards, rnd, 430, 380, -10, 95);
  stageMine(s.hazards, rnd, 520, 330, 8, 88);
  stageMine(s.hazards, rnd, 610, 300, -14, 102);
  stageMine(s.hazards, rnd, 250, 210, 20, 80);
  stageMine(s.hazards, rnd, 760, 180, -22, 92);
  stageMine(s.hazards, rnd, 120, 420, 15, 85);
  stageSeeker(s.hazards, 820, 420, -90, -40);
  stageSeeker(s.hazards, 130, 140, 70, 60);
  stageLaser(s.hazards, 300, 540, 170, 210);
  stageLaser(s.hazards, 700, 130, -190, 180);
  // Orb trail curving away from the ship — the next thing to chase.
  stageOrb(s.orbs, 500, 430, 0);
  stageOrb(s.orbs, 545, 400, 1);
  stageOrb(s.orbs, 585, 365, 2);
  stageOrb(s.orbs, 620, 325, 3);
  stageOrb(s.orbs, 340, 250, 4);
  stageOrb(s.orbs, 700, 470, 5);
  s.powerups.push({ kind: 'magnet', x: 660, y: 250, vy: 42, radius: 14, bornAt: 0 });
  s.time = 41.4;
  s.banner = 'WAVE 4 — SEEKER DRONES HUNTING';
  s.bannerUntil = s.time + 1.0; // frozen frame: hold the banner mid-display
}

// Stage the storm: wave 6, full combo, magnet + slow-mo live, a ring bursting in.
export function stageStormFrame(world) {
  const s = world.state;
  world.startRun();
  s.wave = 6;
  s.waveTime = 19.8;
  s.score = 4820;
  s.combo = 5;
  s.comboTimer = 3.8;
  s.lives = 3;
  s.shield = true;
  s.magnet = 6.2;
  s.slowmo = 4.1;
  s.orbsCollected = 58;
  s.nearMisses = 34;
  const rnd = mulberry32(77031);
  s.ship.x = ARENA_W / 2;
  s.ship.y = ARENA_H / 2 + 40;
  s.ship.vx = -120;
  s.ship.vy = 40;
  s.ship.angle = Math.PI - 0.3;
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    stageMine(s.hazards, rnd,
      ARENA_W / 2 + Math.cos(a) * 330, ARENA_H / 2 + Math.sin(a) * 250,
      -Math.cos(a) * 70, -Math.sin(a) * 70);
  }
  stageSeeker(s.hazards, 180, 500, 90, -70);
  stageSeeker(s.hazards, 800, 150, -80, 70);
  stageLaser(s.hazards, 480, 120, 200, 230);
  stageLaser(s.hazards, 480, 540, -180, 200);
  stageOrb(s.orbs, 420, 300, 0);
  stageOrb(s.orbs, 470, 270, 1);
  stageOrb(s.orbs, 520, 300, 2);
  stageOrb(s.orbs, 570, 340, 3);
  stageOrb(s.orbs, 380, 380, 4);
  stageOrb(s.orbs, 600, 420, 5);
  stageOrb(s.orbs, 300, 200, 6);
  s.powerups.push({ kind: 'slow', x: 700, y: 200, vy: 42, radius: 14, bornAt: 0 });
  s.time = 129.8;
  s.banner = 'WAVE 6 — FULL NEON STORM';
  s.bannerUntil = s.time + 1.0; // frozen frame: hold the banner mid-display
}

// Stage the game-over panel with a finished run behind it.
export function stageGameOverFrame(world) {
  const s = world.state;
  world.startRun();
  s.score = 4820;
  s.best = 4820;
  s.wave = 7;
  s.lives = 0;
  s.orbsCollected = 58;
  s.nearMisses = 34;
  s.combo = 1;
  s.ship.x = ARENA_W / 2;
  s.ship.y = ARENA_H / 2 + 60;
  const rnd = mulberry32(9911);
  stageMine(s.hazards, rnd, 300, 180, 0, 60);
  stageMine(s.hazards, rnd, 660, 220, 0, 55);
  stageSeeker(s.hazards, 760, 430, -60, -30);
  s.phase = 'gameover';
  s.deathReason = 'SEEKER DRONE';
  s.deathAt = s.time;
}

export function readShotParam() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}

export function stageShot(world, shot) {
  if (shot === 'action') stageActionFrame(world);
  else if (shot === 'storm') stageStormFrame(world);
  else if (shot === 'gameover') stageGameOverFrame(world);
  // 'title' and anything else: the plain title screen, no staging.
}
