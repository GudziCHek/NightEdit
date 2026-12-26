'use strict';

NightEdit.history = (() => {
  // Один снимок без инвентаря, самого снимка и локальных записей Архива.
  function capture(state, aim, shot) {
    if (!state.inventory.includes('clock')) return null;
    const { page, turn, round, hp, angle, foes } = state;
    return {
      page, turn, round, hp, angle, seal: state.seal,
      workshop: !!state.workshop, waxFreeze: !!state.waxFreeze, embers: state.embers,
      losses: state.stats.losses, clipUsed: !!state.clipUsed, traces: state.traces,
      duel: state.duel ? JSON.parse(JSON.stringify(state.duel)) : null,
      counters: {
        killed: state.stats.killed, best: state.stats.best,
        explosions: state.stats.explosions, blocks: state.stats.blocks,
      },
      foes: foes.map(foe => ({ ...foe })),
      steps: shot.steps.map((n, i) => Number.isFinite(aim.hits[i]) ? null : n),
    };
  }

  function available(state) {
    const last = state.previous;
    return (state.phase === 'aim' || state.phase === 'chance') && !state.rewound && last?.page === state.page
      && last.turn + 1 === state.turn && last.round + 1 === state.round;
  }

  function rewind(state, slot) {
    if (!available(state) || !NightEdit.inventory.validSlot(state, slot) || state.inventory[slot] !== 'clock') return false;
    const { foes, hp, turn, round, angle } = state.previous;
    for (const field of ['ink','imprint']) {
      if(state.previous[field]) state[field]=state.previous[field];
      else delete state[field];
    }
    if (state.previous.workshop) state.workshop = true;
    else delete state.workshop;
    if (state.previous.waxFreeze) state.waxFreeze = true;
    else delete state.waxFreeze;
    if (state.previous.embers) state.embers = state.previous.embers;
    else delete state.embers;
    if (state.previous.losses !== undefined) state.stats.losses = state.previous.losses;
    if (state.previous.clipUsed) state.clipUsed = true;
    else delete state.clipUsed;
    if (state.traces && state.previous.traces) {
      state.traces = { ...state.previous.traces, stop: state.traces.stop, rewind: state.traces.rewind + 1 };
    }
    state.seal = state.previous.seal ?? false;
    if (state.previous.duel) state.duel = state.previous.duel;
    Object.assign(state.stats, state.previous.counters);
    state.stats.used.push('clock');
    state.inventory[slot] = null;
    state.encounters = NightEdit.bestiary.pageKinds(state);
    Object.assign(state, { foes, hp, turn, round, angle, phase: 'aim', previous: null, rewound: true });
    return true;
  }

  return { capture, available, rewind };
})();
