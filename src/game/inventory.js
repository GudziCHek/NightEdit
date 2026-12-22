'use strict';

NightEdit.inventory = (() => {
  const { catalog, tiers, ids } = NightEdit.items;
  const { MIRROR, WIDE, PIERCE, FREEZE, TRIPLE, SEAL, FIRE, COLD } = NightEdit.perk;

  // Сначала выбираем редкость, затем один из доступных предметов этой редкости.
  function draw(pool, random, owned = []) {
    const groups = Object.keys(tiers).filter(tier => pool.some(id => catalog[id].tier === tier));
    let ticket = random() * groups.reduce((sum, tier) => sum + tiers[tier].weight, 0);
    const tier = groups.find(name => (ticket -= tiers[name].weight) < 0);
    const group = pool.filter(id => catalog[id].tier === tier);
    const missing = group.filter(id => !owned.includes(id));
    const candidates = missing.length ? missing : group;
    return candidates[Math.floor(random() * candidates.length)];
  }

  function start(random = Math.random) {
    return [draw(['candle', 'eraser', 'ink', 'clock'], random), null];
  }

  function group(page) {
    return page === 0 ? [MIRROR, WIDE, TRIPLE, SEAL] : [PIERCE, FREEZE, FIRE, COLD];
  }

  function powers(page, seed) {
    const pool = group(page);
    const roll = NightEdit.pages.random(seed, 4 + page);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(roll() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, 3);
  }

  function offer(state, power, random = NightEdit.pages.random(state.seed, 6 + state.page)) {
    if (state.phase !== 'pick' || state.page > 2) return false;
    if (state.page === 2 ? power !== null : !powers(state.page, state.seed).includes(power)) return false;
    const pool = ids.filter(id => {
      if (state.inventory.every(held => held === id)) return false;
      if (id === 'feather') return power !== PIERCE && !state.perks.includes(PIERCE);
      if (id === 'scroll') return state.hp < 3;
      return true;
    });
    const choices = [];
    while (choices.length < 3) {
      const id = draw(pool, random, state.inventory);
      choices.push(id);
      pool.splice(pool.indexOf(id), 1);
    }
    state.reward = { power, choices };
    state.phase = 'loot';
    return true;
  }

  // Полная сумка требует явного выбора ячейки. Отказ не меняет инвентарь.
  function take(state, id, slot = state.inventory.indexOf(null)) {
    if (state.phase !== 'loot' || !state.reward) return false;
    if (id !== null) {
      if (!state.reward.choices.includes(id) || ![0, 1].includes(slot)) return false;
      if (state.inventory[slot] === id || (state.inventory[slot] && state.inventory.includes(null))) return false;
      state.inventory[slot] = id;
    }
    if (state.page === 2) NightEdit.binder.enter(state);
    else NightEdit.game.choosePower(state, state.reward.power);
    return true;
  }

  return { start, group, powers, offer, take };
})();
