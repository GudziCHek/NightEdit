'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({});
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const [, file] of html.matchAll(/<script defer src="([^"]+)"/g)) {
  if (file !== 'src/main.js') vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
}
require('./classic.cjs')(vm.runInContext('NightEdit', context));
const { game, inventory, itemUse, history, items, perk, createCollection, bestiary, widget } =
  vm.runInContext('NightEdit', context);

function random(...values) {
  let index = 0;
  return () => values[index++ % values.length];
}

function blot(kind, x, y, guard = false) {
  return { kind, x, y, guard, style: 0 };
}

function withItems(first, second = null) {
  const state = game.start();
  state.inventory = [first, second];
  return state;
}

function shot(state, angle, slot, point) {
  const choice = slot === undefined ? null : { slot, id: state.inventory[slot], point };
  const aim = game.aimAt(state, angle, choice);
  const plan = game.beginShot(state, aim);
  assert.ok(plan);
  game.finishShot(state, plan);
  return { aim, plan };
}

function memory() {
  const map = new Map();
  return { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
}

test('В начале забега — один из четырёх предметов и пустая ячейка', () => {
  const rolls = [[0, 0, 'candle'], [0, .8, 'eraser'], [.99, .1, 'ink'], [.99, .9, 'clock']];
  for (const [tier, pick, id] of rolls) {
    assert.deepEqual([...inventory.start(random(tier, pick))], [id, null]);
  }
  const state = game.restart(withItems('feather', 'scroll'));
  assert.ok(['candle', 'eraser', 'ink', 'clock'].includes(state.inventory[0]));
  assert.equal(state.inventory[1], null);
});

test('Вес относится к группе редкости, предложения различны и не меняются при повторном входе', () => {
  for (const [roll, tier] of [[.49, 'common'], [.5, 'uncommon'], [.849, 'uncommon'], [.85, 'rare']]) {
    const state = withItems(null);
    state.hp = 2;
    state.phase = 'pick';
    assert.ok(inventory.offer(state, perk.WIDE, random(roll, 0)));
    const offered = state.reward.choices;
    assert.equal(items.catalog[offered[0]].tier, tier);
    assert.equal(new Set(offered).size, 3);
    assert.equal(inventory.offer(state, perk.MIRROR), false);
    assert.deepEqual(widget.read({ privateContent: { nocturne: state } }).reward, state.reward);
  }
});

test('Рукопись при полном здоровье и перо с пробитием не выпадают. Замена требует выбора', () => {
  const state = withItems('candle', 'eraser');
  game.choosePower(state, perk.MIRROR);
  state.phase = 'pick';
  assert.ok(inventory.offer(state, perk.PIERCE, () => .5));
  const { choices } = state.reward;
  assert.equal(choices.length, 3);
  assert.ok(!choices.includes('scroll') && !choices.includes('feather'));
  assert.equal(items.catalog[choices[0]].tier, 'common');
  assert.equal(inventory.take(state, choices[0]), false);
  assert.equal(inventory.take(state, 'scroll', 0), false);
  assert.equal(inventory.take(state, choices[0], 2), false);
  assert.equal(inventory.take(state, choices[0], state.inventory.indexOf(choices[0])), false);
  assert.deepEqual(state.inventory, ['candle', 'eraser']);
  const replacement = choices.find(id => id !== 'eraser');
  assert.ok(inventory.take(state, replacement, 1));
  assert.deepEqual(state.inventory, ['candle', replacement]);
  assert.equal(state.phase, 'aim');
  assert.equal(state.page, 2);
  assert.equal(state.reward, null);
  assert.equal(inventory.take(state, choices[1], 0), false);
});

test('Даже с двумя одинаковыми вещами остаются три полезные награды', () => {
  for (const id of items.ids) {
    const state = withItems(id, id);
    game.choosePower(state, perk.WIDE);
    state.phase = 'pick';
    assert.ok(inventory.offer(state, perk.PIERCE, () => 0));
    assert.equal(new Set(state.reward.choices).size, 3);
    assert.ok(!state.reward.choices.includes(id));
  }
});

test('Маршрут через два экрана добычи без применения предметов сохраняет восемь ходов', () => {
  const state = withItems('clock');
  shot(state, 52);
  shot(state, -62);
  assert.equal(inventory.offer(state, perk.FREEZE), false);
  inventory.offer(state, perk.WIDE, () => 0);
  assert.ok(inventory.take(state, 'candle'));
  assert.deepEqual(state.inventory, ['clock', 'candle']);
  for (const angle of [-20, 62, 62]) shot(state, angle);
  inventory.offer(state, perk.FREEZE);
  assert.ok(inventory.take(state, null));
  for (const angle of [36, -51.5, 41]) shot(state, angle);
  assert.deepEqual(state.inventory, ['clock', 'candle']);
  assert.equal(state.phase, 'loot');
  assert.equal(state.reward.power, null);
  assert.equal(state.turn, 8);
  assert.equal(state.hp, 3);
  assert.equal(inventory.offer(state, perk.FREEZE), false);
  assert.equal(history.rewind(state, 0), false);
});

test('Выбор и отмена не расходуют предмет. Повторный выстрел с тем же предметом запрещён', () => {
  const state = withItems('candle', 'ink');
  const before = JSON.stringify(state);
  const selected = game.aimAt(state, 52, { slot: 0, id: 'candle' });
  assert.equal(game.aimAt(state, 52).item, null);
  assert.equal(JSON.stringify(state), before);
  const plan = game.beginShot(state, selected);
  assert.equal(game.beginShot(state, selected), null);
  game.finishShot(state, plan);
  game.finishShot(state, plan);
  assert.equal(state.round, 1);
  assert.equal(game.beginShot(state, selected), null);
  assert.deepEqual(state.inventory, [null, 'ink']);
});

test('Свеча и Закладка останавливают два хода подряд. Целитель и деление действуют', () => {
  const state = withItems('candle', 'candle');
  state.round = 1;
  state.perks = [perk.WIDE, perk.FREEZE];
  state.foes = [blot('swift', 64, 34), blot('plain', 96, 62), blot('healer', 96, 34), blot('split', 160, 90)];
  const { plan } = shot(state, 0, 0);
  assert.ok(plan.freeze);
  assert.ok(plan.steps.every(n => n === 0));
  assert.equal(plan.shields.length, 1);
  assert.equal(plan.births.length, 2);
  assert.match(itemUse.reason(state, 1), /Закладка/);
  assert.equal(game.beginShot(state, game.aimAt(state, 0, { slot: 1, id: 'candle' })), null);
  assert.ok(shot(state, 0).plan.freeze);
  assert.equal(state.foes[0].y, 34);
  assert.equal(state.inventory[1], 'candle');
  assert.equal(itemUse.reason(state, 1), '');
});

test('Серебряное перо усиливает оба луча и широкий луч ровно один раз', () => {
  for (const power of [perk.MIRROR, perk.WIDE]) {
    const state = withItems('feather');
    state.perks = [power];
    state.foes = [blot('plain', 64, 90, true), blot('plain', 256, 90, true), blot('plain', 160, 34)];
    const angle = power === perk.WIDE ? -45 : -51;
    const base = game.aimAt(state, angle);
    assert.ok(base.blocked.some(Number.isFinite));
    const { aim } = shot(state, angle, 0);
    assert.ok(aim.blocked.every(n => n === Infinity));
    assert.ok(Number.isFinite(aim.direct[0]));
    if (power === perk.MIRROR) assert.ok(Number.isFinite(aim.direct[1]));
    assert.deepEqual(state.perks, [power]);
    assert.equal(state.inventory[0], null);
  }
});

test('Ластик игнорирует особые цели и броню, убирает цель до выдачи щита', () => {
  const state = withItems('eraser');
  state.foes = [blot('plain', 64, 34), blot('plain', 96, 34, true), blot('healer', 64, 62)];
  for (const point of [null, { x: 96, y: 34 }, { x: 64, y: 62 }, { x: NaN, y: 34 }]) {
    const aim = game.aimAt(state, 0, { id: 'eraser', slot: 0, point });
    assert.equal(aim.item.ready, false);
    assert.equal(game.beginShot(state, aim), null);
    assert.equal(state.inventory[0], 'eraser');
  }
  const { aim, plan } = shot(state, 0, 0, { x: 66, y: 33 });
  assert.equal(aim.n, 1);
  assert.equal(plan.shields.length, 0);
  assert.equal(state.foes.length, 2);
});

test('Рукопись ограничена тремя словами. Восстановление предшествует потере', () => {
  const state = withItems('scroll');
  assert.ok(itemUse.reason(state, 0));
  assert.equal(game.beginShot(state, game.aimAt(state, 0, { slot: 0, id: 'scroll' })), null);
  state.hp = 1;
  state.foes = [blot('plain', 64, 146), blot('plain', 96, 34)];
  const plan = game.beginShot(state, game.aimAt(state, 0, { slot: 0, id: 'scroll' }));
  assert.equal(state.hp, 2);
  game.finishShot(state, plan);
  assert.equal(state.hp, 1);
  assert.equal(state.phase, 'aim');
  assert.equal(state.inventory[0], null);
});

test('Чернильница запускает цепь. Совпадение взрыва и луча не удваивает распад', () => {
  const state = withItems('ink');
  state.foes = [blot('bomb', 64, 34), blot('bomb', 96, 62), blot('plain', 128, 62, true),
    blot('split', 160, 62), blot('bomb', 128, 90)];
  const empty = game.aimAt(state, 0, { slot: 0, id: 'ink', point: { x: 250, y: 120 } });
  assert.equal(game.beginShot(state, empty), null);
  const { aim, plan } = shot(state, 0, 0, { x: 64, y: 34 });
  assert.equal(aim.n, 5);
  assert.equal(plan.births.length, 2);
  assert.equal(state.foes.length, 2);
  assert.ok(state.foes.every(foe => foe.kind === 'small'));
});

test('На всех углах с предметами сохраняется совпадение прицела и результата', () => {
  for (const id of ['feather', 'ink', 'eraser', 'candle', 'scroll']) {
    const state = withItems(id);
    game.choosePower(state, perk.MIRROR);
    state.hp = 2;
    const choice = { id, slot: 0, point: { x: 64, y: 34 } };
    for (let angle = -62; angle <= 62; angle += .5) {
      const copy = structuredClone(state);
      const aim = game.aimAt(copy, angle, choice);
      const plan = game.beginShot(copy, aim);
      assert.equal(state.foes.length - aim.n + plan.births.length - plan.drops, plan.remaining.length);
      assert.equal(plan.used, id);
    }
  }
});

test('Часы возвращают угол, слова, броню, состав и ход. Предметы и записи не откатываются', () => {
  const state = withItems('clock', 'scroll');
  state.hp = 2;
  state.perks = [perk.WIDE, perk.FREEZE];
  state.foes = [blot('healer', 64, 34), blot('plain', 96, 34), blot('split', 160, 90)];
  const book = bestiary.createJournal();
  const foes = structuredClone(state.foes);
  assert.equal(history.rewind(state, 0), false);
  state.round = 1;
  shot(state, 0, 1);
  assert.ok(game.isFrozen(state));
  assert.equal(state.hp, 3);
  assert.ok(state.foes[1].guard);
  book.observe(state);
  game.aimAt(state, 62);
  assert.ok(history.rewind(state, 0));
  assert.equal(state.angle, 0);
  assert.equal(state.hp, 2);
  assert.deepEqual(structuredClone(state.foes), foes);
  assert.equal(state.turn, 0);
  assert.equal(state.round, 1);
  assert.equal(game.isFrozen(state), false);
  assert.deepEqual(state.inventory, [null, null]);
  assert.equal(history.rewind(state, 0), false);
  assert.ok(book.seen.has('small'));
});

test('Часы не работают между листами и запрещают второй предмет на переигрываемом ходу', () => {
  const state = withItems('clock', 'candle');
  shot(state, 52);
  assert.ok(history.rewind(state, 0));
  assert.ok(itemUse.reason(state, 1));
  shot(state, 52);
  assert.equal(itemUse.reason(state, 1), '');
  shot(state, -62);
  assert.equal(state.previous, null);
  assert.equal(history.rewind(state, 0), false);
  game.choosePower(state, perk.WIDE);
  assert.equal(history.available(state), false);
});

test('Архив не открывает варианты наград до получения. Использование и находки сохраняются', () => {
  const storage = memory();
  const book = createCollection(storage);
  const state = withItems('candle');
  book.observe(state.inventory);
  assert.equal(book.entry('candle').stage, 'seen');
  state.phase = 'pick';
  inventory.offer(state, perk.WIDE, () => 0);
  const [id, ignored] = state.reward.choices.filter(item => !state.inventory.includes(item));
  book.observe(state.inventory);
  assert.equal(book.entry(id).stage, 'unknown');
  assert.ok(inventory.take(state, id));
  book.observe(state.inventory);
  assert.equal(book.entry(id).stage, 'seen');
  shot(state, 0, 0);
  book.observe(state.inventory, 'candle');
  const next = createCollection(storage);
  assert.equal(next.entry('candle').stage, 'studied');
  assert.equal(next.entry(ignored).name, '???');
  assert.equal(next.found.size, 2);
  assert.equal(next.used.size, 1);
});

test('Красная метка переживает перезагрузку и гаснет при чтении, затем возвращается после изучения', () => {
  const storage = memory();
  const state = game.start();
  const book = bestiary.createJournal(storage);
  book.observe(state);
  const next = bestiary.createJournal(storage);
  assert.equal(next.unread.size, 2);
  next.markRead();
  next.observe(state);
  assert.equal(next.unread.size, 0);
  shot(state, 52);
  shot(state, -62);
  next.observe(state);
  assert.equal(next.unread.size, 2);
  next.markRead();
  assert.equal(bestiary.createJournal(storage).unread.size, 0);
});

test('Старые записи не зажигают метку повторно. При запрете записи коллекция остаётся в памяти', () => {
  const storage = memory();
  storage.setItem('night-edit.bestiary.v2', JSON.stringify({ seen: ['plain', 'bomb'], studied: ['plain'] }));
  const book = bestiary.createJournal(storage);
  book.observe(game.start());
  assert.equal(book.unread.size, 0);
  assert.equal(book.entry('plain').stage, 'studied');
  const bag = createCollection({
    getItem: () => '{',
    setItem() { throw Error('readonly'); },
  });
  bag.observe(['clock', null]);
  bag.observe([null, null], 'clock');
  assert.equal(bag.entry('clock').stage, 'studied');
  assert.equal(bag.found.size, 1);
});

test('Сохранение виджета поддерживает 0.2.2, снимки хода и отбрасывает неверные предметы', () => {
  const state = withItems('clock');
  const read = value => widget.read({ privateContent: { nocturne: value } });
  shot(state, 52);
  assert.ok(history.rewind(read(state), 0));
  assert.equal(read({ ...state, inventory: ['other', null] }), null);
  assert.equal(read({ ...state, previous: { ...state.previous, page: 1 } }), null);
  const old = { ...state };
  for (const key of ['inventory', 'previous', 'rewound', 'reward']) delete old[key];
  assert.deepEqual([...read(old).inventory], [null, null]);
});
