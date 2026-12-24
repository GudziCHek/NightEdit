'use strict';

NightEdit.createBossCollection = function createBossCollection(storage, hard = false) {
  const key = hard ? 'night-edit.bosses.hard.v1' : 'night-edit.bosses.v1';
  const id = 'binder';
  const found = new Set();
  const won = new Set();
  const unread = new Set();
  let data;
  let local = false;

  function load() {
    if (local) return;
    let raw;
    try { raw = JSON.parse(storage?.getItem(key) ?? 'null'); } catch { /* Пустой архив. */ }
    const count = v => Number.isSafeInteger(v) && v > 0 ? v : 0;
    const meetings = count(raw?.meetings);
    const wins = Math.min(meetings, count(raw?.wins));
    data = {
      meetings, wins, perfect: Math.min(wins, count(raw?.perfect)),
      best: wins && raw?.beforeLocks !== undefined ? count(raw?.best) : 0,
      beforeLocks: wins ? count(raw?.beforeLocks ?? raw?.best) : 0,
      unread: raw?.unread === true && !!meetings,
    };
    if (meetings) found.add(id);
    if (wins) won.add(id);
    if (data.unread) unread.add(id);
    else unread.clear();
  }

  function save() {
    if (!storage) { local = true; return; }
    try { storage.setItem(key, JSON.stringify(data)); } catch { local = true; }
  }

  load();
  function observe(state) {
    if (state.practice) return;
    if (!state.duel || !!state.hard !== hard) return;
    load();
    const victory = state.phase === 'end' && state.hp > 0 && !state.foes.length;
    let changed = false;
    // Отметки относятся ко всему забегу и не входят в снимок Часов.
    if (!state.metBinder || !data.meetings) {
      if (!data.meetings) unread.add(id);
      found.add(id);
      data.meetings++;
      state.metBinder = true;
      changed = true;
    }
    if (victory && !state.wonBinder) {
      if (!data.wins) unread.add(id);
      won.add(id);
      data.wins++;
      if (state.hp === 3) data.perfect++;
      if (!data.best || state.round < data.best) data.best = state.round;
      state.wonBinder = true;
      changed = true;
    }
    if (changed) {
      data.unread = unread.has(id);
      save();
    }
  }

  function markRead() {
    load();
    if (!unread.delete(id)) return;
    data.unread = false;
    save();
  }

  function entry() {
    if (!found.has(id)) return { stage: 'unknown', name: '???', description: '???' };
    const stats = [
      ['Встречи', data.meetings], ['Победы', data.wins],
      ['Идеальные победы', data.perfect], ['Лучший бой, ходов', data.best || '—'],
    ];
    if (data.beforeLocks) stats.push(['Лучший бой до v0.4.2, ходов', data.beforeLocks]);
    const info = {
      name: 'Переплётчик', stage: 'seen', stats,
      description: 'Когда-то он тоже исправлял чужие письма. Однажды ему показалось, что проще запретить любые исправления.',
    };
    if (won.has(id)) {
      info.stage = 'studied';
      info.tips = [
        ['Два замка', 'При 6 и 3 жизнях сними замок рикошетом, взрывом или пером. Замок поглощает весь залп. Со следующего выстрела можно снять одну жизнь, тогда книга сменит место.', 'locks'],
        ['Призыв', 'В обычном режиме на поле до четырёх прислужников. Во второй фазе появляются сразу двое, если есть место. Удар по Бомбе рядом с книгой пробивает замок.', 'summon'],
        ['Красная нить', 'Попади любым лучом в иглу на стене до конца следующего хода. Луч отразится и сможет зацепить книгу. Серебряное перо разрежет нить при любом выстреле. Печать спасает слово при промахе. После двух Нитей подряд босс пропустит один призыв Нити.', 'thread'],
        ['Запретная правка', 'Во второй фазе участок стены гасит луч на один ход. Ищи другой отскок или используй Чернильницу.', 'wall'],
        ['Проклятый переплёт', 'В Хардкоре у книги 12 жизней. Замки при 12, 8 и 4. Призыв по фазам даёт 1–4, 2–6 или 4–8 клякс в пределах лимита 4, 6 или 8. В I фазе босс объявляет два действия, во II — два или три, в III — всегда три.', 'hard'],
        ['Чернильное проклятие', 'В третьей фазе у отмеченной кляксы две искры. Уничтожь её за два выстрела, иначе она станет Стрелой в броне. До превращения подойдёт Ластик.', 'curse'],
        ['Последняя редакция', 'В третьей фазе Хардкора пунктир предупреждает о разрыве. После хода отмеченный участок стены будет гасить луч до конца боя. Возможны два разрыва.', 'scar'],
        ['Холодные чернила', 'Первый блок каждого замка задерживает объявленное действие. Свеча и Закладка останавливают только прислужников.', 'cold'],
      ];
    }
    return info;
  }

  return { ids: [id], found, won, unread, observe, entry, markRead, counts: () => ({ ...data }) };
};
