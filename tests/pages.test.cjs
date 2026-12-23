'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { route, builds } = require('./balance.cjs');
const { route: duelRoute } = require('./boss-balance.cjs');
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
  assert.ok(check(4.99) < 100);
  assert.ok(check(5) < 100);
  assert.ok(check(5.01) > 100);
});

test('Восковая печать защищает только одно слово за лист, даже если упали две капли', () => {
  const state = stateFor(perk.SEAL);
  state.foes = [blot('small', 55, 146), blot('small', 73, 146), blot('plain', 96, 118)];
  const first = fire(state, 0);
  assert.equal(first.saved, 1);
  assert.equal(state.hp, 2);
  assert.equal(state.seal, false);
  assert.equal(fire(state, 0).freeze, true);
  assert.equal(state.hp, 2);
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
  assert.equal(state.stats.blocks, 2);
  assert.equal(state.foes.length, 1);
  assert.equal(state.foes[0].kind, 'swift');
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
    assert.equal(state.phase, 'loot');
    assert.equal(state.reward.power, null);
    assert.ok(inventory.take(state, null));
    const path = duelRoute(state);
    assert.ok(path);
    for (const angle of path) fire(state, angle);
    assert.equal(state.page, 3);
    assert.equal(state.phase, 'end');
    assert.equal(state.hp, 3);
    assert.equal(state.stats.used.length, 0);
    assert.ok(state.stats.best > 0 && state.stats.killed >= 34);
  }
});

test('Сид читается строго, сохраняет нули, повтор начинает чистый забег на том же письме', () => {
  for (const text of ['123', '1234567890', '+12345678', '1e0000002', '1 2345678', '00000000a', 123456789]) {
    assert.equal(pages.parseSeed(text), null);
  }
  for (const text of ['000000000', '000001234', '999999999']) {
    assert.equal(pages.formatSeed(pages.parseSeed(text)), text);
  }
  const state = game.start(7, 2, 783115662);
  const old = structuredClone(state);
  fire(state, -50);
  const repeat = game.replay(state, state.seed);
  assert.equal(repeat.replay, true);
  assert.equal(repeat.letter, 2);
  assert.equal(repeat.turn, 0);
  assert.equal(repeat.hp, 3);
  assert.deepEqual(structuredClone(repeat.foes), old.foes);
  assert.deepEqual(structuredClone(repeat.inventory), old.inventory);
  assert.equal(game.replay(state, -1), null);
  assert.equal(game.replay(state, 1e9), null);
  assert.equal(game.replay(state, 1.5), null);
  assert.ok(!game.restart(repeat).replay);
});

test('Сиды v0.3.1 сохраняют геометрию, награды и первые три листа за шесть выстрелов', () => {
  const s = game.replay(game.start(), 783115662);
  for (const angle of [-50, -45]) fire(s, angle);
  assert.ok(inventory.offer(s, perk.TRIPLE));
  assert.ok(inventory.take(s, 'feather'));
  for (const angle of [-57, -62]) fire(s, angle);
  assert.ok(inventory.offer(s, perk.PIERCE));
  assert.ok(inventory.take(s, null));
  const choice = { id: 'feather', slot: 1 };
  const enhanced = game.aimAt(s, 48, choice);
  assert.ok(enhanced.shard && enhanced.item.ready);
  assert.equal(enhanced.n, game.aimAt(s, 48).n + 1);
  const full = game.aimAt(s, 58, choice);
  assert.equal(full.n, 17);
  assert.ok(full.item.needsShard);
  assert.equal(game.beginShot(s, full), null);
  assert.equal(s.inventory[1], 'feather');
  fire(s, 58);
  assert.equal(s.foes.length, 2);
  fire(s, -56.5);
  assert.equal(s.hp, 3);
  assert.equal(s.turn, 6);
  assert.equal(s.phase, 'loot');
});

test('Серебряное перо добавляет одну цель у первого пробитого щита, даже с несколькими лучами', () => {
  const state = stateFor(perk.MIRROR, perk.PIERCE);
  state.inventory = ['feather', null];
  state.foes = [blot('plain', 64, 90, true), blot('plain', 256, 90, true),
    blot('plain', 64, 62), blot('plain', 96, 90), blot('plain', 256, 62)];
  const choice = { id: 'feather', slot: 0 };
  const aim = game.aimAt(state, -51, choice);
  assert.equal(aim.pierced.length, 2);
  assert.equal(aim.shard.source, 0);
  assert.equal(aim.shard.target, 2);
  assert.equal(aim.n, game.aimAt(state, -51).n + 1);
  const shot = fire(state, -51, choice);
  assert.equal(shot.killed, aim.n);
  assert.equal(state.inventory[0], null);
  assert.equal(state.stats.killed, aim.n);
});

