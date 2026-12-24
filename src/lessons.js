'use strict';

// Уроки используют обычные луч, врагов, предметы и ход. Сид и почта им не нужны.
NightEdit.drafts = (() => {
  const blob = (x, y, kind = 'plain') => ({ x, y, kind, style:1 });
  const lessons = [
    { id:'aim', title:'Первый выстрел', foes:[blob(224,62)], hint:31,
      text:'Коснись кляксы или наведи на неё прямой луч ползунком. Затем нажми «Выстрел».' },
    { id:'bounce', title:'Отражение', foes:[blob(224,62)], angle:31, hint:60,
      text:'Целься в нижнюю половину правой стены. После отскока золотая часть луча должна задеть кляксу.' },
    { id:'bomb', title:'Цепная реакция', foes:[blob(96,90),blob(128,62,'bomb'),blob(160,90,'bomb'),blob(192,90)],angle:-27, hint:0,
      text:'Попади в Бомбу. Взрыв достанет соседей и подожжёт другую Бомбу. Поймай все четыре цели!' },
    { id:'guard', title:'За щитом', foes:[{ ...blob(224,90), guard:true }], angle:0, hint:16,
      text:'Щит держит прямой удар. Отрази луч от потолка так, чтобы золотой отрезок прошёл через щит.' },
    { id:'item', title:'Свеча забвения', foes:[blob(160,62),blob(128,146)], inventory:['candle',null], hint:0,
      text:'Клякса у черты сотрёт слово! Выбери Свечу и выстрели в верхнюю кляксу. На один ход все замрут.' },
    { id:'power', title:'Два пера', foes:[blob(96,62),blob(224,62)], angle:0, hint:31,
      text:'Выбери усиление. В забеге оно останется до конца правки. Посмотри, как изменится луч.' },
    { id:'final', title:'Три слова', foes:[blob(96,62),blob(128,62,'bomb'),blob(128,90),{...blob(224,62),guard:true},blob(192,90)],angle:-6,
      text:'Теперь попробуй сам. После выстрела кляксы движутся вниз. Очисти лист, сохранив хотя бы одно слово.' },
  ];
  function ready(s, aim) {
    if (s.practice==='final') return true;
    const ray=aim.rays[0];
    if (s.practice==='aim') return aim.direct[0]<ray.legs[0].d;
    if (s.practice==='item' && !s.round) return aim.item?.id==='candle' && aim.direct[0]<ray.legs[0].d;
    if (s.practice==='power' && !s.perks.length) return false;
    if (s.practice==='bounce') {
      return aim.n>0 && Math.abs(ray.legs[1]?.x-284)<.001 && aim.direct[0]>=ray.legs[0].d;
    }
    if (s.practice==='guard') return aim.n>0 && Math.abs(ray.legs[1]?.y-18)<.001;
    if (s.practice==='bomb') return aim.n===4;
    return aim.n>0;
  }
  return { lessons, ready };
})();

