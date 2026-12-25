'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { N, duel, fire, angles, readSave } = require('./duel.cjs');
const { game, inventory, history, perk } = N;
const seed = 783115662;
const hard = [-62, -62, -58.5, -60.5, 57.5, -62, -59, -62, 57.5, -62, -62, 48.5, -62, 50.5, 44];
const stop = { id: 'clock', slot: 0, stop: true };

function memory(best = []) {
  const values = new Map([['night-edit.chronicles.v1', JSON.stringify({ best })]]);
  return { getItem: k => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) };
}

function play(s, steps) {
  for (const a of steps) fire(s, a);
  return s;
}

// Доходим до первого объявления нужной фазы. Посреди боя оставляем поле
// пустым, чтобы проверить весь объявленный Призыв без влияния лимита.
function wave(seed, stage) {
  const s = duel(seed, [perk.TRIPLE, perk.PIERCE], [null, null], true);
  if (stage > 1) {
    Object.assign(s.foes[0], { hp: stage === 2 ? 9 : 5, guard: false });
    fire(s, angles.find(a => game.aimAt(s, a).bossHit));
    if (stage === 2) fire(s, 0);
    s.foes.splice(1);
  }
  return s;
}

for (const [phase, low, high] of [[1, 1, 4], [2, 2, 6], [3, 4, 8]]) {
  test('Хардкор · фаза ' + phase + ' · Призыв от ' + low + ' до ' + high, () => {
    const counts = new Set();
    for (let i = 0; i < 100; i++) {
      const s = wave(i, phase);
      const action = s.duel.combo.find(a => a.kind === 'summon');
      const count = action.types.length;
      assert.equal(N.binder.phase(s.foes[0].hp, true), phase);
      assert.equal(N.binder.capacity(s.foes[0].hp, true), high);
      assert.ok(count >= low && count <= high);
      counts.add(count);
      const next = readSave(s);
      for (const a of [-45, 28, 55]) game.aimAt(s, a);
      assert.equal(fire(s, 0).summoned, count);
      assert.equal(fire(next, 0).summoned, count);
      assert.deepEqual(next.foes, s.foes);
      assert.equal(s.foes.length, count + 1);
      assert.equal(new Set(s.foes.map(f => f.x + '/' + f.y)).size, count + 1);
      if (count === 8) assert.ok(s.foes.some(f => f.y === 118));
      assert.ok(readSave(s));
    }
    assert.equal(counts.size, high - low + 1);
  });
}

test('Призыв учитывает живых прислужников и не заменяет их в замороженном ряду', () => {
  const s = wave(44, 3);
  s.inventory[0] = 'candle';
  s.perks = [perk.SEAL, perk.PIERCE];
  const row = [64, 96, 128, 160, 192, 224, 256].map(x => ({ x, y: 90, guard: true, kind: 'plain' }));
  s.foes.push(...row);
  const a = angles.find(a => !game.aimAt(s, a).hits.some(Number.isFinite));
  assert.ok(Number.isFinite(a));
  assert.equal(fire(s, a, { id: 'candle', slot: 0 }).summoned, 1);
  assert.deepEqual(s.foes.slice(1, 8), row);
  assert.equal(s.foes.at(-1).y, 118);
  assert.ok(readSave(s));
});

test('Последняя редакция заранее объявляет два разрыва. Отмена и победа убирают следы', () => {
  const s = play(duel(seed, [4, 2], ['clock', null], true), hard.slice(0, 11));
  const { x, y } = s.duel.combo.find(a => a.kind === 'scar');
  assert.deepEqual(s.duel.scars, []);
  const a = Math.sign(x - 160) * Math.atan(124 / (168 - y)) * 180 / Math.PI;
  assert.ok(!game.aimAt(s, a).rays[0].stopped);
  fire(s, hard[11]);
  assert.deepEqual(s.duel.scars, [{ x, y }]);
  assert.equal(game.aimAt(s, a).rays[0].stopped.x, x);
  assert.equal(history.rewind(s, 0), true);
  assert.deepEqual(s.duel.scars, []);
  play(s, hard.slice(11, 14));
  assert.deepEqual(s.duel.scars.map(s => s.x), [x, 320 - x]);
  assert.ok(readSave(s));
  assert.ok(fire(s, hard[14]).victory);
  assert.deepEqual(s.duel.scars, []);
  assert.ok(readSave(s));
});

