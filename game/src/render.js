// render.js — one job: draw everything the player sees.
//
// Canvas 2D, neon-on-dark: a perspective grid arena, a glowing drift-ship,
// spiky mines, sweeping laser bars, hunting seekers, pulsing orbs, and a HUD
// that never hides — SCORE top centre, lives top-left, WAVE top-right, and a
// game-over panel that states the final score and the exact cause of death.

import { ARENA_W, ARENA_H, HAZARD_LABEL } from './world.js';

const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
const CYAN = '#2ee6ff';
const MAGENTA = '#ff2e88';
const AMBER = '#ffb347';
const GREEN = '#39ff88';
const VIOLET = '#b26bff';

function drawNeonGrid(ctx, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(46, 230, 255, 0.07)';
  ctx.lineWidth = 1;
  const step = 48;
  for (let x = step; x < ARENA_W; x += step) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ARENA_H); ctx.stroke();
  }
  for (let y = step; y < ARENA_H; y += step) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(ARENA_W, y); ctx.stroke();
  }
  // Slow pulse along the arena border — the eye always knows the edge.
  const pulse = 0.35 + 0.18 * Math.sin(time * 1.6);
  ctx.strokeStyle = `rgba(46, 230, 255, ${pulse})`;
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, ARENA_W - 3, ARENA_H - 3);
  ctx.restore();
}

