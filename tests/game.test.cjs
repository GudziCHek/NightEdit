'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Загружаем тот же код, что и браузер, без DOM и Canvas.
const context = vm.createContext({});
for (const name of ['content.js', 'game/beam.js', 'game/run.js']) {
  const script = fs.readFileSync(path.join(__dirname, '../src', name), 'utf8');
  vm.runInContext(script, context, { filename: name });
}
const { game, perk } = vm.runInContext('NightEdit', context);

function shoot(state, angle) {
  assert.equal(state.phase, 'aim');
  const aim = game.aimAt(state, angle);
  const shot = game.beginShot(state, aim);
  assert.equal(state.phase, 'flow');
  game.finishShot(state, shot);
}

test('В начале под ударом 4 из 7 клякс, после двух выстрелов доступен выбор', () => {
  const state = game.start();
  assert.equal(state.foes.length, 7);
  assert.equal(game.aimAt(state, state.angle).n, 4);
  shoot(state, 52);
  assert.equal(state.foes.length, 3);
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

// Углы из первого прохождения однофайлового прототипа.
const paths = [
  [perk.MIRROR, perk.PIERCE, [-61, -46, -46], [-54.5, -61.5, -61.5]],
  [perk.MIRROR, perk.FREEZE, [-61, -46, -46], [-54.5, -61.5, -46]],
  [perk.WIDE, perk.PIERCE, [49, -34.5, -62, -43.5], [-62, -54, -62]],
  [perk.WIDE, perk.FREEZE, [49, -34.5, -62, -43.5], [-62, -54, -62]],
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
