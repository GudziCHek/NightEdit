'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { N, duel, fire, readSave } = require('./duel.cjs');
const { createChronicles, content, game, inventory, pages, words, perk } = N;
const key = 'night-edit.chronicles.v1';
const seed = 783115662;

function memory(best = []) {
  const values = new Map([[key, JSON.stringify({ best })]]);
  return { getItem: k => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) };
}

function won(i, hp = 3) {
  return { phase: 'end', letter: content.sequence[i], hp, page: 3, duel: {}, foes: [] };
}

test('В книге 12 разных строк по три слова и 36 развязок. Старые индексы сохранены', () => {
  const titles = content.mail.map(([line]) => line.join(' '));
  assert.deepEqual(titles.slice(0, 3), ['Не возвращай книгу', 'Не гаси свечу', 'Не впускай автора']);
  assert.equal(new Set(titles).size, 12);
  assert.equal(new Set(content.mail.flatMap(note => note.slice(1))).size, 36);
  assert.equal(content.chapters.length, 3);
  assert.equal(content.sequence.length, 12);
  assert.equal(new Set(content.sequence).size, 12);
  for (const id of content.sequence) {
    const [words, ...notes] = content.mail[id];
    assert.equal(words.length, 3);
    assert.ok(words.every(w => /^\S+$/.test(w)));
    assert.equal(notes.length, 3);
    assert.ok(notes.every(note => note.trim()));
  }
});

test('Старые победы открывают Хардкор, первая строка у всех одна. Прочие ключи сохранены', () => {
  const disk = memory();
  const old = {
    'night-edit.bosses.v1': '{"meetings":7,"wins":5,"perfect":4,"best":8}',
    'night-edit.stats.v1': '{"total":10,"wins":5}',
    'night-edit.audio.v1': '{"master":0.4}',
    'night-edit.heritage.v1': '{"earned":["hard","gold","keeper","silver"],"equipped":{"seal":"silver"}}',
  };
  for (const [k, v] of Object.entries(old)) disk.setItem(k, v);
  const profile = N.createProfile(disk);
  assert.equal(profile.equipped.seal, 'silver');
  assert.equal(profile.unlocked(), true);
  const book = createChronicles(disk);
  assert.equal(book.start(1, seed, true).letter, 1);
  assert.deepEqual(book.best, []);
  book.finish(won(0, 2));
  for (const [k, v] of Object.entries(old)) assert.equal(disk.getItem(k), v);
  const previous = readSave(game.start(0, 2, seed));
  assert.equal(previous.letter, 2);
  assert.equal(previous.path, undefined);
});

test('Письма открываются по порядку на обеих сложностях. Сцена и главы выдаются один раз', () => {
  const disk = memory();
  for (let i = 0; i < 12; i++) {
    const book = createChronicles(disk);
    const state = book.start(i, seed, !!(i % 2));
    assert.equal(state.letter, content.sequence[i]);
    assert.equal(state.branches, Math.floor(i / 4));
    assert.equal(book.finish(state), null);
    assert.equal(book.finish(won(i, 0)), null);
    assert.equal(book.finish({ ...won(i), legacy: true }), null);
    if (i < 11) assert.equal(book.finish(won(i + 1)), null);
    Object.assign(state, won(i, 1));
    const result = book.finish(state);
    assert.ok(result.first && result.improved);
    assert.equal(result.unlock, i % 4 === 3 ? content.chapters[Math.floor(i / 4)].reward : '');
    assert.equal(result.reveal, i === 11);
    assert.equal(book.finish(state), result);
    assert.deepEqual(createChronicles(disk).finish(won(i, 1)),
      { first: false, improved: false, unlock: '', reveal: false });
  }
  const done = createChronicles(disk);
  assert.equal(done.complete(), true);
  assert.equal(done.finish(won(11, 3)).reveal, false);
  assert.equal(done.start(13, seed, false, content.sequence[4]).letter, content.sequence[4]);
  assert.ok(new Set(Array.from({ length: 60 }, (_, i) => done.start(i, i, false).letter)).size > 1);
});

test('Восстановление строки оставляет лучшую версию. Чтение другой вкладки не стирает прогресс', () => {
  const disk = memory();
  const book = createChronicles(disk);
  book.finish(won(0, 1));
  const other = createChronicles(disk);
  for (let i = 1; i < 5; i++) book.finish(won(i));
  other.markRead(0);
  assert.equal(createChronicles(disk).best.length, 5);
  book.markRead(0);
  assert.deepEqual([...createChronicles(disk).unread], [4]);
  assert.equal(book.finish(won(0, 3)).improved, true);
  assert.equal(book.finish(won(0, 2)).improved, false);
  const check = createChronicles(disk);
  assert.deepEqual(check.best, [3, 3, 3, 3, 3]);
  assert.equal(check.start(4, seed).letter, content.sequence[5]);
  assert.deepEqual([...check.unread], [4, 0]);
});

