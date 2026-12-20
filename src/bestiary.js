'use strict';

NightEdit.bestiary = (() => {
  const key = 'night-edit.bestiary.v1';
  const entries = {
    plain: {
      name: 'Клякса',
      detail: 'Спускается на одну клетку за ход. Красная и фиолетовая одинаково уязвимы для прямого луча.',
    },
    bomb: {
      name: 'Бомба',
      hint: 'Взрывает соседей даже в броне.',
      detail: 'Задевает соседей даже по диагонали. Взрыв пробивает броню и подрывает другие бомбы. Ищи цепочки.',
    },
    guard: {
      name: 'Клякса в броне',
      detail: 'Золотой щит блокирует прямой удар. Луч проходит дальше. Используй отскок, взрыв или «Золотое перо».',
    },
    swift: {
      name: 'Стрела',
      hint: 'Идёт на две клетки, если путь свободен.',
      detail: 'Делает до двух шагов, пока путь свободен. Не давай ей подойти к красной черте. «Закладка» останавливает оба шага.',
    },
    split: {
      name: 'Двойник',
      hint: 'Распадается на две капли.',
      detail: 'От луча или взрыва распадается на две капли. Они переживут этот выстрел, даже если рядом взорвётся ещё одна бомба.',
    },
    small: {
      name: 'Капля',
      detail: 'Начинает двигаться со следующего хода после распада Двойника. Каждая капля за чертой стирает целое слово.',
    },
    healer: {
      name: 'Целитель',
      hint: 'Даёт броню ближайшей обычной кляксе.',
      detail: 'В конце хода защищает одну ближайшую обычную кляксу без брони, даже на ходу с заморозкой. Убери его до выдачи щита.',
    },
  };
  const kinds = Object.keys(entries);

  // Броня меняет облик обычной кляксы, в том числе после помощи Целителя.
  function kindOf(foe) {
    return foe.guard ? 'guard' : foe.kind || 'plain';
  }

  function createJournal(storage) {
    const seen = new Set();
    function load() {
      if (!storage) return;
      try {
        const saved = JSON.parse(storage.getItem(key));
        if (Array.isArray(saved)) {
          for (const kind of kinds) if (saved.includes(kind)) seen.add(kind);
        }
      } catch {
        // Хранилище может быть недоступно при запуске с диска.
      }
    }
    load();

    function observe(foes) {
      const present = new Set(foes.map(kindOf));
      if ([...present].every(kind => seen.has(kind))) return [];
      load(); // Не затираем открытия из другой вкладки.
      const fresh = kinds.filter(kind => present.has(kind) && !seen.has(kind));
      if (fresh.length) {
        for (const kind of fresh) seen.add(kind);
        try {
          storage?.setItem(key, JSON.stringify([...seen]));
        } catch {
          // В текущей вкладке открытия сохраняются и без записи на диск.
        }
      }
      return fresh;
    }
    return { seen, observe };
  }

  return { entries, kinds, kindOf, createJournal };
})();
