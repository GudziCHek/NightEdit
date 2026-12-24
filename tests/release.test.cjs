'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { N } = require('./duel.cjs');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const links = [...html.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="([^"]+)"/g)].map(m => m[1]);

test('У страницы, отчёта, скриптов, стилей и иллюстраций общая версия', () => {
  assert.ok(html.includes('data-version="' + N.version + '"'));
  assert.ok(html.includes('v' + N.version + ' «' + N.title + '»'));
  const report = N.createRecords().report({},{});
  assert.ok(report.startsWith('Ночная правка · v' + N.version + ' · ' + N.title));
  const scripts = require('./scripts.cjs');
  assert.deepEqual(links.filter(url => url.includes('.js?')).map(url => url.split('?')[0]),
    [...scripts, 'src/main.js']);
  function file(folder, url) {
    const [name, query] = url.split('?');
    assert.equal(query, 'v=' + N.version, url);
    assert.ok(!name.startsWith('/') && !name.includes(':'), url);
    const target = path.resolve(folder, name);
    assert.ok(target.startsWith(root + path.sep) && fs.existsSync(target), url);
    return target;
  }
  function images(folder, css) {
    for (const [,url] of css.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) file(folder, url);
  }
  images(root, html);
  for (const url of links) {
    const target = file(root, url);
    if (!target.endsWith('.css')) continue;
    const css = fs.readFileSync(target, 'utf8');
    images(path.dirname(target), css);
    if (url.startsWith('styles/base.css')) assert.ok(css.includes('--edition:' + N.version + ';'));
  }
});

// Исполняем тот же маленький загрузчик, который остаётся доступен при потере main.js.
function boot({ css = N.version, script = N.version, start = () => {} } = {}) {
  const events = {};
  const root = { dataset: { boot: 'loading', version: N.version } };
  const sheet = { rel: 'stylesheet', media: 'print' };
  const mount = { clientWidth: 800, clientHeight: 600, inert: true, removeAttribute(key) { delete this[key]; } };
  const opening = { remove() { this.removed = true; } };
  const target = {
    addEventListener(name, handler) { events[name] = handler; },
    removeEventListener(name) { delete events[name]; },
  };
  const document = {
    ...target, documentElement: root, scripts: [],
    getElementById: id => ({ mount, opening })[id],
    querySelector: () => sheet.media === 'print' ? sheet : null,
  };
  let timer;
  vm.runInNewContext(html.match(/<script>([\s\S]+?)<\/script>/)[1], {
    window: target, document, console: { error() {} },
    setTimeout(fn) { timer = fn; }, clearTimeout() { timer = null; },
    getComputedStyle: () => ({ getPropertyValue: () => css }),
    NightEdit: { version: script, start },
  });
  return { root, sheet, mount, opening, events, timeout: () => timer?.() };
}

test('Загрузка ждёт разметку, стили и ненулевую область. При готовности сразу открывает поле', () => {
  let starts = 0;
  const b = boot({ start() { starts++; } });
  b.events.DOMContentLoaded();
  assert.equal(starts, 0);
  b.mount.clientWidth = 0;
  b.events.load({ target: b.sheet });
  assert.equal(b.sheet.media, 'all');
  assert.equal(b.root.dataset.boot, 'loading');
  assert.ok(b.mount.inert);
  assert.equal(starts, 0);
  b.mount.clientWidth = 360;
  b.events.resize();
  b.timeout();
  assert.equal(starts, 1);
  assert.equal(b.root.dataset.boot, undefined);
  assert.ok(b.opening.removed && !b.mount.inert);
});

test('Пропавший ресурс или тайм-аут оставляет повтор доступным даже после запоздалой загрузки', () => {
  for (const target of [{ tagName: 'SCRIPT' }, { rel: 'stylesheet' }, null]) {
    let calls = 0;
    const b = boot({ start() { calls++; } });
    const onload = b.events.load;
    if (target) b.events.error({ target });
    else b.timeout();
    b.events.DOMContentLoaded();
    onload({ target: b.sheet });
    assert.equal(b.root.dataset.boot, 'error');
    assert.ok(b.mount.inert && !b.opening.removed);
    assert.equal(calls, 0);
  }
});

test('Смешанные версии и исключение при запуске не показывают незавершённое поле', () => {
  for (const option of [{css:'old'}, {script:'old'}, {start:null}, {start() { throw Error('mount'); }}]) {
    const b = boot(option);
    b.events.load({ target: b.sheet });
    b.events.DOMContentLoaded();
    assert.equal(b.root.dataset.boot, 'error');
    assert.ok(b.mount.inert && !b.opening.removed);
  }
});

function legacy(normal, hard) {
  const values = new Map([
    ['night-edit.bosses.v1', JSON.stringify(normal)],
    ['night-edit.bosses.hard.v1', JSON.stringify(hard)],
  ]);
  return N.createProfile({ getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) });
}

test('Первая встреча знакомит с хранителем, поражение оставляет силуэт, победа снимает печать', () => {
  const profile = N.createProfile();
  const page = () => N.bossPage(profile, false);
  assert.equal(page().entry.name, '???');
  assert.equal(page().phases, 0);
  const battle = { duel:{}, phase:'aim', hp:3, hard:false, foes:[{}] };
  profile.observe(battle);
  assert.equal(page().entry.name, 'Переплётчик');
  assert.equal(page().status, 'Встречен');
  profile.observe({ ...battle, phase:'end', hp:0 });
  assert.equal(page().phases, 0);
  assert.equal(page().entry.tips, undefined);
  profile.observe({ ...battle, metBinder:false, phase:'end', foes:[], round:15 });
  assert.equal(page().phases, 2);
  assert.equal(page().stats.meetings, 2);
  assert.equal(page().stats.wins, 1);
  assert.equal(page().stats.best, 15);
  assert.equal(N.bossPage(profile, true).phases, 0);
});

test('Старая победа открывает только свою сложность. Подсказки и счётчики не переносятся', () => {
  const won = { meetings:7, wins:3, perfect:1, best:11, beforeLocks:0 };
  for (const hard of [false,true]) {
    for (const other of [null, { meetings:2, unread:true }]) {
      const profile = hard ? legacy(other, won) : legacy(won, other);
      const open = N.bossPage(profile, hard);
      const locked = N.bossPage(profile, !hard);
      assert.equal(open.phases, hard ? 3 : 2);
      assert.equal(open.stats.wins, 3);
      assert.equal(open.stats.best, 11);
      assert.equal(locked.entry.name, open.entry.name);
      assert.equal(locked.entry.description, open.entry.description);
      assert.equal(locked.phases, 0);
      assert.equal(locked.entry.tips, undefined);
      assert.equal(locked.stats.wins, 0);
      assert.equal(locked.progress, 'Встречено ' + (other ? '1' : '0') + '/1 · Побеждено 0/1');
      assert.equal((hard ? profile.ordinary : profile.cursed).unread.size, other ? 1 : 0);
    }
  }
});

test('Обе старые победы открывают две и три фазы даже без доступа к записи профиля', () => {
  const profile = N.createProfile({
    getItem: key => key.startsWith('night-edit.bosses.') ? '{"meetings":1,"wins":1}' : null,
    setItem() { throw Error('QuotaExceeded'); },
  });
  assert.equal(N.bossPage(profile, false).phases, 2);
  const { entry, phases } = N.bossPage(profile, true);
  assert.equal(phases, 3);
  assert.deepEqual(N.phaseGuide(entry.tips,true,3).map(row => row.kind), ['summon','thread','wall','curse','scar']);
});
