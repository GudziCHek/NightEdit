'use strict';

// Считаем только подтверждённые финалы. При просмотре Архива, загрузке
// виджета или ожидании решения о Часах статистика не меняется.
NightEdit.createRecords = function createRecords(storage) {
  const routes = ['00', '01', '10', '11'];
  const pairs = NightEdit.inventory.group(0).flatMap(a => NightEdit.inventory.group(1).map(b => [a, b]));
  const number = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  const ordinary = ledger('night-edit.stats.v1');
  const cursed = ledger('night-edit.stats.hard.v1');
  const forMode = hard => hard ? cursed : ordinary;
  return {
    read: hard => forMode(hard).read(),
    finish: state => forMode(state.hard).finish(state),
    rows: ordinary.rows, tables, report,
  };

  // Подробные показатели начинаются с первого полного забега по правилам 0.4.4.
  function edition(raw) {
    const data = {};
    for (const k of ['total', 'wins', 'perfect', 'bare', 'battles', 'turns', 'studio', 'saved', 'goal', 'losses', 'swaps', 'rerolls']) {
      data[k] = number(raw?.[k]);
    }
    const counters = (key, keys) => Object.fromEntries(keys.map(id => [id, number(raw?.[key]?.[id])]));
    for (const k of ['start', 'offered', 'taken', 'used', 'held']) data[k] = counters(k, NightEdit.items.ids);
    for (const k of ['visits', 'clears']) data[k] = counters(k, routes);
    for (const k of ['builds', 'victories']) data[k] = counters(k, pairs.map(ids => ids.join('-')));
    for (const k of ['options', 'choices']) data[k] = counters(k, NightEdit.content.powers.map((_, i) => i));
    return data;
  }

  // Новый срез отделён от старых итогов: до 0.4.5 неизвестны причины потерь.
  function measurements(raw) {
    const d = {};
    for (const k of ['total', 'alone', 'bare', 'thread', 'foes', 'feather', 'stop', 'rewind']) d[k] = number(raw?.[k]);
    d.phases = [0, 1, 2].map(i => ({
      turns: number(raw?.phases?.[i]?.turns), fights: number(raw?.phases?.[i]?.fights),
    }));
    d.relics = {};
    for (const id of NightEdit.relics.ids) {
      const row = raw?.relics?.[id];
      d.relics[id] = { runs: number(row?.runs), wins: number(row?.wins), perfect: number(row?.perfect), used: number(row?.used) };
    }
    return d;
  }

  function measure(d, s) {
    const t = s.traces;
    if (!t) return;
    d.total++;
    if (s.hp && !s.relics?.length) {
      d.alone++;
      if (!s.stats.used.length) d.bare++;
    }
    for (const k of ['thread', 'foes', 'feather', 'stop', 'rewind']) d[k] += t[k];
    t.phases.forEach((v, i) => {
      if (!v) return;
      d.phases[i].fights++;
      d.phases[i].turns += v;
    });
    for (const id of s.relics || []) {
      const row = d.relics[id];
      row.runs++;
      if (s.hp) row.wins++;
      if (s.hp === NightEdit.relics.limits(s).words) row.perfect++;
      row.used += t.used[id] || 0;
    }
  }

  function account(data, s) {
    const { audit, stats, path, hp } = s;
    if (!audit) return;
    data.total++;
    data.wins += Number(hp > 0);
    data.perfect += Number(hp === 3);
    data.bare += Number(hp > 0 && !stats.used.length);
    data.losses += stats.losses;
    data.swaps += Number(!!s.exchange);
    data.rerolls += Number(!!s.refreshed);
    if (s.duel) {
      data.battles++;
      data.turns += s.round;
    }
    if (audit.start) data.start[audit.start]++;
    for (const id of audit.offered) data.offered[id]++;
    for (const id of audit.taken) data.taken[id]++;
    for (const id of stats.used) data.used[id]++;
    for (const id of s.inventory) if (id) data.held[id]++;
    if (routes.includes(path)) {
      data.visits[path]++;
      if (hp) data.clears[path]++;
      if (path[1] === '1') {
        data.studio++;
        if (s.workshop) data.goal++;
        if (s.mended) data.saved++;
      }
    }
    if (s.perks.length === 2) {
      const pair = s.perks.join('-');
      data.builds[pair]++;
      if (hp) data.victories[pair]++;
    }
  }

  // Таблицы на экране и текст для пересылки строятся из одних и тех же строк.
  function tables(hard, boss, powerName = i => NightEdit.content.powers[i][0]) {
    const data = forMode(hard).read();
    const d = data.edition;
    const m = data.measures;
    const powers = NightEdit.content.powers.map((_, i) => i);
    const labels = ['Усиление', 'Предложено', 'Выбрано'];
    return [
      ['За всё время', null, [...ordinary.rows(data),
        ['Встречи с боссом', boss.meetings], ['Победы над боссом', boss.wins],
        ['Лучший бой, ходов', boss.best || '—'],
        ...(boss.beforeLocks ? [['Лучший бой до v0.4.2, ходов', boss.beforeLocks]] : [])]],
      ['Выбор усилений за всё время', labels, powers.map(i => [powerName(i), data.offered[i], data.picked[i]])],
      ['Предметы за всё время', ['Предмет', 'Применено'],
        NightEdit.items.ids.map(id => [NightEdit.items.catalog[id].name, data.used[id]])],
      ['С версии 0.4.4', null, [
        ['Завершено забегов', d.total], ['Победы', d.wins], ['Идеальные победы', d.perfect],
        ['Победы без предметов', d.bare], ['Потеряно слов до восстановления', d.losses],
        ['Бои с Переплётчиком', d.battles], ['Средняя длина боя, ходов', d.battles ? (d.turns / d.battles).toFixed(1).replace('.', ',') : '—'],
        ['Обновлений в Читальном зале', d.rerolls], ['Замен в Картотеке', d.swaps],
        ['Целитель побеждён в срок', d.goal + ' / ' + d.studio], ['Восстановлено в Мастерской', d.saved + ' / ' + d.studio],
      ]],
      ['Забытые реликвии · с v0.4.5', null, [
        ['Завершено забегов', m.total], ['Победы без реликвий', m.alone],
        ['Победы без предметов и реликвий', m.bare],
        ['Слов стёрто Нитью', m.thread], ['Слов стёрто кляксами', m.foes],
        ['Нитей перерезано Серебряным пером', m.feather],
        ['Часы · остановок времени', m.stop], ['Часы · возвратов хода', m.rewind],
        ...m.phases.slice(0, hard ? 3 : 2).map(({ turns, fights }, i) => [
          'Фаза ' + ['I', 'II', 'III'][i] + ' · в среднем ходов', fights ? (turns / fights).toFixed(1).replace('.', ',') : '—']),
      ]],
      ['Реликвии', ['Реликвия', 'Забеги', 'Победы', 'Идеальные', 'Сработала'], NightEdit.relics.ids.map(id => {
        const row = m.relics[id];
        return [NightEdit.relics.catalog[id].name, row.runs, row.wins, row.perfect, row.used];
      })],
      ['Предметы · с v0.4.4', ['Предмет', 'Старт', 'Предложено', 'Взято', 'Применено', 'В сумке'],
        NightEdit.items.ids.map(id => [NightEdit.items.catalog[id].name, d.start[id], d.offered[id], d.taken[id], d.used[id], d.held[id]])],
      ['Маршруты', ['Комнаты', 'Забеги', 'Победы'], routes.map(path => [
        Array.from(path, (bit, i) => NightEdit.pages.rooms[i + 1][bit].name).join(' → '), d.visits[path], d.clears[path]])],
      ['Выбор усилений с v0.4.4', labels, powers.map(i => [powerName(i), d.options[i], d.choices[i]])],
      ['Итоговые пары', ['Усиления', 'Забеги', 'Победы'], pairs.map(pair => [
        pair.map(i => powerName(i)).join(' + '), d.builds[pair.join('-')], d.victories[pair.join('-')]])],
      ['Живые чернила · с v0.4.10',null,[
        ['Забеги на Чистом листе',data.living.clean],['Победы на Чистом листе',data.living.won],
        ['Из них идеальные',data.living.perfect],['Чемпионов за залп · рекорд',data.living.record]]],
      ['Чемпионы', ['Пометка','Встречено','Побеждено','Стёрто слов'],
        Object.entries(NightEdit.enemies.marks).map(([id,[label]])=>{
          const row=data.living[id];return [label,row.seen,row.dead,row.lost];
        })],
    ];
  }

  function report(normal, hard, { mode: selected, brief = false } = {}) {
    const lines = ['Ночная правка · v' + NightEdit.version + ' · ' + NightEdit.title];
    if (!brief) lines.push('Стартовые вещи учитываются отдельно от наград. В сумке — остаток при завершении забега.');
    for (const [mode, boss] of [[false, normal], [true, hard]]) {
      if (selected !== undefined && selected !== mode) continue;
      lines.push('', mode ? 'ХАРДКОР · Проклятый переплёт' : 'ОБЫЧНЫЙ');
      const data = tables(mode, boss);
      for (const [name, columns, rows] of (brief ? data.slice(0, 1) : data)) {
        lines.push('', name);
        if (columns) lines.push(columns.join(' | '));
        for (const row of rows) lines.push(row.join(columns ? ' | ' : ' · '));
      }
    }
    return lines.join('\n');
  }

  function ledger(key) {
    const powerIds = NightEdit.content.powers.map((_, i) => i);
    const items = NightEdit.items.ids;
    let local = false;

    function clean(raw) {
      const data = { living: NightEdit.impressions.ledger(raw?.living), edition: edition(raw?.edition), measures: measurements(raw?.measures) };
      for (const id of ['total', 'replays', 'wins', 'perfect', 'streak', 'longest', 'killed', 'best', 'fastest', 'fastestFour']) {
        data[id] = number(raw?.[id]);
      }
      // Прежние рекорды на четырёх листах получены до введения отдельных замков.
      data.beforeLocks = number(raw?.beforeLocks ?? raw?.fastestFour);
      if (raw?.beforeLocks === undefined) data.fastestFour = 0;
      data.offered = powerIds.map(i => number(raw?.offered?.[i]));
      data.picked = powerIds.map(i => number(raw?.picked?.[i]));
      data.used = Object.fromEntries(items.map(id => [id, number(raw?.used?.[id])]));
      return data;
    }

    let data = clean();
    function read() {
      if (!local) {
        try {
          const value = storage?.getItem(key);
          if (value) data = clean(JSON.parse(value));
        } catch { /* Повреждённую запись заменим при первом финале. */ }
      }
      return data;
    }

    function finish(state) {
      if (state.practice || state.trial || state.phase !== 'end' || state.legacy || state.awards) return;
      const d = read();
      const awards = [];
      d.total++;
      NightEdit.impressions.merge(d.living,state);
      account(d.edition, state);
      measure(d.measures, state);
      if (state.replay) d.replays++;
      if (state.hp > 0) {
        d.wins++;
        if (state.hp === NightEdit.relics.limits(state).words) d.perfect++;
        d.streak++;
        if (d.streak > d.longest) {
          d.longest = d.streak;
          if (d.longest > 1) awards.push('streak');
        }
        const speed = state.page === 3 ? 'fastestFour' : 'fastest';
        if (!d[speed] || state.turn < d[speed]) {
          d[speed] = state.turn;
          awards.push('speed');
        }
      } else d.streak = 0;
      d.killed += state.stats.killed;
      if (state.stats.best > d.best) {
        d.best = state.stats.best;
        awards.push('shot');
      }
      for (const id of state.stats.used) d.used[id]++;
      state.perks.forEach((id, page) => {
        // Список неизменен для пары (сид, лист), даже после загрузки.
        const original = state.originals?.[page] ?? (state.exchange?.index === page ? state.exchange.before : id);
        const offers=new Set(NightEdit.blank.offers(state,page));
        if (state.revised && page===1) offers.add(NightEdit.inventory.powers(page,state.seed)[0]);
        for (const choice of offers) {
          d.offered[choice]++;
          if (state.audit) d.edition.options[choice]++;
        }
        d.picked[original]++;
        if (state.audit) d.edition.choices[original]++;
      });
      state.winStreak = d.streak;
      state.awards = awards;
      try {
        storage?.setItem(key, JSON.stringify(d));
      } catch { local = true; }
    }

    function favorite(counts, ids, name) {
      const max = Math.max(...ids.map(id => counts[id]));
      if (!max) return '—';
      return ids.filter(id => counts[id] === max).map(name).join(' · ');
    }

    function rows(d) {
      return [
        ['Всего забегов', d.total],
        ['Из них по сиду', d.replays],
        ['Победы', d.wins],
        ['Идеальные победы', d.perfect],
        ['Поражения', d.total - d.wins],
        ['Серия побед сейчас', d.streak],
        ['Лучшая серия', d.longest],
        ['Клякс уничтожено', d.killed],
        ['Лучший выстрел', d.best || '—'],
        ['Победа за 4 листа, ходов', d.fastestFour || '—'],
        ...(d.beforeLocks ? [['Победа за 4 листа до v0.4.2, ходов', d.beforeLocks]] : []),
        ...(d.fastest ? [['Победа за 3 листа до v0.4, ходов', d.fastest]] : []),
        ['Любимое усиление', favorite(d.picked, powerIds, i => NightEdit.content.powers[i][0])],
        ['Любимый предмет', favorite(d.used, items, id => NightEdit.items.catalog[id].name)],
      ];
    }

    return { read, finish, rows };
  }
};
