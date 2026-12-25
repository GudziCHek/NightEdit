'use strict';

NightEdit.enemies = (() => {
  const radius = 44; // Включает соседей по диагонали сетки 32 × 28.
  const delay = 82; // В тех же единицах пути, что и попадания луча.
  const row = 28;
  const line = 168;
  const offset = 9;
  const marks = {
    lasting: ['Несмываемая', 'Переживает первый залп с попаданием. Второй снимет её с листа.', '#ffcc63'],
    rush: ['Спешащая', 'Каждый второй ход спускается сразу на два ряда.', '#72f3cc'],
    scribe: ['Кляксописец', 'После гибели оставляет на своей клетке одну Каплю.', '#66c4ff'],
    grudge: ['Злопамятная', 'При гибели ускоряет ближайшего выжившего соседа на один шаг. Пропускает Капли, замёрзших и тех, кто уже спешит.', '#ff8272'],
    mirror: ['Зеркальная', 'Нужен прямой луч до первого отскока или взрыв. Отражённый луч пройдёт насквозь.', '#eddfff'],
  };

  // Совместимость одинакова при генерации, загрузке и откате хода.
  function accepts(foe, mark) {
    if (!Object.hasOwn(marks, mark) || !['plain','bomb','split','swift','healer'].includes(foe.kind)) return false;
    if (foe.guard && (foe.kind !== 'plain' || mark === 'mirror')) return false;
    if (foe.kind === 'swift' && mark === 'rush') return false;
    return foe.kind !== 'split' || mark !== 'scribe';
  }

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
    const boosted = new Set();
    if (freeze) return { steps, clipped, boosted };
    foes.forEach((source, i) => {
      if (source.mark !== 'grudge' || !Number.isFinite(hits[i])) return;
      let neighbor = -1, nearest = Infinity;
      foes.forEach((target, j) => {
        if (Number.isFinite(hits[j]) || chilled[j] || target.quick ||
            ['swift', 'small', 'binder'].includes(target.kind)) return;
        const d = distance(source, target);
        if (d <= radius && d < nearest) {
          nearest = d;
          neighbor = j;
        }
      });
      if (neighbor >= 0) boosted.add(neighbor);
    });
    const occupied = new Set();
    const sharedSteps = new Map();
    const order = foes.map((_, i) => i).sort((a, b) => foes[b].y - foes[a].y);
    for (const i of order) {
      const foe = foes[i];
      const killed = Number.isFinite(hits[i]);
      if (killed && foe.kind !== 'split' && foe.mark !== 'scribe') continue;
      const column = Math.round((foe.x - 64) / 32);
      const cell = y => column + ':' + y;
      const start = cell(foe.y);
      if (sharedSteps.has(start)) {
        steps[i] = sharedSteps.get(start);
        continue;
      }
      const fast = foe.kind === 'swift' || foe.quick || boosted.has(i);
      const speed = foe.kind === 'binder' || killed || chilled[i] ? 0 : fast ? 2 : 1;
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
    return { steps, clipped, boosted };
  }

  function protect(remaining, stripped) {
    const shields = [];
    for (const source of remaining) {
      if (source.kind !== 'healer') continue;
      let target;
      let best = Infinity;
      for (const foe of remaining) {
        if (foe === stripped || foe.guard || foe.mark || (foe.kind && foe.kind !== 'plain')) continue;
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
    const { steps, clipped, boosted } = movement(foes, hits, freeze, chilled, clip);
    const remaining = [];
    const births = [];
    let drops = 0;
    let lastEffect = 0;
    foes.forEach((foe, i) => {
      if (Number.isFinite(hits[i])) {
        if (foe.mark === 'scribe') {
          const child = { x: foe.x, y: foe.y, kind: 'small', style: foe.style, guard: false };
          births.push({ child, dx: 0, at: hits[i] });
          remaining.push(child);
        }
        if (foe.kind === 'split') {
          for (const dx of [-offset, offset]) {
            const child = { kind: 'small', x: foe.x + dx, y: foe.y, style: foe.style, guard: false };
            births.push({ child, dx, at: hits[i] });
            remaining.push(child);
          }
        }
        // Даём отыграть даже реакции, начавшейся у самого конца луча.
        const tail = foe.kind === 'bomb' || foe.kind === 'split' || foe.mark === 'scribe' ? 170 : 0;
        lastEffect = Math.max(lastEffect, hits[i] + tail);
        return;
      }
      const y = foe.y + row * steps[i];
      if (y >= line) drops++;
      else {
        const next = { ...foe, y };
        if (foe.mark === 'rush') next.quick = !foe.quick;
        if (Number.isFinite(wounds[i])) {
          next.hp--;
          if (foe.mark === 'lasting') delete next.mark;
        }
        if (chilled[i]) next.coldSpent = true;
        if (i === strip) {
          stripped = next;
          next.guard = false;
        }
        remaining.push(next);
      }
    });
    const shields = stop ? [] : protect(remaining, stripped);
    return { steps, clipped, boosted, remaining, births, shields, drops, lastEffect, freeze, chilled };
  }

  function blastRadius(perks) {
    return perks.includes(NightEdit.perk.FIRE) ? radius * 1.5 : radius;
  }

  return { marks, accepts, detonate, damage, planTurn, radius, blastRadius, delay, row, line };
})();
