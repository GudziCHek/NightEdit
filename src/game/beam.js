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

  return function predict(state, choice = null) {
    const { angle, perks, foes } = state;
    const item = NightEdit.itemUse.preview(state, choice);
    const rays = [path(angle)];
    if (perks.includes(MIRROR) && angle !== 0) rays.push(path(-angle));
    const range = perks.includes(WIDE) ? 18 : 10;

    // Удар по броне не останавливает луч. Позже та же цель может погибнуть.
    const blocked = foes.map(() => Infinity);
    const pierce = perks.includes(PIERCE) || item?.id === 'feather';
    const direct = foes.map((foe, index) => {
      let first = Infinity;
      for (const ray of rays) {
        ray.legs.forEach(({ x, y, vx, vy, d, len }, i) => {
          const dx = foe.x - x;
          const dy = foe.y - y;
          const t = NightEdit.clamp(dx * vx + dy * vy, 0, d);
          if (Math.hypot(dx - t * vx, dy - t * vy) <= range) {
            if (!i && foe.guard && !pierce) blocked[index] = Math.min(blocked[index], len + t);
            else first = Math.min(first, len + t);
          }
        });
      }
      return first;
    });

    // Смешиваем времена до запуска цепочек. Даже при совпадении трёх
    // источников у Двойника остаётся одна гибель и ровно две капли.
    const impact = item?.hits ? direct.map((at, i) => Math.min(at, item.hits[i])) : direct;
    const hits = NightEdit.enemies.detonate(foes, impact);
    const n = hits.filter(Number.isFinite).length;
    // Взрыв или второй луч могли уничтожить кляксу до удара по щиту.
    blocked.forEach((at, i) => {
      if (at >= hits[i]) blocked[i] = Infinity;
    });
    return { rays, hits, n, direct, blocked, item };
  };
})();
