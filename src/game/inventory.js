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

  function start(random = Math.random, floor = 1) {
    const bag = Array(NightEdit.relics.capacity(floor).items).fill(null);
    bag[0] = draw(['candle', 'eraser', 'ink', 'clock'], random);
    return bag;
  }

  function validSlot(state, slot) {
    return !state.clean && Number.isInteger(slot) && slot >= 0 && slot < state.inventory.length
      && slot < NightEdit.relics.limits(state).items;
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
    if (state.page === 2 ? power !== null : !NightEdit.blank.offers(state).includes(power)) return false;
    const choices = state.clean ? [] : rollLoot(state, power, random);
    state.reward = { power, choices };
    if (choices.length === 4) NightEdit.relics.use(state, 'key');
    state.audit?.offered.push(...choices);
    state.phase = 'loot';
    if (state.clean && (state.page<2 || state.trial)) return take(state,null);
    return true;
  }

  function poolFor(state, power) {
    return ids.filter(id => {
      if (state.inventory.every(held => held === id)) return false;
      if (id === 'feather') return power !== PIERCE && !state.perks.includes(PIERCE);
      if (id === 'scroll') return state.hp < NightEdit.relics.limits(state).words;
      return true;
    });
  }

  function rollLoot(state, power, random, previous) {
    const pool = poolFor(state, power);
    const choices = [];
    const size = !state.page && NightEdit.relics.has(state, 'key') ? 4 : 3;
    while (choices.length < size && pool.length) {
      // При обновлении в первую очередь показываем ещё не предложенные вещи.
      const fresh = previous ? pool.filter(id => !previous.includes(id)) : [];
      const id = draw(fresh.length ? fresh : pool, random, state.inventory, state.page === 1 && state.path === '1');
      choices.push(id);
      pool.splice(pool.indexOf(id), 1);
    }
    return choices;
  }

  function canRefresh(state) {
    return !state.clean && state.phase === 'loot' && state.page === 1 && state.path === '0' && !state.refreshed
      && poolFor(state, state.reward.power).length > 3;
  }

  function refresh(state) {
    if (!canRefresh(state)) return false;
    const { power, choices } = state.reward;
    const next = rollLoot(state, power, NightEdit.pages.random(state.seed, 106), choices);
    state.reward = { power, choices: next };
    state.audit?.offered.push(...next);
    state.refreshed = true;
    return true;
  }

  function canSwap(state) {
    return state.phase === 'loot' && state.page === 2 && state.path?.[1] === '0' && !state.exchange;
  }

  function canStudy(state) {
    return state.phase === 'loot' && state.page === 2 && NightEdit.relics.ready(state, 'academy') && !state.academy;
  }

  function hiddenPower(index, seed) {
    const offered = powers(index, seed);
    return group(index).find(id => !offered.includes(id));
  }

  function swap(state, index, power, study = false) {
    if (!(study ? canStudy(state) : canSwap(state)) || ![0, 1].includes(index) || !group(index).includes(power)
        || state.perks[index] === power || (study && hiddenPower(index, state.seed) !== power)) return false;
    state.originals ??= state.perks.slice();
    const change = { index, before: state.perks[index], after: power };
    if (study) {
      state.academy = change;
      NightEdit.relics.use(state, 'academy');
    } else state.exchange = change;
    state.perks[index] = power;
    return true;
  }

  // Полная сумка требует явного выбора ячейки. Отказ не меняет инвентарь.
  function take(state, id, slot = state.inventory.indexOf(null)) {
    if (state.phase !== 'loot' || !state.reward) return false;
    if (id !== null) {
      if (!state.reward.choices.includes(id) || !validSlot(state, slot)) return false;
      if (state.inventory[slot] === id || (state.inventory[slot] && state.inventory.includes(null))) return false;
      state.inventory[slot] = id;
      state.audit?.taken.push(id);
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

  return { start, validSlot, group, powers, offer, take, enterRoom, canRefresh, refresh, canSwap, canStudy, hiddenPower, swap };
})();
