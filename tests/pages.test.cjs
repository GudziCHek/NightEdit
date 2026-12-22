'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { route, builds } = require('./balance.cjs');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const context = vm.createContext({});
for (const [, file] of html.matchAll(/<script defer src="([^"]+)"/g)) {
  if (file !== 'src/main.js') vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
}
const N = vm.runInContext('NightEdit', context);
const { game, inventory, pages, perk, history, widget, createPowerCollection } = N;

function memory() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}

function blot(kind, x, y, guard = false) {
  return { kind, x, y, guard, style: 0 };
}

function fire(state, angle, choice) {
  const aim = game.aimAt(state, angle, choice);
  const shot = game.beginShot(state, aim);
  assert.ok(shot);
  game.finishShot(state, shot);
  return shot;
}

function stateFor(first, second) {
  const state = game.start(0, 0, 123456789);
  state.inventory = [null, null];
  game.choosePower(state, first);
  if (second !== undefined) game.choosePower(state, second);
  return state;
}

test('Все 3000 полей соблюдают лимиты клеток, рядов, состава, брони и соседства', () => {
  const tables = [
    { plain: [5, 1, 3], bomb: [2, 2, 3] },
    { plain: [6, 1, 4], bomb: [1, 2, 3], guard: [3, 2, 3], split: [1, 2, 3], swift: [1, 1, 2] },
    { plain: [6, 1, 4], bomb: [3, 2, 3], guard: [5, 2, 3], split: [1, 2, 3], swift: [1, 1, 1], healer: [1, 1, 1] },
  ];
  const healers = new Set();
  for (const [page, table] of tables.entries()) {
    const signatures = new Set();
    for (let i = 0; i < 1000; i++) {
      const foes = pages.layout(i * 1001001, page);
      const positions = new Set();
      const columns = new Set();
      const counts = {};
      for (const f of foes) {
        const col = (f.x - 64) / 32;
        const row = (f.y - 34) / 28 + 1;
        const kind = N.bestiary.kindOf(f);
        const [, min, max] = table[kind];
        assert.ok(Number.isInteger(col) && col >= 0 && col < 7);
        assert.ok(Number.isInteger(row) && row >= min && row <= max);
        positions.add(row * 10 + col);
        if (f.guard) columns.add(col);
        if (f.kind === 'healer') healers.add(col);
        if (f.kind === 'bomb') {
          assert.ok(foes.some(g => f !== g && (!page || g.guard) && Math.hypot(f.x - g.x, f.y - g.y) <= 44));
        }
        counts[kind] = (counts[kind] ?? 0) + 1;
      }
      assert.equal(positions.size, foes.length);
      assert.equal(columns.size, counts.guard || 0);
      for (const [kind, [count]] of Object.entries(table)) assert.equal(counts[kind], count);
      signatures.add(pages.signature(foes));
    }
    assert.equal(signatures.size, 1000);
  }
  assert.equal(healers.size, 7);
});

test('На каждом поле стартовый прицел задевает хотя бы одну цель', () => {
  for (let i = 0; i < 1000; i++) {
    const state = game.start(0, 0, i * 1001001);
    // Печать и Холодные чернила не увеличивают число попаданий.
    for (const power of [null, perk.SEAL, perk.COLD]) {
      if (power !== null) game.choosePower(state, power);
      assert.ok(N.predict(state).n > 0);
    }
  }
});

test('История помнит 20 листов после перезагрузки даже при одном и том же источнике случайности', () => {
  const storage = memory();
  const recent = [[], [], []];
  for (let run = 0; run < 50; run++) {
    const log = pages.createHistory(storage);
    const seed = log.next(() => .123);
    for (const page of [0, 1, 2]) {
      const mark = pages.signature(pages.layout(seed, page));
      for (const prev of recent[page]) assert.ok(pages.difference(mark, prev) >= [3, 5, 7][page]);
      recent[page].push(mark);
      if (recent[page].length > 20) recent[page].shift();
      log.remember(seed, page);
      log.remember(seed, page);
    }
  }
  assert.deepEqual(JSON.parse(storage.getItem('night-edit.pages.v1')), recent);
});

