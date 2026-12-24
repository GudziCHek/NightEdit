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

  let frame = {}, story, pos, onDone, raf, timer, transitioning=false;
  let previousTime=-1000, sceneStart=0;
  const lessons = NightEdit.createLessons(root,session,() => tell(ending,open),curriculum);
  function paint(time) {
    const t=NightEdit.reduced()?0:time/1000;
    if (!hall.hidden) NightEdit.desk.paint(lamp,t,frame,profile.equipped.cat,chronicles.complete());
    if (!tale.hidden) {
      const elapsed=NightEdit.reduced()?3000:time-sceneStart;
      if(story===ending && pos===1) frame.pull=Number(elapsed>390)+Number(elapsed>920);
      if(story===ending && pos===3) frame.fade=Math.min(1,elapsed/440);
      NightEdit.desk.paint(picture,t,frame,profile.equipped.cat,false);
    }
  }
  function redraw() {
    cancelAnimationFrame(raf);
    if(foyer.hidden || (hall.hidden && tale.hidden)) return;
    paint(performance.now());
    if(NightEdit.reduced()) return;
    function tick(time) {
      if(time-previousTime>=75 && !root.querySelector('dialog[open]')) {
        paint(time);
        previousTime=time;
      }
      raf=requestAnimationFrame(tick);
    }
    raf=requestAnimationFrame(tick);
  }
  function close() {
    if(foyer.hidden) return;
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    lessons.close();
    dialog.close();
    transitioning=false;
    q('.front-copy').inert=false;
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
    const invite=!prefs.visited && !known && state().run<0;
    q('.welcome').hidden=!invite;
    q('.title-room nav').hidden=invite;
    q('.begin span').textContent=state().phase==='end'?'Начать правку':'Продолжить';
    q('.by-code').disabled=!['aim','end'].includes(state().phase);
    lamp.setAttribute('aria-label','За столом дремлет Котик. '+(chronicles.complete()?'На втором стуле красный шарфик.':'Рядом пустой стул.'));
    audio.sync({phase:'aim',page:0,run:state().run});
    redraw();
    q(invite?'.teach':'.begin').focus({preventScroll:true});
  }
  function visited() { prefs.visited=true; remember(); }

  function displayPage() {
    const row=story[pos];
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
    next.focus({preventScroll:true});
    redraw();
  }
  function tell(sequence, done) {
    lessons.close();
    hall.hidden=true;
    tale.hidden=false;
    story=sequence;
    pos=0;
    onDone=done;
    displayPage();
  }
  function endTale() {
    tale.hidden=true;
    cancelAnimationFrame(raf);
    onDone();
  }
  q('.tale-skip').onclick=endTale;
  next.onclick=touch.onclick=() => {
    if(++pos===story.length) return endTale();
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
  function wake() {
    if (NightEdit.reduced()) return actions.start();
    cancelAnimationFrame(raf);
    transitioning=true;
    const start=performance.now();
    const copy=q('.front-copy');
    copy.inert=true;
    copy.animate?.([{opacity:1},{opacity:0}],{duration:480});
    function tick() {
      const age=performance.now()-start;
      if(age>=470) {
        copy.inert=false;
        actions.start();
        return;
      }
      frame={rising:Math.min(1,age/240),turn:Math.max(0,(age-240)/230)};
      paint(performance.now());
      timer=setTimeout(tick,34);
    }
    tick();
  }
  q('.begin').onclick=() => {
    if(transitioning) return;
    if(state().phase!=='end') return actions.resume();
    if(prefs.intro) return wake();
    tell(intro,() => { prefs.intro=true; remember(); actions.start(); });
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
    list.append(row);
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
    if(e.key!=='Escape' || foyer.hidden || root.querySelector('dialog[open]') || transitioning) return;
    if(!q('.workshop').hidden) curriculum();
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
  return { open, close, redraw };
};
