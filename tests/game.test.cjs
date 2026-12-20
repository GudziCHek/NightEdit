'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Загружаем тот же код, что и браузер, без DOM и Canvas.
const context = vm.createContext({});
for (const name of ['content.js', 'game/enemies.js', 'game/beam.js', 'game/run.js', 'widget.js']) {
  const script = fs.readFileSync(path.join(__dirname, '../src', name), 'utf8');
  vm.runInContext(script, context, { filename: name });
}
const { game, perk, enemies, widget, predict } = vm.runInContext('NightEdit', context);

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
  state.round = 1;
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

// Примеры прохождения всех листов с новыми противниками.
const paths = [
  [perk.MIRROR, perk.PIERCE, [-24, 49, 61], [36, 5, 43]],
  [perk.MIRROR, perk.FREEZE, [-24, 49, 61], [36, -61.5, 46, 49]],
  [perk.WIDE, perk.PIERCE, [-24, 62, 62], [36, -62, 47]],
  [perk.WIDE, perk.FREEZE, [-24, 62, 62], [36, 53, 47]],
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
    assert.equal(state.phase, 'end');
    assert.equal(state.hp, 3);
    assert.equal(game.restart(state).letter, 1);
  });
}