test('Без доступа к хранилищу история работает до закрытия страницы', () => {
  const log = pages.createHistory({ getItem() { throw Error(); }, setItem() { throw Error(); } });
  const a = log.next(() => 0);
  log.remember(a, 0);
  const b = log.next(() => 0);
  assert.notEqual(a, b);
  assert.deepEqual(pages.layout(a, 1), pages.layout(b, 1));
  assert.deepEqual(pages.layout(a, 2), pages.layout(b, 2));
});

test('Сид повторяет поля, стартовую вещь, порядок трёх усилений и добычу при одинаковых решениях', () => {
  const options = [new Set(), new Set()];
  const items = new Set();
  for (let i = 0; i < 80; i++) {
    const seed = (i * 19375639) % 1e9;
    const a = game.start(0, 0, seed);
    const b = game.start(23, 1, seed);
    assert.deepEqual(a.inventory, b.inventory);
    items.add(a.inventory[0]);
    for (let page = 0; page < 2; page++) {
      assert.deepEqual(a.foes, b.foes);
      const choices = inventory.powers(page, seed);
      assert.equal(new Set(choices).size, 3);
      choices.forEach(id => options[page].add(id));
      const omitted = inventory.group(page).find(id => !choices.includes(id));
      a.phase = b.phase = 'pick';
      assert.equal(inventory.offer(a, omitted), false);
      assert.ok(inventory.offer(a, choices[0]));
      Math.random(); // посторонний вызов не расходует поток наград
      assert.ok(inventory.offer(b, choices[0]));
      assert.deepEqual(a.reward, b.reward);
      assert.ok(inventory.take(a, a.reward.choices[0], 1 - page) || inventory.take(a, null));
      assert.ok(inventory.take(b, b.reward.choices[0], 1 - page) || inventory.take(b, null));
    }
    assert.deepEqual(a.foes, b.foes);
  }
  assert.equal(items.size, 4);
  assert.deepEqual(options.map(s => s.size), [4, 4]);
});

test('Тройное отражение даёт углы ±8°, тонкие лучи и полную длину анимации', () => {
  const state = stateFor(perk.TRIPLE);
  const aim = game.aimAt(state, 62);
  assert.equal(aim.rays.length, 3);
  assert.deepEqual(Array.from(aim.rays, r => Math.round(Math.asin(r.legs[0].vx) * 180 / Math.PI)), [62, 54, 70]);
  assert.ok(aim.length > aim.rays[0].len);
  assert.equal(aim.length, aim.rays[2].len);
  const side = aim.rays[2].legs[0];
  const check = offset => {
    const x = side.x + 95 * side.vx - offset * side.vy;
    const y = side.y + 95 * side.vy + offset * side.vx;
    return N.predict({ ...state, foes: [blot('plain', x, y)] }).direct[0];
  };
  assert.ok(check(5) < 100);
  assert.ok(check(7) > 100);
});

test('Восковая печать защищает только одно слово за лист, даже если упали две капли', () => {
  const state = stateFor(perk.SEAL);
  state.foes = [blot('small', 55, 146), blot('small', 73, 146), blot('plain', 96, 118)];
  const first = fire(state, 0);
  assert.equal(first.saved, 1);
  assert.equal(state.hp, 2);
  assert.equal(state.seal, false);
  assert.equal(fire(state, 0).saved, 0);
  assert.equal(state.hp, 1);
  game.choosePower(state, perk.COLD);
  assert.equal(state.seal, true);
});

