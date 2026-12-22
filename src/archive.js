'use strict';

NightEdit.createArchive = function createArchive(q, records, onDiscovery) {
  const panel = q('.journal');
  const open = q('.journal-open');
  const list = q('.entries');
  let storage;
  try { storage = window.localStorage; } catch { /* Изолированная вкладка. */ }
  const book = NightEdit.bestiary.createJournal(storage);
  const collection = NightEdit.createCollection(storage);
  const powers = NightEdit.createPowerCollection(storage);
  const bosses = NightEdit.createBossCollection(storage);
  const tabs = {
    bosses: {
      button: q('.tab-bosses'), ids: bosses.ids, source: bosses,
      labels: ['Неизвестен', 'Встречен', '✦ Побеждён'],
      counts: ['Встречено', bosses.found, 'Побеждено', bosses.won],
      tip: 'На четвёртом листе тебя ждёт хранитель. Победи его, чтобы открыть подробности боя.',
    },
    stats: { button: q('.tab-stats') },
    foes: {
      button: q('.tab-foes'), ids: NightEdit.bestiary.kinds, source: book,
      labels: ['Неизвестный вид', 'Вид встречен', '✦ Вид изучен'],
      counts: ['Встречено', book.seen, 'Изучено', book.studied],
      tip: 'Чтобы изучить встреченные виды, очисти лист, сохранив хотя бы одно слово.',
    },
    items: {
      button: q('.tab-items'), ids: NightEdit.items.ids, source: collection,
      labels: ['Не найден', 'Найден', '✦ Использован'],
      counts: ['Найдено', collection.found, 'Использовано', collection.used],
      tip: 'Возьми предмет, чтобы узнать его назначение. Примени его, чтобы открыть подробности.',
    },
    powers: {
      button: q('.tab-powers'), ids: powers.ids, source: powers,
      labels: ['Неизвестно', 'Обнаружено', '✦ Освоено'],
      counts: ['Обнаружено', powers.found, 'Освоено', powers.mastered],
      tip: 'Выбери усиление, чтобы открыть его. Спаси хотя бы одно слово в финале, чтобы освоить выбранные усиления.',
    },
  };
  let active = 'foes';

  NightEdit.icons.stamp(open.querySelector('canvas'));

  function badge() {
    const fresh = book.unread.size || bosses.unread.size;
    q('.badge').hidden = !fresh;
    open.setAttribute('aria-label', fresh ? 'Архив, новые записи' : 'Архив');
    tabs.bosses.button.classList.toggle('unread', !!bosses.unread.size);
    tabs.foes.button.classList.toggle('unread', !!book.unread.size);
  }

  function portrait(id, hidden) {
    const icon = document.createElement('canvas');
    icon.width = icon.height = active === 'powers' ? 24 : 26;
    icon.setAttribute('aria-hidden', 'true');
    const g = icon.getContext('2d');
    if (active === 'bosses') {
      icon.width = 72;
      icon.height = 52;
      NightEdit.binderPortrait(icon, bosses.won.size ? 3 : 6, !bosses.won.size);
    } else if (active === 'items') NightEdit.drawItem(icon, id);
    else if (active === 'powers') NightEdit.icons.reward(icon, id);
    else NightEdit.createSprites(g)[id](13, 13);
    if (hidden) {
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = '#000';
      g.fillRect(0, 0, icon.width, icon.height);
    }
    return icon;
  }

  function showRecords() {
    const data = records.read();
    q('.journal-progress').textContent = 'С версии 0.3.2 · Завершено забегов ' + data.total;
    q('.journal-tip').hidden = false;
    q('.journal-tip').textContent = 'Здесь учтены все завершённые забеги, включая повторы по сиду. Прогресс хранится на этом устройстве.';
    const list = q('.totals');
    list.replaceChildren();
    for (const [label, value] of records.rows(data)) {
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      dd.textContent = value;
      list.append(dt, dd);
    }
    const choices = q('.choices');
    choices.replaceChildren();
    for (const id of powers.ids) {
      const row = document.createElement('tr');
      for (const value of [powers.entry(id).name, data.offered[id], data.picked[id]]) {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.append(cell);
      }
      choices.append(row);
    }
  }

  function render(name) {
    active = name;
    for (const [id, tab] of Object.entries(tabs)) {
      tab.button.setAttribute('aria-pressed', String(id === name));
    }
    const stats = name === 'stats';
    list.hidden = stats;
    list.classList.toggle('boss-entry', name === 'bosses');
    q('.lifetime').hidden = !stats;
    panel.scrollTop = 0;
    if (stats) return showRecords();
    const { ids, source, counts, labels: [unknown, seen, studied], tip } = tabs[name];
    const labels = { unknown, seen, studied };
    const [first, found, second, completed] = counts;
    const total = '/' + ids.length;
    q('.journal-progress').textContent = first + ' ' + found.size + total + ' · ' + second + ' ' + completed.size + total;
    q('.journal-tip').hidden = completed.size === ids.length;
    q('.journal-tip').textContent = tip;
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
      if (source.unread?.has(id)) status.textContent = 'Новое · ' + status.textContent;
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
      if (entry.stats) {
        const tally = document.createElement('dl');
        tally.className = 'stats boss-stats';
        for (const [label, value] of entry.stats) {
          const term = document.createElement('dt');
          const number = document.createElement('dd');
          term.textContent = label;
          number.textContent = value;
          tally.append(term, number);
        }
        info.append(tally);
      }
      row.append(portrait(id, entry.stage === 'unknown'), info);
      list.append(row);
      for (const [name, detail, kind] of entry.tips || []) {
        const ability = document.createElement('li');
        ability.className = 'ability';
        const icon = document.createElement('canvas');
        icon.width = icon.height = 28;
        icon.setAttribute('aria-hidden', 'true');
        NightEdit.drawAbility(icon, kind);
        const description = document.createElement('div');
        const heading = document.createElement('strong');
        heading.textContent = name;
        description.append(heading, detail);
        ability.append(icon, description);
        list.append(ability);
      }
    }
    source.markRead?.();
    badge();
    panel.scrollTop = 0;
  }

  open.addEventListener('click', () => {
    panel.showModal();
    render(bosses.unread.size ? 'bosses' : book.unread.size ? 'foes' : active);
  });
  for (const [name, tab] of Object.entries(tabs)) {
    tab.button.addEventListener('click', () => render(name));
  }
  q('.journal-close').addEventListener('click', () => panel.close());

  function update(state, spent) {
    const known = bosses.found.size + bosses.won.size;
    const { fresh, learned } = book.observe(state);
    bosses.observe(state);
    if (fresh.length || learned.length || known < bosses.found.size + bosses.won.size) onDiscovery?.();
    collection.observe(state.inventory, spent);
    powers.observe(state);
    badge();
    if (panel.open) render(active);
  }

  return { update, open, studied: book.studied };
};
