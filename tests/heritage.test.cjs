'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { N, duel } = require('./duel.cjs');

function memory() {
  const values = new Map();
  return { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
}

function finish(profile, hard, hp, used) {
  const state = duel(42, undefined, undefined, hard);
  Object.assign(state, { phase: 'end', foes: [], hp, round: hard ? 15 : 8 });
  state.stats.used = used;
  profile.observe(state);
  return state;
}

test('Старые победы открывают награды. Расход предметов нельзя восстановить из общей статистики', () => {
  const storage = memory();
  storage.setItem('night-edit.bosses.v1', JSON.stringify({ meetings: 7, wins: 5, perfect: 2, best: 6 }));
  const profile = N.createProfile(storage);
  assert.deepEqual([...profile.earned], ['hard', 'gold', 'keeper']);
  assert.equal(profile.unread.size, 3);
  assert.equal(profile.unlocked(), true);
  assert.equal(profile.toggle('silver'), false);
  assert.equal(profile.toggle('hard'), false);
  profile.markRead();
  assert.equal(N.createProfile(storage).unread.size, 0);
});

test('Одно письмо засчитывается единожды. За поражение, Часы или старое сохранение печати нет', () => {
  const profile = N.createProfile();
  finish(profile, false, 0, []);
  assert.equal(profile.earned.size, 0);
  const win = finish(profile, false, 1, ['clock']);
  profile.observe(win);
  assert.equal(profile.wins(), 1);
  assert.deepEqual(profile.rewards(win), ['Проклятый переплёт']);
  assert.equal(profile.earned.has('silver'), false);
  const past = { ...win, stats: { ...win.stats, used: [] } };
  profile.observe(past);
  assert.equal(profile.earned.has('silver'), false);
  const silent = finish(profile, false, 2, []);
  assert.deepEqual(profile.rewards(silent), ['Серебряная печать']);
  assert.equal(profile.rewards(finish(profile, false, 2, [])).length, 0);
});

test('Хардкор и обычные победы дают шесть наград. Облик сохраняется и не меняет забег', () => {
  const storage = memory();
  const profile = N.createProfile(storage);
  for (let i = 0; i < 4; i++) finish(profile, false, 3, ['eraser']);
  profile.markRead();
  const last = finish(profile, true, 3, []);
  assert.equal(profile.rewards(last).length, 4);
  assert.equal(profile.earned.size, 6);
  assert.equal(profile.wins(), 5);
  for (const id of ['keeper', 'gold', 'silver', 'supreme', 'crimson']) assert.ok(profile.toggle(id));
  const copy = N.createProfile(storage);
  assert.deepEqual(copy.equipped, { cat: 'supreme', seal: 'silver', trail: 'crimson' });
  assert.equal(copy.unread.size, 4);
  assert.equal(copy.toggle('supreme'), true);
  assert.equal(N.createProfile(storage).equipped.cat, '');
  assert.equal(last.perks.length, 2);
  assert.equal(last.hp, 3);
});

test('Архив игнорирует повреждённые слоты и работает без хранилища', () => {
  const memoryStore = memory();
  memoryStore.setItem('night-edit.heritage.v1', JSON.stringify({
    earned: ['unknown', 'gold'], unread: [null, 'unearned'], equipped: { trail: 'supreme', cat: 'gold' },
  }));
  const restored = N.createProfile(memoryStore);
  assert.deepEqual(restored.equipped, { cat: '', trail: '', seal: '' });
  assert.equal(restored.unread.size, 0);
  assert.equal(restored.toggle('unknown'), false);
  const fail = () => { throw Error('storage'); };
  const profile = N.createProfile({ getItem: fail, setItem: fail });
  finish(profile, false, 3, []);
  assert.equal(profile.earned.size, 3);
  assert.ok(profile.toggle('silver'));
});

test('Победа за 6 ходов до v0.4.2 остаётся видна и не мешает рекорду по новым правилам', () => {
  const storage = memory();
  storage.setItem('night-edit.bosses.v1', JSON.stringify({ meetings: 1, wins: 1, best: 6 }));
  storage.setItem('night-edit.stats.v1', JSON.stringify({ total: 1, wins: 1, fastestFour: 12 }));
  const profile = N.createProfile(storage);
  const win = finish(profile, false, 3, []);
  win.turn = 14;
  N.createRecords(storage).finish(win);
  assert.ok(win.awards.includes('speed'));
  const restored = N.createProfile(storage).ordinary.counts();
  assert.equal(restored.beforeLocks, 6);
  assert.equal(restored.best, 8);
  const current = N.createRecords(storage).read();
  assert.equal(current.beforeLocks, 12);
  assert.equal(current.fastestFour, 14);
  assert.equal(current.wins, 2);
});
