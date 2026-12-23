'use strict';

NightEdit.inventory = (() => {
  const { catalog, tiers, ids } = NightEdit.items;
  const { MIRROR, WIDE, PIERCE, FREEZE, TRIPLE, SEAL, FIRE, COLD } = NightEdit.perk;

  // Сначала выбираем редкость, затем один из доступных предметов этой редкости.
  function draw(pool, random, owned = [], vault = false) {
    const groups = Object.keys(tiers).filter(tier => pool.some(id => catalog[id].tier === tier));
    const weight = tier => tiers[tier].weight * (vault && tier === 'rare' ? 2 : 1);
    let ticket = random() * groups.reduce((sum, tier) => sum + weight(tier), 0);
    const tier = groups.find(name => (ticket -= weight(name)) < 0);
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
      const id = draw(pool, random, state.inventory, state.page === 1 && state.path === '1');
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
    else if (state.path === undefined) NightEdit.game.choosePower(state, state.reward.power);
    else {
      const next = state.follow?.[state.page];
      state.phase = 'fork';
      state.pendingPower = state.reward.power;
      state.reward = null;
      if (next !== undefined || state.branches <= state.page) enterRoom(state, Number(next || 0));
    }
    return true;
  }

  function enterRoom(state, choice) {
    if (state.phase !== 'fork' || ![0, 1].includes(choice) || (choice && state.branches <= state.page)) return false;
    state.path += choice;
    const power = state.pendingPower;
    delete state.pendingPower;
    NightEdit.game.choosePower(state, power);
    return true;
  }

  return { start, group, powers, offer, take, enterRoom };
})();
