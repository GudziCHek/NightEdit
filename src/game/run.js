'use strict';

NightEdit.game = (() => {
  const { mail } = NightEdit.content;
  const { FREEZE, SEAL } = NightEdit.perk;

  function newStats() {
    return { killed: 0, best: 0, explosions: 0, blocks: 0, used: [] };
  }

  function fillPage(state) {
    state.foes = NightEdit.pages.layout(state.seed, state.page, state.path);
    state.seal = state.perks.includes(SEAL);
    state.angle = [52, -24, 36][state.page];
    state.round = 0;
    state.encounters = [];
    state.previous = null;
    state.reward = null;
    state.rewound = false;
    state.phase = 'aim';
    // Не оставляем прицел на пустом направлении после перемешивания.
    if (!NightEdit.predict(state).n) {
      for (let half = 0; half <= 124; half++) {
        state.angle = half / 2;
        if (NightEdit.predict(state).n) break;
        if (!half) continue;
        state.angle = -state.angle;
        if (NightEdit.predict(state).n) break;
      }
    }
  }

  function start(run = 0, letter = 0, seed = NightEdit.pages.next(), hard = false) {
    const state = { version: 1, run, letter, page: 0, hp: 3, turn: 0, round: 0, perks: [] };
    if (hard) state.hard = true;
    state.seed = seed;
    state.stats = newStats();
    state.inventory = NightEdit.inventory.start(NightEdit.pages.random(seed, 3));
    fillPage(state);
    return state;
  }

  function restart(state, seed, hard = state.hard) {
    const letter = (state.letter + (state.hp === 3 ? 1 : 0)) % mail.length;
    return start(state.run + 1, letter, seed, hard);
  }

  function replay(state, seed, repeat = false) {
    if (!Number.isInteger(seed) || seed < 0 || seed >= 1e9) return null;
    const fresh = start(state.run + 1, state.letter, seed, state.hard);
    fresh.replay = true;
    if (state.path !== undefined) {
      fresh.branches = state.branches;
      fresh.path = '';
      if (repeat) fresh.follow = state.path;
    }
    return fresh;
  }

  function acceptLoss(state) {
    if (state.phase !== 'chance') return false;
    state.previous = null;
    state.phase = 'end';
    return true;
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
    const shot = NightEdit.enemies.planTurn(state.foes, aim.hits, freeze, aim.chilled, aim.wounds);
    shot.killed = aim.n;
    if (state.page === 2 && state.path?.[1] === '1' && state.round < 2) {
      shot.restored = state.foes.some((f, i) => f.kind === 'healer' && Number.isFinite(aim.hits[i]));
    }
    if (state.duel) NightEdit.binder.resolve(state, aim, shot);
    shot.saved = state.seal && shot.drops > 0 ? 1 : 0;
    shot.explosions = state.foes.filter((foe, i) => foe.kind === 'bomb' && Number.isFinite(aim.hits[i])).length
      + (item?.id === 'ink' ? 1 : 0);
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

  function finishShot(state, shot) {
    const { remaining, drops, saved } = shot;
    if (state.phase !== 'flow') return;
    state.rewound = false;
    // Сохраняем виды до снятия целей с поля, включая последний выстрел.
    state.encounters = NightEdit.bestiary.pageKinds(state);
    state.foes = remaining;
    if (shot.duel) state.duel = shot.duel;
    if (shot.restored) state.workshop = true;
    state.turn++;
    state.round++;
    if (saved) state.seal = false;
    state.hp = Math.max(0, state.hp - drops + saved);
    const stats = state.stats;
    stats.killed += shot.killed;
    stats.best = Math.max(stats.best, shot.killed);
    stats.blocks += shot.blocks;
    stats.explosions += shot.explosions;
    if (shot.used) stats.used.push(shot.used);
    if (state.hp === 0) state.phase = state.previous && state.inventory.includes('clock') ? 'chance' : 'end';
    else if (state.foes.length) state.phase = 'aim';
    else if (state.page === 3) state.phase = 'end';
    else {
      state.phase = 'pick';
      if (state.page === 2) {
        if (state.workshop && state.hp < 3) {
          state.hp++;
          state.mended = true;
        }
        NightEdit.inventory.offer(state, null);
      }
    }
    if (!['aim', 'chance'].includes(state.phase)) state.previous = null;
  }

  return { start, restart, replay, acceptLoss, choosePower, aimAt, beginShot, finishShot, pageTurn, isFrozen, newStats };
})();
