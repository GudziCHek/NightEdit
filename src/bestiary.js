'use strict';

NightEdit.bestiary = (() => {
  const key = 'night-edit.bestiary.v2';
  const legacyKey = 'night-edit.bestiary.v1';
  const entries = {
    plain: {
      name: 'Клякса',
      hint: 'Спускается на одну клетку за ход.',
      clue: 'Пока ты читал первую строку, на полях проступили крошечные следы.',
      detail: 'Спускается на одну клетку за ход. Красная и фиолетовая одинаково уязвимы для прямого луча.',
    },
    bomb: {
      name: 'Бомба',
      clue: 'На макушке тлеет искра. Соседи жмутся друг к другу.',
      hint: 'Взрывает соседей даже в броне.',
      detail: 'Задевает соседей даже по диагонали. Взрыв пробивает броню и подрывает другие бомбы. Ищи цепочки.',
    },
    guard: {
      name: 'Клякса в броне',
      hint: 'Щит блокирует прямой удар. Поможет рикошет.',
      clue: 'На золотом щите ни царапины. Лишь по краям видны следы ожогов.',
      detail: 'Золотой щит блокирует прямой удар. Луч проходит дальше. Используй отскок, взрыв или «Золотое перо».',
    },
    swift: {
      name: 'Стрела',
      clue: 'Стоило моргнуть, и она уже обогнала соседей.',
      hint: 'Идёт на две клетки, если путь свободен.',
      detail: 'Делает до двух шагов, пока путь свободен. Не давай ей подойти к красной черте. «Закладка» останавливает оба шага.',
    },
    split: {
      name: 'Двойник',
      clue: 'На бумаге одно пятно, а из темноты смотрят две пары глаз.',
      hint: 'Распадается на две капли.',
      detail: 'От луча или взрыва распадается на две капли. Они переживут этот выстрел, даже если рядом взорвётся ещё одна бомба.',
    },
    small: {
      name: 'Капля',
      hint: 'Отделяется от Двойника и движется со следующего хода.',
      clue: 'Она едва крупнее точки. Но буквы рядом с ней уже бледнеют.',
      detail: 'Начинает двигаться со следующего хода после распада Двойника. Каждая капля за чертой стирает целое слово.',
    },
    healer: {
      name: 'Целитель',
      clue: 'Под золотым нимбом тихо звенит металл. Кляксы тянутся к свету.',
      hint: 'Даёт броню ближайшей обычной кляксе.',
      detail: 'В конце хода защищает одну ближайшую обычную кляксу без брони, даже на ходу с заморозкой. Убери его до выдачи щита.',
    },
  };
  const kinds = Object.keys(entries);

  // Броня меняет облик обычной кляксы, в том числе после помощи Целителя.
  function kindOf(foe) {
    return foe.kind === 'swift' ? 'swift' : foe.guard ? 'guard' : foe.kind || 'plain';
  }

  // Встречи прошлых ходов плюс те, кто сейчас на поле. Раскладка листа
  // не учитывает появление капель и выдачу брони во время боя.
  function pageKinds({ foes, encounters = [] }) {
    const present = new Set([...encounters, ...foes.filter(f => f.kind !== 'binder').map(kindOf)]);
    return kinds.filter(kind => present.has(kind));
  }

  function createJournal(storage) {
    const seen = new Set();
    const studied = new Set();
    const unread = new Set();

    function read(name) {
      try {
        return JSON.parse(storage?.getItem(name) ?? 'null');
      } catch {
        return null;
      }
    }

    function merge(list, target) {
      if (!Array.isArray(list)) return;
      for (const kind of kinds) if (list.includes(kind)) target.add(kind);
    }

    function load() {
      const record = read(key);
      merge(record?.seen, seen);
      merge(record?.studied, studied);
      merge(record?.unread, unread);
      for (const kind of studied) seen.add(kind);
    }

    function save() {
      try {
        storage?.setItem(key, JSON.stringify({ seen: [...seen], studied: [...studied], unread: [...unread] }));
      } catch {
        // Без доступа к хранилищу журнал живёт до перезагрузки вкладки.
      }
    }

    load();
    // Старые встречи не доказывают победу. Исходную запись оставляем нетронутой.
    const before = seen.size;
    merge(read(legacyKey), seen);
    if (seen.size > before) save();

    function observe(state) {
      if (state.practice) return { fresh: [], learned: [] };
      load(); // Объединяем записи из нескольких вкладок перед изменением.
      const present = pageKinds(state);
      const cleared = state.hp > 0 && !state.foes.length
        && (state.phase === 'pick' || state.phase === 'loot' || state.phase === 'end');
      const fresh = present.filter(kind => !seen.has(kind));
      const learned = cleared ? present.filter(kind => !studied.has(kind)) : [];
      for (const kind of fresh) seen.add(kind);
      for (const kind of learned) studied.add(kind);
      for (const kind of [...fresh, ...learned]) unread.add(kind);
      if (fresh.length || learned.length) save();
      return { fresh, learned };
    }

    // Справочник и подсказки получают только уже открытый текст.
    function entry(kind) {
      if (!seen.has(kind)) return { stage: 'unknown', name: '???', description: '???' };
      const { name, clue, detail, hint } = entries[kind];
      if (!studied.has(kind)) return { stage: 'seen', name, description: clue, hint: clue };
      return { stage: 'studied', name, description: detail, hint: hint || detail };
    }

    function markRead() {
      if (!unread.size) return;
      load();
      unread.clear();
      save();
    }

    return { seen, studied, observe, entry, unread, markRead };
  }

  return { kinds, kindOf, pageKinds, createJournal, entries };
})();
