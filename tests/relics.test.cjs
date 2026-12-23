'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { N, duel, fire, angles, readSave } = require('./duel.cjs');
const { game, inventory, history, binder, relics } = N;
const seed = 783115662;
const finish = [-62, -60.5, -52, -60.5, -61, -62, -61.5, -60];

function memory(letters = 0, bare = 0) {
  const values = new Map();
  const storage = { getItem: k => values.get(k), setItem: (k, v) => values.set(k, v) };
  function set(key, data) { storage.setItem('night-edit.' + key + '.v1', JSON.stringify(data)); }
  if (letters) set('chronicles', { best: Array(letters).fill(1) });
  if (bare) {
    set('bosses.hard', { meetings: 12, wins: 12, perfect: 11 });
    set('stats.hard', { total: 12, wins: 12, perfect: 11, edition: { bare } });
  }
  return storage;
}

function shelf(storage) {
  const profile = N.createProfile(storage);
  const chronicles = N.createChronicles(storage);
  const records = N.createRecords(storage);
  return { profile, chronicles, records, book: N.createRelicBook(storage, profile, chronicles, records) };
}

test('Вместимость зависит от этажа, а не от числа спасённых писем', () => {
  for (let floor = 1; floor <= 5; floor++) {
    assert.deepEqual(relics.capacity(floor), { words: floor + 2, items: floor * 2, powers: floor * 2, relics: floor });
    assert.equal(inventory.start(() => 0, floor).length, floor * 2);
    assert.ok(relics.valid(relics.ids.slice(0, floor), floor));
    assert.equal(relics.valid(relics.ids.slice(0, floor + 1), floor), false);
  }
  assert.throws(() => relics.capacity(6), RangeError);
  assert.equal(relics.valid(['key', 'key'], 2), false);
  assert.equal(relics.valid(['unknown']), false);
  const s = shelf(memory(12)).chronicles.start(0, seed);
  assert.equal(s.floor, 1);
  assert.equal(s.hp, 3);
  assert.equal(s.inventory.length, 2);
  assert.deepEqual(s.relics, []);
});

test('Старые Хроники и статистика выдают заработанные реликвии ровно один раз', () => {
  assert.deepEqual([...shelf(memory(3)).book.earned], ['key']);
  assert.deepEqual([...shelf(memory(4)).book.earned], ['key', 'quill']);
  assert.deepEqual([...shelf(memory(8)).book.earned], ['key', 'quill', 'clip']);
  const storage = memory(12, 5);
  const { book, records } = shelf(storage);
  assert.deepEqual([...book.earned], relics.ids);
  assert.equal(book.unread.size, 6);
  assert.deepEqual(book.selected(), []);
  assert.equal(records.read(true).total, 12);
  assert.equal(records.read(true).measures.total, 0);
  book.markRead();
  assert.equal(shelf(storage).book.unread.size, 0);
  const perfect = memory();
  perfect.setItem('night-edit.bosses.hard.v1', JSON.stringify({ meetings: 1, wins: 1, perfect: 1 }));
  assert.deepEqual([...shelf(perfect).book.earned], ['key', 'glass']);
});

test('Первая победа даёт Ключ, выбор после боя не меняет его результат', () => {
  const storage = memory();
  const { book, profile, records } = shelf(storage);
  const s = duel(seed, [4, 2]);
  assert.ok(!book.toggle(s, 'key'));
  profile.observe(s);
  for (const a of finish) fire(s, a);
  profile.observe(s);
  records.finish(s);
  book.observe(s);
  book.observe(s);
  assert.deepEqual(book.rewards(s), ['key']);
  assert.equal(book.toggle(s, 'key'), true);
  assert.deepEqual(s.relics, []);
  assert.deepEqual(game.replay(s, seed, true).relics, []);
  assert.equal(records.read().measures.bare, 1);
  assert.deepEqual(shelf(storage).book.selected(), ['key']);
});

test('Реликвия по сиду и повтор не меняют постоянный выбор, Часы не открывают смену', () => {
  const storage = memory(12, 1);
  const { book } = shelf(storage);
  const s = game.start(0, 0, seed);
  assert.ok(book.toggle(s, 'clip'));
  assert.ok(book.toggle(s, 'clip'));
  assert.deepEqual(book.selected(), []);
  assert.ok(book.toggle(s, 'key'));
  assert.ok(book.apply(s, ['quill']));
  assert.deepEqual(shelf(storage).book.selected(), ['key']);
  assert.ok(!book.apply(s, ['quill', 'scarf']));
  s.inventory[0] = 'clock';
  fire(s, 0);
  assert.ok(!book.toggle(s, 'key'));
  assert.ok(history.rewind(s, 0));
  assert.ok(!book.toggle(s, 'glass'));
  assert.deepEqual(game.replay(s, seed, true).relics, ['quill']);
});

