'use strict';

// Одна доска, общая физика и управление. Ни session.play, ни обработчик конца письма сюда не попадают.
NightEdit.createTrials = function(root,audio,folio,profile,foyer) {
  const N=NightEdit,{el}=N.view, {badge,designs}=N.insignia;
  const dialog=el('dialog','trials ink-dialog'), title=el('h2'), back=el('button','outline','К испытаниям');
  const header=el('header'), close=el('button','outline','В меню');
  dialog.setAttribute('aria-label','Испытания Библиотеки');
  const shelves=el('div','trial-list'), desk=el('div','trial-desk');
  const field=el('canvas','trial-field'), rail=el('div','trial-rail');
  field.width=320;field.height=198;
  field.setAttribute('aria-label','Поле испытания');
  const scene=N.createScene(field,profile.equipped);
  const controls=root.querySelector('.book .controls').cloneNode(true);
  const slider=controls.querySelector('input'),fire=controls.querySelector('.fire');
  slider.id='trial-angle';
  controls.querySelector('output').setAttribute('for',slider.id);
  const retry=el('button','outline retry-trial','Сначала'), status=el('b','trial-status');
  const hint=el('div','trial-hint'), choices=el('div','trial-choices');
  status.setAttribute('aria-live','polite');
  const detail=el('div','trial-info');
  detail.append(status,hint,choices);
  rail.append(detail,controls);
  desk.append(field,rail);
  header.append(title,retry,back,close);
  dialog.append(header,shelves,desk);
  root.append(dialog);
  let s,aim,raf,last,spec;
  const live=()=>dialog.open && s?.phase==='aim';
  const input=N.bindInput({slider,fire,scene:field,again:retry},{
    canAim:live,aimAt,shoot,restart:()=>start(spec),save(){},targeting:()=>false,slot(){},cancel:menu,
  });
  function stop(){
    cancelAnimationFrame(raf);
    input.reset();
    audio.cancel('trial');
    s=null;
  }
  function menu(){
    stop();
    title.textContent='Испытания Библиотеки';
    shelves.hidden=false;
    retry.hidden=back.hidden=desk.hidden=true;
    const {trials}=folio.load();
    shelves.replaceChildren();
    for(const entry of N.trials.list){
      const {id,name,note}=entry, record=trials[id];
      const card=el('section','challenge-card');
      const begin=el('button','solid',record.wins?'Улучшить результат':'Начать');
      card.append(badge(id,96),el('h3','',name),el('p','',note),
        el('small','','Попытки · '+record.attempts+' · Победы · '+record.wins+
        (record.best?' · Рекорд · '+record.best+' х.':'')),begin);
      begin.onclick=()=>start(entry);
      shelves.append(card);
    }
    shelves.append(el('small','trial-note','Постоянные раскладки · отдельные рекорды. Письмо ждёт тебя в меню.'+
      (folio.temporary()?' Сохранение доступно только до закрытия страницы.':'')));
    dialog.scrollTop=0;
    if(dialog.open)shelves.querySelector('button').focus();
  }
  function start(entry){
    stop();
    spec=entry;
    s=N.trials.start(spec.id);
    folio.attempt(spec.id);
    title.textContent=spec.name;
    dialog.scrollTop=0;
    shelves.hidden=true;
    desk.hidden=retry.hidden=back.hidden=false;
    audio.ui('page');
    show();
  }
  function aimAt(angle){
    aim=N.game.aimAt(s,angle);
    slider.value=s.angle;
    controls.querySelector('output').textContent=String(s.angle).replace('.',',')+'°';
    controls.querySelector('.scaleline').style.setProperty('--pos',(62+s.angle)*100/124+'%');
    const boss=s.duel?'Переплётчик · '+s.foes[0].hp+(s.foes[0].guard?' · замок':'')+
      (s.duel.thread?' · перережь Нить!':''):'Лист '+(s.page+1)+'/4';
    status.textContent=(spec.limit?'Залп '+(s.turn+1)+'/'+spec.limit:boss)+' · Слов '+s.hp+' · В прицеле '+aim.n;
    const preview=N.words.preview(s,aim);
    hint.textContent=s.duel?(s.duel.thread && !preview.win?(Number.isFinite(aim.cutAt)?'Разрез · ':preview.wax?'Печать · ':'Потеря слова! '):'')+
      (aim.bossHit?'Попадание в книгу':'Ищи прямой путь к книге') :
      (spec.limit?spec.rule:N.pages.room(s).name+' · ход '+(s.turn+1));
    scene.drawAim(s,aim,N.reduced()?0:performance.now()/1000);
  }
  function idle(now){
    if(!live() || N.reduced()) return;
    if(now-last>=(N.eco?160:76)){
      scene.drawAim(s,aim,now/1000);last=now;
    }
    raf=requestAnimationFrame(idle);
  }
  function show(){
    desk.dataset.phase=s.phase;
    controls.hidden=s.phase!=='aim';
    controls.inert=false;
    dialog.scrollTop=0;
    choices.replaceChildren();
    if(s.phase==='aim'){
      aimAt(s.angle);
      last=performance.now();
      if(!N.reduced())raf=requestAnimationFrame(idle);
      slider.focus({preventScroll:true});
      return;
    }
    scene.drawIdle(s);
    if(s.phase==='pick'){
      status.textContent='Лист '+(s.page+1)+' очищен';
      hint.textContent='Выбери усиление';
      for(const id of N.blank.offers(s)){
        const [name,note]=N.content.powers[id];
        const b=el('button','outline');
        b.append(N.view.sprite('power',id,30),el('b','',name),el('small','',note));
        b.onclick=()=>{if(N.inventory.offer(s,id)){ audio.ui('reward');show(); }};
        choices.append(b);
      }
    } else {
      const won=s.passed ?? s.hp>0, fresh=folio.finish(s);
      const record=folio.load().trials[spec.id];
      status.textContent=won?'✦ Испытание пройдено':!s.hp?'Слов не осталось':s.hp<3 && spec.id==='nine'?'Слово стёрто':'Залпы исчерпаны';
      hint.textContent='Ходов · '+s.turn+' · Победы · '+record.wins+(record.best?' · Рекорд · '+record.best:'');
      if(won)choices.append(badge(spec.id,72),el('b','',(fresh.length?'Открыт экслибрис · ':'')+designs[spec.id][0]));
      const share=el('button','outline','Скопировать итог');
      const report='Ночная правка · v'+N.version+' · '+spec.name+'\n'+status.textContent+' · '+hint.textContent;
      share.onclick=async()=>{
        const valid=()=>dialog.open && choices.contains(share);
        const ok=await N.copyText(report,dialog,valid);
        if(!valid())return;
        if(ok){share.textContent='Скопировано';return;}
        const text=el('textarea','trial-copy');
        text.value=report;
        text.readOnly=true;
        text.setAttribute('aria-label','Итог испытания для копирования');
        share.replaceWith(text);
        text.focus();text.select();
      };
      choices.append(share);
      audio.ui(fresh.length?'impress':won?'reward':'page');
    }
    choices.querySelector('button')?.focus({preventScroll:true});
  }
  function shoot(){
    if(!live() || input.dragging())return;
    const shot=N.game.beginShot(s,aim);
    if(!shot)return;
    cancelAnimationFrame(raf);
    controls.inert=true;
    const end=Math.max(aim.length,shot.lastEffect);
    audio.schedule(N.cues.shot(s,aim,shot,620*aim.length/end,620,300,N.reduced()),'trial');
    const begin=performance.now();
    function tick(now){
      const dt=now-begin;
      if(N.reduced()||dt>=920){N.game.finishShot(s,shot);show();return;}
      scene.drawShot(s,aim,shot,dt*end/620,N.clamp((dt-620)/300,0,1),now/1000);
      raf=requestAnimationFrame(tick);
    }
    tick(begin);
  }
  root.querySelector('.challenges').onclick=()=>{
    menu();dialog.showModal();
    audio.sync({phase:'trials',trial:true,page:0,run:-1});
  };
  back.onclick=menu;
  close.onclick=()=>dialog.close();
  dialog.oncancel=e=>{if(s){e.preventDefault();menu();}};
  dialog.onclose=()=>{stop();foyer.open();};
};
