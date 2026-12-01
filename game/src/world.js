// world.js — one job: the game itself. Entities, waves, collisions, scoring.
//
// NEON DRIFT: pilot the drift-ship through a neon arena. Dodge spike mines,
// laser bars and seeker drones; collect energy orbs. Grazing a hazard (a near
// miss) builds the combo multiplier — risk pays. Three lives. Each wave lasts
// 25 seconds and escalates: faster hazards, denser patterns, new enemy types.

export const ARENA_W = 960;
export const ARENA_H = 640;
export const WAVE_SECONDS = 25;
export const MAX_LIVES = 3;

const ORB_POINTS = 10;
const NEAR_MISS_POINTS = 5;
const POWERUP_POINTS = 25;
const SHIP_RADIUS = 13;
const COMBO_MAX = 5;
const COMBO_DECAY_SECONDS = 4;

export const HAZARD_LABEL = {
  mine: 'SPIKE MINE',
  laser: 'LASER BAR',
  seeker: 'SEEKER DRONE',
};

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function rand(lo, hi) { return lo + Math.random() * (hi - lo); }
function dist2(ax, ay, bx, by) { const dx = ax - bx; const dy = ay - by; return dx * dx + dy * dy; }

export function createWorld(events) {
  // events: { onCollect, onNearMiss, onHit, onShieldSave, onPowerUp, onWaveStart, onWaveClear, onGameOver }
  const state = {
    phase: 'title', // title | playing | paused | dying | gameover
    score: 0,
    best: 0,
    lives: MAX_LIVES,
    wave: 1,
    waveTime: 0, // seconds into the current wave
    combo: 1,
    comboTimer: 0,
    kills: 0,
    orbsCollected: 0,
    nearMisses: 0,
    shield: false,
    magnet: 0, // seconds remaining
    slowmo: 0, // seconds remaining
    invulnerable: 0, // seconds remaining
    deathReason: '',
    deathAt: 0,
    time: 0,
    ship: { x: ARENA_W / 2, y: ARENA_H - 90, vx: 0, vy: 0, angle: -Math.PI / 2, trail: [] },
    hazards: [],
    orbs: [],
    powerups: [],
    spawnClock: 0,
    orbClock: 0,
    powerClock: 14,
    banner: '',
    bannerUntil: 0,
  };

  function showBanner(text, seconds = 2.2) {
    state.banner = text;
    state.bannerUntil = state.time + seconds;
  }

  function resetRun() {
    state.score = 0;
    state.lives = MAX_LIVES;
    state.wave = 1;
    state.waveTime = 0;
    state.combo = 1;
    state.comboTimer = 0;
    state.kills = 0;
    state.orbsCollected = 0;
    state.nearMisses = 0;
    state.shield = false;
    state.magnet = 0;
    state.slowmo = 0;
    state.invulnerable = 0;
    state.deathReason = '';
    state.hazards.length = 0;
    state.orbs.length = 0;
    state.powerups.length = 0;
    state.spawnClock = 0;
    state.orbClock = 0;
    state.powerClock = 14;
    state.ship.x = ARENA_W / 2;
    state.ship.y = ARENA_H - 90;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.trail.length = 0;
  }

  function startRun() {
    resetRun();
    state.phase = 'playing';
    events.onWaveStart(1);
    showBanner('WAVE 1 — MINES DRIFTING IN');
  }

  function endRun(reasonLabel) {
    state.phase = 'gameover';
    state.deathReason = reasonLabel;
    state.deathAt = state.time;
    if (state.score > state.best) state.best = state.score;
    events.onGameOver(state.score, state.wave, reasonLabel);
  }

  // ---- spawning -----------------------------------------------------------

  function spawnMine() {
    const speed = 55 + state.wave * 9 + rand(0, 30);
    state.hazards.push({
      kind: 'mine', x: rand(30, ARENA_W - 30), y: -24,
      vx: rand(-26, 26), vy: speed, radius: 17,
      spin: rand(-2.4, 2.4), angle: rand(0, Math.PI * 2),
      grazed: false, bornAt: state.time, hue: 318,
    });
  }

  function spawnMineStream() {
    const baseX = rand(90, ARENA_W - 90);
    for (let i = 0; i < 4; i++) {
      state.hazards.push({
        kind: 'mine', x: clamp(baseX + (i - 1.5) * 46, 30, ARENA_W - 30), y: -24 - i * 44,
        vx: 0, vy: 70 + state.wave * 9, radius: 16,
        spin: rand(-2, 2), angle: rand(0, Math.PI * 2),
        grazed: false, bornAt: state.time, hue: 318,
      });
    }
  }

  function spawnLaserBar() {
    const fromLeft = Math.random() < 0.5;
    const y = rand(90, ARENA_H - 90);
    state.hazards.push({
      kind: 'laser', x: fromLeft ? -140 : ARENA_W + 140, y,
      vx: (fromLeft ? 1 : -1) * (150 + state.wave * 14), vy: 0,
      radius: 15, length: rand(150, 240), angle: 0,
      grazed: false, bornAt: state.time, hue: 0,
    });
  }

  function spawnSeeker() {
    const edge = Math.floor(rand(0, 4));
    let x, y;
    if (edge === 0) { x = rand(0, ARENA_W); y = -20; }
    else if (edge === 1) { x = rand(0, ARENA_W); y = ARENA_H + 20; }
    else if (edge === 2) { x = -20; y = rand(0, ARENA_H); }
    else { x = ARENA_W + 20; y = rand(0, ARENA_H); }
    state.hazards.push({
      kind: 'seeker', x, y, vx: 0, vy: 0, radius: 15,
      angle: 0, spin: 0, grazed: false, bornAt: state.time, hue: 265,
      life: 7,
    });
  }

  function spawnOrbCluster() {
    const cx = rand(70, ARENA_W - 70);
    const cy = rand(70, ARENA_H - 70);
    const n = 3 + Math.floor(rand(0, 3));
    for (let i = 0; i < n; i++) {
      state.orbs.push({
        x: clamp(cx + rand(-70, 70), 24, ARENA_W - 24),
        y: clamp(cy + rand(-50, 50), 24, ARENA_H - 24),
        radius: 10, bob: rand(0, Math.PI * 2), bornAt: state.time,
      });
    }
  }

  function spawnPowerUp() {
    const kinds = ['shield', 'magnet', 'slow'];
    const kind = kinds[Math.floor(rand(0, kinds.length))];
    state.powerups.push({
      kind, x: rand(60, ARENA_W - 60), y: -18, vy: 42,
      radius: 14, bornAt: state.time,
    });
  }

  function spawnStormRing() {
    // A ring of mines bursts in from every edge at once — the wave-3+ signature.
    const n = 8 + state.wave;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const x = ARENA_W / 2 + Math.cos(a) * (ARENA_W / 2 + 40);
      const y = ARENA_H / 2 + Math.sin(a) * (ARENA_H / 2 + 40);
      state.hazards.push({
        kind: 'mine',
        x: clamp(x, -30, ARENA_W + 30), y: clamp(y, -30, ARENA_H + 30),
        vx: -Math.cos(a) * (60 + state.wave * 6),
        vy: -Math.sin(a) * (60 + state.wave * 6),
        radius: 15, spin: rand(-3, 3), angle: rand(0, Math.PI * 2),
        grazed: false, bornAt: state.time, hue: 318,
      });
    }
  }

  function waveSpawnTick(dt) {
    state.spawnClock -= dt;
    if (state.spawnClock > 0) return;
    const wave = state.wave;
    const interval = Math.max(0.55, 1.5 - wave * 0.09);
    state.spawnClock = interval * rand(0.75, 1.25);
    const roll = Math.random();
    if (wave >= 3 && roll < 0.16) spawnStormRing();
    else if (wave >= 4 && roll < 0.38) spawnSeeker();
    else if (wave >= 2 && roll < 0.58) spawnLaserBar();
    else if (wave >= 2 && roll < 0.78) spawnMineStream();
    else spawnMine();
  }

  // ---- scoring ------------------------------------------------------------

  function addCombo() {
    state.combo = Math.min(COMBO_MAX, state.combo + 0.25);
    state.comboTimer = COMBO_DECAY_SECONDS;
  }

  function scoreOrb(orb) {
    const points = Math.round(ORB_POINTS * state.combo);
    state.score += points;
    state.orbsCollected++;
    addCombo();
    events.onCollect(orb.x, orb.y, points, state.combo);
  }

  function scoreNearMiss(hazard) {
    if (hazard.grazed) return;
    hazard.grazed = true;
    const points = Math.round(NEAR_MISS_POINTS * state.combo);
    state.score += points;
    state.nearMisses++;
    addCombo();
    events.onNearMiss(hazard.x, hazard.y, points, state.combo);
  }

  function applyPowerUp(p) {
    state.score += POWERUP_POINTS;
    if (p.kind === 'shield') state.shield = true;
    else if (p.kind === 'magnet') state.magnet = 9;
    else state.slowmo = 7;
    events.onPowerUp(p.x, p.y, p.kind, POWERUP_POINTS);
  }

  // ---- damage -------------------------------------------------------------

  function shipHit(hazard) {
    if (state.invulnerable > 0) return;
    if (state.shield) {
      state.shield = false;
      state.invulnerable = 1.6;
      events.onShieldSave(state.ship.x, state.ship.y);
      removeHazard(hazard);
      return;
    }
    state.lives--;
    state.combo = 1;
    state.comboTimer = 0;
    events.onHit(state.ship.x, state.ship.y, HAZARD_LABEL[hazard.kind]);
    removeHazard(hazard);
    if (state.lives <= 0) {
      endRun(HAZARD_LABEL[hazard.kind]);
    } else {
      state.invulnerable = 2.2;
      state.ship.x = ARENA_W / 2;
      state.ship.y = ARENA_H - 90;
      state.ship.vx = 0;
      state.ship.vy = 0;
      showBanner(`HIT BY ${HAZARD_LABEL[hazard.kind]} — ${state.lives} ${state.lives === 1 ? 'LIFE' : 'LIVES'} LEFT`, 2.4);
    }
  }

  function removeHazard(hazard) {
    const i = state.hazards.indexOf(hazard);
    if (i >= 0) state.hazards.splice(i, 1);
  }

  // ---- per-frame update ---------------------------------------------------

  function updateShip(steering, dt) {
    const ship = state.ship;
    const accel = 2600;
    const maxSpeed = 430;
    if (steering.source === 'pointer') {
      // Ease toward the pointer: strong pull, same-frame start.
      const dx = steering.x - ship.x;
      const dy = steering.y - ship.y;
      const d = Math.hypot(dx, dy);
      if (d > 4) {
        const pull = Math.min(1, d / 90);
        ship.vx += (dx / d) * accel * pull * dt * 1.6;
        ship.vy += (dy / d) * accel * pull * dt * 1.6;
      }
    } else {
      ship.vx += steering.x * accel * dt;
      ship.vy += steering.y * accel * dt;
    }
    // Damping keeps the ship crisp: it stops within a frame or two of release.
    const damp = Math.max(0, 1 - 7.5 * dt);
    ship.vx *= damp;
    ship.vy *= damp;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > maxSpeed) {
      ship.vx = (ship.vx / speed) * maxSpeed;
      ship.vy = (ship.vy / speed) * maxSpeed;
    }
    ship.x = clamp(ship.x + ship.vx * dt, 20, ARENA_W - 20);
    ship.y = clamp(ship.y + ship.vy * dt, 20, ARENA_H - 20);
    if (speed > 40) ship.angle = Math.atan2(ship.vy, ship.vx);
    ship.trail.push({ x: ship.x, y: ship.y, age: 0 });
    if (ship.trail.length > 14) ship.trail.shift();
    for (const t of ship.trail) t.age += dt;
  }

  function updateHazards(dt) {
    const ship = state.ship;
    const slow = state.slowmo > 0 ? 0.45 : 1;
    for (let i = state.hazards.length - 1; i >= 0; i--) {
      const h = state.hazards[i];
      if (h.kind === 'seeker') {
        h.life -= dt;
        const dx = ship.x - h.x;
        const dy = ship.y - h.y;
        const d = Math.hypot(dx, dy) || 1;
        const thrust = 210 + state.wave * 6;
        h.vx += (dx / d) * thrust * dt;
        h.vy += (dy / d) * thrust * dt;
        const hs = Math.hypot(h.vx, h.vy);
        const hmax = 165 + state.wave * 7;
        if (hs > hmax) { h.vx = (h.vx / hs) * hmax; h.vy = (h.vy / hs) * hmax; }
        h.angle = Math.atan2(h.vy, h.vx);
        if (h.life <= 0) { state.hazards.splice(i, 1); continue; }
      } else {
        h.x += h.vx * dt * slow;
        h.y += h.vy * dt * slow;
        h.angle += (h.spin || 0) * dt * slow;
      }
      // Out of the arena: gone.
      if (h.x < -180 || h.x > ARENA_W + 180 || h.y < -180 || h.y > ARENA_H + 180) {
        state.hazards.splice(i, 1);
        continue;
      }
      // Collision and graze, measured against the ship's circle.
      const rr = h.radius + SHIP_RADIUS;
      const d2 = dist2(h.x, h.y, ship.x, ship.y);
      if (d2 < rr * rr) {
        if (state.phase === 'playing') shipHit(h);
        if (state.phase !== 'playing') return;
        continue;
      }
      const grazeR = rr + 26;
      if (d2 < grazeR * grazeR && state.phase === 'playing') scoreNearMiss(h);
    }
  }

  function updateOrbs(dt) {
    const ship = state.ship;
    for (let i = state.orbs.length - 1; i >= 0; i--) {
      const o = state.orbs[i];
      o.bob += dt * 2.4;
      if (state.magnet > 0) {
        const dx = ship.x - o.x;
        const dy = ship.y - o.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 260) {
          o.x += (dx / d) * 340 * dt;
          o.y += (dy / d) * 340 * dt;
        }
      }
      if (dist2(o.x, o.y, ship.x, ship.y) < (o.radius + SHIP_RADIUS + 4) ** 2) {
        scoreOrb(o);
        state.orbs.splice(i, 1);
      }
    }
  }

  function updatePowerUps(dt) {
    const ship = state.ship;
    for (let i = state.powerups.length - 1; i >= 0; i--) {
      const p = state.powerups[i];
      p.y += p.vy * dt;
      if (p.y > ARENA_H + 30) { state.powerups.splice(i, 1); continue; }
      if (dist2(p.x, p.y, ship.x, ship.y) < (p.radius + SHIP_RADIUS + 4) ** 2) {
        applyPowerUp(p);
        state.powerups.splice(i, 1);
      }
    }
  }

  function updateWave(dt) {
    state.waveTime += dt;
    if (state.waveTime >= WAVE_SECONDS) {
      const bonus = 50 * state.wave;
      state.score += bonus;
      state.wave++;
      state.waveTime = 0;
      state.hazards.length = 0;
      events.onWaveClear(state.wave - 1, bonus);
      events.onWaveStart(state.wave);
      const names = { 2: 'LASER BARS SWEEPING IN', 3: 'STORM RINGS INCOMING', 4: 'SEEKER DRONES HUNTING', 5: 'FULL NEON STORM' };
      showBanner(`WAVE ${state.wave} — ${names[state.wave] || 'FASTER. DENSER. MEANER.'}`);
      spawnOrbCluster();
    }
  }

  function update(steering, rawDt) {
    const dt = Math.min(rawDt, 1 / 20);
    state.time += dt;
    if (state.phase !== 'playing') return;
    if (state.invulnerable > 0) state.invulnerable -= dt;
    if (state.magnet > 0) state.magnet -= dt;
    if (state.slowmo > 0) state.slowmo -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }
    updateShip(steering, dt);
    updateHazards(dt);
    if (state.phase !== 'playing') return;
    updateOrbs(dt);
    updatePowerUps(dt);
    state.orbClock -= dt;
    if (state.orbClock <= 0) {
      state.orbClock = rand(2.2, 3.6);
      spawnOrbCluster();
    }
    state.powerClock -= dt;
    if (state.powerClock <= 0) {
      state.powerClock = rand(13, 18);
      spawnPowerUp();
    }
    waveSpawnTick(dt);
    updateWave(dt);
  }

  // ---- demo drift behind the title screen ---------------------------------

  function updateTitleDrift(dt) {
    state.time += dt;
    state.spawnClock -= dt;
    if (state.spawnClock <= 0) {
      state.spawnClock = 0.9;
      spawnMine();
    }
    for (let i = state.hazards.length - 1; i >= 0; i--) {
      const h = state.hazards[i];
      h.y += h.vy * dt * 0.5;
      h.angle += h.spin * dt * 0.5;
      if (h.y > ARENA_H + 40) state.hazards.splice(i, 1);
    }
    if (state.orbs.length < 3 && Math.random() < 0.02) spawnOrbCluster();
    for (const o of state.orbs) o.bob += dt * 2;
  }

  return {
    state,
    startRun,
    update,
    updateTitleDrift,
    pause() { if (state.phase === 'playing') state.phase = 'paused'; },
    resume() { if (state.phase === 'paused') state.phase = 'playing'; },
    toTitle() {
      resetRun();
      state.phase = 'title';
    },
    bannerActive() { return state.time < state.bannerUntil; },
    waveProgress() { return clamp(state.waveTime / WAVE_SECONDS, 0, 1); },
    timeUntilNextWave() { return Math.max(0, WAVE_SECONDS - state.waveTime); },
  };
}