test('Осколок не задевает особые цели, броню и клякс за пределами соседних клеток', () => {
  const state = stateFor(perk.SEAL);
  state.inventory = ['feather', null];
  state.foes = [blot('plain', 160, 90, true), blot('bomb', 128, 90), blot('split', 192, 90),
    blot('plain', 192, 62, true), blot('small', 128, 62), blot('plain', 224, 90)];
  const aim = game.aimAt(state, 0, { id: 'feather', slot: 0 });
  assert.equal(aim.pierced.length, 1);
  assert.equal(aim.shard, null);
  assert.equal(aim.n, 1);
});

test('Взрыв раньше луча не считается пробитием и не создаёт осколок', () => {
  const state = stateFor(perk.SEAL);
  state.foes = [blot('bomb', 160, 118), blot('bomb', 160, 90), blot('plain', 160, 62, true)];
  state.perks.push(perk.PIERCE);
  state.inventory = ['ink', null];
  const aim = game.aimAt(state, 0, { id: 'ink', slot: 0, point: { x: 160, y: 62 } });
  assert.equal(aim.pierced.length, 0);
  assert.equal(aim.hits[2], 0);
  assert.ok(aim.direct[2] > 0);
  assert.equal(aim.shard, null);
});

test('Последний шанс с сида 586578712 переносится между сохранениями и возвращает погибшее письмо', () => {
  const state = game.start(0, 0, 586578712);
  const read = s => widget.read({ privateContent: { nocturne: s } });
  for (let i = 0; i < 3; i++) fire(state, 0);
  const before = structuredClone(state);
  fire(state, 0);
  assert.equal(state.phase, 'chance');
  assert.equal(state.hp, 0);
  assert.ok(!game.beginShot(state, game.aimAt(state, 0)));
  assert.equal(read({ ...state, hp: 1 }), null);
  assert.equal(read({ ...state, inventory: [null, null] }), null);
  assert.equal(read({ ...state, previous: null }), null);
  const resumed = read(state);
  assert.ok(history.rewind(resumed, 0));
  assert.equal(resumed.phase, 'aim');
  for (const key of ['turn', 'round', 'hp', 'angle', 'foes']) {
    assert.deepEqual(structuredClone(resumed[key]), before[key]);
  }
  assert.equal(resumed.stats.killed, before.stats.killed);
  assert.deepEqual([...resumed.stats.used], ['clock']);
  assert.ok(!game.acceptLoss(resumed));
  fire(resumed, 0);
  assert.equal(resumed.phase, 'end');
  assert.equal(resumed.hp, 0);
  assert.equal(resumed.previous, null);
});

test('Последний шанс возвращает Печать и бой, но сохраняет расход Рукописи и Часов', () => {
  const state = stateFor(perk.SEAL);
  state.inventory = ['clock', 'scroll'];
  state.hp = 1;
  state.foes = [64, 96, 128].map(x => blot('plain', x, 146));
  fire(state, 0, { id: 'scroll', slot: 1 });
  assert.equal(state.phase, 'chance');
  assert.equal(state.seal, false);
  assert.ok(history.rewind(state, 0));
  assert.deepEqual([...state.inventory], [null, null]);
  assert.deepEqual([...state.stats.used], ['scroll', 'clock']);
  assert.equal(state.seal, true);
  assert.equal(state.hp, 1);
  assert.equal(state.turn, 0);
});

test('Две пары Часов расходуются по одной. На повторный выстрел нельзя взять предмет', () => {
  const state = stateFor(perk.WIDE);
  state.inventory = ['clock', 'clock'];
  state.hp = 1;
  state.foes = [blot('plain', 64, 146)];
  fire(state, 0);
  assert.ok(history.rewind(state, 1));
  assert.ok(N.itemUse.reason(state, 0));
  assert.ok(!history.rewind(state, 0));
  fire(state, 0);
  assert.equal(state.phase, 'chance');
  assert.ok(history.rewind(state, 0));
  assert.deepEqual([...state.stats.used], ['clock', 'clock']);
  fire(state, 0);
  assert.equal(state.phase, 'end');
  assert.ok(!history.rewind(state, 0));
});

test('Поражение считается только после отказа от Часов и ровно один раз', () => {
  const storage = memory();
  const records = N.createRecords(storage);
  const s = game.start(0, 0, 586578712);
  for (let i = 0; i < 4; i++) fire(s, 0);
  records.finish(s);
  assert.equal(records.read().total, 0);
  assert.ok(game.acceptLoss(s));
  assert.equal(s.previous, null);
  assert.ok(!game.acceptLoss(s));
  assert.ok(!history.rewind(s, 0));
  records.finish(s);
  records.finish(widget.read({ privateContent: { nocturne: s } }));
  assert.equal(N.createRecords(storage).read().total, 1);
  assert.equal(records.read().wins, 0);
  assert.equal(records.read().used.clock, 0);
});

