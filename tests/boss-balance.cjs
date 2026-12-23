'use strict';

// Для каждого рисунка боя и пары усилений ищем реальную последовательность
// выстрелов с одним словом и пустыми ячейками. Это проверка существования
// пути, а не модель поведения игрока и не оценка среднего времени боя.
const assert = require('node:assert/strict');
const { N, duel, fire, angles } = require('./duel.cjs');
const { inventory, game } = N;
const builds = inventory.group(0).flatMap(a => inventory.group(1).map(b => [a, b]));

function options(s) {
  const paths = new Map();
  for (const angle of angles) {
    const a = game.aimAt(s, angle);
    let value = a.bossHit ? 35 : 0;
    let key = Number(a.bossHit);
    if (Number.isFinite(a.cutAt)) {
      value += 30;
      key |= 2;
    }
    for (let i = 0; i < s.foes.length; i++) {
      if (Number.isFinite(a.hits[i])) {
        const foe = s.foes[i];
        value += foe.y >= 140 || (foe.kind === 'swift' && foe.y >= 112) ? 27 : 6;
        key |= 4 << i;
      } else if (a.chilled[i]) {
        value += 4;
        key |= 2048 << i;
      }
    }
    key = [key, a.stripped, !!a.rays[0].golden].join('/');
    if (!paths.has(key)) paths.set(key, { angle, value });
  }
  return [...paths.values()].sort((a, b) => b.value - a.value);
}

function route(s, limit = s.hard ? 26 : 13, budget = Infinity) {
  const visited = new Set();
  function search(state, left) {
    if (!state.hp || state.hp !== s.hp) return null;
    if (state.phase === 'end') return [];
    if (state.foes[0].hp + (state.hard ? 3 : 2) - state.duel.locks > left) return null;
    const token = JSON.stringify([left, state.seal, state.waxFreeze, state.clipUsed,
      state.traces?.used.scarf, state.embers, state.duel, state.foes]);
    if (visited.has(token) || visited.size >= budget) return null;
    visited.add(token);
    for (const { angle } of options(state)) {
      const next = { ...state, stats: { ...state.stats } };
      fire(next, angle);
      const tail = search(next, left - 1);
      if (tail) return [angle, ...tail];
    }
    return null;
  }
  return search(s, limit);
}

if (require.main === module) {
  const hard = process.argv.includes('--hard');
  const lengths = {};
  const failures = [];
  // Ключ и Печать меняют выбор до боя, Стекло — подсказку. Для этих
  // реликвий повторно проигрываем тот же путь, проверяя результат каждого залпа.
  const variants = process.argv.includes('--relics') ? [[null, 'key', 'glass', 'academy'], ['clip'], ['quill'], ['scarf']] : [[null]];
  for (const set of variants) for (let seed = 0; seed < 100; seed++) {
    for (const perks of builds) {
      const s = duel(seed, perks, [null, null], hard);
      if (set[0]) s.relics = [set[0]];
      s.hp = 1;
      // При длинной бесплодной ветке ищем более короткий путь с жёсткой отсечкой по здоровью.
      const path = hard ? route(s, 26, 800) || route(s, 18, 3000) || route(s, 20, 3000) : route(s, 13);
      if (!path) {
        failures.push([seed, ...perks, set[0]]);
        continue;
      }
      lengths[path.length] = (lengths[path.length] ?? 0) + set.length;
      for (const id of set) for (const hp of [1, 3]) {
        const run = duel(seed, perks, [null, null], hard);
        if (id) run.relics = [id];
        run.hp = hp;
        let threads = 0;
        for (const angle of path) {
          const hasThread = N.binder.actions(run.duel).some(a => a.kind === 'thread');
          const shot = fire(run, angle);
          if (!shot.delayed && !shot.victory) threads = hasThread ? threads + 1 : 0;
          assert.ok(threads <= 2);
          assert.equal(run.hp, hp);
          assert.ok(run.foes.length <= (hard ? 9 : 5));
          if (hard && run.foes.length) {
            assert.ok(run.foes.length - 1 <= N.binder.capacity(run.foes[0].hp, true));
            assert.ok([2, 3].includes(run.duel.combo.length));
            assert.ok(!run.duel.thread || run.duel.thread.x !== run.duel.wall?.x);
          }
        }
        assert.equal(run.phase, 'end');
        assert.equal(run.foes.length, 0);
        assert.equal(run.duel.locks, hard ? 3 : 2);
        assert.ok(run.round >= (hard ? 15 : 8));
      }
    }
  }
  console.log('Длина найденных путей', lengths);
  console.log('Без решения', failures.length, failures.slice(0, 15));
  assert.equal(failures.length, 0);
  console.log(hard ? 'Хардкор' : 'Обычный', '· 100 вариантов × 16 пар × 2 запаса слов ×',
    variants.flat().length, 'вариантов экипировки, без предметов');
}

module.exports = { route };
