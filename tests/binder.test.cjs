'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { N, duel, fire, angles, readSave } = require('./duel.cjs');
const { game, inventory, binder, perk, history } = N;

test('После третьего листа — один предмет, два прежних усиления, без лечения', () => {
  const s = game.start(0, 0, 783115662);
  s.inventory = ['ink', 'clock'];
  game.choosePower(s, perk.SEAL);
  game.choosePower(s, perk.COLD);
  s.hp = 1;
  s.foes = [{ x: 160, y: 76, kind: 'plain' }];
  fire(s, 0);
  assert.equal(s.phase, 'loot');
  assert.equal(s.reward.power, null);
  assert.equal(new Set(s.reward.choices).size, 3);
  assert.ok(readSave(s));
  const other = readSave(s);
  const id = s.reward.choices.find(id => !s.inventory.includes(id));
  assert.equal(inventory.take(s, id), false);
  assert.ok(inventory.take(s, id, 1));
  assert.deepEqual(s.inventory, ['ink', id]);
  assert.ok(inventory.take(other, null));
  assert.deepEqual(other.inventory, ['ink', 'clock']);
  assert.deepEqual(other.foes, s.foes);
  assert.equal(s.hp, 1);
  assert.equal(s.page, 3);
  assert.equal(s.round, 0);
  assert.equal(s.seal, true);
  assert.deepEqual(s.perks, [perk.SEAL, perk.COLD]);
  assert.ok(readSave(s));
  assert.equal(s.previous, null);
});

test('Каждый замок уязвим для рикошета. Попадание переносит книгу в другую позицию', () => {
  for (let seed = 0; seed < 100; seed++) {
    const s = duel(seed);
    for (let hp = 6; hp >= 1; hp--) {
      let book = s.foes[0];
      assert.equal(book.hp, hp);
      assert.equal(book.guard, hp === 6 || hp === 3);
      assert.equal(book.x, binder.position(seed, hp));
      // Изолируем попадания, независимо от способностей Переплётчика.
      s.foes.length = 1;
      s.duel.thread = s.duel.wall = null;
      const angle = angles.find(a => game.aimAt(s, a).bossHit);
      assert.ok(Number.isFinite(angle));
      if (book.guard) {
        const shield = fire(s, angle);
        assert.ok(shield.unlocked);
        assert.equal(s.foes[0].hp, hp);
        assert.equal(s.foes[0].guard, false);
        assert.equal(s.foes[0].x, book.x);
        assert.equal(s.duel.locks, hp === 6 ? 1 : 2);
        assert.ok(readSave(s));
        s.foes.length = 1;
        s.duel.thread = s.duel.wall = null;
        book = s.foes[0];
      }
      const shot = fire(s, angle);
      assert.equal(!!shot.opened, hp === 4);
      if (hp > 1) assert.notEqual(s.foes[0].x, book.x);
      assert.ok(readSave(s));
    }
    assert.equal(s.stats.killed, 0);
    assert.equal(s.duel.locks, 2);
    assert.equal(s.phase, 'end');
    assert.equal(s.hp, 3);
  }
});

test('Первое касание замка блокируется, но луч продолжает путь', () => {
  const s = duel(19);
  s.foes[0].x = 96;
  const aim = game.aimAt(s, -28);
  assert.ok(Number.isFinite(aim.blocked[0]));
  assert.equal(aim.bossHit, false);
  assert.ok(aim.rays[0].legs.length > 1);
  fire(s, -28);
  assert.equal(s.foes[0].hp, 6);
  assert.equal(s.foes[0].x, 96);
});

test('Три луча с пером и взрыв снимают только замок. Часы возвращают замок', () => {
  const s = duel(11, [perk.TRIPLE, perk.PIERCE], ['ink', 'clock']);
  const book = s.foes[0];
  const before = structuredClone(s.duel);
  fire(s, s.angle, { id: 'ink', slot: 0, point: book });
  assert.equal(s.foes[0].hp, 6);
  assert.equal(s.foes[0].guard, false);
  assert.equal(s.duel.locks, 1);
  assert.ok(history.rewind(s, 1));
  assert.deepEqual(s.foes, [book]);
  assert.deepEqual(s.duel, before);
  assert.deepEqual(s.inventory, [null, null]);
  assert.deepEqual(s.stats.used, ['ink', 'clock']);
  assert.ok(readSave(s));
});

test('Смертельный удар убирает прислужников до потери слова', () => {
  const s = duel(1, [perk.WIDE, perk.PIERCE]);
  Object.assign(s.foes[0], { hp: 1, guard: false, x: 160 });
  s.foes.push({ kind: 'swift', x: 64, y: 146 });
  s.hp = 1;
  const shot = fire(s, 0);
  assert.ok(shot.victory);
  assert.equal(s.hp, 1);
  assert.equal(s.phase, 'end');
  assert.equal(s.foes.length, 0);
  assert.equal(s.duel.slain, 0);
  assert.equal(s.stats.killed, 0);
});

