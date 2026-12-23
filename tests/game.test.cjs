'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Загружаем тот же код, что и браузер, без DOM и Canvas.
const context = vm.createContext({});
for (const name of ['content.js', 'bestiary.js', 'items.js', 'game/pages.js', 'game/enemies.js',
  'game/relics.js', 'game/history.js', 'game/inventory.js', 'game/items.js', 'game/binder.js', 'game/beam.js', 'game/run.js', 'widget.js']) {
  const script = fs.readFileSync(path.join(__dirname, '../src', name), 'utf8');
  vm.runInContext(script, context, { filename: name });
}
require('./classic.cjs')(vm.runInContext('NightEdit', context));
const { game, perk, enemies, widget, predict, bestiary } = vm.runInContext('NightEdit', context);

function shoot(state, angle) {
  assert.equal(state.phase, 'aim');
  const aim = game.aimAt(state, angle);
  const shot = game.beginShot(state, aim);
  assert.equal(state.phase, 'flow');
  game.finishShot(state, shot);
}

test('Первый луч задевает 4 цели, а цепной взрыв добавляет пятую', () => {
  const state = game.start();
  assert.equal(state.foes.length, 7);
  const aim = game.aimAt(state, state.angle);
  assert.equal(aim.direct.filter(Number.isFinite).length, 4);
  assert.equal(aim.n, 5);
  shoot(state, 52);
  assert.equal(state.foes.length, 2);
  assert.equal(state.hp, 3);
  shoot(state, -62);
  assert.equal(state.phase, 'pick');
  assert.equal(state.turn, 2);
});

test('Прицел округляется до половины градуса и остаётся в границах поля', () => {
  const state = game.start();
  for (const [angle, expected] of [[-90, -62], [1.32, 1.5], [90, 62]]) {
    game.aimAt(state, angle);
    assert.equal(state.angle, expected);
  }
});

test('При потере всех слов повторный забег возвращает то же письмо', () => {
  const state = game.start();
  for (let i = 0; i < 9 && state.phase === 'aim'; i++) shoot(state, 0);
  assert.equal(state.phase, 'end');
  assert.equal(state.hp, 0);
  const next = game.restart(state);
  assert.equal(next.letter, state.letter);
  assert.equal(next.run, 1);
  assert.equal(next.hp, 3);
  assert.equal(next.turn, 0);
});

function blot(kind, x, y, guard = false) {
  return { kind, x, y, guard, style: 0 };
}

test('Цепь проходит через две бомбы, задевает броню и не перескакивает пустую клетку', () => {
  const foes = [
    blot('bomb', 64, 34), blot('bomb', 96, 62), blot('plain', 128, 62, true), blot('plain', 160, 62),
  ];
  const direct = [5, Infinity, Infinity, Infinity];
  const hits = enemies.detonate(foes, direct);
  assert.deepEqual(Array.from(hits), [5, 5 + enemies.delay, 5 + 2 * enemies.delay, Infinity]);
  assert.equal(direct[1], Infinity);
  const shot = enemies.planTurn(foes, hits, false);
  assert.equal(shot.remaining.length, 1);
  assert.equal(shot.remaining[0].x, 160);
});

test('Двойник под лучом и двумя взрывами оставляет только две капли', () => {
  const foes = [blot('bomb', 128, 90), blot('split', 160, 90), blot('bomb', 192, 90)];
  const hits = enemies.detonate(foes, [0, 100, 0]);
  const shot = enemies.planTurn(foes, hits, false);
  assert.equal(shot.births.length, 2);
  assert.equal(shot.remaining.length, 2);
  assert.ok(shot.remaining.every(e => e.kind === 'small' && e.y === 90));
  assert.notEqual(shot.remaining[0].x, shot.remaining[1].x);
  const moved = enemies.planTurn(shot.remaining, [Infinity, Infinity], false);
  assert.ok(moved.remaining.every(e => e.y === 118));
  assert.equal(enemies.planTurn(moved.remaining, [0, 0], false).remaining.length, 0);
});

test('При распаде на нижнем ряду у игрока остаётся ход, каждая упущенная капля стоит слова', () => {
  const state = game.start();
  state.foes = [blot('split', 160, 146)];
  shoot(state, 0);
  assert.equal(state.hp, 3);
  assert.equal(state.phase, 'aim');
  const shot = enemies.planTurn(state.foes, [Infinity, Infinity], false);
  assert.equal(shot.drops, 2);
  assert.equal(shot.remaining.length, 0);
});