test('Сохранение 0.4.4 читается, новая ячейка не принимает подмену метрик', () => {
  const s = game.start(0, 0, seed);
  for (const key of ['floor', 'powerFloors', 'relics', 'traces']) delete s[key];
  const old = readSave(s);
  assert.deepEqual(old.relics, []);
  const { book } = shelf(memory(4));
  assert.ok(book.toggle(old, 'key'));
  assert.ok(readSave(old));
  for (const patch of [{ relics: ['key', 'clip'] }, { relics: ['invalid'] }, { floor: 2 },
    { traces: undefined }, { traces: { ...old.traces, used: { clip: 1 } } },
    { traces: { ...old.traces, phases: [0, -1, 0] } }, { powerFloors: [2] }]) {
    assert.equal(readSave({ ...old, ...patch }), null);
  }
  const bad = memory();
  bad.setItem('night-edit.relics.v1', '{"selected":["key"],"earned":["x"],"unread":["x"]}');
  assert.deepEqual(shelf(bad).book.selected(), []);
});

test('Ключ добавляет четвёртый предмет лишь на первом листе, не сдвигая первые три', () => {
  const run = id => {
    const s = game.start(0, 0, seed);
    if (id) s.relics = [id];
    fire(s, -50); fire(s, -45);
    assert.ok(inventory.offer(s, 4));
    return s;
  };
  const s = run('key');
  assert.deepEqual(s.reward.choices.slice(0, 3), run().reward.choices);
  assert.equal(new Set(s.reward.choices).size, 4);
  assert.equal(s.traces.used.key, 1);
  assert.ok(readSave(s));
  inventory.take(s, null);
  fire(s, -57); fire(s, -62);
  assert.ok(inventory.offer(s, 2));
  assert.equal(s.reward.choices.length, 3);
  assert.equal(s.traces.used.key, 1);
});

test('Перо первого хранителя даёт один тонкий луч за лист, даже вместе с Копиркой', () => {
  const s = duel(seed, [4, 2], ['clock', null], true);
  s.relics = ['quill'];
  const rays = game.aimAt(s, 0).rays;
  assert.equal(rays.length, 4);
  assert.ok(rays[3].thin && rays[3].quill);
  assert.ok(Math.abs(Math.abs(rays[3].legs[0].vx) - Math.sin(Math.PI * 16 / 180)) < 1e-8);
  assert.deepEqual(game.aimAt(s, 0).rays, rays);
  assert.deepEqual(s.traces.used, {});
  fire(s, 0);
  assert.equal(s.traces.used.quill, 1);
  assert.equal(game.aimAt(s, 0).rays.length, 3);
  assert.ok(history.rewind(s, 0));
  assert.deepEqual(s.traces.used, {});
  assert.deepEqual(game.aimAt(s, 0).rays, rays);
  const m = duel(seed, [0, 3]);
  m.relics = ['quill'];
  const a = -relics.offset(m) / 2;
  assert.equal(new Set(game.aimAt(m, a).rays.map(ray => ray.legs[0].vx)).size, 3);
});

test('Скрепка спасает от второго шага одной Стрелы и возвращается при отмене', () => {
  const s = game.start(0, 0, seed);
  s.relics = ['clip'];
  s.inventory = ['clock', 'candle'];
  s.foes = [64, 96].map(x => ({ kind: 'swift', x, y: 118 }));
  assert.equal(N.words.preview(s, game.aimAt(s, 0)).clipped, 0);
  fire(s, 0, { id: 'candle', slot: 1 });
  assert.equal(s.foes[0].y, 118);
  assert.ok(relics.ready(s, 'clip'));
  assert.equal(s.clipUsed, undefined);
  const shot = fire(s, 0);
  assert.equal(shot.clipped, 0);
  assert.deepEqual(s.foes.map(f => f.y), [146]);
  assert.equal(s.hp, 2);
  assert.equal(s.traces.foes, 1);
  assert.equal(s.traces.used.clip, 1);
  assert.ok(history.rewind(s, 0));
  assert.equal(s.hp, 3);
  assert.ok(relics.ready(s, 'clip'));
  fire(s, 0);
  fire(s, 0);
  assert.equal(s.hp, 1);
  assert.equal(s.traces.foes, 2);
  assert.equal(s.traces.used.clip, 1);
});

