// particles.js — one job: sparks, shockwaves and floating score text.
//
// Everything here is cosmetic: bursts for collects, near misses and deaths,
// expanding rings for wave clears, and floating "+25" labels that rise and fade.

export function createParticleSystem() {
  const sparks = [];
  const rings = [];
  const texts = [];

  function burst(x, y, color, count, speed, life = 0.6, size = 3) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      sparks.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: life * (0.6 + Math.random() * 0.4),
        age: 0,
        size: size * (0.6 + Math.random() * 0.8),
        color,
      });
    }
  }

  return {
    sparkBurst(x, y, color, count = 14, speed = 220) { burst(x, y, color, count, speed); },
    explosion(x, y) {
      burst(x, y, '#ff5a3c', 42, 380, 0.9, 4);
      burst(x, y, '#ffb347', 26, 260, 0.7, 3);
      burst(x, y, '#ffffff', 12, 160, 0.5, 2);
      rings.push({ x, y, radius: 6, max: 130, age: 0, life: 0.55, color: '#ff8a5c' });
    },
    shockRing(x, y, color, max = 220) {
      rings.push({ x, y, radius: 8, max, age: 0, life: 0.7, color });
    },
    floatText(x, y, text, color = '#e8f6ff', size = 16) {
      texts.push({ x, y, text, color, size, age: 0, life: 1.1 });
    },

    update(dt) {
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        if (s.age >= s.life) { sparks.splice(i, 1); continue; }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= (1 - 2.2 * dt);
        s.vy *= (1 - 2.2 * dt);
      }
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.age += dt;
        if (r.age >= r.life) { rings.splice(i, 1); continue; }
        r.radius = 8 + (r.max - 8) * (r.age / r.life);
      }
      for (let i = texts.length - 1; i >= 0; i--) {
        const t = texts[i];
        t.age += dt;
        if (t.age >= t.life) { texts.splice(i, 1); continue; }
        t.y -= 34 * dt;
      }
    },

    draw(ctx) {
      for (const s of sparks) {
        const a = 1 - s.age / s.life;
        ctx.globalAlpha = a;
        ctx.fillStyle = s.color;
        ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
      }
      for (const r of rings) {
        const a = 1 - r.age / r.life;
        ctx.globalAlpha = a * 0.9;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.textAlign = 'center';
      for (const t of texts) {
        const a = t.age < 0.15 ? t.age / 0.15 : 1 - Math.max(0, (t.age - 0.6) / 0.5);
        ctx.globalAlpha = Math.max(0, Math.min(1, a));
        ctx.font = `bold ${t.size}px "Segoe UI", system-ui, sans-serif`;
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
      }
      ctx.globalAlpha = 1;
    },

    clear() {
      sparks.length = 0;
      rings.length = 0;
      texts.length = 0;
    },
  };
}
