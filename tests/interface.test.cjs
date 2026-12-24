'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { N } = require('./duel.cjs');

function memory(data = {}) {
  const disk = new Map(Object.entries(data).map(([k, v]) => [k, JSON.stringify(v)]));
  return { getItem: key => disk.get(key) ?? null, setItem: (key, value) => disk.set(key, value) };
}

test('В Хрониках видна одна лучшая версия, новые обрывки не отмечаются как улучшения', () => {
  const disk = memory({ 'night-edit.chronicles.v1': { best: [2] } });
  const book = N.createChronicles(disk);
  const letter = N.content.sequence[0];
  const note = N.content.mail[letter];
  const finish = hp => book.finish({ phase: 'end', letter, hp, page: 3, foes: [], duel: {} });
  assert.equal(N.bestLetter(1, book.best), null);
  finish(1);
  assert.deepEqual(N.bestLetter(0, book.best), {
    count: 2, title: '… ' + note[0].slice(-2).join(' '), ending: note[2],
  });
  assert.equal(book.unread.size, 0);
  finish(3);
  assert.equal(book.unread.has(0), true);
  const saved = N.createChronicles(disk);
  assert.deepEqual(N.bestLetter(0, saved.best), { count: 3, title: note[0].join(' '), ending: note[3] });
  assert.equal(saved.endings[0], 7);
});

test('Каждый изученный вид имеет короткую подсказку и полное описание', () => {
  const { kinds, createJournal } = N.bestiary;
  const book = createJournal(memory({ 'night-edit.bestiary.v2': { studied: kinds } }));
  for (const id of kinds) {
    const entry = book.entry(id);
    assert.equal(entry.stage, 'studied');
    assert.ok(entry.hint?.trim(), id);
    assert.ok(entry.description?.trim(), id);
    assert.doesNotMatch(entry.hint, /undefined/);
    assert.equal(createJournal(memory()).entry(id).description, '???');
  }
});

test('Приёмы Переплётчика сохраняют порядок, диапазоны соответствуют фазе', () => {
  const disk = memory({ 'night-edit.bosses.v1': { meetings: 1, wins: 1 } });
  const { tips } = N.createBossCollection(disk).entry();
  const common = ['summon', 'thread', 'wall'];
  const names = items => items.map(item => item.kind);
  assert.deepEqual(names(N.phaseGuide(tips, false, 1)), common.slice(0, 2));
  assert.deepEqual(names(N.phaseGuide(tips, false, 2)), common);
  for (const stage of [1, 2, 3]) {
    const moves = N.phaseGuide(tips, true, stage);
    assert.deepEqual(names(moves), stage < 3 ? common : [...common, 'curse', 'scar']);
    assert.ok(moves[0].description.includes(['1–4', '2–6', '4–8'][stage - 1]));
    for (const m of moves) assert.ok(m.name && m.description && m.text);
  }
});

test('Сводка и полный отчёт учитывают выбранную сложность и старое хранилище', () => {
  const records = N.createRecords(memory({
    'night-edit.stats.v1': { total: 8, wins: 5 }, 'night-edit.stats.hard.v1': { total: 13, wins: 13 },
  }));
  const normal = { meetings: 6, wins: 5 }, hard = { meetings: 13, wins: 13 };
  const brief = records.report(normal, hard, { mode: false, brief: true });
  assert.match(brief, /Всего забегов · 8/);
  assert.doesNotMatch(brief, /ХАРДКОР|Маршруты|Итоговые пары/);
  const full = records.report(normal, hard, { mode: true });
  assert.match(full, /Всего забегов · 13/);
  assert.doesNotMatch(full, /ОБЫЧНЫЙ/);
  for (const section of ['Итоговые пары', 'Маршруты', 'Реликвии', 'Фаза III']) assert.ok(full.includes(section));
  for (const id of N.items.ids) assert.ok(full.includes(N.items.catalog[id].name));
  const all = records.report(normal, hard);
  assert.equal(all.split('Итоговые пары').length, 3);
  assert.doesNotMatch(all, /undefined|NaN/);
});

function clipboard(writeText, allow = true) {
  const calls = [];
  const field = { style: {}, focus() {}, select() {}, setSelectionRange() {}, remove() { calls.push('remove'); } };
  const panel = { append(el) { assert.equal(el, field); calls.push(el.value); } };
  const document = {
    createElement() { return field; },
    execCommand(action) { calls.push(action); return allow; },
    activeElement: { focus() { calls.push('focus'); } },
  };
  const env = { NightEdit: {}, document, navigator: { clipboard: { writeText } } };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/seed-menu.js'), 'utf8'), env);
  return { copy: env.NightEdit.copyText, panel, calls };
}

test('При доступном буфере обмена сид копируется с начальными нулями и без ручного выделения', async () => {
  let text;
  const { copy, panel, calls } = clipboard(async code => { text = code; });
  assert.equal(await copy('001234567', panel), true);
  assert.equal(text, '001234567');
  assert.deepEqual(calls, []);
});

test('Автоматический запасной способ работает внутри окна и возвращает фокус', async () => {
  const { copy, panel, calls } = clipboard(async () => { throw new Error('denied'); });
  assert.equal(await copy('текст', panel), true);
  assert.deepEqual(calls, ['текст', 'copy', 'remove', 'focus']);
});

test('Запоздалый ответ не копирует устаревшие данные и при отказе нет ложного успеха', async () => {
  const { copy, panel, calls } = clipboard(undefined, false);
  assert.equal(await copy('отменено', panel, () => false), false);
  assert.deepEqual(calls, []);
  assert.equal(await copy('отчёт', panel), false);
  assert.deepEqual(calls, ['отчёт', 'copy', 'remove', 'focus']);
});
