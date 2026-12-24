'use strict';

// Стоимость включает броню. Бомбы остаются опорными точками исходной схемы.
// Сложность определяет состав, проходимость проверяет tests/hard-pages.cjs.
NightEdit.threat = (() => {
  const costs = { plain:1, bomb:1, guard:2, split:2, swift:3, healer:4 };
  const budgets = [[9,11], [22,25], [33,37]];
  const value = foes => foes.reduce((sum,f) => sum + costs[f.guard ? 'guard' : f.kind], 0);
  const row = (page, alt) => page === 0 ? 0 : 2 * page - 1 + Number(alt);

  function variant(base, page, code, attempt) {
    const roll = NightEdit.pages.random(code, 2000 + attempt);
    const pick = group => group[Math.floor(roll() * group.length)];
    const foes = base.map(f => ({ ...f }));
    const [min, max] = budgets[page];
    // Закрытый фонд уже содержит вторую Стрелу. Считаем её в общем бюджете.
    const floor = page === 1 && base.filter(f => f.kind === 'swift').length === 2 ? 24 : min;
    const target = floor + Math.floor(roll() * (max - floor + 1));
    let remaining = target - value(foes);
    const distant = f => f.kind === 'plain' && !f.guard && f.y < 118;
    const free = [];
    // Допускаем до двух добавлений в дальние ряды. Передний край неизменен.
    if (page) for (let y = 34; y <= 90; y += 28) for (let x = 64; x <= 256; x += 32) {
      if (!base.some(f => f.x === x && f.y === y)) free.push({x, y});
    }

    while (remaining > 0) {
      const plains = foes.filter(distant);
      const arrows = foes.filter(f => f.kind === 'swift').length;
      const kinds = ['guard'];
      if (arrows < (page ? 2 : 1)) kinds.push('swift');
      if (page && foes.filter(f => f.kind === 'split').length < 2) kinds.push('split');
      const choices = [];
      // Каждый выбор расходует полную стоимость новой кляксы либо разницу
      // между улучшенной и обычной. При нехватке клеток отбрасываем вариант.
      for (const kind of kinds) {
        const eligible = f => kind !== 'swift' || f.y === 34;
        // На третьем листе Целителю нужна хотя бы одна цель вдали от края.
        if (plains.length > Number(page === 2) && costs[kind] - 1 <= remaining) {
          const targets = plains.filter(eligible);
          if (targets.length) choices.push({ kind, targets, add:false });
        }
        if (foes.length < base.length + 2 && costs[kind] <= remaining) {
          const targets = free.filter(eligible);
          if (targets.length) choices.push({ kind, targets, add:true });
        }
      }
      if (!choices.length) return null;
      const { kind, targets, add } = pick(choices);
      const f = pick(targets);
      if (add) {
        free.splice(free.indexOf(f), 1);
        f.style = foes.length % 2;
        foes.push(f);
      }
      f.guard = kind === 'guard';
      f.kind = f.guard ? 'plain' : kind;
      remaining -= costs[kind] - Number(!add);
    }
    return foes.sort((a,b) => a.y - b.y || a.x - b.x);
  }

  function apply(base, page, code, alt) {
    const attempt = NightEdit.hardLayouts[row(page, alt)][code];
    return variant(base, page, code, attempt);
  }
  return { costs, budgets, value, row, variant, apply };
})();
