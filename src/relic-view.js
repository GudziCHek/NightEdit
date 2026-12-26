'use strict';

NightEdit.createRelicView = function createRelicView(q, actions, badge, refresh) {
  const { catalog, ids, ready, canEquip } = NightEdit.relics;
  const { relicBook: book } = actions;
  const panel = q('.archive-panel');
  const rack = q('.relic-case');
  const tabs = q('.inheritance');
  const looks = q('.looks-tab');
  const relics = q('.relic-tab');
  const found = q('.relic-prize');
  let active = true;
  const el = (tag, cls, label) => {
    const node = document.createElement(tag);
    node.className = cls;
    if (label) node.textContent = label;
    if (tag === 'button') node.type = 'button';
    return node;
  };
  const art = (id, locked = false) => {
    const canvas = el('canvas', 'keepsake');
    canvas.width = canvas.height = 32;
    canvas.setAttribute('aria-hidden', 'true');
    NightEdit.drawRelic(canvas, id, locked);
    return canvas;
  };
  const slot = el('button', 'relic-socket');
  slot.setAttribute('aria-haspopup', 'dialog');
  function open() {
    active = true;
    if (!panel.open) panel.showModal();
    refresh();
  }
  slot.addEventListener('click', open);
  found.addEventListener('click', open);
  looks.addEventListener('click', () => { active = false; refresh(); });
  relics.addEventListener('click', open);
  function section(show) {
    tabs.hidden = !show;
    rack.hidden = !show || !active;
    looks.setAttribute('aria-pressed', String(!active));
    relics.setAttribute('aria-pressed', String(active));
    return show && active;
  }


  function socket(s, triggered = []) {
    const id = s.relics?.[0];
    const host = q('.relic-home');
    const charge = ready(s,id);
    slot.className = 'relic-socket gearbtn';
    slot.disabled = s.phase === 'flow' || q('.journal-open').disabled;
    const label = el('span','');
    label.append(el('b','',id ? catalog[id].name : 'Без реликвии'));
    if(id) label.append(el('small','',charge ? 'Активна' : 'Сработала'));
    slot.replaceChildren(id ? art(id) : NightEdit.view.icon('gem',30),label);
    slot.classList.toggle('faded',!!id && !charge);
    slot.classList.toggle('vacant',!id);
    slot.title = id ? catalog[id].name + '. ' + catalog[id].detail + (charge ? '' : ' Уже сработала.')
      : 'Реликвии в Наследии';
    slot.setAttribute('aria-label',slot.title);
    host.replaceChildren(slot);
    if(triggered.includes(id) && !NightEdit.reduced())
      slot.animate?.([{filter:'brightness(2.4)'},{filter:'none'}],620);
  }

  let focus;
  function draw() {
    const s = actions.state();
    const available = canEquip(s);
    const worn = () => (s.phase === 'end' ? book.selected() : s.relics || []).filter(id=>id!=='key'||!actions.clean());
    const tip = q('.journal-tip');
    tip.hidden = true;
    q('.journal-progress').textContent = 'Реликвий ' + book.earned.size + ' / ' + ids.length;
    focus = [...book.unread][0] || focus || worn()[0] || [...book.earned][0] || ids[0];
    const grid=el('div','relicgrid');
    const wrap=el('div','gemwrap');
    const gems=el('div','gems');
    const detail=el('article','inspect');
    const helper=el('p','fine',available ? 'Можно надеть одну реликвию. Выбор сохраняется между забегами.' : 'Смена доступна после забега и до первого выстрела.');
    wrap.append(el('div','cap','Коллекция'),gems,helper);
    grid.append(wrap,detail);
    rack.replaceChildren(grid);
    function inspect(id){
      focus=id;
      const item=catalog[id], on=worn().includes(id), known=book.earned.has(id);
      for(const b of gems.children){
        const picked=b.dataset.relic===id;
        b.classList.toggle('viewing',picked);
        b.setAttribute('aria-pressed',String(picked));
        b.querySelector('i').hidden=!worn().includes(b.dataset.relic);
      }
      const pic=el('div','orbit');
      pic.append(art(id,!known));
      detail.replaceChildren(pic,el('h2','',known ? item.name : 'Под печатью'));
      NightEdit.view.corners(detail);
      if(!known) return detail.append(el('p','',item.goal));
      detail.append(el('em','','«'+item.lore+'»'),el('p','',item.detail));
      const button=el('button',on?'outline worn':'solid',on ? available?'Снять':'Надета' : s.phase==='end'?'Взять в следующий забег':'Экипировать');
      button.disabled=!available;
      if(id==='key' && actions.clean()){
        button.disabled=true;
        button.textContent='Недоступен на Чистом листе';
      }
      button.setAttribute('aria-pressed',String(on));
      button.onclick=()=>{
        if(!book.toggle(s,id))return;
        actions.sound('select');
        actions.save();
        socket(s);
        inspect(id);
        detail.querySelector('button').focus({preventScroll:true});
      };
      detail.append(button);
    }
    ids.forEach((id,i)=>{
      const known=book.earned.has(id);
      const b=el('button','gembox');
      b.dataset.relic=id;
      b.title=known?catalog[id].name:'Реликвия №'+(i+1);
      b.setAttribute('aria-label',b.title);
      b.append(art(id,!known),el('b','',known?catalog[id].name:'???'),el('i','','✓'));
      b.classList.toggle('unread',book.unread.has(id));
      b.onclick=()=>inspect(id);
      gems.append(b);
    });
    inspect(focus);
    book.markRead();
    badge();
  }

  function prize(s) {
    const unlocked = book.rewards(s);
    found.hidden = !unlocked.length;
    if (!unlocked.length) return;
    found.replaceChildren(...unlocked.map(id => art(id)));
    const copy = el('span', '');
    copy.append(el('small', '', unlocked.length === 1 ? 'Реликвия найдена' : 'Реликвии найдены'),
      el('strong', '', unlocked.map(id => catalog[id].name).join(' · ')));
    found.append(copy, el('span', 'chevron', '›'));
  }
  return { section, open, draw, socket, prize };
};
