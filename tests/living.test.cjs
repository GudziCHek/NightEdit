'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const {N,fire,readSave}=require('./duel.cjs');
const {decide}=require('./survey.cjs');
const {inventory,game,impressions,blank,trials}=N;
function storage(){
  const data=new Map();
  return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
}
function capture(s,a,choice){
  const aim=game.aimAt(s,a,choice);
  const shot=game.beginShot(s,aim);
  assert.ok(shot);
  impressions.capture(s,aim,shot,{cat:'keeper'});
  game.finishShot(s,shot);
  return {aim,shot};
}

test('Чистый лист не меняет поле, очередь писем и сид. Ключ остаётся в витрине',()=>{
  const db=storage();
  db.setItem('night-edit.relics.v1',JSON.stringify({earned:['key','academy'],selected:['key']}));
  const records=N.createRecords(db),book=N.createChronicles(db);
  const profile=N.createProfile(db),relicBook=N.createRelicBook(db,profile,book,records);
  const session=N.createSession({pages:{next:()=>305},profile,chronicles:book,relicBook});
  const s=session.start({clean:true});
  assert.equal(s.clean,true);
  assert.deepEqual(s.inventory,[null,null]);
  assert.deepEqual(s.audit,{start:null,offered:[],taken:[]});
  assert.deepEqual(s.foes,game.start(0,s.letter,305).foes);
  assert.deepEqual(s.relics,[]);
  assert.equal(relicBook.apply(s,['key']),false);
  assert.deepEqual(relicBook.selected(),['key']);
  assert.ok(relicBook.apply(s,['academy']));
  assert.ok(readSave(s));
  assert.equal(readSave({...s,inventory:['clock',null]}),null);
  assert.equal(readSave({...s,relics:['key']}),null);
  assert.equal(readSave({...s,revised:true}),null);
  assert.ok(game.replay(s,305,true).clean);
  assert.equal(game.replay(s,305,false,false).clean,undefined);
  assert.ok(game.restart(s,101).clean);
  assert.deepEqual(book.best,[]);
});

for(const hard of [false,true])for(const path of ['00','01','10','11']){
  test('Чистый лист · маршрут '+path+' · '+(hard?'Проклятый переплёт':'обычный')+' · сохранение после каждого решения',()=>{
    const db=storage(),records=N.createRecords(db),book=N.createChronicles(db);
    let s=book.start(0,783115662,hard,undefined,true);
    s.branches=2;
    s.relics=['academy'];
    let moves=0;
    while(s.phase!=='end' && moves++<75){
      assert.deepEqual(s.inventory,[null,null]);
      if(s.phase==='aim')capture(s,decide(s));
      else if(s.phase==='pick'){
        let choices=blank.offers(s);
        if(s.page===1){
          if(path[0]==='0'){
            assert.equal(choices.length,3);
            assert.ok(blank.revise(s));
            assert.ok(!blank.revise(s));
            assert.ok(readSave(s));
            assert.ok(!inventory.offer(s,choices[0]));
            choices=blank.offers(s);
            assert.equal(choices.at(-1),inventory.hiddenPower(1,s.seed));
          }else{
            assert.equal(new Set(choices).size,4);
            assert.ok(!blank.revise(s));
          }
        }
        assert.ok(inventory.offer(s,choices[0],()=>assert.fail('Бросок предмета')));
        assert.equal(s.phase,'fork');
      }else if(s.phase==='fork'){
        assert.ok(inventory.enterRoom(s,Number(path[s.page])));
      }else{
        assert.equal(s.phase,'loot');
        assert.equal(s.page,2);
        assert.deepEqual(s.reward.choices,[]);
        assert.ok(!inventory.take(s,'eraser'));
        assert.equal(inventory.canSwap(s),path[1]==='0');
        const hidden=inventory.hiddenPower(0,s.seed);
        assert.ok(inventory.swap(s,0,hidden,true));
        assert.ok(readSave(s));
        if(path[1]==='0')assert.ok(inventory.swap(s,1,inventory.group(1).find(id=>id!==s.perks[1])));
        assert.ok(inventory.take(s,null));
      }
      const restored=readSave(s);
      assert.ok(restored,'Лист '+s.page+', фаза '+s.phase);
      s=restored;
    }
    assert.equal(s.phase,'end');
    assert.equal(s.path,path);
    assert.deepEqual(s.stats.used,[]);
    assert.deepEqual(s.audit,{start:null,offered:[],taken:[]});
    const print=impressions.read(s.imprint);
    assert.equal(print.shot.killed,s.stats.best);
    records.finish(s);records.finish(s);
    const data=records.read(hard);
    assert.equal(data.living.clean,1);
    assert.equal(data.living.won,+!!s.hp);
    assert.equal(Object.values(data.edition.options).reduce((a,b)=>a+b),7);
    if(s.hp){book.finish(s);assert.deepEqual(book.best,[s.hp]);}
  });
}

