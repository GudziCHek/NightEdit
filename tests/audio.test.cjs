'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { N, duel } = require('./duel.cjs');
const { game, cues, audioSettings, effects } = N;

test('Громкость сохраняется по каналам. Ошибки хранилища и неверные значения безопасны', () => {
  const values = { master: -1, music: 48, muted: true, ui: 0, pause: 'false', effects: 110 };
  const saved = audioSettings.read({ getItem: () => JSON.stringify(values) });
  assert.deepEqual(saved, { master: 60, music: 48, muted: true, ui: 0, pause: true, effects: 75, ambience: 32 });
  const defaults = audioSettings.read();
  assert.deepEqual(audioSettings.read({ getItem() { throw Error('private'); } }), defaults);
  assert.deepEqual(audioSettings.read({ getItem: () => '{' }), defaults);
});

test('Для каждого события есть конечный непустой звуковой сигнал без перегрузки', () => {
  const ids = [
    ...Object.keys(N.items.catalog), 'shot', 'bounce', 'pop', 'block', 'break', 'bomb',
    'split', 'swift', 'heal', 'frost', 'loss', 'seal', 'wound', 'summon', 'thread', 'cut',
    'wall', 'curse', 'transform', 'absorbed', 'page', 'tap', 'select', 'reward', 'discovery', 'record', 'archive', 'close',
  ];
  for (const kind of ['enter', 'opened', 'victory']) ids.push(...cues.scene(kind).map(e => e.id));
  for (const id of new Set(ids)) {
    const samples = effects.render(id);
    assert.ok(samples.length < effects.rate * 3 && samples.some(v => Math.abs(v) > .02), id);
    assert.ok(samples.every(v => Number.isFinite(v) && Math.abs(v) <= 1), id);
  }
  assert.notDeepEqual(effects.render('block'), effects.render('break'));
});

function events(state, angle, choice, reduced = false) {
  const aim = game.aimAt(state, angle, choice);
  const plan = game.beginShot(state, aim);
  const before = JSON.stringify([state, aim, plan]);
  const sounds = cues.shot(state, aim, plan, 500, 630, 260, reduced);
  assert.equal(JSON.stringify([state, aim, plan]), before);
  return sounds;
}

test('Щит на оси выстрела сначала блокирует луч и пробивается на обратном пути', () => {
  const state = game.start(0, 0, 783115662);
  state.foes = [{ kind: 'guard', x: 160, y: 48, guard: true }];
  assert.deepEqual(events(state, 0).map(e => [e.id, e.at]),
    [['shot', 0], ['block', 200], ['bounce', 250], ['break', 300]]);
});

test('Сид 783115662. Близкие попадания объединяются, отражения звучат на своей стороне', () => {
  const start = () => game.start(0, 0, 783115662);
  assert.equal(game.aimAt(start(), -50).n, 5);
  const shot = events(start(), -50);
  assert.deepEqual(shot.map(e => e.id), ['shot', 'bounce', 'pop', 'bounce', 'pop', 'bomb', 'pop']);
  assert.ok(shot[1].x < 40 && shot.every((e, i) => !i || e.at >= shot[i - 1].at));
  const quick = events(start(), -50, null, true);
  assert.deepEqual(quick.map(e => e.id), ['shot', 'pop', 'bomb']);
  assert.ok(quick.at(-1).at <= 160);
});

test('Удар по замку и его взлом различаются. Перо меняет звук прямого попадания', () => {
  const ids = (angle, choice) => events(duel(42, [], ['feather', null]), angle, choice).map(e => e.id);
  assert.ok(ids(-35).includes('block'));
  assert.ok(ids(-61).includes('unlock'));
  const feather = ids(-35, { slot: 0, id: 'feather' });
  assert.ok(feather.includes('feather') && feather.includes('unlock') && !feather.includes('block'));
});

test('Выбор темы зависит от фазы книги, последнего шанса и исхода боя', () => {
  const s = duel();
  const theme = () => audioSettings.song(s);
  assert.equal(audioSettings.song(game.start(0, 0, 783115662)), 'library');
  assert.equal(theme(), 'binder_phase1');
  s.foes[0].hp = 3;
  s.phase = 'chance';
  assert.equal(theme(), 'binder_phase2');
  s.phase = 'end';
  s.foes = [];
  assert.equal(theme(), 'victory');
  s.hp = 0;
  assert.equal(theme(), 'defeat');
});