test('Недоступная запись и повреждённый архив не мешают продолжению', () => {
  for (const disk of [null, { getItem() { throw Error(); }, setItem() { throw Error(); } }]) {
    const book = createChronicles(disk);
    book.finish(won(0));
    assert.equal(book.start(1, seed).letter, content.sequence[1]);
  }
  const disk = memory();
  disk.setItem(key, '{"best":[3,2,0,1],"unread":[0,"1",-1,3,200]}');
  const book = createChronicles(disk);
  assert.deepEqual(book.best, [3, 2]);
  assert.deepEqual([...book.unread], [0]);
});

test('Слова открываются по листам. Рукопись чинит и пятно, и пока закрытую ячейку', () => {
  const s = createChronicles().start(0, seed);
  assert.deepEqual(words.slots(s), ['', '', '']);
  s.inventory = ['scroll', null];
  s.hp = 2;
  const aim = game.aimAt(s, -50, { id: 'scroll', slot: 0 });
  assert.deepEqual(words.slots(s), [null, '', '']);
  assert.deepEqual(words.slots(s, words.preview(s, aim).hp), ['', '', '']);
  game.finishShot(s, game.beginShot(s, aim));
  fire(s, -45);
  assert.deepEqual(words.slots(s), ['Не', '', '']);
  inventory.offer(s, perk.TRIPLE);
  inventory.take(s, null);
  fire(s, -57);
  fire(s, -62);
  assert.deepEqual(words.slots(s), ['Не', 'гаси', '']);
  s.hp = 2;
  assert.deepEqual(words.slots(s), [null, 'гаси', '']);
  assert.deepEqual(words.slots(s, 3), ['Не', 'гаси', '']);
});

test('Прогноз Нити учитывает иглу, Печать и победный удар. Часы возвращают слово', () => {
  const s = duel(seed, [perk.TRIPLE, perk.PIERCE], ['clock', null]);
  s.letter = 1;
  fire(s, -62);
  fire(s, -60.5);
  const preview = a => words.preview(s, game.aimAt(s, a));
  assert.equal(preview(0).thread, true);
  assert.equal(preview(-52).thread, false);
  s.seal = true;
  assert.equal(preview(0).wax, true);
  assert.equal(preview(-52).wax, false);
  s.seal = false;
  fire(s, 0);
  assert.deepEqual(words.slots(s), [null, 'гаси', 'свечу']);
  assert.ok(N.history.rewind(s, 0));
  assert.deepEqual(words.slots(s), ['Не', 'гаси', 'свечу']);
  assert.equal(preview(0).thread, true);
  s.foes[0].hp = 1;
  assert.deepEqual(words.preview(s, { bossHit: true }), { hp: 3, win: true, thread: false, wax: false });
});

function next(s, branch, follow = false) {
  const page = s.page;
  const [a, b, power] = [[-50, -45, perk.TRIPLE], [-57, -62, perk.PIERCE]][page];
  const shots = s.hard && page === 1 ? (s.path[0] === '1' ? [-56.5, 56.5, -61.5] : [-62, -62]) : [a,b];
  for (const angle of shots) fire(s,angle);
  assert.equal(s.phase, 'pick');
  assert.ok(inventory.offer(s, power));
  assert.ok(inventory.take(s, null));
  if (s.branches > page && !follow) {
    assert.equal(s.phase, 'fork');
    assert.ok(readSave(s));
    assert.equal(readSave({ ...s, pendingPower: -1 }), null);
    assert.equal(inventory.enterRoom(s, 2), false);
    assert.ok(inventory.enterRoom(s, Number(branch)));
  }
  assert.equal(s.page, page + 1);
  assert.equal(s.path[page], branch);
  assert.ok(readSave(s));
}

test('До открытия двери проход автоматический, подменить путь в сохранении нельзя', () => {
  for (const n of [0, 4]) {
    const s = createChronicles(memory(Array(n).fill(1))).start(0, seed);
    next(s, n ? '1' : '0');
    next(s, '0');
    for (const path of ['11', '', '02', '110', null]) assert.equal(readSave({ ...s, path }), null);
    assert.equal(readSave({ ...s, follow: '11' }), null);
    assert.equal(readSave({ ...s, workshop: true }), null);
  }
});