test('Архив считает серии, рекорды, повторы, повторные траты и предложенные карточки', () => {
  const storage = memory();
  const records = N.createRecords(storage);
  function result(hp, turn, replay) {
    const s = game.start(0, 0, 783115662);
    s.perks = [perk.TRIPLE, perk.PIERCE];
    s.page = 2;
    Object.assign(s, { hp, turn, replay, phase: 'end', foes: [] });
    s.stats = { ...s.stats, killed: 36, best: 12, used: ['scroll', 'scroll', 'feather'] };
    records.finish(s);
    return s;
  }
  const first = result(3, 10, false);
  assert.ok(first.awards.includes('shot'));
  const faster = result(2, 8, true);
  assert.ok(faster.awards.includes('speed') && faster.awards.includes('streak'));
  const loss = result(0, 4, false);
  assert.equal(loss.awards.length, 0);
  const d = N.createRecords(storage).read();
  assert.equal(d.total, 3);
  assert.equal(d.wins, 2);
  assert.equal(d.perfect, 1);
  assert.equal(d.longest, 2);
  assert.equal(d.streak, 0);
  assert.equal(d.replays, 1);
  assert.equal(d.used.scroll, 6);
  assert.equal(d.killed, 108);
  assert.equal(d.fastest, 8);
  assert.equal(d.picked[perk.TRIPLE], 3);
  assert.equal(d.offered[perk.PIERCE], 3);
  assert.equal(d.offered[perk.COLD], 0);
  assert.equal(d.offered.reduce((a, b) => a + b), 18);
  assert.equal(records.rows(d).at(-1)[1], 'Старая рукопись');
});

test('Статистика работает без хранилища и не заменяет данные других разделов', () => {
  const writable = memory();
  writable.setItem('night-edit.stats.v1', '{');
  writable.setItem('night-edit.bestiary.v2', 'old');
  for (const store of [writable, { getItem() { throw Error(); }, setItem() { throw Error(); } }]) {
    const records = N.createRecords(store);
    for (let i = 1; i <= 2; i++) {
      const state = game.start();
      state.phase = 'end';
      state.hp = 0;
      records.finish(state);
      assert.equal(records.read().total, i);
    }
    if (store !== writable) continue;
    assert.equal(store.getItem('night-edit.bestiary.v2'), 'old');
  }
});

test('Несколько лучей снимают одну единицу здоровья за ход. Часы возвращают здоровье цели', () => {
  const state = stateFor(perk.TRIPLE);
  state.inventory = ['clock', null];
  state.foes = [{ ...blot('plain', 160, 90), hp: 2 }];
  const aim = game.aimAt(state, 0);
  assert.equal(aim.n, 0);
  assert.ok(Number.isFinite(aim.wounds[0]));
  fire(state, 0);
  assert.equal(state.foes[0].hp, 1);
  assert.equal(state.stats.killed, 0);
  assert.ok(history.rewind(state, 0));
  assert.equal(state.foes[0].hp, 2);
  fire(state, 0);
  fire(state, 0);
  assert.equal(state.stats.killed, 1);
});

test('Все шесть предметов совместимы со всеми 16 парами усилений', () => {
  for (const [first, second] of builds[2]) {
    for (const id of N.items.ids) {
      const state = stateFor(first, second);
      state.hp = 2;
      state.inventory = [id, null];
      if (id === 'clock') {
        const before = structuredClone(state.foes);
        fire(state, 0);
        assert.ok(history.rewind(state, 0));
        assert.deepEqual(structuredClone(state.foes), before);
      } else {
        const point = state.foes.find(N.itemUse.erasable);
        const choice = { id, slot: 0, point };
        const predictions = Array.from({ length: 249 }, (_, i) => {
          const angle = i / 2 - 62;
          return { angle, aim: game.aimAt(state, angle, choice) };
        });
        const valid = predictions.filter(p => p.aim.item.ready);
        assert.ok(valid.length, [first, second, id].join('/'));
        const { angle, aim } = valid.find(p => p.aim.shard) || valid[0];
        const start = state.foes.length;
        const shot = fire(state, angle, choice);
        assert.equal(shot.killed, aim.n);
        assert.equal(state.foes.length, start - aim.n + shot.births.length - shot.drops);
        if (id === 'scroll') assert.equal(state.hp, 3);
        if (id === 'candle') assert.ok(shot.steps.every(n => n === 0));
        if (id === 'feather') assert.ok(aim.shard);
      }
      assert.equal(state.inventory[0], null);
      assert.deepEqual([...state.stats.used], [id]);
    }
  }
});

test('Отбор новых сидов иногда предпочитает броню вне взрыва, не меняя расшифровку', () => {
  const log = pages.createHistory();
  const ids = Array.from({ length: 100 }, (_, i) => i);
  const score = i => pages.isolated(pages.layout(i, 2));
  ids.sort((a, b) => score(a) - score(b));
  const low = ids[0], high = ids.at(-1);
  assert.ok(score(high) > score(low));
  const next = ticket => {
    const choices = [.25, .75, .9, (low + .5) / 1000, ticket, (high + .5) / 1000];
    return log.next(() => choices.shift());
  };
  assert.equal(next(.9) % 1000, low);
  assert.equal(next(.1) % 1000, high);
  assert.deepEqual(pages.layout(next(.1), 2), pages.layout(high, 2));
});
