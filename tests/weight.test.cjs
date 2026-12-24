'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { N, duel, fire, angles, readSave } = require('./duel.cjs');
const { pages, game, binder, threat, perk } = N;

test('Хардкор усиливает все комнаты по их собственной стоимости и оставляет исходные расстановки целыми', () => {
  for (const [page, branch] of [[0,''],[1,'0'],[1,'1'],[2,'00'],[2,'11']]) {
    const [min,max] = threat.budgets[page];
    const unique = new Set();
    for (let id = 0; id < 1000; id++) {
      const seed = id * 1000 ** (2 - page);
      const old = pages.layout(seed, page, branch);
      const next = pages.layout(seed, page, branch, true);
      assert.ok(threat.value(next) > threat.value(old));
      assert.ok(threat.value(next) >= min && threat.value(next) <= max);
      if (page === 1 && branch === '1') assert.equal(next.filter(f => f.kind === 'swift').length, 2);
      if (!page) assert.ok(pages.isolated(next) || next.some(f => f.kind === 'swift'));
      assert.ok(next.length <= 19 && next.filter(f => f.kind === 'split').length <= 2);
      assert.ok(next.filter(f => f.kind === 'swift').every(f => f.y <= 62));
      assert.deepEqual(next.filter(f => f.kind === 'bomb').map(f => f.x + '/' + f.y).sort(),
        old.filter(f => f.kind === 'bomb').map(f => f.x + '/' + f.y).sort());
      const mark = pages.signature(next);
      assert.equal(mark.replaceAll('.', '').length, next.length);
      unique.add(mark);
    }
    assert.equal(unique.size, 1000);
  }
});

test('До первого выстрела смена режима перестраивает поле и сохраняет письмо, предметы, реликвию и сид', () => {
  const profile = N.createProfile({
    getItem: key => key === 'night-edit.bosses.v1' ? '{"meetings":1,"wins":1}' : null,
    setItem() {},
  });
  const s = game.start(7, 3, 104002);
  s.relics = ['quill'];
  const old = structuredClone(s);
  assert.ok(profile.select(s, true));
  assert.deepEqual(s.foes, pages.layout(old.seed, 0, '', true));
  assert.ok(profile.select(s, false));
  assert.deepEqual(s.foes, old.foes);
  for (const k of ['run','letter','seed','turn','inventory','audit','relics','hp']) assert.deepEqual(s[k], old[k]);
  fire(s, s.angle);
  assert.equal(profile.select(s, true), false);
});

const path = [-62, -62, -58.5, -60.5, 57.5, -62, -59, -62, 57.5, -62, -62, 48.5, -62, 50.5, 44];
function round(n) {
  const s = duel(783115662, [perk.TRIPLE,perk.PIERCE], ['clock',null], true);
  for (const a of path.slice(0,n)) fire(s,a);
  return s;
}

test('Объявленные запреты исполняются точно, с короткой полосы до полной стены', () => {
  const s = round(0);
  const seen = new Set();
  for (const a of path) {
    const action = s.duel.combo.find(b => b.kind === 'wall');
    const stage = binder.phase(s.foes[0].hp,true);
    if (action) {
      seen.add(action.span || 'short');
      const [top,bottom] = binder.wallBounds(action);
      if (stage === 1) assert.equal(bottom-top,36);
      if (stage === 2) assert.equal(bottom-top,75);
      if (action.span === 'full') {
        assert.equal(stage,3);
        assert.equal(bottom-top,150);
        assert.notEqual(s.duel.wall?.span,'full');
        assert.ok(!s.duel.combo.some(b => b.kind === 'scar'));
      }
    }
    const shot = fire(s,a);
    if (!shot.victory && action) {
      assert.equal(s.duel.wall.span, action.span);
      assert.equal(s.duel.wall.x, action.x);
    }
    assert.ok(readSave(s));
  }
  assert.deepEqual(seen, new Set(['short','upper','lower','full']));
});

test('При любом запрете игла и отскок в замок доступны без предметов, даже с двумя разрывами', () => {
  for (const x of [36,284]) for (const span of ['upper','lower','full']) {
    const s = round(13);
    s.perks = [];
    s.duel.wall = { x, y:60, span };
    s.duel.scars = [{ x:36,y:87 },{ x:284,y:95 }];
    for (const y of [30,55,71]) {
      s.duel.thread = { x:320-x, y };
      assert.ok(N.canReflect(s.duel.wall, s.duel.scars, s.duel.thread));
      assert.ok(angles.some(a => Number.isFinite(game.aimAt(s,a).cutAt)));
    }
    for (const pos of [96,160,224]) {
      Object.assign(s.foes[0],{x:pos,guard:true});
      assert.ok(angles.some(a => Number.isFinite(game.aimAt(s,a).unlockAt)));
    }
  }
});

