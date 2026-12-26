'use strict';

NightEdit.createArchive = function createArchive(q, records, onDiscovery, profile, actions) {
  const panel = q('.journal');
  const open = q('.journal-open');
  const list = q('.entries');
  let storage;
  try { storage = window.localStorage; } catch { /* Изолированная вкладка. */ }
  const book = NightEdit.bestiary.createJournal(storage);
  const collection = NightEdit.createCollection(storage);
  const powers = NightEdit.createPowerCollection(storage);
  const bosses = profile.ordinary;
  const hardBoss = profile.cursed;
  let hardStats = profile.hard();
  const reader = NightEdit.createReader(q, actions, badge);
  const tabs = {
    chronicles: { button: q('.tab-chronicles') },
    bosses: { button: q('.tab-bosses') },
    heritage: { button: q('.tab-heritage') },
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
  let active = 'chronicles';
  let category = 'foes';
  const encyclopedia = NightEdit.createEncyclopedia(q, profile, portrait, badge, actions.collection);
  const statistics = NightEdit.createStatistics(q, records, profile, powers);
  const relicView = NightEdit.createRelicView(q, actions, badge, () => render('heritage'));
  const relics = actions.relicBook;

  NightEdit.icons.stamp(open.querySelector('canvas'));

  function badge() {
    tabs.heritage.button.classList.toggle('unread', !!(profile.unread.size || relics.unread.size));
    q('.looks-tab').classList.toggle('unread', !!profile.unread.size);
    q('.relic-tab').classList.toggle('unread', !!relics.unread.size);
    tabs.chronicles.button.classList.toggle('unread', !!actions.chronicles.unread.size);
    const fresh = actions.chronicles.unread.size || relics.unread.size || profile.unread.size || book.unread.size || bosses.unread.size || hardBoss.unread.size;
    q('.badge').hidden = !fresh;
    open.setAttribute('aria-label', fresh ? 'Архив, новые записи' : 'Архив');
    tabs.bosses.button.classList.toggle('unread', !!(bosses.unread.size || hardBoss.unread.size));
    q('.tab-pedia').classList.toggle('unread', !!(bosses.unread.size || hardBoss.unread.size || book.unread.size));
    tabs.foes.button.classList.toggle('unread', !!book.unread.size);
  }

  function portrait(id, hidden) {
    const icon = document.createElement('canvas');
    icon.width = icon.height = active === 'powers' ? 24 : 26;
    icon.setAttribute('aria-hidden', 'true');
    const g = icon.getContext('2d');
    if (active === 'heritage') NightEdit.icons.gift(icon, id);
    else if (active === 'items') NightEdit.drawItem(icon, id);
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
    statistics(hardStats);
    const data = records.read(hardStats);
    q('.stats-normal').setAttribute('aria-pressed', String(!hardStats));
    q('.stats-hard').setAttribute('aria-pressed', String(hardStats));
    q('.journal-progress').textContent = (hardStats ? 'Хардкор' : 'Обычный') + ' · Завершено забегов ' + data.total;
    q('.journal-tip').hidden = true;
    const view = q('.tables');
    view.replaceChildren();
    const boss = (hardStats ? hardBoss : bosses).counts();
    for (const [name, columns, rows] of records.tables(hardStats, boss, i => powers.entry(i).name)) {
      if (!columns) {
        const heading = document.createElement('h3');
        heading.textContent = name;
        const dl = document.createElement('dl');
        dl.className = 'stats totals';
        for (const [label, value] of rows) {
          const term = document.createElement('dt');
          term.textContent = label;
          const val = document.createElement('dd');
          val.textContent = value;
          dl.append(term, val);
        }
        view.append(heading, dl);
        continue;
      }
      const table = document.createElement('table');
      table.createCaption().textContent = name;
      const head = table.createTHead().insertRow();
      for (const title of columns) {
        const cell = document.createElement('th');
        cell.scope = 'col';
        cell.textContent = title;
        head.append(cell);
      }
      const body = table.createTBody();
      for (const values of rows) {
        const row = body.insertRow();
        values.forEach((value, i) => {
          const cell = row.insertCell();
          cell.dataset.label = columns[i];
          cell.textContent = value;
        });
      }
      if (columns.length > 3) table.className = 'supplies';
      view.append(table);
    }
  }

  function showHeritage() {
    q('.journal-progress').textContent = 'Открыто ' + profile.earned.size + '/' + profile.gifts.length
      + ' · Побед над боссом ' + profile.wins();
    q('.journal-tip').hidden = false;
    q('.journal-tip').textContent = 'Можно сменить кота, след луча и печати слов. Облик не влияет на урон и траекторию.';
    list.replaceChildren();
    const controls = [];
    function refresh() {
      const box = q('.fitting');
      const names = controls.filter(({ gift }) => profile.equipped[gift.slot] === gift.id).map(({ gift }) => gift.name);
      box.querySelector('span').textContent = (names.join(' · ') || 'Обычный облик') + '  ·  Печати показывают три слова вверху экрана.';
      NightEdit.storyArt.fitting(box.querySelector('canvas'), profile.equipped);
      for (const { button, gift } of controls) {
        const on = profile.equipped[gift.slot] === gift.id;
        button.setAttribute('aria-pressed', String(on));
        button.textContent = on ? 'Снять' : 'Выбрать';
        button.setAttribute('aria-label', button.textContent + ' · ' + gift.name);
      }
    }
    for (const gift of profile.gifts) {
      const row = document.createElement('div');
      const info = document.createElement('div');
      const title = document.createElement('strong');
      const status = document.createElement('span');
      const known = profile.earned.has(gift.id);
      row.dataset.stage = known ? 'studied' : 'unknown';
      title.textContent = gift.name;
      status.textContent = known ? profile.unread.has(gift.id) ? '✦ Новое' : '✦ Открыто'
        : gift.id === 'keeper' ? profile.wins() + '/5' : 'Закрыто';
      title.append(status);
      info.append(title, gift.id === 'silver' ? 'Меняет три красных значка слов вверху на серебряные. ' + gift.goal : gift.goal);
      row.append(portrait(gift.id, !known), info);
      if (known && gift.slot) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'wear';
        controls.push({ button, gift });
        button.addEventListener('click', () => {
          profile.toggle(gift.id);
          if (gift.slot === 'cat') NightEdit.portraits.prepare(profile.equipped.cat);
          refresh();
        });
        row.append(button);
      }
      list.append(row);
    }
    refresh();
    profile.markRead();
    badge();
  }

  function render(name, index) {
    active = name;
    const catalog = name === 'bosses' || !!tabs[name].source;
    if (catalog) category = name;
    q('.tab-pedia').setAttribute('aria-pressed', String(catalog));
    q('.catalogtabs').hidden = !catalog;
    q('.leaf-controls').hidden = name !== 'chronicles';
    q('.stattools').hidden = name !== 'stats';
    q('#journal-title').textContent = catalog ? 'Энциклопедия' : tabs[name].button.textContent;
    q('.archive-panel .scroll').scrollTop = 0;
    list.classList.toggle('tilegrid', catalog && name !== 'bosses');
    list.classList.toggle('wardrobe', name === 'heritage');
    for (const [id, tab] of Object.entries(tabs)) {
      tab.button.setAttribute('aria-pressed', String(id === name));
    }
    const stats = name === 'stats';
    const treasures = relicView.section(name === 'heritage');
    list.hidden = stats || name === 'chronicles' || treasures;
    q('.chronicles').hidden = name !== 'chronicles';
    q('.fitting').hidden = name !== 'heritage' || treasures;
    list.classList.toggle('boss-entry', name === 'bosses');
    q('.lifetime').hidden = !stats;
    panel.scrollTop = 0;
    if (name === 'chronicles') return reader.show(index);
    if (name === 'bosses') return encyclopedia(name);
    if (stats) return showRecords();
    if (treasures) return relicView.draw();
    if (name === 'heritage') return showHeritage();
    const { ids, source, counts, tip } = tabs[name];
    const [first, found, second, completed] = counts;
    const total = '/' + ids.length;
    q('.journal-progress').textContent = first + ' ' + found.size + total + ' · ' + second + ' ' + completed.size + total;
    q('.journal-tip').hidden = completed.size === ids.length;
    q('.journal-tip').textContent = tip;
    list.replaceChildren();
    encyclopedia(name, tabs[name]);
    source.markRead?.();
    badge();
    panel.scrollTop = 0;
  }

  q('.return').onclick = () => panel.close();
  q('.tab-pedia').onclick = () => render(category);
  q('.stats-normal').addEventListener('click', () => { hardStats = false; render('stats'); });
  q('.stats-hard').addEventListener('click', () => { hardStats = true; render('stats'); });
  let requested;
  function readLetter(i) {
    requested = i;
    open.click();
  }
  open.addEventListener('click', () => {
    NightEdit.portraits.archive(profile);
    panel.showModal();
    const i = requested;
    requested = undefined;
    if (i !== undefined || actions.chronicles.unread.size) return render('chronicles', i);
    if (relics.unread.size) return relicView.open();
    if (profile.unread.size) return q('.looks-tab').click();
    render(bosses.unread.size || hardBoss.unread.size ? 'bosses' : book.unread.size ? 'foes' : active);
  });
  for (const [name, tab] of Object.entries(tabs)) {
    tab.button.addEventListener('click', () => {
      if (name === 'heritage' && relics.unread.size) return relicView.open();
      render(name);
    });
  }
  q('.journal-close').addEventListener('click', () => panel.close());

  function update(state, spent, triggers) {
    if (state.practice) return;
    const currentBoss = state.hard ? hardBoss : bosses;
    const known = currentBoss.found.size + currentBoss.won.size;
    const { fresh, learned } = book.observe(state);
    profile.observe(state);
    relics.observe(state);
    relicView.socket(state, triggers);
    hardStats = !!state.hard;
    if (fresh.length || learned.length || known < currentBoss.found.size + currentBoss.won.size) onDiscovery?.();
    collection.observe(state.inventory, spent);
    powers.observe(state);
    badge();
    if (panel.open) render(active);
  }

  return { update, open, readLetter, relicView, studied: book.studied };
};
