'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { N, duel, fire, readSave } = require('./duel.cjs');
const { game, pages, perk, enemies, drafts } = N;

test('Семь уроков можно пройти без потерь. Подсказки работают с обоими усилениями', () => {
  const saved = structuredClone(drafts.lessons);
  assert.equal(drafts.lessons.length, 7);
  for (const spec of drafts.lessons) {
    for (const power of spec.id === 'power' ? [perk.WIDE, perk.MIRROR] : [null]) {
      const s = game.practice(spec);
      if (spec.id !== 'final') assert.ok(!drafts.ready(s, game.aimAt(s, s.angle)));
      if (power !== null) s.perks.push(power);
      const turns = spec.id === 'final' ? [-50, 16] : [spec.hint];
      if (spec.id === 'item') turns.push(-55.5);
      if (power === perk.WIDE) turns.push(-39.5);
      for (const angle of turns) {
        const item = s.inventory[0] ? { id:'candle', slot:0 } : null;
        const aim = game.aimAt(s, angle, item);
        assert.ok(drafts.ready(s, aim), spec.id);
        const shot = fire(s, angle, item);
        if (item) assert.deepEqual(shot.steps, [0,0]);
        if (spec.id === 'bomb') assert.equal(shot.explosions, 2);
      }
      assert.equal(s.hp, 3);
      assert.equal(s.phase, 'end');
      assert.equal(readSave(s), null);
    }
  }
  assert.deepEqual(drafts.lessons, saved);
});

test('Прямой выстрел и отражение в одну точку учат разному. Финал допускает ошибки', () => {
  const [a,b,,,,,final] = drafts.lessons.map(game.practice);
  assert.equal(drafts.ready(a,game.aimAt(a,60)), false);
  assert.equal(drafts.ready(b,game.aimAt(b,31)), false);
  while (final.phase === 'aim' && final.turn < 10) {
    assert.ok(drafts.ready(final, game.aimAt(final, 0)));
    fire(final,0);
  }
  assert.equal(final.hp,0);
  assert.equal(final.phase,'end');
});

test('Пометки есть только на втором и третьем листах Хардкора. Сид задаёт их однозначно', () => {
  const found = new Set();
  for (const [page,path] of [[0,''],[1,'0'],[1,'1'],[2,'00'],[2,'11']]) {
    for (let i=0; i<100; i++) {
      const seed=i*1001001;
      const marked=pages.layout(seed,page,path,true).filter(f=>f.mark);
      assert.deepEqual(pages.layout(seed,page,path,true).filter(f=>f.mark),marked);
      assert.equal(marked.length,page);
      assert.equal(new Set(marked.map(f=>f.mark)).size,page);
      assert.ok(!pages.layout(seed,page,path).some(f=>f.mark));
      for (const f of marked) {
        found.add(f.mark);
        assert.equal(f.kind,'plain');
        assert.equal(f.guard,false);
        assert.equal(N.itemUse.erasable(f),false);
        if (f.mark === 'lasting' || f.mark === 'rush') assert.ok(f.y<=90);
        if (f.mark === 'mirror') assert.ok(Math.abs(f.x-160)<=(168-f.y)*1.8);
      }
    }
  }
  assert.deepEqual(found,new Set(['mirror','lasting','rush','grudge','scribe']));
  assert.ok(!duel(42,[],[null,null],true).foes.some(f=>f.mark));
});

const blob = (x,y,mark) => ({ kind:'plain', guard:false, x,y, style:1, ...(mark ? {mark} : {}) });
function stamped(...foes) {
  const s=game.start(1,0,358229828,true);
  s.path='1';
  s.branches=2;
  game.choosePower(s,perk.MIRROR);
  s.path='10';
  game.choosePower(s,perk.FIRE);
  s.foes=foes;
  return s;
}

