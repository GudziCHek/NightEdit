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
  let active = false;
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
    const boss = !q('.opponent').hidden;
    const empty = !id && (!book.earned.size || !canEquip(s));
    const host = q(boss ? '.boss-title' : '.known-powers');
    if (!boss && !s.perks.length && !empty) host.replaceChildren();
    slot.hidden = empty || s.phase === 'end';
    if (slot.hidden) {
      slot.remove();
      if (!boss && !s.perks.length) host.textContent = '✦';
      return;
    }
    const charge = ready(s, id);
    slot.disabled = s.phase === 'flow' || q('.journal-open').disabled;
    slot.replaceChildren(art(id));
    slot.classList.toggle('faded', !!id && !charge);
    slot.classList.toggle('vacant', !id);
    const text = id ? catalog[id].name + '. ' + catalog[id].detail + (charge ? '' : ' Уже сработала.')
      : 'Выбрать реликвию в Наследии';
    slot.title = text;
    slot.setAttribute('aria-label', text);
    host.append(slot);
    if (triggered.includes(id) && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      slot.animate?.([{ filter: 'brightness(2.4)', boxShadow: '0 0 16px #fbc763' }, { filter: 'none' }], 620);
    }
  }

  function draw() {
    const s = actions.state();
    const available = canEquip(s);
    const worn = () => s.phase === 'end' ? book.selected() : s.relics || [];
    const entries = [];
    q('.journal-progress').textContent = 'Забытые реликвии · ' + book.earned.size + ' / ' + ids.length;
    const tip = q('.journal-tip');
    tip.hidden = false;
    rack.replaceChildren();
    function sync() {
      const current = worn();
      const names = current.map(id => catalog[id].name).join(' · ');
      tip.textContent = (s.phase === 'end' ? 'Следующее письмо' : 'Сейчас') + ' · ' + (names || 'Без реликвии') + '. ' +
        (available ? 'Можно выбрать одну реликвию или оставить ячейку пустой.' : 'Смена доступна после забега и до первого выстрела.');
      for (const { id, button, row } of entries) {
        const on = current.includes(id);
        row.classList.toggle('worn', on);
        button.textContent = on ? available ? 'Снять' : 'Надета' : 'Экипировать';
        button.hidden = !available && !on;
        button.disabled = !available;
        button.setAttribute('aria-pressed', String(on));
        button.setAttribute('aria-label', button.textContent + ' · ' + catalog[id].name);
      }
    }
    const ordered = ids.slice().sort((a, b) => Number(worn().includes(b)) - Number(worn().includes(a)));
    for (const id of ordered) {
      const item = catalog[id];
      const known = book.earned.has(id);
      const row = el('article', 'case-piece' + (known ? '' : ' sealed-piece'));
      row.dataset.relic = id;
      const frame = el('div', 'case-frame');
      frame.append(art(id, !known));
      const info = el('div', 'case-info');
      info.append(el('small', 'case-status', !known ? 'Под печатью' : book.unread.has(id) ? '✦ Новая находка' : 'В коллекции'));
      info.append(el('h3', '', known ? item.name : '???'));
      info.append(el('p', '', known ? item.detail : item.goal));
      row.append(frame, info);
      if (known) {
        info.append(el('em', '', '«' + item.lore + '»'), el('small', 'case-goal', item.goal));
        const button = el('button', 'minor');
        button.addEventListener('click', () => {
          if (!book.toggle(s, id)) return;
          actions.sound('select');
          actions.save();
          socket(s);
          sync();
        });
        row.append(button);
        entries.push({ id, button, row });
      }
      rack.append(row);
    }
    sync();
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