NightEdit.createLessons = function createLessons(root, session, finish, shelf) {
  const { lessons, ready } = NightEdit.drafts;
  const { el, sprite, icon } = NightEdit.view;
  const { game } = NightEdit;
  const room = root.querySelector('.workshop');
  const q = key => room.querySelector(key);
  // Копируем только разметку прицела. Привязка событий у двух полей независимая.
  const tools = root.querySelector('.book .controls').cloneNode(true);
  q('.practice-tools').append(tools);
  const slider = q('input');
  slider.id = 'draft-angle';
  q('output').setAttribute('for', slider.id);
  const fire = q('.fire'), scene = q('canvas.draft-scene');
  const paper = NightEdit.createScene(scene, { cat:'kitten' });
  const note = q('.instruction p'), choices = q('.lesson-choice'), next = q('.lesson-next');
  const reset = q('.lesson-reset'), hintButton = q('.lesson-hint');
  let state, aim, choice, index, animation, message;
  const live = () => !room.hidden && !root.querySelector('dialog[open]') && state?.phase==='aim';
  const input = NightEdit.bindInput({ slider, fire, scene, again:reset }, {
    canAim:live, aimAt, shoot, restart:() => start(index), save() {}, targeting:()=>false,
    slot:n => { if (!n && state.inventory[0]) candle(); },
    cancel:() => { if (choice) candle(); },
  });
  function focus() {
    (choices.querySelector('button') || slider).focus({preventScroll:true});
  }
  hintButton.onclick=() => {
    const angle=state.round ? Math.round(Math.atan2(state.foes[0].x-160,168-state.foes[0].y)*180/Math.PI)
      : lessons[index].hint;
    hintButton.textContent='Угол '+angle+'°';
    slider.focus({preventScroll:true});
  };
  function aimAt(angle) {
    aim=game.aimAt(state,angle,choice);
    slider.value=state.angle;
    q('.degrees').textContent=String(state.angle).replace('.',',')+'°';
    q('.scaleline').style.setProperty('--pos',(62+state.angle)*100/124+'%');
    const allowed=ready(state,aim);
    fire.disabled=!allowed;
    const hint = state.practice==='item' && choice ? 'Свеча выбрана. Попади в верхнюю кляксу.' : message;
    const feedback = allowed && state.practice!=='final' ? 'Цель в прицеле. Нажми «Выстрел».' : hint;
    if (note.textContent!==feedback) note.textContent=feedback;
    slider.setAttribute('aria-valuetext',state.angle+'°. В прицеле '+aim.n+' из '+state.foes.length);
    paper.drawAim(state,aim);
  }
  function candle() {
    if (!live()) return;
    choice=choice?null:{id:'candle',slot:0};
    choices.firstChild.setAttribute('aria-pressed',String(!!choice));
    aimAt(state.angle);
  }
  function option(picture, name, click) {
    const button=el('button','outline');
    button.append(picture,name);
    button.onclick=click;
    choices.append(button);
    return button;
  }
  function start(n) {
    cancelAnimationFrame(animation);
    input.reset();
    index=n;
    const spec=lessons[n];
    state=session.practice(spec);
    choice=null;
    message=spec.text;
    q('.lesson-count').textContent='Урок '+(n+1)+' из '+lessons.length;
    hintButton.hidden=spec.hint===undefined;
    hintButton.textContent='Подсказка';
    q('h3').replaceChildren(icon('moon'),spec.title);
    q('.lesson-icon').replaceChildren(icon(spec.id==='final'?'stars':'cross',38));
    NightEdit.desk.paint(q('.little-one'),0,{child:true,step:1});
    room.hidden=false;
    choices.replaceChildren();
    next.hidden=true;
    tools.inert=false;
    if (spec.id==='item') option(sprite('item','candle'),'Свеча',candle).setAttribute('aria-pressed','false');
    if (spec.id==='power') {
      for (const id of [NightEdit.perk.MIRROR, NightEdit.perk.WIDE]) {
        const [name, detail]=NightEdit.content.powers[id];
        const pick=option(sprite('power',id),name,() => {
          state.perks.push(id);
          state.powerFloors.push(1);
          choices.replaceChildren();
          message=id===NightEdit.perk.MIRROR ? detail : 'Луч стал шире. Зацепи им кляксу.';
          aimAt(state.angle);
          focus();
        });
        pick.title=detail;
      }
    }
    aimAt(state.angle);
    focus();
  }

  function result(shot) {
    game.finishShot(state,shot);
    if (shot.used) {
      choice=null;
      choices.replaceChildren();
      message='Свеча погасла. Клякса осталась на месте. Теперь сотри её прямым лучом.';
    }
    if (state.phase==='aim') {
      tools.inert=false;
      hintButton.hidden=lessons[index].hint===undefined;
      hintButton.textContent='Подсказка';
      if (state.practice==='final') message='Осталось слов · '+state.hp+'/3. Клякс на листе · '+state.foes.length+'.';
      aimAt(state.angle);
      focus();
      return;
    }
    paper.drawIdle(state);
    q('.lesson-icon').replaceChildren(icon(state.hp?'stars':'again',38));
    note.textContent=state.hp ? [
      'Есть! Клякса растаяла, а строчка уцелела.',
      'Луч умеет возвращаться. Стены и потолок помогут достать дальние цели.',
      'Один залп, две Бомбы и целый лист чист!',
      'После отскока луч проходит сквозь броню.',
      'Слова остались на месте. В настоящем забеге можно носить два предмета.',
      'Усиления работают сами. В забеге можно собрать пару.',
      'Лист чист. Осталось поставить точку.',
    ][index] : 'Кляксы добрались до всех слов. На черновике можно попробовать снова.';
    next.hidden=false;
    next.textContent=!state.hp?'Повторить':state.practice==='final'?'К карточке':'Дальше';
    next.focus({preventScroll:true});
  }
  function shoot() {
    if(!live() || input.dragging() || !ready(state,aim)) return;
    const shot=game.beginShot(state,aim);
    if(!shot) return;
    tools.inert=true;
    hintButton.hidden=true;
    if(NightEdit.reduced()) return result(shot);
    const startTime=performance.now();
    const length=Math.max(aim.length,shot.lastEffect);
    function tick(now) {
      const dt=now-startTime;
      if(dt>820) return result(shot);
      paper.drawShot(state,aim,shot,dt/570*length,NightEdit.clamp((dt-570)/250,0,1),now/1000);
      animation=requestAnimationFrame(tick);
    }
    animation=requestAnimationFrame(tick);
  }
  function close() {
    cancelAnimationFrame(animation);
    input.reset();
    room.hidden=true;
  }
  next.onclick=() => {
    if(!state.hp) start(index);
    else if(state.practice==='final') { close(); finish(); }
    else start(index+1);
  };
  q('.lesson-list').onclick=shelf;
  return { start,close };
};