test('Одинаковый сид и одинаковые решения дают те же атаки и прислужников', () => {
  const a = duel(156);
  const b = duel(156);
  for (let n = 0; n < 7; n++) {
    const intent = a.duel.intent.kind;
    for (const s of [a, b]) {
      s.hp = 3;
      fire(s, 36);
      assert.ok(s.foes.length <= 5);
      assert.notEqual(s.duel.intent.kind, intent);
      assert.ok(readSave(s));
    }
    assert.deepEqual(a, b);
  }
});

test('Красная нить тянется ровно один ход. Луч режет иглу и продолжает путь', () => {
  for (let seed = 0; seed < 100; seed++) {
    const s = duel(seed, [perk.SEAL, perk.FIRE]);
    fire(s, 35);
    const plan = s.duel.intent;
    assert.equal(plan.kind, 'thread');
    assert.equal(s.duel.thread, null);
    fire(s, 35);
    assert.deepEqual(s.duel.thread, { x: plan.x, y: plan.y });
    const angle = angles.find(a => Number.isFinite(game.aimAt(s, a).cutAt));
    assert.ok(Number.isFinite(angle));
    const aim = game.aimAt(s, angle);
    assert.ok(aim.length > aim.cutAt);
    const shot = fire(s, angle);
    assert.ok(shot.cut);
    assert.equal(s.duel.thread, null);
    assert.equal(s.duel.threads, 1);
    assert.equal(s.hp, 3);
  }
});

test('Иглу можно задеть дополнительным лучом, взрыв сам по себе её не режет', () => {
  for (const power of [perk.MIRROR, perk.TRIPLE]) {
    const s = duel(0, [power, perk.COLD], ['ink', null]);
    s.duel.thread = { x: 284, y: 64 };
    const aim = game.aimAt(s, power === perk.MIRROR ? -50 : 42);
    assert.ok(Number.isFinite(aim.cutAt));
    assert.equal(game.aimAt(s, 0, { slot: 0, id: 'ink', point: s.duel.thread }).cutAt, Infinity);
  }
});

test('Пропущенную нить могут принять Печать или восстановленное Рукописью слово', () => {
  const s = duel(0, [perk.SEAL, perk.FIRE], ['scroll', null]);
  s.hp = 1;
  s.duel.thread = { x: 36, y: 54 };
  assert.equal(fire(s, 0).saved, 1);
  assert.equal(s.hp, 1);
  assert.equal(s.seal, false);
  s.duel.thread = { x: 36, y: 54 };
  fire(s, 0, { slot: 0, id: 'scroll' });
  assert.equal(s.hp, 1);
});

test('Часы дают последний шанс после нити и откатывают переход во вторую фазу', () => {
  const s = duel(0, [perk.MIRROR, perk.FIRE], ['clock', null]);
  s.hp = 1;
  s.duel.thread = { x: 36, y: 50 };
  Object.assign(s.foes[0], { hp: 4, guard: false, x: 160 });
  const old = structuredClone(s);
  fire(s, 0);
  assert.equal(s.phase, 'chance');
  assert.equal(s.foes[0].hp, 3);
  const restored = readSave(s);
  assert.ok(history.rewind(restored, 0));
  assert.deepEqual(restored.duel, old.duel);
  assert.deepEqual(restored.foes, old.foes);
  assert.equal(restored.hp, 1);
  assert.equal(restored.phase, 'aim');
});

test('Запретная правка действует один ход, отдельно гасит каждый попавший в неё луч', () => {
  const s = duel(0, [perk.TRIPLE, perk.PIERCE], ['clock', null]);
  Object.assign(s.foes[0], { hp: 3, x: 224 });
  s.duel.intent = { kind: 'wall', x: 284, y: 64 };
  fire(s, -15);
  assert.ok(s.duel.wall);
  assert.equal(s.duel.thread, null);
  const before = structuredClone(s.duel);
  const aim = game.aimAt(s, 50);
  assert.ok(aim.rays[0].stopped);
  assert.equal(aim.rays[0].legs.length, 1);
  assert.ok(aim.rays.slice(1).some(r => !r.stopped));
  assert.ok(!game.aimAt(s, -50).rays.some(r => r.stopped));
  fire(s, 50);
  assert.equal(s.duel.wall, null);
  assert.ok(history.rewind(s, 0));
  assert.deepEqual(s.duel, before);
});

test('Закладка и Свеча тормозят прислужников. Позиция босса и действия меняются', () => {
  for (const candle of [true, false]) {
    const s = duel(35, [perk.WIDE, candle ? perk.PIERCE : perk.FREEZE], ['candle', null]);
    s.round = 1;
    s.foes.push({ kind: 'swift', x: 64, y: 146 });
    Object.assign(s.foes[0], { x: 160, guard: false, hp: 5 });
    fire(s, 0, candle ? { id: 'candle', slot: 0 } : null);
    assert.equal(s.foes[1].y, 146);
    assert.equal(s.foes[0].hp, 4);
    assert.equal(s.duel.seq, 1);
    assert.equal(s.foes.length, 3);
    assert.equal(s.hp, 3);
  }
});