test('При двух разрывах и временной стене остаётся рикошет к замку без улучшений', () => {
  const s = duel(seed, [], [null, null], true);
  s.foes[0].hp = 4;
  for (const x of [96, 160, 224]) for (const left of [87, 91, 95]) for (const right of [87, 91, 95]) {
    s.foes[0].x = x;
    s.duel.scars = [{ x: 36, y: left }, { x: 284, y: right }];
    for (const side of [36, 284]) for (const y of [44, 60, 76, 92, 108]) {
      s.duel.wall = { x: side, y };
      assert.ok(angles.some(a => game.aimAt(s, a).bossHit));
    }
  }
});

test('Часы приостанавливают нить, Призыв, проклятие и разрыв, но позволяют ранить книгу', () => {
  const s = play(duel(seed, [4, 2], ['clock', null], true), hard.slice(0, 11));
  const before = structuredClone(s.duel);
  const victim = s.foes.find(f => f.curse);
  assert.equal(victim.curse, 2);
  assert.equal(N.words.preview(s, game.aimAt(s, -62, stop)).thread, false);
  const shot = fire(s, -62, stop);
  assert.ok(shot.stopped && !shot.torn && !shot.summoned);
  assert.equal(s.foes[0].hp, 3);
  assert.deepEqual(s.foes.find(f => f.curse), victim);
  for (const k of ['seq', 'combo', 'thread', 'scars']) assert.deepEqual(s.duel[k], before[k]);
  assert.equal(s.previous, null);
  assert.ok(readSave(s));
  assert.deepEqual(s.stats.used, ['clock']);
  fire(s, 0);
  assert.equal(s.duel.seq, before.seq + 1);
  assert.equal(s.duel.scars.length, 1);
});

test('Часы работают на первом ходу и останавливают Целителя. После возврата потраченные часы не вернутся', () => {
  const s = game.start(0, 0, seed);
  s.inventory = ['clock', 'clock'];
  s.foes = [{ x: 96, y: 90, kind: 'healer' }, { x: 64, y: 62, kind: 'plain' }];
  const before = structuredClone(s.foes);
  assert.ok(!history.available(s));
  assert.equal(fire(s, 0, stop).shields.length, 0);
  assert.deepEqual(s.foes, before);
  assert.ok(readSave(s));
  assert.equal(history.rewind(s, 1), true);
  assert.deepEqual(s.stats.used, ['clock', 'clock']);
  assert.deepEqual(s.inventory, [null, null]);
  assert.equal(fire(s, 0).shields.length, 1);
});

test('Серебряное перо перерезает нить через книгу даже вместе с Золотым пером', () => {
  const s = play(duel(seed, [4, 2], ['feather', null]), [-62, -60.5]);
  const a = angles.find(a => {
    const aim = game.aimAt(s, a);
    return aim.bossHit && !Number.isFinite(aim.cutAt);
  });
  const choice = { id: 'feather', slot: 0 };
  const m = game.aimAt(s, a, choice);
  assert.ok(m.item.ready && m.sever && !m.shard);
  assert.ok(fire(s, a, choice).cut);
  assert.equal(s.hp, 3);
  assert.equal(s.duel.threads, 1);
});

test('Жирный шрифт сбрасывает только первую уцелевшую броню по ходу луча', () => {
  const s = game.start(0, 0, seed);
  s.perks = [perk.WIDE, perk.FREEZE];
  s.foes = [{ x: 64, y: 90, guard: true }, { x: 96, y: 118, guard: true }];
  assert.equal(game.aimAt(s, -51).stripped, 1);
  assert.equal(fire(s, -51).blocks, 2);
  assert.deepEqual(s.foes.map(f => f.guard), [true, false]);
});

test('Горящие чернила догорают на следующем ходу и возвращаются при перемотке', () => {
  const s = game.start(0, 0, seed);
  s.perks = [perk.TRIPLE, perk.FIRE];
  s.inventory = ['clock', null];
  s.foes = [{ x: 160, y: 90, kind: 'bomb' }, { x: 192, y: 90, kind: 'split' }, { x: 64, y: 62, kind: 'plain' }];
  fire(s, 0);
  assert.deepEqual(s.embers, [{ x: 160, y: 90 }]);
  assert.deepEqual(game.aimAt(s, 0).burning, [true, true, false]);
  fire(s, 0);
  assert.equal(s.foes.length, 1);
  assert.ok(!s.embers);
  assert.ok(history.rewind(s, 0));
  assert.equal(s.foes.length, 3);
  assert.deepEqual(s.embers, [{ x: 160, y: 90 }]);
});

