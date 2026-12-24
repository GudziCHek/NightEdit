'use strict';

// Три трёхзначных номера выбирают независимо проверенные варианты листов.
// История влияет только на выдачу нового кода, но никогда на его чтение.
NightEdit.pages = (() => {
  const size = 1000;
  const key = 'night-edit.pages.v1';

  // Независимые детерминированные последовательности для полей и наград.
  function random(seed, stream) {
    let n = (seed ^ Math.imul(stream + 1, 0x9e3779b9)) >>> 0;
    return () => {
      n = (n + 0x6d2b79f5) >>> 0;
      let t = Math.imul(n ^ (n >>> 15), n | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const adjacent = (a, b) => Math.abs(a % 7 - b % 7) <= 1
    && Math.abs(Math.floor(a / 7) - Math.floor(b / 7)) <= 1;

  // Позиции нумеруются слева направо по семь клеток на строку.
  function generate(code, page) {
    const roll = random(code, page);
    const free = Array.from({ length: page ? 28 : 21 }, (_, i) => i);
    const cells = [];
    function place(kind, first, last, allow = () => true) {
      const pool = free.filter(i => i >= 7 * (first - 1) && i < 7 * last && allow(i));
      if (!pool.length) return false;
      const pos = pool[Math.floor(roll() * pool.length)];
      cells.push({ kind, pos });
      free.splice(free.indexOf(pos), 1);
      return true;
    }

    if (!page) {
      // Выращиваем связанную группу, начиная с Бомбы.
      place('bomb', 2, 3);
      const near = i => cells.some(c => adjacent(i, c.pos));
      for (let i = 0; i < 5; i++) place('plain', 1, 3, near);
      if (!place('bomb', 2, 3, near)) return null;
      const columns = cells.map(c => c.pos % 7);
      if (Math.max(...columns) - Math.min(...columns) < 3
        || !cells.some(c => c.pos < 7) || !cells.some(c => c.pos >= 14)) return null;
    } else {
      if (page === 2) place('healer', 1, 1);
      place('swift', 1, page === 2 ? 1 : 2);
      const columns = new Set();
      for (let i = 0; i < (page === 1 ? 3 : 5); i++) {
        place('guard', 2, 3, p => !columns.has(p % 7));
        columns.add(cells[cells.length - 1].pos % 7);
      }
      place('split', 2, 3);
      for (let i = 0; i < (page === 1 ? 1 : 3); i++) {
        if (!place('bomb', 2, 3, p => cells.some(c => c.kind === 'guard' && adjacent(p, c.pos)))) return null;
      }
      // На нижнем ряду остаются только обычные кляксы.
      const front = page + Math.floor(roll() * 2);
      for (let i = 0; i < front; i++) place('plain', 4, 4);
      for (let i = front; i < 6; i++) place('plain', 1, 3);
    }
    return cells.sort((a, b) => a.pos - b.pos).map(({ kind, pos }, i) => ({
      x: 64 + 32 * (pos % 7), y: 34 + 28 * Math.floor(pos / 7),
      kind: kind === 'guard' ? 'plain' : kind, guard: kind === 'guard', style: (i + page) % 2,
    }));
  }

  function index(seed, page) {
    return Math.floor(seed / size ** (2 - page)) % size;
  }

  const rooms = [
    [{ name: 'Вестибюль', id: 'hall' }],
    [
      { name: 'Читальный зал', id: 'reading', note: 'Свечи ещё горят. На столе рядом лежат две раскрытые книги.', gift: 'Один раз обнови выбор предметов после этого листа.' },
      { name: 'Закрытый фонд', id: 'vault', note: 'За цепями шуршат страницы. Две Стрелы и четыре щита охраняют старые тайны.', hardNote: 'За цепями шуршат страницы. Две Стрелы и усиленная охрана прячут старые тайны.', gift: 'Редкие предметы встречаются чаще.' },
    ],
    [
      { name: 'Картотека', id: 'index', note: 'Кто-то вычеркнул несколько имён. Одно из них кажется тебе знакомым.', gift: 'Перед боем с Переплётчиком можешь сменить одно усиление.' },
      { name: 'Мастерская', id: 'studio', note: 'Серебряных чернил на донышке хватит ровно на одно слово.', gift: 'Уничтожь Целителя за два хода. Очисти лист хотя бы с одним словом, чтобы вернуть ещё одно.' },
    ],
    [{ name: 'Переплётчик', id: 'binder' }],
  ];

  function room(state) {
    return rooms[state.page][Number(state.path?.[state.page - 1] === '1')];
  }

  function layout(seed, page, path = '', hard = false) {
    const base = original(seed, page, path);
    if (!hard) return base;
    return NightEdit.threat.apply(base, page, index(seed, page), path?.[page - 1] === '1');
  }

  function original(seed, page, path) {
    const foes = generate(NightEdit.verified[page][index(seed, page)], page);
    if (!page || path[page - 1] !== '1') return foes;
    // Отдельный поток не сдвигает ни исходные поля, ни награды за соседние листы.
    if (page === 1) {
      const roll = random(index(seed, page), 101);
      const pick = group => group[Math.floor(roll() * group.length)];
      const free = Array.from({ length: 7 }, (_, i) => 64 + i * 32)
        .filter(x => !foes.some(f => f.y === 34 && f.x === x));
      const plain = foes.filter(f => f.kind === 'plain' && !f.guard && f.y < 118);
      pick(plain).guard = true;
      // В первом ряду может не быть места. Тогда Стрелой станет одна из дальних клякс.
      if (free.length) foes.push({ kind: 'swift', guard: false, x: pick(free), y: 34, style: 1 });
      else pick(plain.filter(f => !f.guard)).kind = 'swift';
      foes.sort((a, b) => a.y - b.y || a.x - b.x);
    } else {
      for (const foe of foes) foe.x = 320 - foe.x;
    }
    return foes;
  }

  function signature(foes) {
    const marks = Array(28).fill('.');
    for (const foe of foes) {
      const pos = (foe.y - 34) / 28 * 7 + (foe.x - 64) / 32;
      marks[pos] = foe.guard ? 'g' : { plain: 'p', swift: 's', bomb: 'b', healer: 'h', split: 'd' }[foe.kind];
    }
    return marks.join('');
  }

  function difference(a, b) {
    let changed = 0;
    for (let i = 0; i < a.length; i++) if (a[i] !== '.' && a[i] !== b[i]) changed++;
    return changed;
  }

  // Включая 000000000. Не обрезаем лишние цифры и не принимаем дроби.
  function parseSeed(text) {
    return typeof text === 'string' && /^[0-9]{9}$/.test(text.trim()) ? Number(text) : null;
  }

  function formatSeed(seed) {
    return String(seed).padStart(9, '0');
  }

  // Декодирование сида остаётся прежним. Выбор из двух проверенных
  // кандидатов иногда отдаёт предпочтение броне вне обычного взрыва.
  function isolated(foes) {
    return foes.filter(f => f.guard && !foes.some(b => b.kind === 'bomb'
      && Math.hypot(f.x - b.x, f.y - b.y) <= NightEdit.enemies.radius)).length;
  }

  function createHistory(storage) {
    const recent = [[], [], []];
    try {
      const data = JSON.parse(storage?.getItem(key) ?? 'null');
      recent.forEach((list, page) => {
        if (Array.isArray(data?.[page])) {
          list.push(...data[page].filter(s => typeof s === 'string' && /^[.pgsbhd]{28}$/.test(s)).slice(-20));
        }
      });
    } catch { /* Можно играть и без хранилища. */ }

    function choose(page, roll) {
      const start = Math.floor(roll() * size);
      let best = -1;
      let distance = 0;
      // Шаг взаимно прост с 1000. При необходимости перебираем весь резерв.
      for (let i = 0; i < size; i++) {
        const id = (start + i * 137) % size;
        const mark = signature(generate(NightEdit.verified[page][id], page));
        const score = Math.min(...recent[page].map(previous => difference(mark, previous)));
        if (score >= [3, 5, 7][page]) return id;
        if (score > distance) {
          distance = score;
          best = id;
        }
      }
      return best;
    }

    function draw(page, roll) {
      const first = choose(page, roll);
      if (page === 0 || roll() >= .5) return first;
      const second = choose(page, roll);
      const outside = id => isolated(generate(NightEdit.verified[page][id], page));
      return outside(second) > outside(first) ? second : first;
    }

    function next(roll = Math.random) {
      return (draw(0, roll) * size + draw(1, roll)) * size + draw(2, roll);
    }

    function remember(seed, page) {
      const mark = signature(layout(seed, page));
      const list = recent[page];
      if (list[list.length - 1] === mark) return;
      list.push(mark);
      if (list.length > 20) list.shift();
      try { storage?.setItem(key, JSON.stringify(recent)); } catch { /* Память вкладки. */ }
    }
    return { next, remember };
  }

  function next() {
    return createHistory().next();
  }

  return { rooms, room, random, generate, layout, signature, difference, createHistory, next, parseSeed, formatSeed, isolated };
})();
