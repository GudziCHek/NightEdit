'use strict';

NightEdit.game = (() => {
  const { layouts, mail } = NightEdit.content;
  const { FREEZE } = NightEdit.perk;

  function fillPage(state) {
    const [base, guards] = layouts[state.page];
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
      guard: guards.includes(base[i]),
      style: (i + state.page) % 2,
    }));
    state.angle = [52, -24, 36][state.page];
    state.round = 0;
    state.phase = 'aim';
  }

  function start(run = 0, letter = 0) {
    const state = { version: 1, run, letter, page: 0, hp: 3, turn: 0, round: 0, perks: [] };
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

  function aimAt(state, angle) {
    state.angle = NightEdit.clamp(Math.round(angle * 2) / 2, -62, 62);
    return NightEdit.predict(state);
  }

  // До конца анимации оставляем все кляксы на исходных местах.
  function beginShot(state, aim) {
    const freeze = state.perks.includes(FREEZE) && state.round % 2 === 1;
    state.phase = 'flow';
    const remaining = state.foes.filter((_, i) => !Number.isFinite(aim.hits[i]));
    const drops = freeze ? 0 : remaining.filter(foe => foe.y >= 146).length;
    return { freeze, remaining, drops };
  }

  function finishShot(state, { freeze, remaining, drops }) {
    state.foes = remaining
      .map(foe => ({ ...foe, y: foe.y + (freeze ? 0 : 28) }))
      .filter(foe => foe.y < 168);
    state.turn++;
    state.round++;
    state.hp = Math.max(0, state.hp - drops);
    if (state.hp === 0) state.phase = 'end';
    else if (state.foes.length) state.phase = 'aim';
    else state.phase = state.page === 2 ? 'end' : 'pick';
  }

  return { start, restart, choosePower, aimAt, beginShot, finishShot };
})();
