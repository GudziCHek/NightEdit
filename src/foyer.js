'use strict';

NightEdit.createFoyer = function createFoyer(root, actions) {
  const { session, profile, chronicles, storage, audio, state } = actions;
  const { el, icon } = NightEdit.view;
  const q = key => root.querySelector(key);
  const foyer = q('.foyer'), book = q('.book'), hall = q('.title-room'), tale = q('.tale');
  const dialog = q('.library-dialog'), list = q('.library-list');
  const touch = q('.tale-touch'), next = q('.tale-next');
  const lamp = q('.desk-art canvas'), picture = q('.tale-frame canvas');
  const key = 'night-edit.library.v1';
  let prefs = {};
  let known = chronicles.best.length>0 || profile.unlocked();
  try {
    const saved=JSON.parse(storage?.getItem(key) || '{}');
    if(saved && !Array.isArray(saved) && typeof saved==='object') prefs=saved;
    known ||= !!storage?.getItem('night-edit.pages.v1');
  } catch { /* Можно играть в приватной вкладке. */ }
  function remember() {
    try { storage?.setItem(key,JSON.stringify(prefs)); } catch { /* До закрытия вкладки. */ }
  }
  function motion() {
    NightEdit.eco=prefs.eco===true;
    root.classList.toggle('eco',NightEdit.eco);
    NightEdit.lowMotion = prefs.still===true;
    root.toggleAttribute('data-still',NightEdit.reduced());
  }
  motion();

  const prologue = [
    { text:'«Я не боюсь. Просто… можно ещё одну свечку?»', button:'Зажечь свечу', spot:'light' },
    { text:'Вот так лучше. На карточке три слова. А рядом с ними растёт чернильное пятно…', button:'К первому уроку' },
  ];
  const ending = [
    { text:'Три слова. Больше на карточке не поместится. Только крошечная точка в конце.', button:'Поставить точку', spot:'dot', pen:true },
    { text:'«Вдруг он придёт, пока я пишу?» Котёнок пододвигает к столу второй стул. Раз… и ещё раз.' },
    { text:'На краю стола лежит знакомая книга. Из-под обложки торчит нитка. «Я только загляну…»', button:'Подойти' },
    { text:'В темноте что-то тихонько шелестит.', button:'В главное меню' },
  ];
  const intro = [
    { text:'Сквозь сон ты слышишь скрип двери. На мгновение видишь знакомый дом. В окне ещё горит свет.', dream:true },
    { text:'Ты открываешь глаза. Под щекой шуршит страница. В Библиотеке Академии давно за полночь. Как ты здесь оказался?' },
    { text:'Из книги выпадает карточка. Почерк знакомый. Ты смахиваешь пылинку со спинки пустого стула.' },
    { text:'Кто-то вычеркнул в письме три слова. Штрихи отлипают от бумаги и ползут к краю листа. Кляксы!', night:true },
    { text:'В кончике пера теплится свет. Пока уцелело хоть одно слово, письмо можно спасти.', button:'Начать правку', pen:true },
  ];

  let frame = {}, story, pos, onDone, raf, timer, transitioning=false, dotTimer;
  let previousTime=-1000, sceneStart=0;
  const lessons = NightEdit.createLessons(root,session,() => tell(ending,open),curriculum,audio);
  function paint(time) {
    const t=NightEdit.reduced()?0:time/1000;
    if (!hall.hidden) NightEdit.desk.paint(lamp,t,frame,profile.equipped.cat,chronicles.complete());
    if (!tale.hidden) {
      const elapsed=NightEdit.reduced()?3000:time-sceneStart;
      frame.elapsed=elapsed;
      if(story===ending && pos===1) frame.pull=Number(elapsed>390)+Number(elapsed>920);
      if(story===ending && pos===3) frame.fade=Math.min(1,elapsed/440);
      NightEdit.desk.paint(picture,t,frame,profile.equipped.cat,false);
    }
  }
  function redraw() {
    if(transitioning) return;
    cancelAnimationFrame(raf);
    if(foyer.hidden || (hall.hidden && tale.hidden)) return;
    paint(performance.now());
    if(NightEdit.reduced()) return;
    function tick(time) {
      if(time-previousTime>=(NightEdit.eco?160:75) && !root.querySelector('dialog[open]')) {
        paint(time);
        previousTime=time;
      }
      raf=requestAnimationFrame(tick);
    }
    raf=requestAnimationFrame(tick);
  }
  function close() {
    if(foyer.hidden) return;
    audio.cancel('tale');
    cancelAnimationFrame(raf);
    clearTimeout(dotTimer);
    lessons.close();
    dialog.close();
    foyer.hidden=true;
    book.hidden=false;
  }
  function open() {
    lessons.close();
    session.menu();
    book.hidden=true;
    foyer.hidden=hall.hidden=false;
    tale.hidden=true;
    frame={};
    const mode=q('.clean-check');
    mode.disabled=state().phase!=='end';
    mode.checked=mode.disabled?!!state().clean:!!prefs.clean;
    mode.onchange=()=>{
      prefs.clean=mode.checked;
      remember();
      audio.ui('select');
    };
    actions.collection.stamp();
    const invite=!prefs.visited && !known && state().run<0;
    q('.welcome').hidden=!invite;
    q('.title-room nav').hidden=invite;
    q('.begin span').textContent=state().phase==='end'?'Начать правку':'Продолжить';
    q('.by-code').disabled=!['aim','end'].includes(state().phase);
    lamp.setAttribute('aria-label','За столом дремлет Котик. '+(chronicles.complete()?'На втором стуле красный шарфик.':'Рядом пустой стул.'));
    audio.sync({phase:'menu',page:Number(chronicles.complete()),run:state().run});
    redraw();
    q(invite?'.teach':'.begin').focus({preventScroll:true});
  }
  function visited() { prefs.visited=true; remember(); }

  function displayPage() {
    clearTimeout(dotTimer);
    const row=story[pos];
    audio.cancel('tale');
    const effects = story===intro ? ['creak','page','page','pop','seal']
      : story===ending ? ['tap','creak','page','pages'] : ['page','candle'];
    audio.schedule([{id:effects[pos],gain:.48}],'tale');
    const child=story!==intro;
    sceneStart=performance.now();
    frame={child,step:pos+(story===ending?2:0),night:row.night,pen:row.pen,dream:row.dream};
    q('.tale h2').replaceChildren(icon('book'),child?'Первый черновик':'Ночная правка');
    q('.tale p').textContent=row.text;
    next.replaceChildren(row.button || 'Дальше',icon('right'));
    touch.hidden=!row.spot;
    if(row.spot) {
      touch.dataset.target=row.spot;
      touch.setAttribute('aria-label',row.button);
    }
    if(!NightEdit.reduced()) picture.animate?.([{opacity:.42},{opacity:1}],{duration:280});
    next.focus({preventScroll:true});
    redraw();
  }
  function tell(sequence, done) {
    lessons.close();
    hall.hidden=true;
    tale.hidden=false;
    if(sequence!==intro) audio.sync({practice:true,page:0,run:0});
    story=sequence;
    pos=0;
    onDone=done;
    displayPage();
  }
  function endTale(skip=true) {
    if (tale.hidden || transitioning) return;
    clearTimeout(dotTimer);
    audio.cancel('tale');
    tale.hidden=true;
    cancelAnimationFrame(raf);
    onDone(skip);
  }
  q('.tale-skip').onclick=() => endTale();
  next.onclick=touch.onclick=() => {
    if (tale.hidden || transitioning) return;
    if (story===ending && pos===0 && !frame.dotted && !NightEdit.reduced()) {
      frame.dotted=true;
      audio.ui('select');
      paint(performance.now());
      dotTimer=setTimeout(()=>next.click(),520);
      return;
    }
    if(++pos===story.length) return endTale(false);
    displayPage();
  };
  function lesson(n) {
    cancelAnimationFrame(raf);
    hall.hidden=tale.hidden=true;
    lessons.start(n);
  }
  function teach() {
    visited();
    tell(prologue,() => lesson(0));
  }
  const curtain=q('.turning'), skip=q('.turning-skip'), loading=q('.turning-load');
  const veil=q('.turning-veil');
  function launch(enter=actions.start,fromPage=false) {
    if (transitioning) return;
    if (NightEdit.reduced()) return enter();
    transitioning=true;
    const art=NightEdit.portraits.prepare(profile.equipped.cat);
    let ready=art.ready, committed=false, revealTime;
    art.done.then(()=>{ready=true;});
    cancelAnimationFrame(raf);
    const start=performance.now();
    const ease=x=>{x=NightEdit.clamp(x,0,1);return x*x*(3-2*x);};
    foyer.inert=true;
    if (fromPage) {
      // Продолжаем последний кадр вступления. Котик уже проснулся.
      tale.hidden=false;
      frame={step:4,pen:true};
    }
    curtain.hidden=loading.hidden=false;
    veil.style.opacity=loading.style.opacity='0';
    skip.hidden=false;
    skip.focus({preventScroll:true});
    audio.schedule([{id:'pages',at:1220,gain:.62}],'turning');
    function commit() {
      if(committed) return;
      committed=true;
      enter();
      book.inert=true;
    }
    function finish() {
      if(!transitioning) return;
      cancelAnimationFrame(timer);
      audio.cancel('turning');
      commit();
      curtain.hidden=true;
      book.inert=foyer.inert=false;
      transitioning=false;
      q('.book .angle-slider').focus({preventScroll:true});
    }
    skip.onclick=finish;
    function tick(now) {
      const ms=now-start;
      if(NightEdit.reduced()) return finish();
      if(ms<2800) {
        if(!fromPage) frame.rising=ease((ms-490)/710);
        frame.turn=ease((ms-1200)/800);
        paint(now);
      }
      if(ms>=2800 && !committed) {
        NightEdit.desk.loading(q('.turning-load canvas'),(ms-2800)/1000);
        if(ms>=4800 && (ready || ms>=7800)) {
          revealTime=now;
          commit();
          skip.hidden=true;
        }
      }
      const reveal=committed ? ease((now-revealTime)/930) : 0;
      veil.style.opacity=String(ease((ms-2000)/800)*(1-reveal));
      loading.style.opacity=String(ease((ms-2800)/350)*(1-reveal));
      if(reveal>=1) return finish();
      timer=requestAnimationFrame(tick);
    }
    timer=requestAnimationFrame(tick);
  }
  q('.begin').onclick=() => {
    if(transitioning) return;
    if(state().phase!=='end') return actions.resume();
    if(prefs.intro) return launch();
    tell(intro,skipped => {
      prefs.intro=true;
      remember();
      if(skipped) actions.start();
      else launch(actions.start,true);
    });
  };
  q('.teach').onclick=teach;
  q('.skip-lesson').onclick=() => { visited(); open(); };
  q('.to-archive').onclick=() => q('.journal-open').click();
  q('.by-code').onclick=() => q('.seed-open').click();

  function panel(title, text) {
    q('#library-title').textContent=title;
    list.replaceChildren();
    if(text) list.append(el('p','',text));
    if(!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
  }
  function button(text, mark, run, solid=false) {
    const b=el('button',solid?'solid':'outline');
    b.append(icon(mark),text);
    b.onclick=() => { dialog.close(); run(); };
    list.append(b);
    return b;
  }
  function curriculum() {
    panel('Первый черновик','Выбери урок или начни с первой сцены. Твой забег, Хроники и рекорды останутся на месте.');
    button('Начать с первой сцены','book',teach,true);
    NightEdit.drafts.lessons.forEach((spec,n) => button((n+1)+' · '+spec.title,'right',()=>lesson(n)));
    button('В главное меню','home',open);
  }
  q('.study').onclick=curriculum;
  q('.library-close').onclick=() => dialog.close();
  q('.preferences').onclick=() => {
    panel('Настройки');
    button('Звук и музыка','gear',() => q('.sound-open').click());
    button('Управление','cross',() => q('.help-open').click());
    const row=el('label','motion-switch');
    const check=el('input');
    check.type='checkbox';
    check.checked=NightEdit.reduced();
    check.disabled=!!NightEdit.motionPreference?.matches;
    check.onchange=() => {
      prefs.still=check.checked;
      motion();
      remember();
      redraw();
    };
    row.append(check,'Меньше движения'+(check.disabled?' · в системе':''));
    const eco=el('label','motion-switch'), tick=el('input');
    tick.type='checkbox';
    tick.checked=NightEdit.eco;
    tick.onchange=()=>{prefs.eco=tick.checked;motion();remember();redraw();};
    eco.append(tick,'Экономия заряда · реже обновлять анимации');
    list.append(row,eco,el('small','','Чистый лист выбирается в меню до старта. Предметы и Ключ архивариуса остаются в Библиотеке. Усиления, другие реликвии и Хроники доступны.'));
    const paused=state().phase!=='end';
    const hard=paused?!!state().hard:profile.hard();
    const label='Сложность · '+(hard?'Проклятый переплёт':'Обычный');
    if (!paused && profile.unlocked()) {
      button(label,'moon',() => {
        profile.select(state(),!hard);
        q('.preferences').click();
      });
    } else list.append(el('small','',label+(paused?' · забег в этой вкладке':'. Хардкор откроется после первой победы.')));
  };
  q('.about').onclick=() => {
    panel('Ночная правка','В Библиотеке Академии кляксы стирают письма. Направляй луч, спасай слова и собирай историю в Хрониках.');
    list.append(el('small','','v'+NightEdit.version+' «'+NightEdit.title+'»'));
    button('Пересмотреть вступление','play',()=>tell(intro,open));
    button('Пометки на Хардкоре','stars',() => {
      panel('Кляксы с пометкой');
      for(const mark of Object.keys(NightEdit.enemies.marks)) list.append(NightEdit.view.markDetails({mark}));
    });
  };
  root.addEventListener('keydown',e => {
    if (e.key==='Escape' && transitioning) {
      e.preventDefault();
      skip.onclick();
      return;
    }
    if(e.key!=='Escape' || foyer.hidden || root.querySelector('dialog[open]') || transitioning) return;
    if(!q('.workshop').hidden) {
      if (q('.draft-slots [aria-pressed=true]')) return;
      curriculum();
    }
    else if(!tale.hidden) endTale();
    else if(!q('.welcome').hidden) q('.skip-lesson').click();
    else if(state().phase!=='end') actions.resume();
    e.preventDefault();
  });
  NightEdit.motionPreference?.addEventListener?.('change',() => {
    motion();
    redraw();
    if(dialog.open && list.querySelector('.motion-switch')) q('.preferences').click();
  });
  return { open, close, redraw, launch, busy:()=>transitioning };
};
