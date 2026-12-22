'use strict';

NightEdit.itemUse = (() => {
  const { catalog } = NightEdit.items;
  const { delay } = NightEdit.enemies;
  const erasable = foe => !foe.guard && (!foe.kind || foe.kind === 'plain');

  function reason(state, slot) {
    const id = state.inventory[slot];
    if (state.phase !== 'aim') return 'Подожди до начала хода.';
    if (![0, 1].includes(slot) || !id) return 'Ячейка пуста.';
    if (state.rewound) return 'После возврата хода сделай выстрел без предмета.';
    if (id === 'clock' && !NightEdit.history.available(state)) return 'На этом листе ещё нечего отменять.';
    if (id === 'scroll' && state.hp === 3) return 'Все три слова целы.';
    if (id === 'candle' && NightEdit.game.isFrozen(state)) return '«Закладка» уже остановила клякс.';
    if (id === 'feather' && state.perks.includes(NightEdit.perk.PIERCE)) return 'Уже действует «Золотое перо».';
    if (id === 'feather' && !state.foes.some(foe => foe.guard)) return 'На поле нет брони.';
    if (id === 'eraser' && !state.foes.some(erasable)) return 'Нет обычных клякс без брони.';
    return '';
  }

  function targetAt(state, id, x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    if (id === 'ink') {
      if (x < 36 || x > 284 || y < 18 || y > 168) return null;
      return { x: Math.round(x), y: Math.round(y) };
    }
    if (id === 'eraser') {
      const i = state.foes.findIndex(foe => erasable(foe) && Math.hypot(foe.x - x, foe.y - y) <= 14);
      if (i !== -1) return { x: state.foes[i].x, y: state.foes[i].y, index: i };
    }
    return null;
  }

  // Вклад предмета в общий прогноз. Все расстояния выражены в единицах пути луча.
  function preview(state, choice) {
    if (!choice) return null;
    const { slot, point } = choice;
    const id = state.inventory[slot];
    const error = reason(state, slot);
    if (error || choice.id !== id || id === 'clock') return { ready: false, error: error || 'Выбери предмет заново.' };
    const item = { slot, id, ready: true };
    if (!catalog[id].target) return item;
    const target = point && targetAt(state, id, point.x, point.y);
    if (!target) return { ...item, ready: false };
    const radius = NightEdit.enemies.blastRadius(state.perks);
    const hits = state.foes.map((foe, i) => {
      if (id === 'eraser') return i === target.index ? 0 : Infinity;
      const d = Math.hypot(foe.x - target.x, foe.y - target.y);
      return d <= radius ? delay * d / radius : Infinity;
    });
    return { ...item, target, radius, hits, ready: hits.some(Number.isFinite) };
  }

  return { erasable, reason, targetAt, preview };
})();