test('Печать останавливает следующий ход, не расходует Свечу и сохраняет число утраченных слов', () => {
  const s = game.start(0, 0, seed);
  s.perks = [perk.SEAL];
  s.seal = true;
  s.inventory = ['candle', 'clock'];
  s.foes = [{ x: 64, y: 146 }, { x: 96, y: 146 }, { x: 224, y: 90 }];
  fire(s, 0);
  assert.equal(s.hp, 2);
  assert.equal(s.stats.losses, 1);
  assert.match(N.itemUse.reason(s, 0), /печать/);
  assert.deepEqual(fire(s, 0).steps, [0]);
  assert.ok(!s.waxFreeze);
  assert.equal(history.rewind(s, 1), true);
  assert.ok(s.waxFreeze);
  assert.equal(s.stats.losses, 1);
});

function reading() {
  const s = N.createChronicles(memory(Array(8).fill(3))).start(0, seed);
  play(s, [-50, -45]);
  assert.ok(inventory.offer(s, perk.TRIPLE));
  assert.ok(inventory.take(s, 'candle'));
  assert.ok(inventory.enterRoom(s, 0));
  play(s, [-57, -62]);
  assert.ok(inventory.offer(s, perk.PIERCE));
  return s;
}

test('В Читальном зале можно обновить награду один раз. В Закрытом фонде обновления нет', () => {
  const s = reading();
  const first = s.reward.choices;
  const copy = readSave(s);
  copy.path = '1';
  assert.equal(inventory.refresh(copy), false);
  copy.path = '0';
  assert.ok(inventory.refresh(s) && inventory.refresh(copy));
  assert.deepEqual(s.reward.choices, copy.reward.choices);
  assert.ok(s.reward.choices.some(id => !first.includes(id)));
  assert.equal(new Set(s.reward.choices).size, 3);
  assert.equal(s.audit.offered.length, 9);
  assert.equal(inventory.refresh(readSave(s)), false);
  assert.ok(inventory.take(s, null));
  assert.ok(inventory.enterRoom(s, 0));
  assert.ok(!inventory.refresh(s));
});

test('Картотека меняет одну карту своей группы. Статистика различает первую карту и итоговую пару', () => {
  const s = reading();
  assert.ok(inventory.refresh(s));
  inventory.take(s, null);
  inventory.enterRoom(s, 0);
  play(s, [58, -56.5]);
  assert.equal(inventory.swap(s, 0, perk.PIERCE), false);
  assert.equal(inventory.swap(s, 0, perk.TRIPLE), false);
  assert.equal(inventory.swap({ ...s, path: '01' }, 0, perk.WIDE), false);
  assert.ok(inventory.swap(s, 0, perk.WIDE));
  assert.ok(!inventory.canSwap(readSave(s)));
  assert.equal(inventory.swap(s, 1, perk.COLD), false);
  assert.ok(inventory.take(s, 'ink', 0));
  assert.ok(readSave(s));
  assert.deepEqual(s.perks, [perk.WIDE, perk.PIERCE]);
  assert.equal(s.audit.offered.length, 12);
  assert.deepEqual(s.audit.taken, ['candle', 'ink']);
  const records = N.createRecords(memory());
  records.finish(s);
  assert.equal(records.read().total, 0);
  Object.assign(s, { phase: 'end', hp: 0 });
  records.finish(s);
  records.finish(s);
  const d = records.read().edition;
  assert.equal(d.total, 1);
  assert.equal(d.visits['00'], 1);
  assert.equal(d.clears['00'], 0);
  assert.equal(d.options[perk.TRIPLE], 1);
  assert.equal(d.choices[perk.TRIPLE], 1);
  assert.equal(d.choices[perk.WIDE], 0);
  assert.equal(d.builds['1-2'], 1);
  assert.equal(d.start.eraser, 1);
  assert.equal(d.held.eraser, 0);
  assert.equal(d.taken.ink, 1);
  assert.equal(d.held.ink, 1);
  assert.equal(Object.values(d.offered).reduce((a, b) => a + b), 12);
  assert.equal(d.swaps, 1);
  assert.equal(d.rerolls, 1);
});

