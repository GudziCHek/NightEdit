'use strict';

NightEdit.enemies = (() => {
  const radius = 44; // Включает соседей по диагонали сетки 32 × 28.
  const delay = 82; // В тех же единицах пути, что и попадания луча.
  const row = 28;
  const line = 168;
  const offset = 9;

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  // У каждой цели одно время гибели, даже если в неё попали два луча
  // и несколько взрывов. Сначала обрабатываем ближайший по времени взрыв.
  function detonate(foes, direct, reach = radius) {
    const hits = direct.slice();
    const spent = new Set();
    while (true) {
      let next = -1;
      let earliest = Infinity;
      foes.forEach((foe, i) => {
        if (foe.kind === 'bomb' && (foe.hp ?? 1) === 1 && !spent.has(i) && hits[i] < earliest) {
          next = i;
          earliest = hits[i];
        }
      });
      if (next === -1) return hits;
      spent.add(next);
      foes.forEach((foe, i) => {
        if (distance(foes[next], foe) <= reach) hits[i] = Math.min(hits[i], earliest + delay);
      });
    }
  }

  // Урон от всех совпавших источников за залп засчитывается единожды.
  // В hits остаются только смертельные попадания, в wounds — время ранения.
  function damage(foes, contacts) {
    const wounds = foes.map(() => Infinity);
    const hits = contacts.map((at, i) => {
      if ((foes[i].hp ?? 1) <= 1) return at;
      wounds[i] = at;
      return Infinity;
    });
    return { hits, wounds };
  }

  // Обрабатываем ряды от красной черты к верхнему краю поля.
  // Две капли могут делить клетку, но не пропускают через себя другие кляксы.
  function movement(foes, hits, freeze, chilled, clip) {
    let clipped = -1;
    const steps = foes.map(() => 0);
    if (freeze) return { steps, clipped };
    const occupied = new Set();
    const sharedSteps = new Map();
    const order = foes.map((_, i) => i).sort((a, b) => foes[b].y - foes[a].y);
    for (const i of order) {
      const foe = foes[i];
      const killed = Number.isFinite(hits[i]);
      if (killed && foe.kind !== 'split') continue;
      const column = Math.round((foe.x - 64) / 32);
      const cell = y => column + ':' + y;
      const start = cell(foe.y);
      if (sharedSteps.has(start)) {
        steps[i] = sharedSteps.get(start);
        continue;
      }
      const speed = foe.kind === 'binder' || killed || chilled[i] ? 0 : foe.kind === 'swift' ? 2 : 1;
      let y = foe.y;
      while (steps[i] < speed && !occupied.has(cell(y + row))) {
        if (clip && clipped === -1 && speed === 2 && steps[i] === 1 && y + row >= line) {
          clipped = i;
          break;
        }
        y += row;
        steps[i]++;
        if (y >= line) break;
      }
      if (foe.kind === 'small') sharedSteps.set(start, steps[i]);
      if (y < line) occupied.add(cell(y));
    }
    return { steps, clipped };
  }

  function protect(remaining, stripped) {
    const shields = [];
    for (const source of remaining) {
      if (source.kind !== 'healer') continue;
      let target;
      let best = Infinity;
      for (const foe of remaining) {
        if (foe === stripped || foe.guard || (foe.kind && foe.kind !== 'plain')) continue;
        const d = distance(source, foe);
        if (d < best) {
          best = d;
          target = foe;
        }
      }
      if (target) {
        target.guard = true;
        shields.push({ source, target });
      }
    }
    return shields;
  }

  // Все изменения собираем на копиях. Рендер использует исходные позиции
  // до окончания выстрела, а затем игра принимает уже рассчитанный результат.
  function planTurn(foes, hits, freeze, chilled = [], wounds = [], strip = -1, stop = false, clip = false) {
    let stripped;
    const { steps, clipped } = movement(foes, hits, freeze, chilled, clip);
    const remaining = [];
    const births = [];
    let drops = 0;
    let lastEffect = 0;
    foes.forEach((foe, i) => {
      if (Number.isFinite(hits[i])) {
        if (foe.kind === 'split') {
          for (const dx of [-offset, offset]) {
            const child = { ...foe, kind: 'small', x: foe.x + dx, guard: false };
            births.push({ child, dx, at: hits[i] });
            remaining.push(child);
          }
        }
        // Даём отыграть даже реакции, начавшейся у самого конца луча.
        const tail = foe.kind === 'bomb' || foe.kind === 'split' ? 170 : 0;
        lastEffect = Math.max(lastEffect, hits[i] + tail);
        return;
      }
      const y = foe.y + row * steps[i];
      if (y >= line) drops++;
      else {
        const next = { ...foe, y };
        if (Number.isFinite(wounds[i])) next.hp--;
        if (chilled[i]) next.coldSpent = true;
        if (i === strip) {
          stripped = next;
          next.guard = false;
        }
        remaining.push(next);
      }
    });
    const shields = stop ? [] : protect(remaining, stripped);
    return { steps, clipped, remaining, births, shields, drops, lastEffect, freeze, chilled };
  }

  function blastRadius(perks) {
    return perks.includes(NightEdit.perk.FIRE) ? radius * 1.5 : radius;
  }

  return { detonate, damage, planTurn, radius, blastRadius, delay, row, line };
})();