test('Закрытый фонд повышает вес редкой вещи. Победа в комнате сохраняется до конца забега', () => {
  const s = game.start(0, 1, 5);
  Object.assign(s, { inventory: ['candle', null], page: 1, foes: [], phase: 'pick', perks: [perk.TRIPLE], path: '0' });
  const vault = { ...s, path: '1' };
  const disk = memory();
  const book = createChronicles(disk);
  book.cleared(s);
  assert.ok(!JSON.parse(disk.getItem(key)).vaultCleared);
  book.cleared(vault);
  assert.equal(JSON.parse(disk.getItem(key)).vaultCleared, true);
  assert.equal(book.best.length, 0);
  inventory.offer(s, perk.FIRE);
  inventory.offer(vault, perk.FIRE);
  assert.deepEqual(s.reward.choices, ['eraser', 'candle', 'feather']);
  assert.deepEqual(vault.reward.choices, ['eraser', 'candle', 'ink']);
});

test('Мастерская возвращает слово за очистку, учитывает дедлайн и откат Часами', () => {
  const book = createChronicles(memory(Array(8).fill(2)));
  const s = book.start(0, seed);
  next(s, '1');
  next(s, '1');
  s.hp = 2;
  s.inventory = ['clock', null];
  const late = readSave(s);
  late.round = 2;
  fire(late, -58);
  fire(late, -62);
  assert.equal(late.hp, 2);
  assert.ok(!late.workshop);
  fire(s, -58);
  assert.equal(s.workshop, true);
  assert.equal(s.hp, 2);
  assert.ok(N.history.rewind(s, 0));
  assert.ok(!s.workshop);
  fire(s, -58);
  fire(s, -62);
  assert.equal(s.hp, 3);
  assert.ok(s.mended);
  assert.ok(readSave(s));
  inventory.take(s, null);
  assert.equal(s.hp, 3);
  assert.ok(readSave(s));
});

test('Награда Мастерской не спасает при потере последнего слова. Часы сохраняют выполненную цель', () => {
  const s = createChronicles(memory(Array(8).fill(1))).start(0, seed);
  next(s, '0');
  next(s, '1');
  s.inventory = ['clock', null];
  s.hp = 1;
  fire(s, -58);
  s.foes = [{ kind: 'plain', guard: false, x: 64, y: 146, style: 1 }];
  fire(s, 0);
  assert.equal(s.phase, 'chance');
  assert.equal(s.hp, 0);
  assert.ok(!s.mended);
  const retry = readSave(s);
  assert.ok(N.history.rewind(retry, 0));
  assert.equal(retry.hp, 1);
  assert.equal(retry.workshop, true);
  assert.ok(game.acceptLoss(s));
  assert.equal(s.hp, 0);
  assert.ok(!s.mended);
});

test('У четырёх комнат и сцены у двери есть слышимые звуковые эффекты', () => {
  const rooms = pages.rooms.slice(1, 3).flat().map(r => r.id);
  assert.equal(new Set(rooms).size, 4);
  for (const id of [...rooms, 'tick', 'creak']) {
    const pcm = N.effects.render(id);
    assert.ok(pcm.every(Number.isFinite));
    assert.ok(pcm.some(v => Math.abs(v) > .01), id);
  }
});

for (const hard of [false, true]) {
  for (const path of ['00', '10', '01', '11']) {
    test((hard ? 'Проклятый переплёт' : 'Обычный') + ' · путь ' + path + ' · точный повтор', () => {
      const book = createChronicles(memory(Array(8).fill(1)));
      const s = book.start(0, seed, hard);
      next(s, path[0]);
      next(s, path[1]);
      const foes = structuredClone(s.foes);
      assert.equal(pages.room(s).id, path[1] === '1' ? 'studio' : 'index');
      const first = path[1] === '1' ? -58 : 58;
      const shots = hard ? (first<0 ? [-53, -13, 47, -62] : [53, 12.5, -43.5]) : [first, first < 0 ? -62 : -56.5];
      for (const a of shots) fire(s, a);
      assert.equal(s.phase, 'loot');
      inventory.take(s, null);
      assert.deepEqual(words.slots(s), ['Узнаёшь', 'мой', 'почерк?']);
      for (const a of hard
        ? [-62, -62, -58.5, -60.5, 57.5, -62, -59, -62, 57.5, -62, -62, 48.5, -62, 50.5, 44]
        : [-62, -60.5, -52, -60.5, -61, -62, -61.5, -60.5]) fire(s, a);
      assert.ok(readSave(s));
      assert.equal(s.hp, 3);
      assert.ok(book.finish(s).first);
      const again = game.replay(s, seed, true);
      assert.equal(again.letter, s.letter);
      assert.equal(!!again.hard, hard);
      assert.equal(again.follow, path);
      next(again, path[0], true);
      next(again, path[1], true);
      assert.deepEqual(again.foes, foes);
      assert.equal(book.best.length, 9);
    });
  }
}
