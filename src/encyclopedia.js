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
    wall:'Участок стены гасит луч на один ход. Ищи другой отскок.',
    curse:'За два хода отмеченная клякса станет Стрелой в броне.',
    scar:'На месте золотой метки стена перестанет отражать луч до конца боя.',
  };
  return available.map(kind => {
    const [name, detail] = tips.find(entry => entry[2]===kind);
    const text = kind === 'summon' ? descriptions[kind] + ' Взрыв Бомбы рядом с книгой пробивает замок.'
      : kind === 'wall' && hard ? descriptions.wall + ' Поможет Лоскут красного шарфа.' : detail;
    return { name, kind, description:descriptions[kind], text };
  });
};

NightEdit.createEncyclopedia = function createEncyclopedia(q, profile, portrait) {
  const {el, icon, sprite, info, corners} = NightEdit.view;
  const list = q('.entries');
  let difficulty, phase = 1;
  function showBoss() {
    const ordinary = profile.ordinary, cursed = profile.cursed;
    const entry = (ordinary.won.size ? ordinary : cursed.won.size ? cursed : ordinary.found.size ? ordinary : cursed).entry();
    const hard = difficulty ?? profile.hard();
    const unlocked = entry.stage==='studied';
    const stats = (hard ? cursed : ordinary).counts();
    if (!unlocked) phase = 1;
    const grid = el('div','bindgrid');
    const left = el('div','bindercover');
    const art = el('div','bindpic');
    art.setAttribute('role','img');
    corners(art);
    const label = el('div','bindcovertext');
    const record = el('div','bossrecord');
    for (const [value,name] of [[stats.wins,'Побед'],[stats.perfect,'Идеальных'],[stats.best || '—','Лучший бой, ходов']]) {
      const pair = el('div');
      pair.append(el('strong','',value),el('small','',name));
      record.append(pair);
    }
    label.append(el('span','flag '+(stats.wins?'mint':'gold'), stats.wins?'✓ Побеждён':stats.meetings?'Встречен':'Не встречен'));
    art.append(label);
    left.append(art,record);
    const right = el('article','bindarticle');
    const modes = el('div','tabline boss-modes');
    ['Обычный','Хардкор'].forEach((name,i)=>{
      const tab=el('button','',name);
      tab.setAttribute('aria-pressed',String(!!i===hard));
      tab.disabled=!!i && !profile.unlocked();
      tab.onclick=()=>{
        difficulty=!!i;
        phase=Math.min(phase,i?3:2);
        showBoss();
        q('.boss-modes').children[i].focus({preventScroll:true});
      };
      modes.append(tab);
    });
    right.append(modes,el('h2','',entry.name),el('p','',entry.description));
    grid.append(left,right);
    list.replaceChildren(grid);
    if(!unlocked) {
      art.dataset.phase = entry.stage==='unknown' ? 'unknown' : '1';
      art.setAttribute('aria-label',entry.name);
      return;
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
      art.setAttribute('aria-label','Переплётчик · фаза '+roman[stage-1]);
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
    for(let i=0;i<(hard?3:2);i++){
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
    switchPhase(Math.min(phase,hard?3:2));
  }
  return function show(name,tab){
    if(name==='bosses')return showBoss();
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
      card.onclick=()=>info(pic,entry.name,(entry.rarity?entry.rarity+' · ':'')+entry.description,entry.quote?'«'+entry.quote+'»':'');
      list.append(card);
    }
  };
};