function drawShipShape(ctx, x, y, angle, radius, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(radius + 4, 0);
  ctx.lineTo(-radius * 0.8, radius * 0.75);
  ctx.lineTo(-radius * 0.35, 0);
  ctx.lineTo(-radius * 0.8, -radius * 0.75);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, world, time) {
  const ship = world.ship;
  const blink = world.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  // Engine trail.
  ctx.save();
  for (let i = 0; i < ship.trail.length; i++) {
    const t = ship.trail[i];
    const a = (i / ship.trail.length) * 0.35;
    ctx.globalAlpha = a;
    ctx.fillStyle = CYAN;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 3 + (i / ship.trail.length) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (blink) return; // invulnerability blink: the ship flickers, never vanishes long
  // Engine flame, flickering with speed.
  const speed = Math.hypot(ship.vx, ship.vy);
  const flame = 8 + Math.random() * 6 + speed * 0.02;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(-12 - flame, 5);
  ctx.lineTo(-12 - flame, -5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Shield ring when a shield is banked.
  if (world.shield) {
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.2 * Math.sin(time * 5);
    ctx.strokeStyle = '#7ee7ff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.shadowColor = CYAN;
  ctx.shadowBlur = 16;
  drawShipShape(ctx, ship.x, ship.y, ship.angle, 13, '#d9fbff');
  ctx.restore();
  // Cockpit dot.
  ctx.save();
  ctx.fillStyle = MAGENTA;
  ctx.beginPath();
  ctx.arc(ship.x + Math.cos(ship.angle) * 5, ship.y + Math.sin(ship.angle) * 5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSpikeMine(ctx, h, time) {
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.rotate(h.angle);
  ctx.shadowColor = MAGENTA;
  ctx.shadowBlur = 14;
  // Spiked body: 8 teeth around a core.
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const a2 = a + Math.PI / 8;
    ctx.lineTo(Math.cos(a) * (h.radius + 7), Math.sin(a) * (h.radius + 7));
    ctx.lineTo(Math.cos(a2) * (h.radius - 2), Math.sin(a2) * (h.radius - 2));
  }
  ctx.closePath();
  ctx.fillStyle = '#3d0a24';
  ctx.fill();
  ctx.strokeStyle = MAGENTA;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, h.radius - 6, 0, Math.PI * 2);
  ctx.fillStyle = '#ff5c9d';
  ctx.fill();
  // Hot core that pulses — the nearest threat is the brightest thing on screen.
  const pulse = 0.7 + 0.3 * Math.sin(time * 6 + h.bornAt);
  ctx.globalAlpha = pulse;
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
}

function drawLaserBar(ctx, h, time) {
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.shadowColor = '#ff3b30';
  ctx.shadowBlur = 18;
  const flicker = 0.75 + 0.25 * Math.sin(time * 14);
  ctx.globalAlpha = flicker;
  // Bar body with hazard chevrons.
  ctx.fillStyle = '#ff3b30';
  ctx.fillRect(-h.length / 2, -h.radius, h.length, h.radius * 2);
  ctx.fillStyle = '#ffd23c';
  for (let x = -h.length / 2 + 12; x < h.length / 2 - 12; x += 30) {
    ctx.beginPath();
    ctx.moveTo(x, -h.radius + 3);
    ctx.lineTo(x + 9, 0);
    ctx.lineTo(x, h.radius - 3);
    ctx.lineTo(x + 5, 0);
    ctx.closePath();
    ctx.fill();
  }
  // Glowing end caps.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-h.length / 2, 0, 6, 0, Math.PI * 2);
  ctx.arc(h.length / 2, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSeeker(ctx, h, time) {
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.rotate(h.angle);
  ctx.shadowColor = VIOLET;
  ctx.shadowBlur = 14;
  // Arrowhead hunter with a scanning eye.
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, 12);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -12);
  ctx.closePath();
  ctx.fillStyle = '#2a1245';
  ctx.fill();
  ctx.strokeStyle = VIOLET;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const scan = 0.6 + 0.4 * Math.sin(time * 8 + h.bornAt);
  ctx.globalAlpha = scan;
  ctx.fillStyle = '#ff4d6d';
  ctx.beginPath();
  ctx.arc(6, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Lifetime ring: it burns out, so the player can wait it out.
  ctx.save();
  ctx.globalAlpha = 0.7;
  ctx.strokeStyle = VIOLET;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(h.x, h.y, 22, -Math.PI / 2, -Math.PI / 2 + (h.life / 7) * Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawOrb(ctx, o, time) {
  const bob = Math.sin(o.bob) * 2;
  const pulse = 0.8 + 0.2 * Math.sin(time * 4 + o.bornAt);
  ctx.save();
  ctx.translate(o.x, o.y + bob);
  ctx.shadowColor = CYAN;
  ctx.shadowBlur = 12;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#9ff3ff';
  ctx.beginPath();
  ctx.arc(0, 0, o.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, o.radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPowerUp(ctx, p, time) {
  const bob = Math.sin(time * 3 + p.bornAt) * 3;
  const colors = { shield: '#7ee7ff', magnet: MAGENTA, slow: AMBER };
  const labels = { shield: 'S', magnet: 'M', slow: 'T' };
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.shadowColor = colors[p.kind];
  ctx.shadowBlur = 14;
  ctx.fillStyle = 'rgba(5, 6, 15, 0.9)';
  ctx.strokeStyle = colors[p.kind];
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius + 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = colors[p.kind];
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labels[p.kind], 0, 1);
  ctx.restore();
  // Legend under the icon so the letter is never a mystery.
  ctx.save();
  ctx.font = `bold 10px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = colors[p.kind];
  const names = { shield: 'SHIELD', magnet: 'MAGNET', slow: 'SLOW-MO' };
  ctx.fillText(names[p.kind], p.x, p.y + bob + p.radius + 13);
  ctx.restore();
}

function drawHud(ctx, world, time) {
  const w = world;
  ctx.save();
  ctx.textBaseline = 'alphabetic';

  // SCORE — top centre, the biggest number on screen.
  ctx.textAlign = 'center';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = 'rgba(232, 246, 255, 0.75)';
  ctx.fillText('SCORE', ARENA_W / 2, 30);
  ctx.font = `bold 34px ${FONT}`;
  ctx.shadowColor = CYAN;
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(w.score).padStart(6, '0'), ARENA_W / 2, 62);
  ctx.shadowBlur = 0;

  // Combo meter under the score — risk pays, and the player sees it pay.
  if (w.combo > 1) {
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillStyle = AMBER;
    ctx.fillText(`COMBO ×${w.combo.toFixed(2).replace(/0$/, '')}`, ARENA_W / 2, 86);
    const barW = 120;
    ctx.fillStyle = 'rgba(255, 179, 71, 0.25)';
    ctx.fillRect(ARENA_W / 2 - barW / 2, 94, barW, 5);
    ctx.fillStyle = AMBER;
    ctx.fillRect(ARENA_W / 2 - barW / 2, 94, barW * (w.comboTimer / 4), 5);
  }

  // LIVES — top-left corner, counted as ship icons.
  ctx.textAlign = 'left';
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = 'rgba(232, 246, 255, 0.75)';
  ctx.fillText('LIVES', 18, 30);
  for (let i = 0; i < 3; i++) {
    const x = 30 + i * 30;
    const y = 52;
    if (i < w.lives) {
      ctx.save();
      ctx.shadowColor = CYAN;
      ctx.shadowBlur = 8;
      drawShipShape(ctx, x, y, 0, 10, '#d9fbff');
      ctx.restore();
    } else {
      ctx.save();
      ctx.globalAlpha = 0.3;
      drawShipShape(ctx, x, y, 0, 10, '#5a6b7d');
      ctx.restore();
    }
  }
  if (w.shield) {
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillStyle = '#7ee7ff';
    ctx.fillText('◉ SHIELD READY', 18, 82);
  }

  // WAVE — top-right corner, with a progress bar to the next wave.
  ctx.textAlign = 'right';
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = 'rgba(232, 246, 255, 0.75)';
  ctx.fillText('WAVE', ARENA_W - 18, 30);
  ctx.font = `bold 34px ${FONT}`;
  ctx.shadowColor = MAGENTA;
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(w.wave), ARENA_W - 18, 62);
  ctx.shadowBlur = 0;
  const barW = 110;
  ctx.fillStyle = 'rgba(255, 46, 136, 0.3)';
  ctx.fillRect(ARENA_W - 18 - barW, 72, barW, 5);
  ctx.fillStyle = MAGENTA;
  ctx.fillRect(ARENA_W - 18 - barW, 72, barW * (w.waveTime / 25), 5);
  ctx.font = `bold 11px ${FONT}`;
  ctx.fillStyle = 'rgba(232, 246, 255, 0.7)';
  ctx.fillText(`NEXT WAVE ${Math.ceil(25 - w.waveTime)}s`, ARENA_W - 18, 92);

  // Active power-up timers — bottom-left.
  ctx.textAlign = 'left';
  let py = ARENA_H - 44;
  if (w.magnet > 0) {
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillStyle = MAGENTA;
    ctx.fillText(`◆ MAGNET ${Math.ceil(w.magnet)}s`, 18, py);
    py -= 20;
  }
  if (w.slowmo > 0) {
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillStyle = AMBER;
    ctx.fillText(`◆ SLOW-MO ${Math.ceil(w.slowmo)}s`, 18, py);
    py -= 20;
  }
  // Controls reminder — bottom-right, small and out of the way.
  ctx.textAlign = 'right';
  ctx.font = `11px ${FONT}`;
  ctx.fillStyle = 'rgba(232, 246, 255, 0.45)';
  ctx.fillText('ARROWS / WASD / MOUSE — MOVE · P PAUSE · R RESTART · M MUTE', ARENA_W - 18, ARENA_H - 16);

  // Wave banner — centre, big, impossible to miss.
  if (w.banner && w.time < w.bannerUntil) {
    const age = w.time - (w.bannerUntil - 2.2);
    const a = age < 0.25 ? age / 0.25 : age > 1.8 ? Math.max(0, (2.2 - age) / 0.4) : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.textAlign = 'center';
    ctx.font = `bold 30px ${FONT}`;
    ctx.shadowColor = MAGENTA;
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(w.banner, ARENA_W / 2, 172);
    ctx.restore();
  }
  ctx.restore();
}

function drawTitle(ctx, world, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 6, 15, 0.55)';
  ctx.fillRect(0, 0, ARENA_W, ARENA_H);
  ctx.textAlign = 'center';
  // Title with a neon double-glow.
  ctx.font = `bold 84px ${FONT}`;
  ctx.shadowColor = CYAN;
  ctx.shadowBlur = 34;
  ctx.fillStyle = '#eafcff';
  ctx.fillText('NEON DRIFT', ARENA_W / 2, 210);
  ctx.shadowColor = MAGENTA;
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffd7ea';
  ctx.fillText('NEON DRIFT', ARENA_W / 2, 210);
  ctx.shadowBlur = 0;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillStyle = AMBER;
  ctx.fillText('DODGE THE MINES · GRAZE FOR GLORY · COLLECT THE LIGHT', ARENA_W / 2, 252);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = '#c8d8e8';
  ctx.fillText('One rule: don\'t touch the red. Near misses build your combo —', ARENA_W / 2, 306);
  ctx.fillText('the closer you fly, the more every orb is worth.', ARENA_W / 2, 330);
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = '#9ff3ff';
  ctx.fillText('ARROWS / WASD or MOUSE — steer    ·    P — pause    ·    R — restart', ARENA_W / 2, 384);
  ctx.fillStyle = '#c8d8e8';
  ctx.font = `14px ${FONT}`;
  ctx.fillText('S shield  ·  M magnet  ·  T slow-mo  —  grab the falling power-ups', ARENA_W / 2, 412);
  ctx.fillText('3 lives. Waves last 25 seconds and get faster, denser, meaner.', ARENA_W / 2, 436);
  // Pulsing start prompt.
  const pulse = 0.65 + 0.35 * Math.sin(time * 4);
  ctx.globalAlpha = pulse;
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('▶  CLICK OR PRESS ENTER TO LAUNCH  ◀', ARENA_W / 2, 510);
  ctx.globalAlpha = 1;
  if (world.best > 0) {
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillStyle = AMBER;
    ctx.fillText(`BEST SCORE  ${world.best.toLocaleString('en-US')}`, ARENA_W / 2, 548);
  }
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 6, 15, 0.72)';
  ctx.fillRect(0, 0, ARENA_W, ARENA_H);
  ctx.textAlign = 'center';
  ctx.font = `bold 52px ${FONT}`;
  ctx.shadowColor = CYAN;
  ctx.shadowBlur = 20;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PAUSED', ARENA_W / 2, ARENA_H / 2 - 10);
  ctx.shadowBlur = 0;
  ctx.font = `18px ${FONT}`;
  ctx.fillStyle = '#c8d8e8';
  ctx.fillText('Press P to resume · R to restart from wave 1', ARENA_W / 2, ARENA_H / 2 + 34);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 6, 15, 0.78)';
  ctx.fillRect(0, 0, ARENA_W, ARENA_H);
  // Panel.
  const pw = 620;
  const ph = 380;
  const px = (ARENA_W - pw) / 2;
  const py = (ARENA_H - ph) / 2;
  ctx.fillStyle = 'rgba(16, 10, 28, 0.92)';
  ctx.strokeStyle = MAGENTA;
  ctx.lineWidth = 2;
  ctx.shadowColor = MAGENTA;
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 14);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.textAlign = 'center';
  ctx.font = `bold 54px ${FONT}`;
  ctx.fillStyle = '#ff5c7a';
  ctx.shadowColor = '#ff2e88';
  ctx.shadowBlur = 16;
  ctx.fillText('GAME OVER', ARENA_W / 2, py + 78);
  ctx.shadowBlur = 0;
  // The exact cause of death — every death has a clear reason.
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillStyle = '#ffb3c2';
  ctx.fillText(`DESTROYED BY ${world.deathReason}`, ARENA_W / 2, py + 116);
  // Final score, the biggest number on the panel.
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = 'rgba(232, 246, 255, 0.75)';
  ctx.fillText('FINAL SCORE', ARENA_W / 2, py + 158);
  ctx.font = `bold 56px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = CYAN;
  ctx.shadowBlur = 16;
  ctx.fillText(world.score.toLocaleString('en-US'), ARENA_W / 2, py + 216);
  ctx.shadowBlur = 0;
  // Run stats.
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = '#c8d8e8';
  ctx.fillText(
    `WAVE REACHED ${world.wave}   ·   ORBS ${world.orbsCollected}   ·   NEAR MISSES ${world.nearMisses}`,
    ARENA_W / 2, py + 256,
  );
  if (world.score >= world.best && world.score > 0) {
    ctx.font = `bold 17px ${FONT}`;
    ctx.fillStyle = AMBER;
    ctx.fillText('★ NEW BEST SCORE ★', ARENA_W / 2, py + 288);
  } else if (world.best > 0) {
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = '#c8d8e8';
    ctx.fillText(`BEST  ${world.best.toLocaleString('en-US')}`, ARENA_W / 2, py + 288);
  }
  const pulse = 0.65 + 0.35 * Math.sin(performance.now() / 260);
  ctx.globalAlpha = pulse;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', ARENA_W / 2, py + 336);
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function draw(state, particles, time) {
    ctx.clearRect(0, 0, ARENA_W, ARENA_H);
    ctx.fillStyle = '#05060f';
    ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    drawNeonGrid(ctx, time);

    for (const o of state.orbs) drawOrb(ctx, o, time);
    for (const p of state.powerups) drawPowerUp(ctx, p, time);
    for (const h of state.hazards) {
      if (h.kind === 'mine') drawSpikeMine(ctx, h, time);
      else if (h.kind === 'laser') drawLaserBar(ctx, h, time);
      else drawSeeker(ctx, h, time);
    }
    particles.draw(ctx);

    if (state.phase !== 'title') drawShip(ctx, state, time);
    // On the title screen the ship idles in the bottom-left corner, clear of the text.
    if (state.phase === 'title') drawShip(ctx, { ...state, ship: { ...state.ship, x: 110, y: 566, vx: 0, vy: 0, angle: 0, trail: [] }, invulnerable: 0, shield: false }, time);

    if (state.phase === 'playing' || state.phase === 'paused' || state.phase === 'dying') drawHud(ctx, state, time);
    if (state.phase === 'title') drawTitle(ctx, state, time);
    if (state.phase === 'paused') drawPaused(ctx);
    if (state.phase === 'gameover') {
      drawHud(ctx, state, time);
      drawGameOver(ctx, state);
    }
  }

  return { draw };
}

// Re-exported for the dossier outline: what each hazard is called on screen.
export { HAZARD_LABEL };