test('Шарф пропускает основной луч через временный запрет один раз, разрыв сильнее', () => {
  const s = duel(seed, [4, 2], ['clock', null], true);
  s.relics = ['scarf'];
  s.duel.wall = { x: 284, y: 44 };
  const aim = game.aimAt(s, 45);
  assert.ok(aim.rays[0].golden);
  assert.ok(aim.rays.slice(1).every(ray => !ray.golden));
  assert.ok(relics.ready(s, 'scarf'));
  fire(s, 45);
  assert.equal(s.traces.used.scarf, 1);
  s.duel.wall = { x: 284, y: 44 };
  assert.ok(game.aimAt(s, 45).rays[0].stopped);
  assert.ok(history.rewind(s, 0));
  assert.ok(game.aimAt(s, 45).rays[0].golden);
  s.duel.wall = { x: 284, y: 91 };
  s.duel.scars = [s.duel.wall];
  const blocked = game.aimAt(s, 58).rays[0];
  assert.ok(blocked.stopped && !blocked.golden);
});

test('Лунное стекло предсказывает реальное перемещение, без тени на замке и последнем ударе', () => {
  const s = duel(seed, [4, 2]);
  s.relics = ['glass'];
  let n = 0;
  for (const a of finish) {
    const book = s.foes[0];
    const m = game.aimAt(s, a);
    assert.equal(Boolean(m.shadow), m.bossHit && !book.guard && book.hp > 1);
    fire(s, a);
    if (m.shadow) {
      n++;
      assert.equal(m.shadow, s.foes[0].x);
    }
  }
  assert.equal(n, 5);
  assert.equal(s.traces.used.glass, 5);
});

test('Печать Академии и Картотека позволяют две независимые замены, сохраняя исходный выбор', () => {
  const { chronicles, records } = shelf(memory(12));
  const s = chronicles.start(0, seed);
  s.relics = ['academy'];
  for (const [a, b, power] of [[-50, -45, 4], [-57, -62, 2]]) {
    fire(s, a); fire(s, b);
    assert.ok(inventory.offer(s, power));
    assert.ok(!inventory.canStudy(s));
    assert.ok(inventory.take(s, null));
    assert.ok(inventory.enterRoom(s, 0));
  }
  assert.deepEqual(s.powerFloors, [1, 1]);
  fire(s, 58); fire(s, -56.5);
  assert.ok(inventory.canSwap(s) && inventory.canStudy(s));
  const hidden = inventory.hiddenPower(0, seed);
  assert.ok(!inventory.powers(0, seed).includes(hidden));
  assert.ok(!inventory.swap(s, 0, 4, true));
  assert.ok(inventory.swap(s, 0, hidden, true));
  assert.ok(readSave(s));
  assert.ok(!inventory.canStudy(s));
  assert.ok(inventory.swap(s, 0, 4));
  assert.ok(!inventory.canSwap(s));
  assert.deepEqual(s.originals, [4, 2]);
  assert.deepEqual(s.academy, { index: 0, before: 4, after: hidden });
  assert.equal(s.exchange.before, hidden);
  assert.equal(s.traces.used.academy, 1);
  assert.ok(readSave(s));
  assert.ok(inventory.take(s, null));
  for (const angle of finish) fire(s, angle);
  records.finish(s);
  records.finish(s);
  assert.equal(records.read().edition.choices[4], 1);
  assert.equal(records.read().edition.choices[hidden], 0);
  assert.equal(records.read().edition.builds['4-2'], 1);
  assert.equal(records.read().measures.relics.academy.used, 1);
});

test('Серебряное перо перерезает Нить даже без брони и попадания в иглу', () => {
  const s = duel(seed, [4, 2], ['feather', null]);
  fire(s, -62); fire(s, -60.5);
  assert.ok(s.duel.thread);
  s.foes.length = 1;
  assert.ok(!s.foes[0].guard);
  const a = angles.find(a => !game.aimAt(s, a).bossHit && !Number.isFinite(N.predict(s).cutAt));
  const choice = { id: 'feather', slot: 0 };
  assert.ok(N.words.preview(s, game.aimAt(s, a)).thread);
  const m = game.aimAt(s, a, choice);
  assert.ok(m.item.ready && m.sever);
  assert.equal(m.cutAt, 0);
  assert.ok(!N.words.preview(s, m).thread);
  const shot = fire(s, a, choice);
  assert.ok(shot.cut && shot.autoCut && !shot.torn);
  assert.equal(s.traces.feather, 1);
  assert.equal(s.traces.thread, 0);
  assert.equal(s.hp, 3);
});