const solutions={
  word:[-50,-44,'upgrade',-56,-56,-50,'upgrade',56,-52,-62,-60,-52,-60,-60,-62,52,-60],
  nine:[-62,-9.5,-18.5],mirror:[-39.5,0,45],
};
for(const [id,solution] of Object.entries(solutions)){
  test('Испытание «'+trials.byId(id).name+'» решаемо, не затрагивает сохранённое письмо и награды кампании',()=>{
    const db=storage(),folio=N.createFolio(db);
    const book=N.createChronicles(db),records=N.createRecords(db),profile=N.createProfile(db);
    const session=N.createSession({});
    const main=game.start(1,2,310);
    session.play(main);
    const s=trials.start(id);
    assert.deepEqual(s,trials.start(id));
    assert.equal(readSave(s),null);
    assert.throws(()=>session.play(s));
    if(id==='nine')assert.equal(s.foes.filter(f=>f.mark).length,9);
    folio.attempt(id);
    for(const a of solution){
      if(a==='upgrade')assert.ok(inventory.offer(s,blank.offers(s)[0]));
      else {
        if(id==='mirror')assert.equal(game.aimAt(s,a).rays[0].legs.length,1);
        capture(s,a);
      }
    }
    assert.equal(s.phase,'end');
    assert.ok(s.passed??s.hp>0);
    assert.equal(s.imprint,undefined);
    assert.deepEqual(folio.finish(s),[id]);
    assert.deepEqual(folio.finish(s),[]);
    assert.deepEqual(N.createFolio(db).load().trials[id],{attempts:1,wins:1,best:s.turn});
    book.finish(s);records.finish(s);
    assert.deepEqual(book.best,[]);
    assert.equal(records.read(s.hard).total,0);
    assert.equal(profile.wins(),0);
    assert.equal(session.resume(),main);
  });
}
test('Промахи не дают экслибрис, вложенный бой не попадает в виджет',()=>{
  const folio=N.createFolio(storage()),s=trials.start('mirror');
  for(let i=0;i<3;i++)fire(s,62);
  assert.equal(s.passed,false);
  assert.deepEqual(folio.finish(s),[]);
  assert.deepEqual(folio.load().earned,[]);
  assert.doesNotThrow(()=>N.widget.save(s));
  assert.equal(trials.start('other'),null);
});
test('Обе печати Чистого листа открываются одновременно. Выбор сохраняется и не меняет забег',()=>{
  const db=storage(),folio=N.createFolio(db),s=game.start(0,0,1,true,true);
  s.phase='end';s.page=3;
  assert.deepEqual(folio.finish(s),['blank','perfect']);
  const before=JSON.stringify(s);
  folio.select('perfect');folio.select('unknown');
  assert.equal(N.createFolio(db).load().active,'perfect');
  assert.deepEqual(folio.finish(s),[]);
  assert.equal(JSON.stringify(s),before);
});
test('Оттиск содержит все события, не вложен в себя. Возврат времени восстанавливает прежний оттиск и пометки',()=>{
  const s=game.start(0,0,358229828,true);
  s.inventory=['clock',null];
  s.foes=[64,96,128,160,192,224,256].map((x,i)=>({x,y:62,kind:'plain',guard:false,style:1,...(i===3?{mark:'rush'}:{})}));
  const {aim}=capture(s,0);
  assert.equal(s.ink.rush.dead,1);
  const print=impressions.read(s.imprint);
  assert.equal(print.version,N.version);
  assert.equal(print.look.cat,'keeper');
  assert.deepEqual(aim.hits,print.aim.hits);
  assert.deepEqual(JSON.parse(JSON.stringify(aim.rays)),print.aim.rays);
  assert.equal(print.state.previous,undefined);
  assert.equal(print.state.imprint,undefined);
  assert.ok(impressions.events(print).length>=3);
  assert.ok(N.history.rewind(s,0));
  assert.equal(s.ink,undefined);
  assert.equal(s.imprint,undefined);
  assert.deepEqual(s.stats.used,['clock']);
});
test('Несмываемая учитывается один раз, даже если на втором ходу уже нет пометки',()=>{
  const s=game.start(0,0,9,true);
  s.foes=[{kind:'plain',style:0,mark:'lasting',hp:2,x:160,y:62,guard:false}];
  capture(s,0);
  assert.equal(s.foes[0].mark,undefined);
  assert.equal(s.ink.lasting.dead,0);
  capture(s,0);
  assert.deepEqual(s.ink.lasting,{seen:1,dead:1,lost:0});
  assert.equal(s.ink.record,1);
});
test('Воск спасает ровно одно слово. Защищённое слово не попадает в потери от пометок',()=>{
  const s=game.start(0,0,9,true);
  s.foes=[64,96].map(x=>({kind:'plain',style:1,guard:false,mark:'rush',x,y:146}));
  s.seal=true;
  capture(s,0);
  assert.equal(s.hp,2);
  assert.equal(s.ink.rush.lost,1);
});
test('Пятый оттиск не вытесняет первый. Повреждённые записи изолированы',()=>{
  const db=storage();
  db.setItem('night-edit.folio.v1',JSON.stringify({prints:['','{}',1],earned:[7,'bogus'],active:'bogus'}));
  const f=N.createFolio(db);
  assert.equal(f.load().active,'');
  assert.equal(f.load().prints.length,0);
  const prints=[];
  for(let i=1;i<=6;i++){
    const s=game.start(i,0,9);
    capture(s,s.angle);
    prints.push(s.imprint);
    assert.equal(f.toggle(s.imprint),i<=5);
  }
  assert.deepEqual(N.createFolio(db).load().prints,prints.slice(0,5));
  assert.ok(f.toggle(prints[1]));
  assert.ok(f.toggle(prints[5]));
  assert.equal(f.load().prints[0],prints[0]);
  assert.equal(impressions.read('not json'),null);
  const blocked=N.createFolio(undefined);
  assert.ok(blocked.toggle(prints[0]));
  assert.ok(blocked.temporary());
  assert.equal(blocked.load().prints.length,1);
});
test('Аранжировки звучат по-разному на одном листе, тема испытаний не зависит от забега',()=>{
  const {songs}=N.score;
  assert.equal(N.audioSettings.song(trials.start('nine')),'trials');
  assert.ok(songs.trials.loop);
  const wave=room=>N.instruments.create(songs.library,{page:2,room}).next(22000)[0];
  const parts=['hall','reading','vault','index','studio'].map(wave);
  for(const [i,part] of parts.entries())for(const other of parts.slice(i+1))assert.notDeepEqual(part,other);
  for(const id of ['impress','champion','wick','rustle'])assert.ok(N.effects.render(id).some(x=>x!==0));
});

