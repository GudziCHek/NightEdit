'use strict';

// Письма в Хрониках идут по порядку чтения. Утраченные слова всегда слева,
// поэтому достаточно хранить длину лучшего спасённого окончания каждой строки.
NightEdit.createChronicles = function createChronicles(storage) {
  const { sequence, chapters } = NightEdit.content;
  const key = 'night-edit.chronicles.v1';
  const best = [];
  const unread = new Set();
  const endings = [];
  let vaultCleared = false;
  const results = new WeakMap();
  const size = sequence.length;
  const chapterOf = i => Math.floor(i / 4);

  function read() {
    try {
      const data = JSON.parse(storage?.getItem(key) ?? 'null');
      if (!Array.isArray(data?.best)) return;
      if (data.vaultCleared === true) vaultCleared = true;
      for (const [i, hp] of data.best.slice(0, size).entries()) {
        if (![1, 2, 3].includes(hp)) break;
        best[i] = Math.max(best[i] || 0, hp);
        // Старый профиль подтверждает только лучший вариант строки.
        const mask = Number.isInteger(data.endings?.[i]) ? data.endings[i] & ((1 << hp) - 1) : 0;
        endings[i] = (endings[i] || 0) | mask | (1 << (hp - 1));
      }
      if (Array.isArray(data.unread)) {
        for (const n of data.unread) if (Number.isInteger(n) && n >= 0 && n < best.length) unread.add(n);
      }
    } catch { /* Без диска Хроники доступны до закрытия страницы. */ }
  }
  read();

  function save() {
    try { storage?.setItem(key, JSON.stringify({ best, endings, unread: [...unread], vaultCleared })); }
    catch { /* Не прерываем игру при отказе в записи. */ }
  }

  function markRead(chapter) {
    const viewed = [...unread].filter(i => chapterOf(i) === chapter);
    if (!viewed.length) return;
    read();
    for (const i of viewed) unread.delete(i);
    save();
  }

  // Достижение фиксируем на самом листе, даже если на следующем игрок проиграет.
  function cleared(state) {
    if (state.practice || state.trial) return;
    if (vaultCleared || state.page !== 1 || state.path !== '1' || state.phase !== 'pick'
        || state.foes.length || state.hp <= 0) return;
    read();
    vaultCleared = true;
    save();
  }

  function finish(state) {
    if (state.practice || state.trial) return;
    if (results.has(state)) return results.get(state);
    if (state.phase !== 'end' || state.page !== 3 || !state.duel || state.foes.length || !state.hp
        || state.legacy || ![1, 2, 3].includes(state.hp)) return null;
    read();
    const i = sequence.indexOf(state.letter);
    if (i < 0 || i > best.length) return null;
    const first = i === best.length;
    const improved = state.hp > (best[i] || 0);
    const unlock = first && i % 4 === 3 ? chapters[chapterOf(i)].reward : '';
    const result = { first, improved, unlock, reveal: first && i === size - 1 };
    results.set(state, result);
    const bit = 1 << (state.hp - 1);
    if (improved || !(endings[i] & bit)) {
      // Сохраняем все открытые развязки для совместимости. В Архиве видна
      // только лучшая строка, поэтому худший повтор не зажигает значок.
      if (improved) {
        best[i] = state.hp;
        unread.add(i);
      }
      endings[i] = (endings[i] || 0) | bit;
      save();
    }
    return result;
  }

  const branches = () => Math.min(2, chapterOf(best.length));

  function start(run, seed, hard, letter, clean = false) {
    read();
    // После завершения книги случайное письмо можно заменить любым в Архиве.
    const next = sequence[best.length] ?? sequence[Math.floor(NightEdit.pages.random(seed, 2026)() * size)];
    const state = NightEdit.game.start(run, letter ?? next, seed, hard, clean);
    state.branches = branches();
    state.path = '';
    return state;
  }

  return { best, endings, unread, start, finish, cleared, branches, markRead, result: state => results.get(state), complete: () => best.length === size };
};

NightEdit.words = (() => {
  function slots(state, hp = state.hp) {
    const cleared = ['pick', 'loot', 'fork'].includes(state.phase) || (state.phase === 'end' && hp > 0);
    const visible = state.page + Number(cleared);
    return NightEdit.content.mail[state.letter][0].map((word, i) =>
      i < NightEdit.relics.limits(state).words - hp ? null : i < visible ? word : '');
  }

  // Прогноз использует то же перемещение, что и залп. Победный луч отменяет угрозы.
  function preview(state, aim) {
    const hp = aim.item?.id === 'scroll' ? Math.min(NightEdit.relics.limits(state).words, state.hp + 1) : state.hp;
    const win = !!state.duel && state.foes[0].hp === 1 && aim.bossHit && !state.foes[0].guard;
    const thread = !!state.duel?.thread && !Number.isFinite(aim.cutAt) && !win && aim.item?.id !== 'clock';
    let wax = false;
    let clipped = -1;
    const clip = NightEdit.relics.ready(state, 'clip');
    if ((state.seal || clip) && !win && aim.item?.ready !== false) {
      const frozen = NightEdit.game.isFrozen(state) || aim.item?.id === 'candle' || aim.item?.id === 'clock';
      const plan = NightEdit.enemies.planTurn(state.foes, aim.hits, frozen, aim.chilled, aim.wounds, aim.stripped, aim.item?.id === 'clock', clip);
      clipped = plan.clipped;
      wax = !!state.seal && (thread || plan.drops > 0);
    }
    return { hp, win, thread, wax, ...(clipped >= 0 ? { clipped } : {}) };
  }
  return { slots, preview };
})();