test('Восковая печать бьёт у первого отскока, не задевая книгу напрямую', () => {
  const s = game.start(0, 0, seed);
  s.perks = [5, 6];
  s.seal = true;
  s.foes = [
    { x: 185, y: 30, kind: 'plain', guard: true },
    { x: 193, y: 18, kind: 'plain' },
    { x: 185, y: 30, kind: 'binder', hp: 3 },
  ];
  const m = game.aimAt(s, 0);
  assert.equal(m.wax.radius, 32);
  assert.deepEqual(m.direct.map(Number.isFinite), [false, false, false]);
  assert.deepEqual(m.hits.map(Number.isFinite), [true, false, false]);
  assert.ok(!Number.isFinite(m.wounds[2]));
  s.foes = [{ x: 185, y: 30, kind: 'bomb' }, { x: 216, y: 30, kind: 'plain', guard: true }];
  assert.deepEqual(game.aimAt(s, 0).hits.map(Number.isFinite), [true, true]);
  s.seal = false;
  assert.equal(game.aimAt(s, 0).wax, null);
  assert.deepEqual(N.predict(s).hits.map(Number.isFinite), [false, false]);
});

test('Нить, враг у черты и защита учитываются по реально потерянным словам', () => {
  for (const wax of [false, true]) {
    const s = duel(seed, [wax ? 5 : 1, 2]);
    s.duel.thread = { x: 36, y: 40 };
    s.foes.push({ kind: 'plain', x: 64, y: 146 });
    fire(s, 0);
    assert.equal(s.traces.thread, wax ? 0 : 1);
    assert.equal(s.traces.foes, 1);
    assert.equal(s.traces.thread + s.traces.foes, s.stats.losses);
    if (wax) {
      assert.ok(s.waxFreeze);
      assert.equal(game.aimAt(s, 0).wax, null);
    }
  }
});

test('Сид 358229828, Копирка и Закладка. В третьей фазе нет трёх Нитей подряд', () => {
  const s = duel(358229828, [0, 3], [null, null], true);
  for (const a of [-62, -62, -44.5, -62, -45, -52.5, -34.5, -62, -49.5, -49.5]) fire(s, a);
  assert.equal(s.foes[0].hp, 4);
  let chain = s.duel.streak;
  let pauses = 0;
  for (let i = 0; i < 16; i++) {
    // Оставляем книгу живой, чтобы проверить несколько полных циклов намерений.
    s.foes.length = 1;
    const a = angles.find(a => !game.aimAt(s, a).bossHit);
    const actions = binder.actions(s.duel);
    assert.equal(actions.length, 3);
    const needle = actions.some(action => action.kind === 'thread');
    if (chain === 2) {
      assert.ok(!needle);
      pauses++;
    }
    chain = needle ? chain + 1 : 0;
    fire(s, a);
    s.hp = 3;
    assert.equal(s.duel.streak, chain);
    assert.ok(chain <= 2);
    assert.ok(readSave(s));
  }
  assert.ok(pauses >= 3);
});

test('Двое Часов сохраняют оба расхода. Отменённый выстрел не удлиняет фазу', () => {
  const s = duel(seed, [4, 2], ['clock', 'clock'], true);
  const initial = structuredClone(s.duel);
  fire(s, -62, { id: 'clock', slot: 0, stop: true });
  assert.equal(s.duel.seq, initial.seq);
  assert.equal(s.duel.streak, 0);
  assert.deepEqual(s.traces.phases, [1, 0, 0]);
  assert.ok(history.rewind(s, 1));
  assert.deepEqual(s.duel, initial);
  assert.deepEqual(s.traces.phases, [0, 0, 0]);
  assert.equal(s.traces.stop, 1);
  assert.equal(s.traces.rewind, 1);
  assert.deepEqual(s.stats.used, ['clock', 'clock']);
});

test('Новые числа в отчёте не смешивают режимы, пройденные фазы и старые победы', () => {
  const { records } = shelf(memory(12, 5));
  const s = duel(seed, [4, 2]);
  s.relics = ['glass'];
  for (const a of finish) fire(s, a);
  records.finish(s);
  const d = records.read().measures;
  assert.deepEqual(d.relics.glass, { runs: 1, wins: 1, perfect: 1, used: 5 });
  assert.deepEqual(d.phases, [{ turns: 4, fights: 1 }, { turns: 4, fights: 1 }, { turns: 0, fights: 0 }]);
  assert.equal(d.alone, 0);
  assert.equal(d.bare, 0);
  assert.equal(records.read(true).measures.total, 0);
  assert.equal(records.read(true).edition.bare, 5);
  const report = records.report({}, {});
  assert.match(report, /v0\.4\.5/);
  assert.match(report, /Осколок лунного стекла \| 1 \| 1 \| 1 \| 5/);
  for (const id of relics.ids) assert.ok(report.includes(relics.catalog[id].name));
});

test('Звук новой находки конечен и не перегружает сигнал', () => {
  const sound = N.effects.render('relic');
  assert.ok(sound.length > 10000);
  assert.ok(sound.some(n => Math.abs(n) > .05));
  assert.ok(sound.every(n => Number.isFinite(n) && Math.abs(n) <= 1));
});