test('Стрела не проходит сквозь кляксу или новорождённые капли', () => {
  const foes = [blot('swift', 160, 34), blot('split', 160, 62)];
  const together = enemies.planTurn(foes, [Infinity, Infinity], false);
  assert.equal(together.remaining[0].y, 62);
  assert.equal(together.remaining[1].y, 90);
  const blocked = enemies.planTurn(foes, [Infinity, 0], false);
  assert.equal(blocked.remaining[0].y, 34);
  const alone = enemies.planTurn([foes[0]], [Infinity], false);
  assert.equal(alone.remaining[0].y, 90);
});

test('Двойной шаг стирает одно слово, а Закладка останавливает оба шага', () => {
  const state = game.start();
  state.foes = [blot('swift', 64, 118)];
  state.perks = [perk.MIRROR, perk.FREEZE];
  state.round = 2;
  shoot(state, 0);
  assert.equal(state.foes[0].y, 118);
  assert.equal(state.hp, 3);
  shoot(state, 0);
  assert.equal(state.foes.length, 0);
  assert.equal(state.hp, 2);
});

test('Выживший целитель защищает одну ближайшую обычную кляксу после движения', () => {
  const foes = [blot('healer', 160, 34), blot('plain', 96, 34),
    blot('plain', 192, 34), blot('split', 160, 62), blot('plain', 160, 146)];
  const misses = foes.map(() => Infinity);
  const shot = enemies.planTurn(foes, misses, false);
  assert.equal(shot.shields.length, 1);
  assert.equal(shot.shields[0].target.x, 192);
  assert.equal(shot.shields[0].target.y, 62);
  assert.equal(shot.remaining.filter(e => e.guard).length, 1);
  assert.equal(foes[2].guard, false);
  misses[0] = 0;
  assert.equal(enemies.planTurn(foes, misses, false).shields.length, 0);
});

test('Подсветка совпадает с исходом при каждом угле с двумя лучами', () => {
  const state = game.start();
  game.choosePower(state, perk.MIRROR);
  game.choosePower(state, perk.PIERCE);
  for (let angle = -62; angle <= 62; angle += 0.5) {
    const aim = predict({ ...state, angle });
    const shot = enemies.planTurn(state.foes, aim.hits, false);
    assert.equal(state.foes.length - aim.n + shot.births.length - shot.drops, shot.remaining.length);
  }
});

test('Состояние виджета поддерживает новые виды и старые записи без поля kind', () => {
  const state = game.start();
  const data = { privateContent: { nocturne: state } };
  assert.equal(widget.read(data).foes[4].kind, 'bomb');
  for (const foe of state.foes) delete foe.kind;
  assert.equal(predict(widget.read(data)).n, 4);
  state.foes[0].kind = 'other';
  assert.equal(widget.read(data), null);
});

test('Закладка срабатывает на каждом третьем ходу листа', () => {
  const state = game.start();
  shoot(state, 52);
  shoot(state, -62);
  assert.equal(game.pageTurn(state), 2);
  game.choosePower(state, perk.WIDE);
  assert.equal(game.pageTurn(state), 1);
  for (const angle of [-20, 62, 62]) shoot(state, angle);
  assert.equal(state.turn, 5);
  game.choosePower(state, perk.FREEZE);
  for (const round of [1, 2, 3, 4]) {
    const frozen = round % 3 === 0;
    assert.equal(game.pageTurn(state), round);
    assert.equal(game.isFrozen(state), frozen);
    const shot = game.beginShot(state, game.aimAt(state, 36));
    assert.equal(game.pageTurn(state), round);
    assert.equal(shot.freeze, frozen);
    assert.equal(shot.steps.every(step => step === 0), frozen);
    if (round === 2) {
      assert.equal(shot.shields.length, 1);
      assert.equal(shot.drops, 1);
    }
    game.finishShot(state, shot);
  }
  assert.equal(state.turn, 9);
});

test('Броня блокирует прямой удар, но луч летит дальше. Перо исключает блок', () => {
  const foes = [blot('plain', 64, 90, true), blot('plain', 128, 34)];
  const aim = predict({ foes, angle: -51, perks: [] });
  assert.ok(Number.isFinite(aim.blocked[0]));
  assert.equal(aim.hits[0], Infinity);
  assert.equal(aim.blocked[1], Infinity);
  assert.ok(aim.hits[1] > aim.blocked[0] && Number.isFinite(aim.hits[1]));
  const pierce = predict({ foes, angle: -51, perks: [perk.PIERCE] });
  assert.equal(pierce.blocked[0], Infinity);
  assert.equal(pierce.hits[0], aim.blocked[0]);
});