test('Порча оттиска не мешает загрузить письмо. У старого письма снимок не выдумывается',()=>{
  const s=game.start(1,0,358229828,true);
  const old=readSave(s);
  assert.equal(old.imprint,undefined);
  assert.ok(old.foes.length);
  const bad=readSave({...s,imprint:'{',ink:42});
  assert.equal(bad.imprint,undefined);
  assert.equal(bad.ink,undefined);
  assert.deepEqual(bad.foes,old.foes);
  assert.deepEqual(bad.stats,old.stats);
});
test('Часы возвращают предыдущий лучший залп после загрузки состояния',()=>{
  const s=game.start(0,0,135);
  s.inventory=['clock',null];
  s.foes=[{x:160,y:34},{x:128,y:62},{x:96,y:34},{x:224,y:62}].map(pos=>
    ({...pos,kind:'plain',guard:false,style:1}));
  capture(s,0);
  const initial=s.imprint;
  assert.equal(impressions.read(initial).shot.killed,1);
  let angle;
  for(let i=-124;i<=124;i++){
    if(game.aimAt(s,i/2).n>1){angle=i/2;break;}
  }
  assert.ok(Number.isFinite(angle));
  capture(s,angle);
  assert.notEqual(s.imprint,initial);
  const restored=readSave(s);
  assert.ok(N.history.rewind(restored,0));
  assert.equal(restored.imprint,initial);
  assert.equal(restored.stats.best,1);
  assert.equal(restored.ink.plain.dead,1);
});
test('Печать за идеальный Хардкор не выдаётся за обычную игру без предметов',()=>{
  const folio=N.createFolio(storage()),s=game.start(0,0,1,true);
  s.phase='end';s.page=3;
  assert.deepEqual(folio.finish(s),[]);
  assert.deepEqual(folio.finish({...s,clean:true,hp:2}),['blank']);
  assert.deepEqual(folio.load().earned,['blank']);
});
