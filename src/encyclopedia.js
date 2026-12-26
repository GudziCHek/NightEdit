'use strict';

// Общий порядок остаётся неизменным при переключении фаз и сложности.
NightEdit.phaseGuide = function phaseGuide(tips, hard, stage) {
  const available = ['summon','thread'];
  if (hard || stage > 1) available.push('wall');
  if (hard && stage === 3) available.push('curse','scar');
  const descriptions = {
    summon:hard ? 'Призывает ' + ['1–4','2–6','4–8'][stage-1] + ' клякс. На поле до ' + [4,6,8][stage-1] + ' прислужников.'
      : 'Призывает ' + (stage===1?'одного прислужника.':'двух прислужников, если есть место.') + ' На поле до четырёх.',
    thread:'Попади в иглу на стене или используй Серебряное перо.',
    wall:hard && stage === 3 ? 'Полный запрет гасит всю боковую стену на ход. Дважды подряд не срабатывает.'
      :hard && stage === 2 ? 'На один ход гаснет верхняя или нижняя половина боковой стены.'
      :'Участок стены гасит луч на один ход. Ищи другой отскок.',
    curse:'За два хода отмеченная клякса станет Стрелой в броне.',
    scar:'На месте золотой метки стена перестанет отражать луч до конца боя.',
  };
  return available.map(kind => {
    const [name, detail] = tips.find(entry => entry[2]===kind);
    const text = kind === 'summon' ? descriptions[kind] + ' Взрыв Бомбы рядом с книгой пробивает замок.'
      : kind === 'wall' && hard ? descriptions.wall + ' Поможет Лоскут красного шарфа.' : detail;
    return { name:kind==='wall' && hard && stage===3 ? 'Полный запрет' : name, kind, description:descriptions[kind], text };
  });
};

// Между сложностями переносится знакомство, но не победа и не тактика.
NightEdit.bossPage = function bossPage(profile, hard) {
  const source = hard ? profile.cursed : profile.ordinary;
  const other = hard ? profile.ordinary : profile.cursed;
  const entry = source.entry();
  if (entry.stage === 'unknown' && other.found.size) {
    const known = other.entry();
    entry.name = known.name;
    entry.description = known.description;
  }
  const stats = source.counts();
  const unlocked = entry.stage === 'studied';
  const status = unlocked ? '✓ Побеждён' : stats.meetings ? 'Встречен' : 'Не встречен';
  const progress = 'Встречено ' + source.found.size + '/' + source.ids.length +
    ' · Побеждено ' + source.won.size + '/' + source.ids.length;
  return { entry, stats, status, progress, phases: unlocked ? (hard ? 3 : 2) : 0 };
};

