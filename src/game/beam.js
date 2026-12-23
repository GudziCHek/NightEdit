'use strict';

// Одна и та же траектория используется для прицела и для выстрела.
NightEdit.predict = (() => {
  const { MIRROR, WIDE, PIERCE, TRIPLE, COLD } = NightEdit.perk;

  function path(degrees, wall, scars) {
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

      if ((wall && Math.abs(x - wall.x) < 1e-6 && Math.abs(y - wall.y) <= NightEdit.binder.wallRadius)
        || scars?.some(s => Math.abs(x - s.x) < 1e-6 && Math.abs(y - s.y) <= NightEdit.binder.scarRadius)) {
        return { legs, len, stopped: { x, y } };
      }

      // В углу меняются обе компоненты. На нижней границе луч гаснет.
      if (ty <= tx + 1e-6 && vy > 0) break;
      if (ty <= tx + 1e-6) vy = -vy;
      if (tx <= ty + 1e-6) vx = -vx;
    }
    return { legs, len };
  }

  function cutTime(needle, rays, wide) {
    if (!needle) return Infinity;
    let cut = Infinity;
    for (const ray of rays) {
      const reach = ray.thin ? 4 : wide ? 10 : 6;
      for (const { x, y, vx, vy, d, len } of ray.legs) {
        const dx = needle.x - x;
        const dy = needle.y - y;
        const t = NightEdit.clamp(dx * vx + dy * vy, 0, d);
        if (Math.hypot(dx - t * vx, dy - t * vy) <= reach) cut = Math.min(cut, len + t);
      }
    }
    return cut;
  }

  // Первый разбитый лучом щит даёт ровно один осколок на весь залп.
  // При равном расстоянии используем стабильный порядок целей на поле.
  function fragment(foes, hits, pierced) {
    let source = -1;
    let at = Infinity;
    for (const i of pierced) {
      if (hits[i] < at) { source = i; at = hits[i]; }
    }
    if (source < 0) return null;
    const shield = foes[source];
    let target = -1;
    let nearest = Infinity;
    foes.forEach((f, i) => {
      if (Number.isFinite(hits[i]) || !NightEdit.itemUse.erasable(f)) return;
      const d = Math.hypot(f.x - shield.x, f.y - shield.y);
      if (d <= NightEdit.enemies.radius && d < nearest) {
        target = i;
        nearest = d;
      }
    });
    if (target < 0) return null;
    const end = at + NightEdit.enemies.delay;
    hits[target] = end;
    return { source, target, at, end };
  }

  return function predict(state, choice = null) {
    const { angle, perks, foes } = state;
    const item = NightEdit.itemUse.preview(state, choice);
    const trace = degrees => path(degrees, state.duel?.wall, state.duel?.scars);
    const rays = [trace(angle)];
    if (perks.includes(MIRROR) && angle !== 0) rays.push(trace(-angle));
    if (perks.includes(TRIPLE)) {
      for (const offset of [-8, 8]) rays.push({ ...trace(angle + offset), thin: true });
    }
    let cutAt = cutTime(state.duel?.thread, rays, perks.includes(WIDE));
    const length = Math.max(...rays.map(ray => ray.len));
    const radius = NightEdit.enemies.blastRadius(perks);

    // Удар по броне не останавливает луч. Позже та же цель может погибнуть.
    const blocked = foes.map(() => Infinity);
    const pierce = perks.includes(PIERCE) || item?.id === 'feather';
    const direct = foes.map((foe, index) => {
      let first = Infinity;
      for (const ray of rays) {
        const range = (ray.thin ? 5 : perks.includes(WIDE) ? 18 : 10) + (foe.kind === 'binder' ? 8 : 0);
        ray.legs.forEach(({ x, y, vx, vy, d, len }, i) => {
          const dx = foe.x - x;
          const dy = foe.y - y;
          const t = NightEdit.clamp(dx * vx + dy * vy, 0, d);
          if (Math.hypot(dx - t * vx, dy - t * vy) <= range + 1e-8) {
            if (!i && foe.guard && !pierce && !(foe.coldSpent && foe.kind !== 'binder' && perks.includes(COLD))) blocked[index] = Math.min(blocked[index], len + t);
            else first = Math.min(first, len + t);
          }
        });
      }
      return first;
    });

    // Смешиваем времена до запуска цепочек. Даже при совпадении трёх
    // источников у Двойника остаётся одна гибель и ровно две капли.
    const impact = item?.hits ? direct.map((at, i) => Math.min(at, item.hits[i])) : direct;
    // Угли предыдущего хода догорают до движения. Книга парит над полом.
    const burning = state.embers?.length ? foes.map(f => f.kind !== 'binder'
      && state.embers.some(p => Math.hypot(p.x - f.x, p.y - f.y) <= NightEdit.enemies.radius)) : [];
    const contacts = NightEdit.enemies.detonate(foes,
      burning.length ? impact.map((at, i) => burning[i] ? 0 : at) : impact, radius);
    const pierced = [];
    if (pierce) foes.forEach((foe, i) => {
      if (foe.guard && Number.isFinite(direct[i]) && direct[i] === contacts[i]) pierced.push(i);
    });
    const shard = item?.id === 'feather' ? fragment(foes, contacts, pierced) : null;
    const sever = !!(state.duel?.thread && item?.id === 'feather' && Number.isFinite(contacts[0]));
    if (sever) cutAt = Math.min(cutAt, contacts[0]);
    if (item?.id === 'feather' && !shard && !sever && (perks.includes(PIERCE)
        || state.duel?.thread && !foes.some(f => f.guard))) {
      item.ready = false;
      item.needsShard = true;
    }
    const { hits, wounds } = NightEdit.enemies.damage(foes, contacts);
    const bossHit = !!state.duel && Number.isFinite(contacts[0]);
    // Замок принимает весь залп, включая осколок, взрывы и дополнительные лучи.
    const unlockAt = bossHit && foes[0].guard ? contacts[0] : Infinity;
    if (Number.isFinite(unlockAt)) hits[0] = wounds[0] = Infinity;
    const n = hits.filter(Number.isFinite).length + Number(bossHit && !Number.isFinite(hits[0]));
    // Взрыв или второй луч могли уничтожить кляксу до удара по щиту.
    blocked.forEach((at, i) => {
      if (at >= contacts[i]) blocked[i] = Infinity;
    });
    const chilled = perks.includes(COLD) ? foes.map((foe, i) =>
      !foe.coldSpent && Number.isFinite(blocked[i]) && !Number.isFinite(hits[i])) : [];
    let stripped = -1;
    if (perks.includes(WIDE)) blocked.forEach((at, i) => {
      if (Number.isFinite(at) && foes[i].kind !== 'binder' && !Number.isFinite(hits[i])
          && (stripped < 0 || at < blocked[stripped])) stripped = i;
    });
    return { rays, hits, wounds, stripped, sever, burning, bossHit, unlockAt, cutAt, n, direct, blocked, pierced, shard, item, chilled, radius, length };
  };
})();
