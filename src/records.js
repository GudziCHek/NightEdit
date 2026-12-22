'use strict';

// Считаем только подтверждённые финалы. При просмотре Архива, загрузке
// виджета или ожидании решения о Часах статистика не меняется.
NightEdit.createRecords = function createRecords(storage) {
  const ordinary = ledger('night-edit.stats.v1');
  const cursed = ledger('night-edit.stats.hard.v1');
  const forMode = hard => hard ? cursed : ordinary;
  return {
    read: hard => forMode(hard).read(),
    finish: state => forMode(state.hard).finish(state),
    rows: ordinary.rows,
  };

  function ledger(key) {
    const powerIds = NightEdit.content.powers.map((_, i) => i);
    const items = NightEdit.items.ids;
    let local = false;

    function clean(raw) {
      const number = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
      const data = {};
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
      if (state.phase !== 'end' || state.legacy || state.awards) return;
      const d = read();
      const awards = [];
      d.total++;
      if (state.replay) d.replays++;
      if (state.hp > 0) {
        d.wins++;
        if (state.hp === 3) d.perfect++;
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
        for (const choice of NightEdit.inventory.powers(page, state.seed)) d.offered[choice]++;
        d.picked[id]++;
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