test('Холодные чернила задерживают только первое действие у каждого замка', () => {
  for (const hp of [3, 6]) {
    const s = duel(0, [perk.SEAL, perk.COLD]);
    Object.assign(s.foes[0], { x: 96, hp });
    const initial = structuredClone(s.duel.intent);
    assert.ok(fire(s, -28).delayed);
    assert.deepEqual(s.duel.intent, initial);
    assert.equal(s.duel.seq, 0);
    assert.ok(s.foes[0].coldSpent);
    assert.ok(!fire(s, -28).delayed);
    assert.equal(s.duel.seq, 1);
  }
});

test('Серебряное перо пробивает замок. Ластик стирает только обычного прислужника', () => {
  const s = duel(0, [perk.SEAL, perk.FIRE], ['feather', 'eraser']);
  const boss = s.foes[0];
  Object.assign(boss, { x: 96 });
  assert.equal(N.itemUse.targetAt(s, 'eraser', boss.x, boss.y), null);
  s.foes.push({ kind: 'plain', x: 96, y: 90 });
  fire(s, -28, { slot: 0, id: 'feather' });
  assert.equal(s.foes[0].hp, 6);
  assert.equal(s.foes[0].guard, false);
  assert.equal(s.duel.slain, 1);
  s.foes.push({ kind: 'plain', x: 64, y: 118 });
  const point = s.foes.at(-1);
  fire(s, 0, { slot: 1, id: 'eraser', point });
  assert.ok(s.duel.slain >= 2);
});

test('Бомба и Чернильница снимают замок, Горючие чернила увеличивают радиус', () => {
  for (const power of [perk.FIRE, perk.FREEZE]) {
    const s = duel(0, [perk.SEAL, power], ['ink', null]);
    s.foes[0].x = 96;
    s.foes.push({ kind: 'bomb', x: 128, y: 90 });
    fire(s, 35, { slot: 0, id: 'ink', point: { x: 128, y: 120 } });
    assert.equal(s.foes[0].hp, 6);
    assert.equal(s.foes[0].guard, power !== perk.FIRE);
    assert.equal(s.stats.explosions, 2);
  }
});

test('Некорректные данные боя и снимка Часов отвергаются', () => {
  const s = duel(11, [perk.SEAL, perk.FIRE], ['clock', null]);
  fire(s, 14);
  assert.ok(readSave(s));
  for (const bad of [{ thread: { x: 0, y: 40 } }, { intent: { kind: 'other' } }, { seq: -1 }]) {
    const copy = structuredClone(s);
    Object.assign(copy.duel, bad);
    assert.equal(readSave(copy), null);
  }
  s.previous.foes[0].hp = 99;
  assert.equal(readSave(s), null);
});

test('У босса работают все шесть предметов со всеми парами усилений', () => {
  for (const a of inventory.group(0)) {
    for (const b of inventory.group(1)) {
      for (const id of N.items.ids) {
        const s = duel(19, [a, b], [id, null]);
        s.hp = 2;
        s.foes[0].x = 96;
        const point = { kind: 'plain', x: 96, y: 90 };
        s.foes.push(point);
        if (id === 'clock') {
          const before = structuredClone(s);
          fire(s, -28);
          assert.ok(history.rewind(s, 0));
          assert.deepEqual(s.duel, before.duel);
          assert.deepEqual(s.foes, before.foes);
        } else {
          const choice = { id, slot: 0, point };
          const angle = angles.find(v => {
            const aim = game.aimAt(s, v, choice);
            return aim.item.ready && (id !== 'feather' || aim.bossHit);
          });
          assert.ok(Number.isFinite(angle), [a, b, id].join('/'));
          const shot = fire(s, angle, choice);
          if (id === 'feather' || id === 'ink') {
            assert.equal(s.foes[0].hp, 6);
            assert.equal(s.foes[0].guard, false);
          }
          if (id === 'candle') assert.ok(shot.steps.every(n => n === 0));
          if (id === 'scroll') assert.equal(s.hp, 3);
          if (id === 'eraser') assert.ok(s.duel.slain >= 1);
        }
        assert.equal(s.inventory[0], null);
        assert.deepEqual(s.stats.used, [id]);
        assert.ok(readSave(s));
      }
    }
  }
});

test('Прислужников не больше четырёх, заморозка не позволяет занять ту же клетку', () => {
  const s = duel(38, [perk.SEAL, perk.FREEZE]);
  s.foes[0].hp = 3;
  s.round = 1;
  for (const x of [64, 96, 128]) s.foes.push({ kind: 'plain', x, y: 90 });
  s.duel.intent = { kind: 'summon', column: 0, types: ['guard', 'bomb'] };
  const action = fire(s, 0);
  assert.equal(action.summoned, 1);
  assert.equal(s.foes.length, 5);
  assert.equal(new Set(s.foes.slice(1).map(f => f.x)).size, 4);
  assert.equal(s.foes.at(-1).guard, true);
});