test('Несмываемая принимает один урон от всего залпа. Часы возвращают кольцо и темп соседки', () => {
  const s=stamped({...blob(160,62,'lasting'),hp:2}, {...blob(160,90),kind:'bomb'},blob(64,34,'rush'));
  s.inventory=['clock',null];
  const before=structuredClone(s.foes);
  const shot=fire(s,0);
  assert.equal(shot.killed,1);
  assert.equal(s.foes[0].hp,1);
  assert.equal(s.foes[0].mark,undefined);
  assert.equal(s.foes[1].quick,true);
  const saved=readSave(s);
  assert.ok(saved);
  assert.equal(fire(s,0).killed,1);
  assert.equal(s.foes[0].y,118);
  assert.ok(N.history.rewind(saved,0));
  assert.deepEqual(saved.foes,before);
  assert.ok(readSave(saved));
});

test('Кляксописец оставляет ровно одну обычную Каплю и не пропускает кляксу сверху', () => {
  const foes=[blob(128,62),blob(128,90,'scribe')];
  const shot=enemies.planTurn(foes,[Infinity,120],false);
  assert.deepEqual(shot.steps,[0,0]);
  assert.equal(shot.births.length,1);
  const child=shot.remaining[1];
  assert.equal(child.kind,'small');
  assert.equal(child.x,128);
  assert.equal(child.y,90);
  assert.equal(child.mark,undefined);
  assert.equal(enemies.planTurn([child],[0],false).remaining.length,0);
});

test('Месть находит ближайшего живого соседа. Свеча, препятствия и Скрепка ограничивают второй шаг', () => {
  const foes=[blob(96,118,'grudge'),blob(96,90),blob(128,118),blob(64,90)];
  const hits=[50,80,Infinity,Infinity];
  const turn=(freeze,clip)=>enemies.planTurn(foes,hits,freeze,[],[],-1,false,clip);
  const normal=turn(false,false);
  assert.deepEqual([...normal.boosted],[2]);
  assert.deepEqual(normal.steps,[0,0,2,1]);
  assert.equal(normal.drops,1);
  assert.equal(turn(false,true).clipped,2);
  assert.equal(turn(false,true).drops,0);
  assert.deepEqual(turn(true,false).steps,[0,0,0,0]);
  const rush={...blob(64,62,'rush'),quick:true};
  assert.deepEqual(enemies.planTurn([rush,blob(64,90)],[Infinity,Infinity],false).steps,[1,1]);
  assert.deepEqual(enemies.planTurn([rush],[Infinity],true).steps,[0]);
});

test('Зеркальную не задевают отскок, угли и воск. Прямой луч, Бомба и Чернильница действуют', () => {
  const f=blob(224,62,'mirror');
  const s=stamped(f);
  assert.equal(game.aimAt(s,60).n,0);
  assert.equal(game.aimAt(s,31).n,1);
  s.embers=[{x:f.x,y:f.y}];
  assert.equal(game.aimAt(s,0).n,0);
  s.inventory=['ink',null];
  assert.equal(game.aimAt(s,0,{id:'ink',slot:0,point:f}).n,1);
  s.foes.push({...blob(192,62),kind:'bomb'});
  assert.equal(game.aimAt(s,0).n,2);
  s.foes=[blob(160,34,'mirror')];
  s.embers=[];
  s.seal=true;
  const aim=game.aimAt(s,10);
  assert.ok(Math.hypot(aim.wax.x-160,aim.wax.y-34)<aim.wax.radius);
  assert.equal(aim.n,0);
});

test('Целитель обходит пометки. Непомеченные сохранения читаются, невозможные сочетания отклоняются', () => {
  const f=blob(160,62,'rush');
  const shot=enemies.planTurn([f, {...blob(128,62),kind:'healer'},blob(64,62)], [Infinity,Infinity,Infinity],false);
  assert.ok(!shot.remaining[0].guard);
  assert.equal(shot.remaining[2].guard,true);
  const old=stamped(blob(160,62));
  assert.deepEqual(readSave(old).foes,old.foes);
  for (const extra of [{guard:true},{kind:'swift'},{mark:'unknown'},{mark:'lasting'},{quick:'yes'}]) {
    assert.equal(readSave(stamped({...f,...extra})),null);
  }
  const ordinary=stamped(f);
  ordinary.hard=false;
  assert.equal(readSave(ordinary),null);
  const first=game.start(0,0,123,true);
  first.foes=[f];
  assert.equal(readSave(first),null);
});
