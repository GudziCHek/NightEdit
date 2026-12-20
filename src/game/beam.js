'use strict';

// Одна и та же траектория используется для прицела и для выстрела.
NightEdit.predict = (() => {
  const { MIRROR, WIDE, PIERCE } = NightEdit.perk;

  function path(degrees) {
    let x = 160;
    let y = 168;
    let vx = Math.sin(degrees * Math.PI / 180);
    let vy = -Math.cos(degrees * Math.PI / 180);
    let len = 0;
    const legs = [];

    for (let n = 0; n < 8; n++) {
      const tx = vx === 0 ? Infinity : ((vx < 0 ? 36 : 284) - x) / vx;
      const ty = ((vy < 0 ? 18 : 168) - y) / vy;
      const d = Math.min(tx, ty);
      // len — путь до начала отрезка, d — длина самого отрезка.
      legs.push({ x, y, vx, vy, d, len });
      x += vx * d;
      y += vy * d;
      len += d;

      // В углу меняются обе компоненты. На нижней границе луч гаснет.
      if (ty <= tx + 1e-6 && vy > 0) break;
      if (ty <= tx + 1e-6) vy = -vy;
      if (tx <= ty + 1e-6) vx = -vx;
    }
    return { legs, len };
  }

  return function predict({ angle, perks, foes }) {
    const rays = [path(angle)];
    if (perks.includes(MIRROR) && angle !== 0) rays.push(path(-angle));
    const range = perks.includes(WIDE) ? 18 : 10;

    // hits[i] хранит расстояние до первого попадания или Infinity при промахе.
    const direct = foes.map(foe => {
      let first = Infinity;
      for (const ray of rays) {
        ray.legs.forEach(({ x, y, vx, vy, d, len }, i) => {
          if (!i && foe.guard && !perks.includes(PIERCE)) return;
          const dx = foe.x - x;
          const dy = foe.y - y;
          const t = NightEdit.clamp(dx * vx + dy * vy, 0, d);
          if (Math.hypot(dx - t * vx, dy - t * vy) <= range) {
            first = Math.min(first, len + t);
          }
        });
      }
      return first;
    });

    const hits = NightEdit.enemies.detonate(foes, direct);
    const n = hits.filter(Number.isFinite).length;
    return { rays, hits, n, direct };
  };
})();