NightEdit.createEncyclopedia = function createEncyclopedia(q, profile, portrait, badge, collection) {
  const {el, icon, sprite, info, corners} = NightEdit.view;
  const list = q('.entries');
  let difficulty, phase = 1;
  function showBoss() {
    const hard = difficulty ?? profile.hard();
    const source = hard ? profile.cursed : profile.ordinary;
    const { entry, stats, status, progress, phases } = NightEdit.bossPage(profile, hard);
    q('.journal-progress').textContent = progress;
    q('.journal-tip').hidden = true;
    const grid = el('div','bindgrid');
    const left = el('div','bindercover');
    const art = el('div','bindpic');
    art.setAttribute('role','img');
    corners(art);
    const figure = el('div','bindfigure');
    art.append(figure);
    const label = el('div','bindcovertext');
    const record = el('div','bossrecord');
    const pairs = [[stats.meetings,'Встреч'],[stats.wins,'Побед']];
    if (phases) pairs.push([stats.perfect,'Идеальных'],[stats.best || '—','Лучший бой, ходов']);
    for (const [value,name] of pairs) {
      const pair = el('div');
      pair.append(el('strong','',value),el('small','',name));
      record.append(pair);
    }
    label.append(el('span','flag '+(stats.wins?'mint':'gold'), status));
    art.append(label);
    left.append(art,record);
    if (!phases) {
      left.append(el('div','bindlegend',hard ? 'Проклятие всё ещё хранит его тайну.' : 'Эта страница ещё запечатана.'));
    }
    const right = el('article','bindarticle');
    const modes = el('div','tabline boss-modes');
    ['Обычный','Хардкор'].forEach((name,i)=>{
      const tab=el('button','',name);
      tab.setAttribute('aria-pressed',String(!!i===hard));
      tab.disabled=!!i && !profile.unlocked();
      if (!!i !== hard && (i ? profile.cursed : profile.ordinary).unread.size) tab.classList.add('unread');
      if (tab.disabled) tab.title = 'Сначала одержи победу в обычном режиме.';
      tab.onclick=()=>{
        difficulty=!!i;
        phase=1;
        showBoss();
        q('.boss-modes').children[i].focus({preventScroll:true});
      };
      modes.append(tab);
    });
    right.append(modes,el('h2','',entry.name));
    if (entry.description !== '???') right.append(el('p','',entry.description));
    grid.append(left,right);

    function display() {
      list.replaceChildren(grid);
      source.markRead();
      badge();
    }
    if (!phases) {
      phase = 1;
      art.dataset.phase = 'sealed';
      const name = entry.name === '???' ? 'Неизвестный хранитель' : entry.name;
      art.setAttribute('aria-label',name + ' · силуэт · ' + status);
      const hint = el('div','bindseal');
      hint.append(icon('lock',24),el('span','',hard
        ? 'Победи Переплётчика в Хардкоре, чтобы открыть его портреты и приёмы.'
        : 'Победи хранителя четвёртого листа в обычном режиме, чтобы открыть портреты и приёмы.'));
      right.append(hint);
      return display();
    }
    const tabs=el('div','tabline phasetabs');
    const head=el('div','row between phaseinfo');
    const count=el('small');
    head.append(el('span','cap','Приёмы'),count);
    const abilities=el('div','skilllist');
    const roman=['I','II','III'];
    function switchPhase(stage) {
      phase=stage;
      art.dataset.phase=stage;
      figure.replaceChildren();
      NightEdit.portraits.book(figure,stage,hard);
      if (stage === 3) figure.append(el('i','bindthreads'));
      art.setAttribute('aria-label','Переплётчик · фаза '+roman[stage-1]+' · '+status);
      [...tabs.children].forEach((tab,i)=>tab.setAttribute('aria-pressed',String(stage===i+1)));
      count.textContent=(hard?['12–9','8–5','4–1']:['6–4','3–1'])[stage-1]+' ОЗ · '+
        (hard?['два действия','2–3 действия','три действия'][stage-1]:'одно действие');
      abilities.replaceChildren();
      for(const {name,kind,description,text} of NightEdit.phaseGuide(entry.tips,hard,stage)){
        const row=el('button','skill');
        const pic=sprite('ability',kind,51);
        const body=el('span');
        body.append(el('b','',name),el('small','',description));
        row.append(pic,body,icon('next',17));
        row.onclick=()=>info(pic,name,text);
        abilities.append(row);
      }
    }
    for(let i=0;i<phases;i++){
      const b=el('button','','Фаза '+roman[i]);
      b.onclick=()=>switchPhase(i+1);
      tabs.append(b);
    }
    const extra=el('div','boss-extras');
    for(const [name,text,kind] of entry.tips.filter(t=>['locks','cold'].includes(t[2]))){
      const b=el('button','bare',kind==='locks'?'Замки':name);
      const pic=sprite('ability',kind,25);
      b.prepend(pic);
      b.onclick=()=>info(pic,kind==='locks'?'Замки':name,
        hard&&kind==='locks'?text.replace('6 и 3','12, 8 и 4'):text);
      extra.append(b);
    }
    left.append(extra);
    right.append(tabs,head,abilities);
    switchPhase(Math.min(phase,phases));
    display();
  }
  return function show(name,tab){
    if (name === 'bosses') {
      // При открытии Архива покажем непрочитанную запись её сложности.
      const { ordinary, cursed } = profile;
      if (!!ordinary.unread.size !== !!cursed.unread.size) difficulty = !!cursed.unread.size;
      else difficulty = profile.hard();
      phase = 1;
      return showBoss();
    }
    const labels=['unknown','seen','studied'];
    for(const id of tab.ids){
      const entry=tab.source.entry(id);
      const known=entry.stage!=='unknown';
      const card=el('button','entry');
      card.dataset.stage=entry.stage;
      const pic=portrait(id,!known);
      pic.classList.add('sprite');
      const status=(tab.source.unread?.has(id)?'Новое · ':'')+tab.labels[labels.indexOf(entry.stage)];
      const detail=el('span');
      let summary=entry.hint || entry.description || '???';
      if(known&&name==='items')summary=NightEdit.items.catalog[id].action;
      if(known&&name==='powers')summary=NightEdit.content.powers[id][1];
      detail.append(el('b','',entry.name),el('small','',summary),el('span','discovery',status));
      card.append(pic,detail,icon('next',17));
      card.disabled=!known;
      card.onclick=()=>NightEdit.bestiary.kinds.includes(id) && tab.ids===NightEdit.bestiary.kinds
        ? collection.species(id,tab.source)
        : info(pic,entry.name,(entry.rarity?entry.rarity+' · ':'')+entry.description,entry.quote?'«'+entry.quote+'»':'');
      list.append(card);
    }
  };
};