test('После блока рикошет снимает ту же цель ровно один раз', () => {
  const foes = [blot('plain', 160, 90, true)];
  const aim = predict({ foes, angle: 0, perks: [perk.MIRROR] });
  assert.equal(aim.blocked[0], 78);
  assert.equal(aim.hits[0], 222);
  assert.equal(aim.n, 1);
  assert.equal(enemies.planTurn(foes, aim.hits, false).remaining.length, 0);
});

function memoryStorage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem(key, value) { values.set(key, value); },
  };
}

test('Встречи, победы и перезагрузка за полный забег, включая отложенное появление Капли', () => {
  const storage = memoryStorage();
  const book = bestiary.createJournal(storage);
  const state = game.start();
  assert.deepEqual([...book.observe(state).fresh], ['plain', 'bomb']);
  assert.equal(book.observe(state).fresh.length, 0);
  assert.equal(book.studied.size, 0);
  shoot(state, 52);
  assert.equal(book.observe(state).learned.length, 0);
  shoot(state, -62);
  assert.deepEqual([...book.observe(state).learned], ['plain', 'bomb']);
  assert.equal(book.observe(state).learned.length, 0);

  game.choosePower(state, perk.WIDE);
  assert.deepEqual([...book.observe(state).fresh], ['guard', 'swift', 'split']);
  const aim = game.aimAt(state, -20);
  assert.ok(aim.blocked.some(Number.isFinite));
  assert.equal(book.entry('small').stage, 'unknown');
  shoot(state, -20);
  assert.deepEqual([...book.observe(state).fresh], ['small']);
  assert.equal(book.entry('small').stage, 'seen');
  shoot(state, 62);
  shoot(state, 62);
  assert.deepEqual([...book.observe(state).learned], ['guard', 'swift', 'split', 'small']);
  assert.equal(book.studied.size, 6);

  game.choosePower(state, perk.FREEZE);
  assert.deepEqual([...book.observe(state).fresh], ['healer']);
  for (const angle of [36, -51.5, 41]) shoot(state, angle);
  assert.equal(state.hp, 3);
  assert.equal(state.phase, 'loot');
  assert.equal(game.pageTurn(state), 3);
  assert.equal(state.turn, 8);
  assert.deepEqual([...book.observe(state).learned], ['healer']);
  assert.equal(book.observe(game.restart(state)).fresh.length, 0);
  const reloaded = bestiary.createJournal(storage);
  assert.equal(reloaded.seen.size, 7);
  assert.equal(reloaded.studied.size, 7);
  assert.equal(reloaded.observe(game.start()).fresh.length, 0);
  assert.equal(reloaded.observe(state).learned.length, 0);
});

test('До встречи нет имени и описания, до победы доступны только намёки', () => {
  const book = bestiary.createJournal();
  const clues = new Set();
  for (const kind of bestiary.kinds) {
    const hidden = book.entry(kind);
    assert.equal(hidden.stage, 'unknown');
    assert.equal(hidden.name, '???');
    assert.equal(hidden.description, '???');
    assert.equal(hidden.hint, undefined);
  }
  assert.equal(book.seen.size, 0);
  const state = game.start();
  state.foes = bestiary.kinds.map(kind => kind === 'guard'
    ? blot('plain', 160, 90, true) : blot(kind, 160, 90));
  book.observe(state);
  for (const kind of bestiary.kinds) {
    const first = book.entry(kind);
    assert.equal(first.stage, 'seen');
    assert.notEqual(first.name, '???');
    if (first.hint) assert.equal(first.hint, first.description);
    clues.add(first.description);
  }
  assert.equal(clues.size, 7);
  assert.doesNotMatch(book.entry('healer').description, /ближайш|броню/);
  book.observe({ phase: 'pick', hp: 1, encounters: bestiary.kinds, foes: [] });
  for (const kind of bestiary.kinds) {
    assert.equal(book.entry(kind).stage, 'studied');
    assert.ok(!clues.has(book.entry(kind).description));
  }
  assert.match(book.entry('healer').hint, /Даёт броню/);
  assert.match(book.entry('healer').description, /заморозк/);
});

test('Поражение сохраняет встречу, победа на другом листе не изучает чужие виды', () => {
  const storage = memoryStorage();
  const state = game.start();
  state.hp = 1;
  state.foes = [blot('healer', 64, 146)];
  const first = bestiary.createJournal(storage);
  first.observe(state);
  shoot(state, 0);
  assert.equal(state.hp, 0);
  assert.equal(state.foes.length, 0);
  assert.equal(first.observe(state).learned.length, 0);
  const next = bestiary.createJournal(storage);
  assert.equal(next.entry('healer').stage, 'seen');
  const retry = game.restart(state);
  retry.hp = 1;
  retry.foes = [blot('plain', 160, 90)];
  next.observe(retry);
  shoot(retry, 0);
  assert.equal(retry.phase, 'pick');
  assert.deepEqual([...next.observe(retry).learned], ['plain']);
  assert.equal(next.entry('healer').stage, 'seen');
});

