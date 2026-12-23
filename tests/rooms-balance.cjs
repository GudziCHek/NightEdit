'use strict';

// Отдельная долгая проверка обоих новых помещений с каждым допустимым набором усилений.
const assert = require('node:assert/strict');
const { route, builds } = require('./balance.cjs');
const { N, fire, angles } = require('./duel.cjs');
const { pages, game, perk } = N;

function verify(foes, page, perks) {
  const direct = route(foes, page, perks);
  if (direct) return direct;
  // Самый выгодный первый выстрел иногда оставляет Стрелу на неудобной линии.
  // Меняем только первый угол. Проверяем всю серию с исходным запасом Печати.
  function start() {
    return { page, foes, perks, seal: perks.includes(perk.SEAL), inventory: [null, null],
      hp: 3, turn: 0, round: 0, phase: 'aim', stats: game.newStats(), path: '11' };
  }
  for (const angle of angles) {
    const s = start();
    fire(s, angle);
    if (s.hp < 3) continue;
    const rest = route(s.foes, page, perks);
    if (!rest) continue;
    for (const a of rest) {
      if (s.phase !== 'aim') break;
      fire(s, a);
    }
    if (s.hp === 3 && !s.foes.length) return [angle, ...rest];
  }
}

for (const page of [1, 2]) {
  const signatures = new Set();
  let wins = 0;
  let length = 0;
  for (let i = 0; i < 1000; i++) {
    const seed = i * (page === 1 ? 1000 : 1);
    const foes = pages.layout(seed, page, '11');
    const base = pages.layout(seed, page);
    assert.deepEqual(pages.layout(seed, page, '00'), base);
    assert.deepEqual(pages.layout(seed, page, page === 1 ? '10' : '01'), foes);
    assert.equal(new Set(foes.map(f => [f.x, f.y].join('/'))).size, foes.length);
    assert.equal(pages.signature(foes).replaceAll('.', '').length, foes.length);
    signatures.add(pages.signature(foes));
    if (page === 1) {
      assert.equal(foes.filter(f => f.guard).length, 4);
      const arrows = group => group.filter(f => f.kind === 'swift').length;
      assert.equal(arrows(foes), arrows(base) + 1);
    } else {
      assert.equal(foes.find(f => f.kind === 'healer').y, 34);
      assert.deepEqual(foes, base.map(f => ({ ...f, x: 320 - f.x })));
    }
    for (const perks of builds[page]) {
      const shots = verify(foes, page, perks);
      assert.ok(shots, JSON.stringify({ page, seed, perks }));
      length += shots.length;
      wins++;
    }
  }
  assert.equal(signatures.size, 1000);
  console.log(pages.rooms[page][1].name, { layouts: signatures.size, wins, mean: (length / wins).toFixed(2) });
}
