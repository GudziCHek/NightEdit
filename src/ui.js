'use strict';

NightEdit.createUI = function createUI(root, actions, records, profile) {
  const { powers, mail } = NightEdit.content;
  const {el, icon, sprite, info} = NightEdit.view;
  const q = selector => root.querySelector(selector);
  const scene = q('.scene');
  const slider = q('.angle-slider');
  const fire = q('.fire');
  const cover = q('.cover');
  const again = q('.again');
  const options = q('.relics');
  const archive = NightEdit.createArchive(q, records, actions.onDiscovery, profile, actions);
  const { chronicles } = actions;
  const numberOf = state => NightEdit.content.sequence.indexOf(state.letter) + 1;
  q('.open-entry').addEventListener('click', () => archive.readLetter(numberOf(actions.state()) - 1));
  const mode = NightEdit.createModeMenu(q, actions, profile);
  const seeds = NightEdit.createSeedMenu(q, actions);
  const pack = NightEdit.createPack(q, actions);
  const slip = q('.slip');
  const revise=q('.revise');
  revise.onclick=actions.revise;
  q('.sealed').append(NightEdit.insignia.badge('lock',40),'Чистый лист');
  const lootBack = q('.loot-back');
  let pending = null;

  NightEdit.icons.stamp(q('.stamp'));
  NightEdit.icons.wax(q('.wax'));
  NightEdit.drawItem(q('.sand'), 'clock');
  const rescue = q('.rescue');
  rescue.addEventListener('click', () => {
    const state = actions.state();
    if (state.phase === 'chance') actions.rewind(state.inventory.indexOf('clock'));
  });
  q('.surrender').addEventListener('click', actions.acceptLoss);
  const details = q('.results');
  q('.details-open').addEventListener('click', () => {
    details.showModal();
    details.scrollTop = 0;
  });
  q('.results-close').addEventListener('click', () => details.close());
  q('.loot-skip').addEventListener('click', () => actions.take(null));
  lootBack.addEventListener('click', () => {
    pending = null;
    showLoot(actions.state());
    options.firstElementChild.focus({ preventScroll: true });
  });

  const refreshLoot = q('.renew-loot');
  const swap = q('.change-power');
  const exchange = q('.exchange');
  refreshLoot.addEventListener('click', actions.renew);
  q('.exchange-back').addEventListener('click', () => exchange.close());
  const study = q('.study-power');
  swap.addEventListener('click', () => exchangeDialog(false));
  study.addEventListener('click', () => exchangeDialog(true));

  function exchangeDialog(academy) {
    q('#exchange-title').textContent = academy ? 'Печать древней Академии' : 'Картотека';
    q('.exchange p').textContent = academy ? 'Открой одно из пропущенных усилений. Печать сработает один раз за забег.'
      : 'Замени одну карту на другую из той же группы. Обмен доступен один раз.';
    const list = q('.exchange-list');
    list.replaceChildren();
    actions.state().perks.forEach((current, page) => {
      const hidden = NightEdit.inventory.hiddenPower(page, actions.state().seed);
      if (academy && current === hidden) return;
      const title = document.createElement('h3');
      title.textContent = 'Заменить «' + powers[current][0] + '»';
      list.append(title);
      for (const id of NightEdit.inventory.group(page)) {
        if (id === current || (academy && id !== hidden)) continue;
        const button = document.createElement('button');
        const art = document.createElement('canvas');
        art.width = art.height = 24;
        art.setAttribute('aria-hidden', 'true');
        NightEdit.icons.reward(art, id);
        const label = document.createElement('strong');
        label.textContent = powers[id][0];
        const description = document.createElement('span');
        description.textContent = powers[id][1];
        button.type = 'button';
        button.append(art, label, description);
        button.addEventListener('click', () => {
          exchange.close();
          actions.exchange(page, id, academy);
        });
        list.append(button);
      }
    });
    exchange.showModal();
    exchange.scrollTop = 0;
  }

  function resultText(state, shot) {
    if (!shot) {
      const remembers = state.duel && state.phase === 'aim' && !state.round && chronicles.complete()
        && NightEdit.relics.has(state, 'scarf') && NightEdit.reduced();
      return remembers ? 'Переплётчик · «Ты всё ещё носишь его?..»' : '';
    }
    const events = [];
    if (shot.used === 'clock' && !shot.stopped && !shot.steps) return state.duel
      ? 'Ход и действие Переплётчика восстановлены. Повторный выстрел без предметов.'
      : 'Ход возвращён. Повторный выстрел без предметов.';
    if (shot.used === 'clock') events.push('Время остановлено');
    if (shot.triggered?.includes('clip')) events.push('Скрепка задержала второй шаг');
    if (shot.triggered?.includes('scarf')) events.push('Шарф вернул отскок');
    if (shot.autoCut && shot.cut) events.push('Перо перерезало нить');
    if (shot.scar) events.push('Стена испорчена до конца боя');
    if (shot.summoned) events.push('Призвано · ' + shot.summoned);
    if (shot.unlocked) events.push('Замок снят · теперь бей по книге');
    if (shot.cursed) events.push('Проклятие · 2 хода');
    if (shot.transformed) events.push('Появилась Стрела в броне');
    if (shot.cut && !shot.autoCut) events.push('Нить перерезана');
    if (shot.torn) events.push('Нить затянулась');
    if (shot.delayed) events.push('Действие босса отложено');
    if (shot.opened && NightEdit.reduced()) events.push('«Ты уже изменил слишком многое»');
    if (shot.used === 'scroll') events.push('Восстановлено слово');
    if (shot.freeze) events.push('Заморозка');
    const { blocks } = shot;
    if (blocks) events.push(blocks === 1 ? 'Броня выдержала удар' : 'Ударов по броне · ' + blocks);
    if (shot.chilled.some((frozen, i) => frozen && (!state.duel || i > 0))) events.push('Лёд сковал броню');
    if (shot.saved) events.push('Печать спасла слово · кляксы замрут на ход');
    if (shot.drops > shot.saved) events.push('Потеряно слов · ' + (shot.drops - shot.saved));
    return events.length ? 'Итог хода ' + state.round + ' · ' + events.join(' · ') : '';
  }


  function showAim(state, aim) {
    slider.value = state.angle;
    q('.degrees').textContent = String(state.angle).replace('.',',').replace('-','−') + '°';
    q('.scaleline').style.setProperty('--pos',(state.angle+62)*100/124+'%');
    const preview = NightEdit.words.preview(state, aim);
    showWords(state,preview);
    fire.disabled = !!aim.item && !aim.item.ready;
    const boss = !!state.duel;
    const targets = aim.hits.filter((hit,i)=>Number.isFinite(hit) && (!boss || i>0)).length;
    const total = state.foes.length - Number(boss);
    const damage = !boss ? '' : aim.bossHit ? state.foes[0].guard ? 'Снять замок' : '−1 ОЗ'
      : Number.isFinite(aim.blocked[0]) ? 'Блок' : 'Мимо';
    const thread = !state.duel?.thread ? '' : preview.win ? 'Победа' : Number.isFinite(aim.cutAt) ? 'Разрез'
      : aim.item?.id==='clock' ? 'Пауза' : preview.wax ? 'Печать' : 'Потеря слова';
    let hint = aim.item?.needsShard ? 'Нет цели для осколка' : aim.item?.ready===false ? 'Выбери цель'
      : aim.sever ? 'Перо перережет нить' : aim.item?.id==='clock' ? 'Время замрёт'
      : aim.rays[0].golden ? 'Шарф вернёт отскок' : preview.clipped>=0 ? 'Скрепка · стоп'
      : aim.stripped>=0 ? 'Расколет первый щит' : aim.shard ? 'Осколок +1'
      : aim.chilled[0]&&boss ? 'Задержка босса' : aim.rays.some(ray=>ray.stopped) ? 'Луч погаснет'
      : aim.pierced.length ? 'Пробито щитов · '+aim.pierced.length
      : NightEdit.game.isFrozen(state) ? 'Кляксы замрут' : '';
    // Планируем тот же выстрел на копии, без расхода предмета или записи истории.
    const {imprint,previous,ink,...field}=state;
    const test = typeof structuredClone === 'function' ? structuredClone(field) : JSON.parse(JSON.stringify(field));
    const shot = NightEdit.game.beginShot(test,aim);
    if (shot && state.foes.some(f => f.mark)) {
      aim.doubleSteps = [];
      const notes = [];
      state.foes.forEach((f,i) => {
        if (f.mark === 'lasting' && Number.isFinite(aim.wounds[i])) notes.push('Снимешь кольцо');
        if (f.mark === 'scribe' && Number.isFinite(aim.hits[i])) notes.push('+1 Капля');
        if (shot.steps[i] === 2 && (shot.boosted.has(i) || f.quick)) {
          aim.doubleSteps.push(i);
          notes.push(shot.boosted.has(i) ? 'Месть ×2' : 'Шаг ×2');
        }
      });
      if (notes.length && preview.clipped == null) hint = [...new Set(notes)].map(label => {
        const n = notes.filter(text => text === label).length;
        return n > 1 ? label+' ('+n+')' : label;
      }).join(' · ');
    }
    const lost = shot ? Math.min(preview.hp,shot.drops-shot.saved) : 0;
    const status = !shot ? hint : lost ? 'Потеря слов · '+lost : preview.wax ? 'Печать спасёт слово' : 'Слова в безопасности';
    const targetCount=targets+' из '+total;
    const key=[targetCount,damage,thread,hint,status].join('/');
    const area=q('#pred');
    if(area.dataset.key!==key){
      area.dataset.key=key;
      area.replaceChildren();
      function row(label,value,cls=''){
        const pair=el('div','prediction desk '+cls);
        pair.append(el('span','',label),el('b','',value));
        area.append(pair);
      }
      row('Кляксы в прицеле',targetCount);
      if(boss)row('Переплётчик',damage,aim.bossHit?'gold':'');
      if(thread)row('Нить',thread,preview.thread&&!preview.wax?'danger':'mint');
      if(hint&&hint!==status) area.append(el('small','desk forecast-tip',hint));
      const safety=el('div','safety desk '+(lost?'danger':'mint'),status);
      safety.prepend(icon(lost?'drop':'shield',17));
      area.append(safety);
      const mob = lost ? '−'+lost+' сл.' : thread==='Разрез' ? 'Срежешь нить' : thread||hint;
      if(mob)area.append(el('b','mobile '+(lost?'danger':'mint'),mob));
      area.append(el('span','mobile',targetCount+' клякс'));
      if(boss)area.append(el('b','mobile gold',damage==='−1 ОЗ'?'Босс −1':damage));
    }
    slider.setAttribute('aria-valuetext',[state.angle+'°','В прицеле '+targetCount,damage,thread,hint,status].filter(Boolean).join('. '));
  }

  function lock(index) {
    slider.disabled = fire.disabled = archive.open.disabled = true;
    q('.fieldgrid').inert = q('.vignette').hidden;
    for(const b of root.querySelectorAll('.book .nudger,.copy-live,.menu-open,.help-open')) b.disabled=true;
    const socket = q('.relic-socket');
    if (socket) socket.disabled = true;
    seeds.lock();
    mode.open.disabled = true;
    pack.lock(index);
  }

  function showShot(aim, state) {
    lock(aim.item?.slot);
    if (aim.item?.id === 'scroll') showWords(state);
  }

  function showWords(state, preview = {}) {
    const { hp=state.hp, thread=false, wax=false } = preview;
    const title=q('.manuscript');
    const words=NightEdit.words.slots(state,hp);
    const key=[JSON.stringify(words),wax,thread,hp,state.hp,profile.equipped.seal,!!state.duel?.thread].join('/');
    if(title.dataset.words===key)return;
    title.dataset.words=key;
    title.replaceChildren();
    words.forEach((word,i)=>{
      const focus=i===words.length-hp;
      const slot=el('span','piece');
      const note=focus&&wax?'Печать спасёт':focus&&thread?'Нить сотрёт':focus&&hp>state.hp?'Рукопись вернёт':'';
      if(word?.length>6)slot.classList.add('longpiece');
      if(word===null)slot.classList.add('missing');
      if(focus && state.duel?.thread)slot.classList.add('threaded');
      if(focus && (!thread || wax))slot.classList.add('protected');
      if(focus && hp>state.hp)slot.classList.add('restoring');
      slot.append(word===null?icon('drop',17):sprite('seal',profile.equipped.seal,18),el('b','',word||'···'));
      slot.title=(note?note+' · ':'')+(word===null?'Стёрто':word||'Слово '+(i+1)+' пока скрыто');
      slot.setAttribute('aria-label',slot.title);
      title.append(slot);
    });
    q('.word-count').textContent=hp+'/'+words.length;
  }

  const portrait=el('canvas','living-cat');
  portrait.width=64;
  portrait.height=50;
  portrait.setAttribute('aria-hidden','true');
  q('.catart').append(portrait);
  let extras=[],mood;
  function paintDetails(t) {
    if(!root.classList.contains('p') && !root.classList.contains('l'))
      NightEdit.desk.bust(portrait,profile.equipped.cat,mood,t);
    for(const canvas of extras)NightEdit.drawItem(canvas,canvas.dataset.item,t);
  }
  function refreshLook(s) {
    NightEdit.portraits.show(root,profile.equipped.cat);
    const gift=profile.gifts.find(g=>g.id===profile.equipped.cat);
    q('.identity h3').textContent=gift?.name || 'Кот-архивариус';
    const modeLabel=q('.difficulty');
    modeLabel.classList.toggle('danger',!!s.hard);
    modeLabel.replaceChildren(icon('moon',17),s.hard?'Проклятый переплёт':'Обычный');
    if(s.clean)modeLabel.append(' · Чистый лист');
    mood=q('.identity').dataset.mood=!s.hp?'lost':s.phase==='end'?'won':s.hp<2?'last':s.hp===2?'alert':'calm';
    NightEdit.desk.bust(portrait,profile.equipped.cat,mood);
    showWords(s);
  }

  function gear(state){
    const row=q('.known-powers');
    row.replaceChildren();
    if(!state.perks.length)row.append(el('span','empty-powers fine','После первого листа'));
    for(const id of state.perks){
      const button=el('button','gearbtn');
      const pic=sprite('power',id,38);
      const text=el('span');
      text.append(el('b','',powers[id][0]));
      button.append(pic,text);
      const wax = id === NightEdit.perk.SEAL;
      const status = wax ? state.seal ? 'Печать цела.' : 'Печать погасла до следующего листа.' : '';
      button.classList.toggle('seal-spent', wax && !state.seal);
      button.title = [...powers[id],status].filter(Boolean).join(' ');
      button.setAttribute('aria-label',button.title);
      button.onclick=()=>info(pic,...powers[id],status);
      row.append(button);
    }
  }

  function eventCard(a,now=false){
    const k=a.kind;
    const side=a.x===36?'слева':'справа';
    const labels={
      summon:['Призыв','Прибудет до '+(a.types?.length||0),a.types?.map(id=>NightEdit.bestiary.entries[id].name).join(' + ')],
      thread:['Красная нить','Игла '+side,'Попади в иглу на стене или используй Серебряное перо. Если промахнёшься, нить сотрёт слово.'],
      wall:[a.span==='full'?'Полный запрет':'Запретная правка',
        (a.span==='full'?'Вся стена':a.span==='upper'?'Верх':a.span==='lower'?'Низ':'Участок')+' '+side,
        'Красная полоса гасит луч на один ход. Пунктир показывает будущий запрет. Верхняя стена остаётся свободной.'],
      curse:['Проклятие','Метка на два хода','Сотри отмеченную кляксу до превращения в Стрелу в броне.'],
      scar:['Разрыв','Навсегда · '+side,'На месте золотой метки стена перестанет отражать луч до конца боя.'],
    };
    const [name,short,detail]=labels[k];
    const button=el('button','intent '+(now?'active ':'')+k);
    if (k === 'wall' && a.span) {
      button.dataset.span = a.span;
      button.dataset.side = a.x === 36 ? 'left' : 'right';
    }
    const picture=sprite('ability',k,now?42:36);
    const text=el('span');
    text.append(el('b','',name),el('small','',short));
    button.append(picture,text);
    button.title=name+' · '+short;
    button.setAttribute('aria-label',button.title);
    button.onclick=()=>info(picture,name,short+'. '+detail);
    return button;
  }

  function showBoss(s){
    const {duel}=s;
    const battle=!!duel && s.foes.length>0 && s.phase!=='end';
    q('.opponent').hidden=!battle;
    q('.leaf-heading').hidden=battle;
    q('.game').classList.toggle('clear',!battle);
    const intents=q('.intents');
    intents.replaceChildren();
    if(!battle){
      const room=NightEdit.pages.room(s);
      q('.where').textContent=(numberOf(s)<=chronicles.best.length?'Повтор №':'Письмо ')+numberOf(s)+' / 12';
      q('.leaf-heading h2').textContent=room.name;
      const count = q('.leafCount');
      count.textContent=s.foes.length+' на поле';
      const marked = s.foes.filter(f => f.mark);
      if (marked.length) {
        const key = el('button', 'mark-key');
        const signs = [...new Set(marked.map(f => f.mark))];
        key.setAttribute('aria-label','Пометки на поле. ' + marked.map(f => NightEdit.enemies.marks[f.mark][0]).join(', '));
        for (const sign of signs) key.append(NightEdit.view.markGlyph(sign));
        key.append(marked.length+' ?');
        key.onclick = () => {
          const descriptions=document.createDocumentFragment();
          for (const mark of signs) {
            const group = marked.filter(f => f.mark === mark);
            const row = NightEdit.view.markDetails({mark,quick:group.some(f => f.quick)});
            const names = group.map(f => NightEdit.bestiary.entries[f.guard?'guard':f.kind].name);
            const label = names[0]===names[1] ? names[0]+' ×2' : names.join(', ');
            row.querySelector('strong').append(' · '+label);
            descriptions.append(row);
          }
          info(icon('stars',42), 'Кляксы с пометкой', descriptions,
            'Двойные стрелки под целью предупреждают о двух шагах. Ластик стирает только обычные кляксы.');
        };
        count.append(key);
      }
      NightEdit.storyArt.room(q('.room'),['hall','binder'].includes(room.id)?'reading':room.id);
      const studio=room.id==='studio';
      const text=studio?s.workshop?'Чернила спасены':s.round>=2?'Чернила высохли':'Целитель · осталось ходов '+(2-s.round)
        :NightEdit.blank.gift(s,room)||'Очисти лист и открой первое слово.';
      const panel=el('div','tasks');
      const detail=el('button','intent room-task');
      const desc=el('span','',text);
      const pic=studio?sprite('foe','healer',40):icon('page',23);
      detail.append(pic,desc);
      detail.onclick=()=>info(pic,room.name,NightEdit.blank.gift(s,room)||text,studio?'После второго хода чернила высохнут. Забег продолжится без восстановления.':s.hard && room.hardNote || room.note);
      panel.append(detail);
      intents.append(el('div','sidehead desk','Условие комнаты'),panel);
      return;
    }
    const {hp,guard}=s.foes[0];
    const stage=NightEdit.binder.phase(hp,s.hard);
    const total=NightEdit.binder.health(s.hard);
    NightEdit.binderPortrait(q('.boss-face'),hp,guard,s.hard);
    q('.boss-phase').textContent='Фаза '+['I','II','III'][stage-1];
    q('.boss-hp').replaceChildren(String(hp),el('small','',' / '+total));
    q('.life').replaceChildren(...Array.from({length:total},(_,i)=>el('i',i<hp?'lit':'')));
    const lock=q('.lock-state');
    lock.replaceChildren(icon(guard?'lock':'open',15),guard?'Замок закрыт':'Замок снят');
    lock.title=guard?'Рикошет, взрыв или перо снимут замок. Урон возможен со следующего выстрела.':'Одно попадание за выстрел';
    const current=el('div','now');
    const urgent=el('div','urgent');
    if(duel.thread)urgent.append(eventCard({...duel.thread,kind:'thread'},true));
    if(duel.wall)urgent.append(eventCard({...duel.wall,kind:'wall'},true));
    if(!urgent.children.length)urgent.append(el('span','fine',guard?'Замок · нужен рикошет, взрыв или перо':s.foes.some(f=>f.curse)?'Сотри отмеченную кляксу':'Книга уязвима'));
    current.append(el('div','sidehead','Сейчас'),urgent);
    const future=el('div','future');
    const queue=el('div','queue');
    for(const action of NightEdit.binder.actions(duel))queue.append(eventCard(action));
    future.append(el('div','sidehead','Далее'),queue);
    intents.append(current,future);
  }

  function showTransition(state,kind){
    if(kind==='opened')showBoss(state);
    if(kind==='victory'){
      NightEdit.portraits.prepare(profile.equipped.cat);
      archive.update(state);
      q('.lock-state').textContent='Книга побеждена';
      q('.boss-hp').textContent='0 / '+NightEdit.binder.health(state.hard);
      for(const gem of q('.life').children)gem.className='';
      q('.intents').replaceChildren(el('strong','mint','Письмо спасено'));
      showWords({...state,phase:'flow'});
    }
    q('#pred').replaceChildren();
    delete q('#pred').dataset.key;
    q('.book').classList.add('cinema');
  }

  function showPage(state, shot) {
    q('.book').classList.remove('cinema');
    showBoss(state);
    refreshLook(state);
    gear(state);
    q('.pack').hidden=!!state.clean;
    q('.sealed').hidden=!state.clean;
    q('.book').classList.toggle('blank-run',!!state.clean);
    const playing = state.phase === 'aim';
    q('.fieldgrid').inert = !playing;
    for(const n of root.querySelectorAll('.level')){
      n.replaceChildren(...Array.from({ length:4 },(_,i)=>el('i',i<=state.page?'visited':'')),
        el('b','','Лист '+(state.page+1)+'/'+(state.page===2 && state.phase==='end' && state.hp?3:4)));
    }
    const frozen=playing && NightEdit.game.isFrozen(state);
    for(const n of root.querySelectorAll('.turn')){
      n.textContent=(frozen?'❄ ':'')+'Ход '+NightEdit.game.pageTurn(state);
      n.classList.toggle('frozen',frozen);
    }
    for(const b of root.querySelectorAll('.book .nudger,.copy-live,.menu-open,.help-open')) b.disabled=false;
    q('.wax').hidden = !state.seal;
    seeds.refresh(state);
    mode.refresh(state);
    archive.open.disabled = false;
    archive.update(state, shot?.used, shot?.triggered);
    pack.refresh(state);
    extras=[...root.querySelectorAll('.pack canvas[data-item]')];
    q('.inventory .sidehead').textContent=state.clean?'Правило':'Предметы';
    pack.message(resultText(state, shot));
    cover.hidden = playing;
    q('.stage').inert = !playing;
    slider.disabled = fire.disabled = !playing;
  }

  function showLoot(state) {
    const replacing = pending !== null;
    const full = !state.inventory.includes(null);
    options.replaceChildren();
    lootBack.hidden = !replacing;
    refreshLoot.hidden = replacing || state.page !== 1 || state.path !== '0' || state.refreshed;
    refreshLoot.disabled = !NightEdit.inventory.canRefresh(state);
    refreshLoot.textContent = refreshLoot.disabled ? 'Все варианты на столе' : 'Обновить выбор';
    swap.hidden = replacing || !NightEdit.inventory.canSwap(state);
    study.hidden = replacing || !NightEdit.inventory.canStudy(state) ||
      state.perks.every((id, i) => id === NightEdit.inventory.hiddenPower(i, state.seed));
    options.classList.toggle('four-gifts', !replacing && state.reward.choices.length === 4);
    options.classList.toggle('three', !replacing);
    q('.overline').textContent = state.page === 2
      ? (state.mended ? '✦ Мастерская вернула слово' : 'Лист 3 очищен') + ' · Впереди Переплётчик'
      : 'Лист ' + (state.page + 1) + ' · ' + powers[state.reward.power][0];
    q('.line').textContent = replacing ? 'Что заменить?' : 'Выбери предмет';
    q('.note').textContent = replacing
      ? '«' + NightEdit.items.catalog[pending].name + '» займёт выбранную ячейку. Прежний предмет исчезнет.'
      : full ? 'Обе ячейки заняты. После выбора укажи, что заменить.' : 'Предмет останется с тобой до применения или конца забега.';
    if (state.reward.choices.length === 4) q('.overline').textContent = '✦ Ключ архивариуса · четыре предмета на выбор';
    if (!replacing && (state.exchange || state.academy)) q('.note').textContent =
      'Перед боем · ' + state.perks.map(i => powers[i][0]).join(' + ');
    if (!replacing && state.page === 2 && state.path?.[1] === '1') {
      q('.overline').textContent = state.mended ? '✦ Мастерская вернула слово' : state.workshop
        ? 'Чернила спасены · все слова целы' : 'Чернила высохли · слово не восстановлено';
    }
    q('.loot-skip').textContent=state.clean?'К Переплётчику':'Пропустить';
    if(state.clean){
      q('.line').textContent='Чистый лист';
      q('.note').textContent=state.perks.map(i=>powers[i][0]).join(' + ')+
        (swap.hidden && study.hidden?'':' · Можно сменить усиление до боя.');
    }
    const ids = replacing ? state.inventory : state.reward.choices;
    ids.forEach((id, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'relic';
      pack.decorate(button, id);
      const detail = document.createElement('span');
      button.disabled = replacing && pending === id;
      if (button.disabled) detail.textContent = 'Уже в этой ячейке';
      else detail.textContent = replacing ? 'Заменить в ячейке ' + (i + 1) : NightEdit.items.catalog[id].action;
      button.append(detail);
      button.addEventListener('click', () => {
        if (replacing) actions.take(pending, i);
        else if (!full) actions.take(id);
        else {
          pending = id;
          showLoot(state);
          lootBack.focus({ preventScroll: true });
        }
      });
      options.appendChild(button);
    });
  }

  function showFork(state) {
    q('.overline').textContent = 'Библиотека Академии  ·  Лист ' + (state.page + 2);
    q('.line').textContent = 'Куда направимся?';
    q('.note').textContent = state.page ? 'Оба пути ведут к Переплётчику.' : 'За каждой дверью тебя ждёт новый лист.';
    NightEdit.pages.rooms[state.page + 1].forEach((room, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'relic doorway ' + room.id;
      const art = document.createElement('canvas');
      art.width = 124;
      art.height = 43;
      art.setAttribute('aria-hidden', 'true');
      NightEdit.storyArt.room(art, room.id);
      const name = document.createElement('strong');
      name.textContent = room.name;
      const note = document.createElement('span');
      note.textContent = state.hard && room.hardNote || room.note;
      const gift = document.createElement('small');
      gift.textContent = NightEdit.blank.gift(state,room);
      button.append(art, name, note, gift);
      button.addEventListener('click', () => actions.enterRoom(i));
      options.append(button);
    });
  }


  const accept = q('.accept-power');
  let selectedPower;
  accept.addEventListener('click',()=>{
    if(actions.state().phase==='pick' && selectedPower!==null)actions.choosePower(selectedPower);
  });

  function showPowers(state) {
    q('.overline').textContent = '✦ Лист ' + (state.page + 1) + ' очищен ✦';
    q('.line').textContent = 'Выбери усиление';
    q('.note').textContent = '';
    const carried=q('.carried');
    carried.hidden=!state.perks.length;
    if(state.perks.length){
      const id=state.perks[0];
      carried.replaceChildren(el('span','','Уже есть'),sprite('power',id,28),powers[id][0]);
    }
    selectedPower=null;
    accept.disabled=true;
    const kinds=['Отражение','Пробитие','Пробитие','Контроль','Отражение','Защита','Взрывы','Контроль'];
    const notes=['Отклони прицел от вертикали.','Задень щит прямым лучом.','Бей по замку без рикошета.','Спланируй третий ход.','Ищи сразу три траектории.','Прибереги печать для опасного хода.','Поджигай целые группы клякс.','Останови кляксу со щитом.'];
    revise.hidden=!(state.clean && state.page===1 && state.path==='0' && !state.revised);
    const offers=NightEdit.blank.offers(state);
    options.classList.toggle('quartet',offers.length===4);
    for(const id of offers){
      const button=el('button','relic tarot tone'+[2,1,1,0,2,0,0,2][id]);
      const orb=el('div','orb');
      orb.append(el('span','rune'),el('i'),sprite('power',id,107),el('span','dotring'));
      const text=el('div','cardtext');
      text.append(el('div','cap',kinds[id]),el('h2','',powers[id][0]),el('p','',powers[id][1]));
      const foot=el('div','cardnote');
      foot.append(el('div','rule','✦'),el('small','',notes[id]));
      const selected=el('div','selection');
      selected.append(icon('tick',18));
      button.append(orb,text,foot,selected);
      NightEdit.view.corners(button);
      button.setAttribute('aria-pressed','false');
      button.onclick=()=>{
        selectedPower=id;
        for(const b of options.children){
          b.classList.toggle('chosen',b===button);
          b.setAttribute('aria-pressed',String(b===button));
        }
        accept.disabled=false;
        actions.sound('select');
      };
      options.append(button);
    }
  }

  function plural(n) {
    if (n % 10 === 1 && n !== 11) return 'ход';
    if (n % 10 >= 2 && n % 10 <= 4 && (n < 12 || n > 14)) return 'хода';
    return 'ходов';
  }

  function showEnding({ letter, hp, turn, duel }) {
    const note = mail[letter];
    const line = note[0].slice(note[0].length - hp).join(' ');
    const result = hp === 0 ? 'Письмо стёрто' : hp < note[0].length ? 'Уцелел обрывок' : '✦ Идеальная победа';
    q('.overline').textContent = result + ' · ' + turn + ' ' + plural(turn);
    q('.line').textContent = hp
      ? '«' + (hp < note[0].length ? '… ' : '') + line[0].toUpperCase() + line.slice(1) + '»'
      : duel ? 'Переплётчик забрал последнее слово' : 'Чернила добрались до последнего слова';
    q('.note').textContent = hp
      ? note[hp]
      : duel ? 'Книга захлопнулась. В следующий раз следи за иглой на стене. Одним лучом можно перерезать нить и попасть в книгу.'
        : 'В следующий раз попробуй сначала выбить кляксы у красной черты.';
    again.textContent = !hp ? 'Попробовать снова' : chronicles.complete() ? 'Случайное письмо' : 'Следующее письмо';
  }

  function showStats(state) {
    const { stats, hp, page, turn, perks } = state;
    const total = NightEdit.binder.health(state.hard);
    const names = {
      shot: 'клякс за выстрел · ' + stats.best,
      speed: 'победа за ' + turn + ' ' + plural(turn),
      streak: 'побед подряд · ' + state.winStreak,
    };
    const medals = Array.isArray(state.awards) ? state.awards.map(id => names[id]).filter(Boolean) : [];
    q('.honors').hidden = !medals.length;
    const header = medals.length === 1 ? 'Новый рекорд' : 'Новые рекорды';
    q('.honors').textContent = medals.length ? '✦ ' + header + ' — ' + medals.join(' / ') : '';
    archive.relicView.prize(state);
    const gifts = profile.rewards(state);
    q('.heritage-toast').hidden = !gifts.length;
    q('.heritage-toast').textContent = gifts.length ? '✦ Новое в Наследии · ' + gifts.join(' · ') : '';
    const list = q('.run-stats');
    list.replaceChildren();
    for (const [label, value] of [
      ['Сложность', state.hard ? 'Проклятый переплёт' : 'Обычный'],
      ['Письмо', numberOf(state) + ' / 12'],
      ['Маршрут', Array.from(state.path || '', (choice, i) => NightEdit.pages.rooms[i + 1][choice].name).join(' → ') || 'Вестибюль'],
      ['Правила', 'v' + NightEdit.version],
      ...(state.clean?[['Режим','Чистый лист']]:[]),
      ...(state.ink?[['Чемпионов за залп',state.ink.record]]:[]),
      ['Реликвия', NightEdit.relics.list(state)],
      ...(state.traces && state.relics?.length ? [['Срабатываний', Object.values(state.traces.used).reduce((a, b) => a + b, 0)]] : []),
      ...(state.academy ? [['Печать Академии', powers[state.academy.before][0] + ' → ' + powers[state.academy.after][0]]] : []),
      ...(state.refreshed ? [['Читальный зал', 'Выбор обновлён']] : []),
      ...(state.exchange ? [['Картотека', powers[state.exchange.before][0] + ' → ' + powers[state.exchange.after ?? state.perks[state.exchange.index]][0]]] : []),
      ...(state.path?.[1] === '1' ? [['Мастерская', state.mended ? 'Возвращено слово' : state.workshop ? 'Цель выполнена' : 'Цель не выполнена']] : []),
      ['Пройдено листов', (page + (hp ? 1 : 0)) + (page === 2 && hp ? ' / 3' : ' / 4')],
      ['Сохранено слов', hp + ' / ' + NightEdit.relics.limits(state).words],
      ['Выстрелов', turn],
      ['Клякс уничтожено', stats.killed],
      ['Рекорд за выстрел', stats.best],
      ['Взрывов', stats.explosions],
      ['Предметов использовано', stats.used.length],
      ['Ударов по броне', stats.blocks],
      ...(state.duel ? [
        ['Урон Переплётчику', (total - (state.foes[0]?.hp ?? 0)) + ' / ' + total],
        ['Ходов в бою с боссом', state.round],
        ...(state.traces ? [['Ходов по фазам', state.traces.phases.slice(0, state.hard ? 3 : 2).join(' / ')]] : []),
        ['Нитей перерезано', state.duel.threads],
        ['Замков разбито', state.duel.locks],
        ['Прислужников уничтожено', state.duel.slain],
      ] : []),
    ]) {
      const term = document.createElement('dt');
      const number = document.createElement('dd');
      term.textContent = label;
      number.textContent = value;
      list.append(term, number);
    }
    const record = q('.record');
    record.replaceChildren();
    for (const [title, ids, draw, name] of [
      ['Усиления', perks, NightEdit.icons.reward, id => powers[id][0]],
      ['Предметы', stats.used, NightEdit.drawItem, id => NightEdit.items.catalog[id].name],
    ]) {
      const header = document.createElement('strong');
      header.textContent = title;
      record.append(header);
      if (!ids.length) record.append('—');
      for (const id of ids) {
        const tag = document.createElement('span');
        const icon = document.createElement('canvas');
        icon.width = icon.height = draw === NightEdit.drawItem ? 26 : 24;
        icon.setAttribute('aria-hidden', 'true');
        draw(icon, id);
        tag.append(icon, name(id));
        record.append(tag);
      }
    }
    if (state.legacy) record.append('Часть статистики доступна только с момента обновления.');
  }

  function showChance() {
    q('.overline').textContent = 'Песочные часы';
    q('.line').textContent = 'Последний шанс';
    q('.note').textContent = 'Последнее слово исчезает. Но песок ещё не закончился… Часы вернут ход. Потраченные вещи не вернутся. Повторный выстрел пройдёт без предметов.';
  }

  function showCover(state, focus) {
    cover.scrollTop = 0;
    const loot = state.phase === 'loot';
    const end = state.phase === 'end';
    pending = null;
    const pick = state.phase === 'pick';
    cover.dataset.phase = state.phase;
    accept.hidden = !pick;
    revise.hidden=true;
    options.classList.remove('quartet');
    actions.collection.result(state,end,profile.equipped.cat);
    q('.carried').hidden = !pick;
    q('.resultbuttons').hidden = !end;
    q('.resultart').hidden = !end || !state.hp;
    q('.resultstats').hidden = !end;
    options.classList.toggle('trio',pick);
    options.replaceChildren();
    const chance = state.phase === 'chance';
    const perfect = end && state.hp === NightEdit.relics.limits(state).words;
    slip.classList.toggle('perfect', perfect);
    slip.classList.toggle('rescue-card', chance);
    q('.last-chance').hidden = q('.sand').hidden = !chance;
    q('.honors').hidden = q('.heritage-toast').hidden = true;
    options.hidden = end || chance;
    options.classList.remove('three', 'four-gifts');
    q('.relic-prize').hidden = true;
    again.hidden = !end;
    q('.loot-actions').hidden = !loot;
    q('.summary').hidden = !end;
    const entry = q('.open-entry');
    const saved = chronicles.result(state);
    entry.hidden = !end || !saved;
    if (end) {
      showStats(state);
      const n = NightEdit.relics.limits(state).words;
      const stats = q('.resultstats');
      stats.replaceChildren();
      for (const [value,name] of [[state.hp+' / '+n,'Слов спасено'],[state.turn,'Ходов за забег'],[state.duel ? state.round : state.stats.killed,state.duel ? 'Ходов с боссом' : 'Клякс стёрто']]) {
        const node=el('div');
        node.append(el('b','',value),el('small','',name));
        stats.append(node);
      }
      if (saved) {
        const tag = saved.unlock ? 'Открыто · ' + saved.unlock : saved.first ? 'Спасено писем · ' + chronicles.best.length + '/12'
          : saved.improved ? 'Строка дополнена' : 'Запись сохранена';
        entry.textContent = tag + '  ›  Хроники';
      }
    }
    options.classList.toggle('fork', state.phase === 'fork');
    slip.classList.toggle('wide-slip', !end && !chance);
    if (chance) showChance();
    else if (state.phase === 'fork') showFork(state);
    else if (loot) showLoot(state);
    else if (end) showEnding(state);
    else showPowers(state);
    if (focus) (chance ? rescue : end ? again : options.firstElementChild || q('.loot-skip')).focus({ preventScroll: true });
    slip.scrollTop=0;
  }

  return { paintDetails, scene, slider, fire, again, pack, lock, refreshLook, showAim, showShot, showPage, showTransition, showCover };
};