test('Ушедший за черту Двойник не открывает Каплю, смена листа сбрасывает список', () => {
  const book = bestiary.createJournal();
  const state = game.start();
  state.foes = [blot('split', 64, 146)];
  book.observe(state);
  shoot(state, 0);
  assert.equal(state.hp, 2);
  assert.deepEqual([...book.observe(state).learned], ['split']);
  assert.equal(book.entry('small').stage, 'unknown');
  game.choosePower(state, perk.MIRROR);
  assert.equal(state.encounters.length, 0);
});

test('Прогресс 0.2.1 мигрирует без повторных встреч и без выдачи побед', () => {
  const storage = memoryStorage();
  const legacy = JSON.stringify([...bestiary.kinds, 'other', 'bomb']);
  storage.setItem('night-edit.bestiary.v1', legacy);
  const book = bestiary.createJournal(storage);
  const state = game.start();
  assert.equal(book.seen.size, 7);
  assert.equal(book.studied.size, 0);
  assert.equal(book.observe(state).fresh.length, 0);
  assert.equal(JSON.parse(storage.getItem('night-edit.bestiary.v2')).seen.length, 7);
  shoot(state, 52);
  shoot(state, -62);
  assert.deepEqual([...book.observe(state).learned], ['plain', 'bomb']);
  const reopened = bestiary.createJournal(storage);
  assert.equal(reopened.studied.size, 2);
  assert.equal(reopened.entry('healer').stage, 'seen');
  assert.equal(storage.getItem('night-edit.bestiary.v1'), legacy);
});

test('Виджет помнит исчезнувшие цели и принимает старые записи без истории', () => {
  const state = game.start();
  const data = { privateContent: { nocturne: state } };
  delete state.encounters;
  const old = widget.read(data);
  assert.ok(old);
  shoot(old, 52);
  const resumed = widget.read({ privateContent: { nocturne: old } });
  assert.ok(resumed.encounters.includes('bomb'));
  assert.ok(!resumed.foes.some(foe => foe.kind === 'bomb'));
  shoot(resumed, -62);
  assert.deepEqual([...bestiary.createJournal().observe(resumed).learned], ['plain', 'bomb']);
  for (const invalid of ['bomb', ['bad'], Array(8).fill('plain')]) {
    state.encounters = invalid;
    assert.equal(widget.read(data), null);
  }
});

test('Бестиарий работает при ошибке чтения, записи или повреждении сохранения', () => {
  for (const value of ['{', '{}', '["other","__proto__"]', '{"studied":["bad"],"seen":123}', null]) {
    const book = bestiary.createJournal({
      getItem() { if (value === null) throw Error(); return value; },
      setItem() { throw Error(); },
    });
    assert.equal(book.seen.size, 0);
    const state = game.start();
    assert.deepEqual([...book.observe(state).fresh], ['plain', 'bomb']);
    assert.equal(book.observe(state).fresh.length, 0);
    shoot(state, 52);
    shoot(state, -62);
    assert.equal(book.observe(state).learned.length, 2);
    assert.equal(book.observe(state).learned.length, 0);
  }
});

// Примеры прохождения всех листов с новыми противниками.
const paths = [
  [perk.MIRROR, perk.PIERCE, [-24, 49, 61], [36, 5, 43]],
  [perk.MIRROR, perk.FREEZE, [-24, 49, 61], [-56, -61.5, -61]],
  [perk.WIDE, perk.PIERCE, [-24, 62, 62], [36, -62, 47]],
  [perk.WIDE, perk.FREEZE, [-24, 62, 62], [36, -51.5, 41]],
];

for (const [first, second, pageTwo, pageThree] of paths) {
  test('Три листа без потери слов, усиления ' + first + ' и ' + second, () => {
    const state = game.start();
    shoot(state, 52);
    shoot(state, -62);
    for (const [power, angles] of [[first, pageTwo], [second, pageThree]]) {
      assert.equal(state.phase, 'pick');
      game.choosePower(state, power);
      for (const angle of angles) shoot(state, angle);
    }
    assert.equal(state.page, 2);
    assert.equal(state.phase, 'loot');
    assert.equal(state.hp, 3);
    assert.equal(state.reward.power, null);
  });
}
