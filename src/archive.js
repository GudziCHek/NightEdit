'use strict';

NightEdit.createArchive = function createArchive(q) {
  const panel = q('.journal');
  const open = q('.journal-open');
  const enemies = q('.tab-foes');
  const items = q('.tab-items');
  const list = q('.entries');
  let storage;
  try { storage = window.localStorage; } catch { /* Изолированная вкладка. */ }
  const book = NightEdit.bestiary.createJournal(storage);
  const collection = NightEdit.createCollection(storage);
  let onItems = false;

  NightEdit.icons.stamp(open.querySelector('canvas'));

  function badge() {
    q('.badge').hidden = !book.unread.size;
    open.setAttribute('aria-label', book.unread.size ? 'Архив, новые записи в бестиарии' : 'Архив');
  }

  function portrait(id, hidden) {
    const icon = document.createElement('canvas');
    icon.width = icon.height = 26;
    icon.setAttribute('aria-hidden', 'true');
    const g = icon.getContext('2d');
    if (onItems) NightEdit.drawItem(icon, id);
    else NightEdit.createSprites(g)[id](13, 13);
    if (hidden) {
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = '#000';
      g.fillRect(0, 0, icon.width, icon.height);
    }
    return icon;
  }

  function render(showItems) {
    onItems = showItems;
    enemies.setAttribute('aria-pressed', String(!onItems));
    items.setAttribute('aria-pressed', String(onItems));
    const ids = onItems ? NightEdit.items.ids : NightEdit.bestiary.kinds;
    const source = onItems ? collection : book;
    const labels = onItems
      ? { unknown: 'Не найден', seen: 'Найден', studied: '✦ Использован' }
      : { unknown: 'Неизвестный вид', seen: 'Вид встречен', studied: '✦ Вид изучен' };
    const total = '/' + ids.length;
    q('.journal-progress').textContent = onItems
      ? 'Найдено ' + collection.found.size + total + ' · Использовано ' + collection.used.size + total
      : 'Встречено ' + book.seen.size + total + ' · Изучено ' + book.studied.size + total;
    const tip = q('.journal-tip');
    tip.hidden = (onItems ? collection.used : book.studied).size === ids.length;
    tip.textContent = onItems
      ? 'Возьми предмет, чтобы узнать его назначение. Примени его, чтобы открыть подробности.'
      : 'Чтобы изучить встреченные виды, очисти лист, сохранив хотя бы одно слово.';

    list.replaceChildren();
    for (const id of ids) {
      const row = document.createElement('li');
      const info = document.createElement('div');
      const title = document.createElement('strong');
      const status = document.createElement('span');
      const entry = source.entry(id);
      row.dataset.stage = entry.stage;
      title.textContent = entry.name;
      status.textContent = labels[entry.stage];
      if (!onItems && book.unread.has(id)) status.textContent = 'Новое · ' + status.textContent;
      title.append(status);
      info.append(title);
      if (entry.tier) {
        const rarity = document.createElement('small');
        rarity.dataset.tier = entry.tier;
        rarity.textContent = entry.rarity;
        info.append(rarity);
      }
      info.append(entry.description);
      if (entry.quote) {
        const quote = document.createElement('em');
        quote.textContent = '«' + entry.quote + '»';
        info.append(quote);
      }
      row.append(portrait(id, entry.stage === 'unknown'), info);
      list.append(row);
    }
    if (!onItems) book.markRead();
    badge();
    panel.scrollTop = 0;
  }

  open.addEventListener('click', () => {
    panel.showModal();
    render(book.unread.size ? false : onItems);
  });
  enemies.addEventListener('click', () => render(false));
  items.addEventListener('click', () => render(true));
  q('.journal-close').addEventListener('click', () => panel.close());

  function update(state, spent) {
    book.observe(state);
    collection.observe(state.inventory, spent);
    badge();
    if (panel.open) render(onItems);
  }

  return { update, open, studied: book.studied };
};
