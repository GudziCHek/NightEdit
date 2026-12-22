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

  function layout(seed, page) {
    return generate(NightEdit.verified[page][index(seed, page)], page);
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

    function next(roll = Math.random) {
      return (choose(0, roll) * size + choose(1, roll)) * size + choose(2, roll);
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
    return Math.floor(Math.random() * size ** 3);
  }

  return { random, generate, layout, signature, difference, createHistory, next };
})();
