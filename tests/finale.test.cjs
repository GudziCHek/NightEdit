'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { N, duel, fire, readSave } = require('./duel.cjs');
const { game, inventory, perk, createBossCollection, createRecords } = N;

function memory() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}

test('В Архиве отдельно хранятся встреча, первая победа и лучший бой', () => {
  const storage = memory();
  const log = createBossCollection(storage);
  assert.equal(log.entry().name, '???');
  const lost = duel();
  log.observe(lost);
  log.observe(readSave(lost));
  assert.equal(log.entry().stage, 'seen');
  assert.equal(log.entry().tips, undefined);
  assert.equal(log.unread.size, 1);
  log.markRead();
  lost.phase = 'end';
  lost.hp = 0;
  log.observe(lost);
  assert.equal(log.unread.size, 0);
  assert.equal(log.won.size, 0);
  for (const [hp, round] of [[2, 9], [3, 7], [1, 10]]) {
    const s = duel();
    log.observe(s);
    Object.assign(s, { hp, round, phase: 'end', foes: [] });
    s.duel.intent = null;
    log.observe(s);
    log.observe(readSave(s));
    assert.equal(log.entry().stage, 'studied');
    assert.equal(log.unread.size, hp === 2 ? 1 : 0);
    log.markRead();
  }
  const reloaded = createBossCollection(storage);
  assert.deepEqual(reloaded.entry().stats.map(row => row[1]), [4, 3, 1, 7]);
  assert.ok(reloaded.entry().tips.length >= 4);
  assert.equal(reloaded.unread.size, 0);
  assert.equal(N.bestiary.kinds.length, 7);
  assert.deepEqual(N.bestiary.pageKinds(duel()), []);
});

test('Запрет записи не мешает Архиву работать в памяти', () => {
  for (const storage of [null, { getItem() { throw Error(); }, setItem() { throw Error(); } }]) {
    const log = createBossCollection(storage);
    const s = duel();
    log.observe(s);
    log.markRead();
    log.observe(s);
    assert.equal(log.entry().stats[0][1], 1);
    assert.equal(log.unread.size, 0);
  }
});

test('Контрольный сид 783115662. Старый маршрут до награды, затем два замка и шесть ранений', () => {
  const s = game.replay(game.start(), 783115662);
  const storage = memory();
  const records = createRecords(storage);
  const powers = N.createPowerCollection(storage);
  storage.setItem('night-edit.stats.v1', JSON.stringify({ fastest: 6, total: 1, wins: 1 }));
  for (const [a, b, power, item] of [
    [-50, -45, perk.TRIPLE, 'feather'], [-57, -62, perk.PIERCE, null], [57.5, -56.5, null, null],
  ]) {
    fire(s, a);
    fire(s, b);
    if (power !== null) assert.ok(inventory.offer(s, power));
    assert.equal(s.phase, 'loot');
    powers.observe(s);
    records.finish(s);
    assert.ok(inventory.take(s, item));
  }
  assert.equal(s.hp, 3);
  assert.equal(s.turn, 6);
  assert.equal(powers.mastered.size, 0);
  assert.equal(records.read().total, 1);
  for (const a of [-62, -60.5, -52, -60.5, -61, -62, -61.5, -60.5]) {
    fire(s, a);
    assert.ok(readSave(s));
  }
  powers.observe(s);
  records.finish(s);
  records.finish(s);
  assert.equal(s.phase, 'end');
  assert.equal(s.hp, 3);
  assert.equal(s.turn, 14);
  assert.equal(s.round, 8);
  assert.equal(s.duel.threads, 3);
  assert.equal(s.duel.locks, 2);
  assert.equal(s.duel.slain, 4);
  assert.equal(s.stats.killed, 44);
  assert.equal(powers.mastered.size, 2);
  assert.equal(records.read().fastest, 6);
  assert.equal(records.read().fastestFour, 14);
  assert.equal(records.read().total, 2);
  assert.equal(records.read().replays, 1);
  const again = game.restart(s, 42);
  assert.equal(again.duel, undefined);
  assert.equal(again.page, 0);
  assert.equal(again.letter, 1);
});

test('Новая версия читает старый финал на трёх листах без Переплётчика', () => {
  const s = game.start(0, 0, 45);
  Object.assign(s, { page: 2, turn: 8, round: 2, phase: 'end', foes: [], perks: [0, 2], awards: [] });
  const result = readSave(s);
  assert.equal(result.phase, 'end');
  assert.equal(result.duel, undefined);
  assert.equal(result.page, 2);
});

function menu(writeText) {
  const nodes = new Map();
  const q = key => {
    if (!nodes.has(key)) nodes.set(key, {
      addEventListener(event, fn) { this[event] = fn; },
      removeAttribute() {}, classList: { toggle() {} },
    });
    return nodes.get(key);
  };
  const timeouts = new Map();
  const actions = { state: () => state };
  const state = { phase: 'end', seed: 35 };
  const context = {
    NightEdit: { pages: N.pages }, navigator: { clipboard: { writeText } }, window: {},
    setTimeout(fn, time) { timeouts.set(fn, time); return fn; },
    clearTimeout(id) { timeouts.delete(id); },
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/seed-menu.js'), 'utf8'), context);
  const api = context.NightEdit.createSeedMenu(q, actions);
  return { click: q('.copy-seed').click, button: q('.copy-seed'), status: q('.copy-status'), timeouts, reset: () => api.refresh({ phase: 'aim' }) };
}

test('Надпись о копировании исчезает через две секунды с последнего нажатия', async () => {
  const m = menu(async code => assert.equal(code, '000000035'));
  await m.click();
  assert.equal(m.status.textContent, 'Сид скопирован');
  assert.equal(m.button.textContent, '✓ Скопировано');
  await m.click();
  assert.equal(m.timeouts.size, 1);
  const [[hide, delay]] = m.timeouts;
  assert.equal(delay, 2000);
  assert.equal(m.status.hidden, false);
  hide();
  assert.equal(m.button.textContent, 'Копировать');
  assert.equal(m.status.hidden, true);
  assert.equal(m.status.textContent, '');
  assert.equal(m.timeouts.size, 0);
});

test('Ручное копирование остаётся доступным. Поздний ответ не затрагивает новое письмо', async () => {
  const m = menu(async () => { throw Error('Нет доступа'); });
  await m.click();
  assert.match(m.status.textContent, /вручную/);
  assert.equal(m.timeouts.size, 0);
  let done;
  const late = menu(() => new Promise(resolve => { done = resolve; }));
  const pending = late.click();
  late.reset();
  done();
  await pending;
  assert.equal(late.status.hidden, true);
  assert.equal(late.timeouts.size, 0);
});
