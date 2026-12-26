'use strict';

NightEdit.createCollections = function(root,folio,records,audio){
  const N=NightEdit,{el}=N.view,{designs,badge}=N.insignia;
  const q=sel=>root.querySelector(sel);
  const panel=el('dialog','ink-dialog gallery'),title=el('h2'),head=el('header'),body=el('div','folio-page');
  const button=(label,fn,cls='outline')=>{const b=el('button',cls,label);b.onclick=fn;return b;};
  title.id='gallery-label';
  head.append(title,button('Закрыть',()=>panel.close()));
  panel.setAttribute('aria-labelledby',title.id);
  panel.append(head,body);
  root.append(panel);
  let frame;
  function open(label,cls){
    cancelAnimationFrame(frame);
    title.textContent=label;
    body.className='folio-page '+cls;
    body.replaceChildren();
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;
    audio.ui('page');
  }
  panel.onclose=()=>cancelAnimationFrame(frame);
  function stamp(){
    const id=folio.load().active;
    for(const node of [q('.front-seal'),q('.worn-seal')]){
      if(!node)continue;
      node.hidden=!id;
      if(id){
        node.replaceChildren(badge(id,32),designs[id][0]);
        node.title=designs[id][2];
      }
    }
  }
  q('.identity').append(el('div','worn-seal'));
  stamp();
  function result(s,end,skin=lastSkin){
    const show=q('.print-open'),row=q('.result-stamp');
    show.hidden=!end || !N.impressions.read(s.imprint);
    show.onclick=()=>watch(s.imprint);
    row.hidden=true;
    if(!end)return;
    const {active,earned}=folio.load();
    row.replaceChildren();
    if(!s.hp){
      const bust=el('canvas','quiet-cat');
      bust.width=64;bust.height=50;
      N.desk.bust(bust,skin,'lost');row.append(bust);
    }
    if(s.clean)row.append(el('b','','Чистый лист'));
    const fresh=Array.isArray(s.issued)?s.issued.filter(id=>earned.includes(id)):[];
    for(const id of fresh.length?fresh:active?[active]:[]){
      row.append(badge(id,40),el('span','',(fresh.length?'Открыт экслибрис · ':'')+designs[id][0]));
    }
    row.hidden=!row.childNodes.length;
  }
  function seals(){
    open('Экслибрисы · Наследие','seal-shelf');
    const {active,earned}=folio.load();
    for(const [id,[name,goal,quote]] of Object.entries(designs)){
      const known=earned.includes(id), on=id===active;
      const card=el('article','seal-card');
      card.append(badge(id,82,!known),el('h3','',name),el('p','',known?'«'+quote+'»':N.trials.byId(id)?'Пройди «'+goal+'»':goal));
      if(known){
        const b=button(on?'Снять':'Поставить',()=>{
          folio.select(on?'':id);
          stamp();seals();
          if(q('.book').hidden===false && lastResult)result(lastResult,true);
        },on?'outline':'solid');
        b.setAttribute('aria-pressed',String(on));
        card.append(b);
      }else card.append(el('small','','Под печатью'));
      body.append(card);
    }
    body.append(el('small','trial-note','Печать украшает подпись Котика. Все экслибрисы равны в бою.'+
      (folio.temporary()?' Сохранение доступно до закрытия страницы.':'')));
  }
  function describe(d){
    const s=d.state;
    return N.pages.room(s).name+' · '+d.shot.killed+' за залп · '+s.angle+'°';
  }
  function shelf(){
    const {prints}=folio.load();
    open('Оттиски · '+prints.length+'/5','print-shelf');
    if(!prints.length)body.append(el('p','','В конце забега открой лучший залп и нажми «В альбом». Здесь хранятся пять любимых выстрелов.'));
    for(const raw of prints){
      const d=N.impressions.read(raw);
      const card=button('',()=>watch(raw,true));
      const preview=el('canvas');
      preview.width=320;preview.height=198;
      try{N.createScene(preview,d.look).drawAim(d.state,d.aim,0);}catch{preview.hidden=true;}
      card.append(preview,el('b','',describe(d)),el('small','','v'+d.version+' · Сид '+d.state.seed));
      body.append(card);
    }
  }
  function watch(raw,fromShelf=false){
    const d=N.impressions.read(raw);
    if(!d)return;
    open('Оттиск · v'+d.version,'theatre');
    const {state:s,aim,shot,look}=d;
    const art=el('canvas'),bar=el('div','print-bar'),event=el('div','print-event');
    art.width=320;art.height=198;
    const scene=N.createScene(art,look);
    const stops=N.impressions.events(d),end=stops.at(-1),length=end+160;
    const slider=el('input','print-time');
    slider.type='range';slider.min=0;slider.max=length;slider.step='any';
    slider.setAttribute('aria-label','Позиция в оттиске');
    let t=0,playing=false,slow=false,start;
    function draw(){
      slider.value=t;
      const step=N.clamp((t-end)/160,0,1);
      event.textContent=t<=0?'Прицел · '+s.angle+'°':t>=length?'Залп завершён · '+shot.killed:
        N.impressions.label(d,t,stops);
      try{
        if(!t)scene.drawAim(s,aim,0);
        else scene.drawShot(s,aim,shot,t,step*step*(3-2*step),t/240);
      }catch{pause();event.textContent='Оттиск повреждён. Письмо по-прежнему в безопасности.';}
    }
    function pause(){
      playing=false;play.textContent='Смотреть';cancelAnimationFrame(frame);
    }
    function tick(now){
      if(!panel.open || !playing)return;
      t=Math.min(length,t+Math.max(0,Math.min(60,now-start))*.42*(slow?.25:1));
      start=now;draw();
      if(t>=length)pause();
      else if(playing)frame=requestAnimationFrame(tick);
    }
    const play=button('Смотреть',()=>{
      if(playing)return pause();
      if(t>=length)t=0;
      start=performance.now();playing=true;
      play.textContent='Пауза';frame=requestAnimationFrame(tick);
    },'solid');
    const speed=button('×1',()=>{slow=!slow;speed.textContent=slow?'×¼':'×1';});
    const step=button('По шагам',()=>{
      pause();
      t=t>=length?0:stops.find(x=>x>t+.1)??length;
      draw();
    });
    slider.oninput=()=>{pause();t=Number(slider.value);draw();};
    const save=button('',()=>{
      if(folio.load().prints.includes(raw) && save.textContent!=='Убрать из альбома?'){
        save.textContent='Убрать из альбома?';return;
      }
      if(!folio.toggle(raw)){save.textContent='В альбоме уже пять';return;}
      audio.ui('impress');update();
    });
    function update(){save.textContent=folio.load().prints.includes(raw)?'Убрать':'В альбом';}
    update();
    bar.append(play,step,speed,save);
    if(fromShelf)bar.append(button('Все оттиски',shelf));
    body.append(el('small','',describe(d)+' · Сид '+s.seed+(s.hard?' · Хардкор':'')+(s.clean?' · Чистый лист':'')),
      art,event,slider,bar,el('small','',folio.temporary()?'До закрытия страницы':'Сохранённая траектория · просмотр не изменит статистику'));
    draw();
  }
  const notes={
    plain:'Я пытался посадить одну в пустую чернильницу. К утру она выбралась и уснула между страницами детской книги.',
    guard:'Щит сделан из золотого уголка. Такого же, как на моём букваре.',
    swift:'Где она пронеслась, там до сих пор листаются страницы.',
    split:'Два следа ведут от одной точки. Если смыть один, другой долго ждёт.',
    small:'Под лупой видно, как она обнимает букву за ножку.',
    bomb:'У неё на макушке горит крошечная звезда. Я чуть не загадал желание.',
    healer:'Сначала я подумал, что он чинит книги. Он чинил тех, кто их портит.',
  };
  function species(id,book){
    const entry=book.entry(id);
    if(entry.stage==='unknown')return;
    open('Бестиарий · '+entry.name,'codex');
    const left=el('div','specimen'),right=el('div','observation');
    const art=el('canvas'),g=art.getContext('2d');
    art.width=112;art.height=72;
    const life=N.createLife(g),{box,glint,line,oval}=N.createPixels(g);
    const study=entry.stage==='studied';
    let began=null,still=false;
    const observe=button('Наблюдать',()=>{
      began=performance.now();still=!still;
      audio.ui('page');
      if(N.reduced()){
        observe.textContent=still?'К портрету':'Наблюдать';
        paint(began);
      }
    });
    const data=[records.read(false),records.read(true)];
    const total=key=>data.reduce((a,d)=>a+d.living[id][key],0);
    left.append(el('b','',study?'✦ Изучено':'Встречено'),art);
    right.append(el('h3','',entry.name),el('p','',entry.description));
    if(study) {
      left.append(observe);
      right.append(el('em','','«'+notes[id]+'»'));
      const marks=Object.entries(N.enemies.marks).filter(([mark])=>N.enemies.accepts(id==='guard'?{kind:'plain',guard:true}:{kind:id},mark));
      if(marks.length){
        const details=el('details');
        details.append(el('summary','','Пометки Чемпионов'));
        for(const [mark,[name,desc]] of marks){
          const line=el('p');
          line.append(N.view.markGlyph(mark),el('b','',name+' · '),desc);
          details.append(line);
        }
        right.append(details);
      }
    } else right.append(el('em','','Очисти лист с этим видом, чтобы открыть наблюдение.'));
    left.append(el('small','','Побеждено · '+total('dead')+' · Стёрто слов · '+total('lost')+' · с v0.4.10'));
    const nav=el('div','folio-nav');
    const known=N.bestiary.kinds.filter(k=>book.seen.has(k));
    for(const dir of [-1,1]){
      const other=known[(known.indexOf(id)+dir+known.length)%known.length];
      if(known.length>1)nav.append(button(dir<0?'‹ Назад':'Вперёд ›',()=>species(other,book)));
    }
    left.append(nav);
    body.append(left,right);
    let last=-Infinity;
    function paint(now){
      const t=N.reduced()?0:now/1000;
      const p=began===null?0:N.reduced()?(still?.72:0):N.clamp((now-began)/1900,0,1);
      const f=N.clamp((p-.2)*2.4,0,1);
      const actor=(kind,x,y)=>life.actor(kind,round(x),round(y),1,t);
      const {round}=Math;
      box(0,0,112,72,'#ffe5ac');oval(56,36,55,35,'#c58652');oval(56,36,53,33,'#211731');
      for(let j=0;j<7;j++)glint(56+round(40*Math.cos(j*.9)),36+round(24*Math.sin(j*.9)),j%3===0?2:1,'#edc586');
      if(!p){
        g.save();g.scale(2,2);actor(id,28,18);g.restore();
      }else if(id==='split' || id==='bomb'){
        if(id==='bomb' && f<.7)actor('guard',81,36);
        if(!f)actor(id,52,36);
        else if(id==='split')for(const side of [-1,1])actor('small',52+side*15*f,36);
        else for(let j=0;j<18;j++)glint(52+Math.cos(j)*31*f,36+Math.sin(j)*24*f,2,'#ffb355');
        if(p<.32)line(52,64,52,round(63-29*Math.min(p*5,1)),'#66fffb');
      }else if(id==='guard'){
        actor('guard',56,36);
        line(56,65,56,48,'#70ffff');glint(56,47,2+round(f*2),'#ffdf95');
      }else if(id==='healer'){
        actor(id,38,36);actor(f>.93?'guard':'plain',73,36);
        glint(45+f*20,36,3,'#a2ffd0');
      }else{
        for(let i=0;i<3;i++)line(36,20+i*16,76,20+i*16,'#503553');
        actor(id,56,20+round(16*f*(id==='swift'?2:1)));
      }
      if(p===1)began=null;
    }
    function tick(now){
      if(!panel.open)return;
      if(now-last>(N.eco?160:65)){paint(now);last=now;}
      if(!N.reduced())frame=requestAnimationFrame(tick);
    }
    tick(performance.now());
  }
  q('.seal-tab').onclick=seals;
  q('.print-tab').onclick=shelf;
  let lastResult,lastSkin;
  return {stamp,species,result(s,end,skin){lastSkin=skin;lastResult=end?s:null;result(s,end);}};
};