test('Текст включает обе сложности, все шесть вещей и историю применений до появления новых счётчиков', () => {
  const store = memory();
  const boss = { meetings: 0, wins: 0 };
  store.setItem('night-edit.stats.v1', JSON.stringify({ total: 14, wins: 11, used: { clock: 9 } }));
  const r = N.createRecords(store);
  assert.equal(r.read().edition.total, 0);
  for (const [i, id] of N.items.ids.entries()) {
    const s = game.start(i, 0, seed, true);
    s.phase = 'end';
    s.hp = 0;
    s.inventory = [id, null];
    s.audit = { start: id, offered: [id], taken: [id] };
    s.stats.used.push(id);
    r.finish(s);
    r.finish(s);
  }
  const reloaded = N.createRecords(store);
  const text = reloaded.report(boss, boss);
  assert.equal(text, r.report(boss, boss));
  assert.match(text, /ОБЫЧНЫЙ[\s\S]*ХАРДКОР/);
  const [normal, hardcore] = text.split('ХАРДКОР');
  assert.ok(normal.includes('Песочные часы | 9\n'));
  assert.ok(normal.includes('Всего забегов · 14'));
  assert.ok(hardcore.includes('Всего забегов · 6'));
  for (const id of N.items.ids) {
    const name = N.items.catalog[id].name;
    assert.ok(normal.includes(name + ' | 0 | 0 | 0 | 0 | 0'));
    assert.ok(hardcore.includes(name + ' | 1 | 1 | 1 | 1 | 1'));
  }
  assert.equal(reloaded.read(true).total, 6);
  assert.equal(reloaded.read().used.clock, 9);
});

test('Победа в Мастерской с восстановлением и 15 ходами у босса попадает только в свой режим', () => {
  const s = N.createChronicles(memory(Array(8).fill(3))).start(0, seed, true);
  play(s, [-50, -45]);
  inventory.offer(s, perk.TRIPLE);
  inventory.take(s, null);
  inventory.enterRoom(s, 1);
  play(s, [-56.5, 56.5, -61.5]);
  inventory.offer(s, perk.PIERCE);
  inventory.take(s, null);
  inventory.enterRoom(s, 1);
  s.hp = 2;
  s.stats.losses = 1;
  play(s, [-53, -13, 47, -62]);
  assert.ok(s.workshop && s.mended);
  inventory.take(s, null);
  play(s, hard);
  assert.equal(s.hp, 3);
  const r = N.createRecords(memory());
  r.finish(s);
  const d = r.read(true).edition;
  for (const k of ['total', 'wins', 'perfect', 'bare', 'losses', 'studio', 'saved', 'goal', 'battles']) assert.equal(d[k], 1, k);
  assert.equal(d.turns, 15);
  assert.equal(d.clears['11'], 1);
  assert.equal(d.victories['4-2'], 1);
  assert.equal(r.read().total, 0);
});

test('Хроники сохраняют каждую прочитанную развязку. Хуже сыгранное письмо не заменяет лучшую строку', () => {
  const store = memory([1, 3]);
  const c = N.createChronicles(store);
  assert.deepEqual(c.endings, [1, 4]);
  for (const hp of [3, 2, 1]) {
    const s = { phase: 'end', letter: N.content.sequence[0], hp, page: 3, duel: {}, foes: [] };
    assert.equal(c.finish(s).first, false);
  }
  const copy = N.createChronicles(store);
  assert.deepEqual(copy.best, [3, 3]);
  assert.deepEqual(copy.endings, [7, 4]);
  assert.equal(copy.start(0, seed).letter, N.content.sequence[2]);
});

test('Повреждённые волна, разрывы, журнал предметов и счётчик потерь не попадают в забег', () => {
  const s = wave(0, 3);
  for (const corrupt of [
    t => { t.duel.combo[0].types = ['plain']; },
    t => { t.duel.scars = [{ x: 36, y: 87 }, { x: 36, y: 91 }]; },
    t => { t.audit.taken.push('book'); },
    t => { t.stats.losses = -1; },
    t => { t.embers = [{ x: 32 }]; },
  ]) {
    const t = structuredClone(s);
    corrupt(t);
    assert.equal(readSave(t), null);
  }
});
