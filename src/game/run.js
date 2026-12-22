'use strict';

NightEdit.game = (() => {
  const { layouts, mail } = NightEdit.content;
  const { FREEZE } = NightEdit.perk;

  function fillPage(state) {
    const { slots: base, guards, types } = layouts[state.page];
    const slots = base.slice();
    if (state.run > 0) {
      for (let i = 0; i < 5; i++) {
        const a = Math.floor(Math.random() * slots.length);
        const row = Math.floor(slots[a] / 10);
        const b = row * 10 + Math.floor(Math.random() * 7);
        if (!slots.includes(b)) slots[a] = b;
      }
    }

    state.foes = slots.map((position, i) => ({
      x: 64 + 32 * (position % 10),
      y: 34 + 28 * Math.floor(position / 10),
      kind: types[base[i]] || 'plain',
      guard: guards.includes(base[i]),
      style: (i + state.page) % 2,
    }));
    state.angle = [52, -24, 36][state.page];
    state.round = 0;
    state.encounters = [];
    state.previous = null;
    state.reward = null;
    state.rewound = false;
    state.phase = 'aim';
  }

  function start(run = 0, letter = 0) {
    const state = { version: 1, run, letter, page: 0, hp: 3, turn: 0, round: 0, perks: [] };
    state.inventory = NightEdit.inventory.start();
    fillPage(state);
    return state;
  }

  function restart(state) {
    const letter = (state.letter + (state.hp === 3 ? 1 : 0)) % mail.length;
    return start(state.run + 1, letter);
  }

  function choosePower(state, index) {
    state.perks.push(index);
    state.page++;
    fillPage(state);
  }

  function aimAt(state, angle, choice = null) {
    state.angle = NightEdit.clamp(Math.round(angle * 2) / 2, -62, 62);
    return NightEdit.predict(state, choice);
  }

  // round — число завершённых ходов на листе, turn — за весь забег.
  function pageTurn(state) {
    return state.round + (state.phase === 'aim' || state.phase === 'flow' ? 1 : 0);
  }

  function isFrozen(state) {
    return state.perks.includes(FREEZE) && pageTurn(state) % 2 === 0;
  }

  // До конца анимации оставляем все кляксы на исходных местах.
  function beginShot(state, aim) {
    if (state.phase !== 'aim') return null;
    const { item } = aim;
    if (item && (!item.ready || state.inventory[item.slot] !== item.id
        || NightEdit.itemUse.reason(state, item.slot))) return null;
    const freeze = isFrozen(state) || item?.id === 'candle';
    const shot = NightEdit.enemies.planTurn(state.foes, aim.hits, freeze);
    state.previous = NightEdit.history.capture(state, aim, shot);
    state.phase = 'flow';
    if (item) {
      state.inventory[item.slot] = null;
      if (item.id === 'scroll') state.hp = Math.min(3, state.hp + 1);
      shot.used = item.id;
    }
    shot.blocks = aim.blocked.filter(Number.isFinite).length;
    return shot;
  }

  function finishShot(state, { remaining, drops }) {
    if (state.phase !== 'flow') return;
    state.rewound = false;
    // Сохраняем виды до снятия целей с поля, включая последний выстрел.
    state.encounters = NightEdit.bestiary.pageKinds(state);
    state.foes = remaining;
    state.turn++;
    state.round++;
    state.hp = Math.max(0, state.hp - drops);
    if (state.hp === 0) state.phase = 'end';
    else if (state.foes.length) state.phase = 'aim';
    else state.phase = state.page === 2 ? 'end' : 'pick';
    if (state.phase !== 'aim') state.previous = null;
  }

  return { start, restart, choosePower, aimAt, beginShot, finishShot, pageTurn, isFrozen };
})();