test('Полный запрет поглощает луч, шарф пропускает основной луч однократно, Часы возвращают стену', () => {
  const s = round(13);
  const angle = s.duel.wall.x === 36 ? -45 : 45;
  assert.equal(game.aimAt(s,angle).rays[0].stopped.x,s.duel.wall.x);
  s.relics = ['scarf'];
  assert.ok(game.aimAt(s,angle).rays[0].golden);
  s.traces.used.scarf = 1;
  assert.ok(!game.aimAt(s,angle).rays[0].golden);
  const before = structuredClone(s.duel);
  fire(s,path[13]);
  assert.notEqual(s.duel.wall?.span,'full');
  assert.ok(N.history.rewind(s,0));
  assert.deepEqual(s.duel,before);
  const stopped = round(13);
  fire(stopped,path[13],{ id:'clock',slot:0,stop:true });
  assert.equal(stopped.duel.wall.span,'full');
  assert.ok(readSave(stopped));
});

test('Разрывы не пробиваются шарфом, даже когда совпадают с временным запретом', () => {
  const s = round(13);
  s.relics = ['scarf'];
  const x = s.duel.wall.x;
  s.duel.scars = [{x,y:91}];
  const ray = game.aimAt(s,x===36?-58:58).rays[0];
  assert.ok(ray.stopped && !ray.golden);
});

test('Старая стена читается как короткая. Неверный размер и два полных запрета подряд отклоняются', () => {
  const s = round(13);
  const old = structuredClone(s);
  delete old.duel.wall.span;
  for (const a of old.duel.combo) delete a.span;
  assert.ok(readSave(old));
  const [lo,hi]=binder.wallBounds(old.duel.wall);
  assert.equal(hi-lo,36);
  s.duel.wall.span = 'bad';
  assert.equal(readSave(s),null);
  const copy = round(13);
  copy.duel.combo.find(a => a.kind==='wall').span='full';
  assert.equal(readSave(copy),null);
  const second=round(6);
  second.duel.wall.span='full';
  assert.equal(readSave(second),null);
});

test('Меню не начинает письмо. Черновик повторяется без записи в Архив, статистику, виджет и историю', () => {
  const writes = [];
  const storage = { getItem: () => null, setItem: k => writes.push(k) };
  const profile = N.createProfile(storage);
  const chronicles = N.createChronicles(storage);
  const records = N.createRecords(storage);
  const journal = N.bestiary.createJournal(storage);
  const relicBook = N.createRelicBook(storage,profile,chronicles,records);
  let seeds = 0;
  const session = N.createSession({ profile, chronicles, relicBook, pages:{next() { seeds++; return 42; }} });
  assert.equal(session.screen,'menu');
  assert.equal(seeds,0);
  const original = session.start();
  assert.equal(seeds,1);
  fire(original,5);
  const before = structuredClone(original);
  const spec = { id:'aim', foes:[{kind:'plain',x:160,y:90}], inventory:['eraser',null] };
  const n = writes.length;
  const lesson = session.practice(spec);
  assert.equal(session.screen,'lesson');
  assert.equal(profile.select(lesson,false),false);
  assert.deepEqual(journal.observe(lesson),{fresh:[],learned:[]});
  fire(lesson,0);
  assert.equal(lesson.phase,'end');
  assert.equal(lesson.hp,3);
  assert.equal(readSave(lesson),null);
  N.widget.save(lesson);
  records.finish(lesson);
  chronicles.finish(lesson);
  profile.observe(lesson);
  relicBook.observe(lesson);
  assert.equal(records.read().total,0);
  assert.equal(writes.length,n);
  const retry = session.repeat();
  assert.equal(retry.turn,0);
  assert.equal(retry.foes.length,1);
  assert.notEqual(retry.foes[0],spec.foes[0]);
  assert.deepEqual(retry.inventory,['eraser',null]);
  assert.equal(seeds,1);
  session.menu();
  assert.equal(session.resume(),original);
  assert.deepEqual(original,before);
});
