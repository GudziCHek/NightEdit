'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { N, duel, fire, angles, readSave } = require('./duel.cjs');
const { perk, game, binder, history } = N;
const hard = () => duel(783115662, [perk.TRIPLE, perk.PIERCE], ['clock', null], true);
const path = [-62, -62, -58.5, -60.5, 57.5, -62, -59, -62, 57.5, -62, -62, 48.5, -62, 50.5, 44];

test('Проклятый переплёт. Три отдельных замка, три фазы, минимум 15 залпов', () => {
  const s = hard();
  let doubles = 0, triples = 0;
  for (const a of path) {
    const before = s.foes[0];
    const aim = game.aimAt(s, a);
    assert.ok(aim.bossHit);
    assert.equal(Number.isFinite(aim.unlockAt), before.guard);
    if (s.duel.combo.length === 2) doubles++;
    else if (s.duel.combo.length === 3) triples++;
    const shot = fire(s, a);
    if (before.guard) {
      assert.ok([12, 8, 4].includes(before.hp));
      assert.ok(shot.unlocked);
      assert.equal(s.foes[0].hp, before.hp);
      assert.equal(s.foes[0].guard, false);
    } else assert.equal(s.foes[0]?.hp || 0, before.hp - 1);
    assert.equal(!!shot.opened, [9, 5].includes(before.hp));
    assert.ok(readSave(s));
  }
  assert.ok(doubles && triples && doubles + triples === 15);
  assert.equal(s.duel.locks, 3);
  assert.equal(s.hp, 3);
  assert.equal(s.phase, 'end');
  assert.equal(s.stats.killed, s.duel.slain);
});

test('Отмотка третьей фазы, замка и проклятия восстанавливает точное состояние', () => {
  for (const n of [5, 9, 10, 11]) {
    const s = hard();
    for (const a of path.slice(0, n)) fire(s, a);
    const before = structuredClone(s);
    fire(s, path[n]);
    const expected = structuredClone(s);
    const restored = readSave(s);
    assert.ok(history.rewind(restored, 0));
    assert.deepEqual(restored.foes, before.foes);
    assert.deepEqual(restored.duel, before.duel);
    fire(restored, path[n]);
    assert.deepEqual(restored.foes, expected.foes);
    assert.deepEqual(restored.duel, expected.duel);
  }
});

test('Проклятие даёт два выстрела на Ластик, затем клякса становится Стрелой в броне', () => {
  const s = hard();
  for (const a of path.slice(0, 11)) fire(s, a);
  const target = s.foes.find(f => f.curse);
  assert.equal(target.curse, 2);
  assert.ok(N.itemUse.erasable(target));
  const other = structuredClone(s);
  other.inventory[1] = 'eraser';
  fire(other, -62, { id: 'eraser', slot: 1, point: target });
  assert.ok(!other.foes.some(f => f.curse));
  fire(s, -62);
  assert.equal(s.foes.find(f => f.curse).curse, 1);
  assert.ok(fire(s, -57.5).transformed);
  const arrow = s.foes.find(f => f.guard && f.kind === 'swift');
  assert.ok(arrow && !N.itemUse.erasable(arrow));
});

test('Прислужников может быть восемь. Призыв не накладывает цели друг на друга', () => {
  const s = duel(12, [perk.WIDE, perk.FREEZE], [null, null], true);
  s.round = 2;
  s.foes[0].hp = 4;
  for (const x of [64, 96, 128, 192, 224, 256]) s.foes.push({ kind: 'plain', x, y: 118 });
  s.foes.push({ kind: 'plain', x: 64, y: 90 });
  s.duel.intent = { kind: 'summon', column: 0, types: ['plain', 'bomb', 'guard', 'plain'] };
  s.duel.combo = [s.duel.intent, { kind: 'wall', x: 284, y: 60 }, { kind: 'curse' }];
  assert.equal(fire(s, 0).summoned, 1);
  assert.equal(s.foes.length, 9);
  assert.equal(new Set(s.foes.map(f => f.x + '/' + f.y)).size, 9);
  assert.ok(readSave(s));
  s.foes.push({ kind: 'plain', x: 224, y: 90 });
  assert.equal(readSave(s), null);
});

test('Игла остаётся достижимой одновременно со стеной на каждом рисунке', () => {
  for (let seed = 0; seed < 100; seed++) {
    const s = duel(seed, [perk.SEAL, perk.FIRE], [null, null], true);
    fire(s, 0);
    fire(s, 0);
    assert.ok(s.duel.thread && s.duel.wall);
    assert.notEqual(s.duel.thread.x, s.duel.wall.x);
    assert.ok(angles.some(a => Number.isFinite(game.aimAt(s, a).cutAt)));
    s.duel.wall.x = s.duel.thread.x;
    assert.equal(readSave(s), null);
  }
});

test('Повтор сохраняет сложность и её первый лист. При смене режима меняются враги, но вещи остаются', () => {
  const a = game.start(0, 0, 712345678);
  const b = game.replay(hard(), a.seed);
  assert.ok(b.hard && game.restart(b, 23).hard);
  assert.notDeepEqual(b.foes, a.foes);
  assert.deepEqual(b.foes, game.start(0, 0, a.seed, true).foes);
  assert.equal(b.seed, a.seed);
  assert.deepEqual(b.inventory, a.inventory);
  assert.equal(binder.health(b.hard), 12);
  assert.equal(binder.health(a.hard), 6);
});

test('Режим открывается после победы. Статистика и серии разделены', () => {
  const store = new Map();
  const storage = { getItem: key => store.get(key), setItem: (key, value) => store.set(key, value) };
  const profile = N.createProfile(storage);
  const records = N.createRecords(storage);
  const fresh = game.start();
  assert.equal(profile.select(fresh, true), false);
  const won = duel();
  Object.assign(won, { phase: 'end', foes: [], round: 8, turn: 14 });
  profile.ordinary.observe(won);
  records.finish(won);
  assert.ok(profile.select(fresh, true));
  assert.ok(N.createProfile(storage).hard());
  fire(fresh, 0);
  assert.equal(profile.select(fresh, false), false);
  const lost = hard();
  Object.assign(lost, { phase: 'end', hp: 0 });
  records.finish(lost);
  assert.equal(records.read(true).total, 1);
  assert.equal(records.read(true).wins, 0);
  assert.equal(records.read().streak, 1);
  assert.equal(records.read().total, 1);
});