test('Горючие чернила действуют на Бомбы и Чернильницу, радиус совпадает с прицелом', () => {
  const state = stateFor(perk.SEAL, perk.FIRE);
  state.foes = [blot('bomb', 160, 62), blot('bomb', 224, 62), blot('plain', 256, 62, true)];
  const normal = N.predict({ ...state, perks: [], angle: 0 });
  assert.equal(normal.n, 1);
  const hot = game.aimAt(state, 0);
  assert.equal(hot.radius, 66);
  assert.equal(hot.n, 3);
  state.inventory[0] = 'ink';
  const choice = { id: 'ink', slot: 0, point: { x: 96, y: 62 } };
  const predicted = game.aimAt(state, -62, choice);
  assert.equal(predicted.item.radius, 66);
  assert.equal(predicted.n, 3);
  fire(state, -62, choice);
  assert.equal(state.stats.killed, 3);
  assert.equal(state.stats.explosions, 3);
  assert.equal(state.stats.best, 3);
});

test('Холодные чернила замораживают каждую броню один раз, не дают соседям пройти сквозь неё', () => {
  const state = stateFor(perk.MIRROR, perk.COLD);
  state.foes = [blot('plain', 64, 90, true), blot('plain', 256, 90, true), blot('swift', 64, 62)];
  const aim = game.aimAt(state, -51);
  assert.deepEqual([...aim.chilled], [true, true, false]);
  const first = fire(state, -51);
  assert.deepEqual([...first.steps], [0, 0, 0]);
  assert.equal(state.stats.blocks, 2);
  assert.ok(state.foes[0].coldSpent);
  fire(state, -51);
  assert.equal(state.foes[0].y, 118);
  assert.equal(state.stats.blocks, 4);
});

test('Часы возвращают печать, первый блок и счётчики боя, сохраняя расход вещей', () => {
  const state = stateFor(perk.SEAL, perk.COLD);
  state.inventory = ['clock', 'eraser'];
  state.foes = [blot('plain', 64, 90, true), blot('plain', 160, 146), blot('plain', 192, 34)];
  fire(state, -51, { id: 'eraser', slot: 1, point: { x: 192, y: 34 } });
  assert.equal(state.stats.killed, 1);
  assert.equal(state.stats.blocks, 1);
  assert.equal(state.seal, false);
  const copy = widget.read({ privateContent: { nocturne: state } });
  assert.ok(history.rewind(copy, 0));
  assert.equal(copy.seal, true);
  assert.ok(!copy.foes[0].coldSpent);
  assert.equal(copy.stats.blocks, 0);
  assert.equal(copy.stats.best, 0);
  assert.equal(copy.stats.killed, 0);
  assert.deepEqual([...copy.stats.used], ['eraser', 'clock']);
});

test('Архив открывает выбранные усиления, освоение требует победы и сохраняется', () => {
  const storage = memory();
  const book = createPowerCollection(storage);
  const state = stateFor(perk.TRIPLE, perk.COLD);
  state.phase = 'end';
  state.hp = 0;
  book.observe(state);
  assert.equal(book.entry(perk.COLD).stage, 'seen');
  assert.equal(book.entry(perk.SEAL).name, '???');
  state.hp = 1;
  state.foes = [];
  book.observe(state);
  const next = createPowerCollection(storage);
  assert.equal(next.mastered.size, 2);
  assert.equal(next.entry(perk.TRIPLE).stage, 'studied');
  assert.equal(next.entry(perk.COLD).stage, 'studied');
});

test('Все 16 сочетаний доступны в настоящих забегах и допускают победу без предметов', () => {
  for (const [a, b] of builds[2]) {
    let seed = 0;
    while (seed < 100 && !(inventory.powers(0, seed).includes(a) && inventory.powers(1, seed).includes(b))) seed++;
    assert.ok(seed < 100);
    const state = game.start(0, 0, seed);
    for (const page of [0, 1, 2]) {
      const angles = route(state.foes, page, state.perks);
      for (const angle of angles) fire(state, angle);
      if (page === 2) break;
      assert.ok(inventory.offer(state, page ? b : a));
      assert.ok(inventory.take(state, null));
    }
    assert.equal(state.phase, 'end');
    assert.equal(state.hp, 3);
    assert.equal(state.stats.used.length, 0);
    assert.ok(state.stats.best > 0 && state.stats.killed >= 34);
  }
});
