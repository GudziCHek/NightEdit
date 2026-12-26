'use strict';

NightEdit.game = (() => {
  const { mail } = NightEdit.content;
  const { FREEZE, SEAL } = NightEdit.perk;

  function newStats() {
    return { killed: 0, best: 0, explosions: 0, blocks: 0, used: [] };
  }

  function fillPage(state) {
    state.foes = NightEdit.pages.layout(state.seed, state.page, state.path, state.hard);
    state.seal = state.perks.includes(SEAL);
    delete state.clipUsed;
    delete state.embers;
    delete state.waxFreeze;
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

  function initial(run, letter, seed, hard) {
    const floor = 1;
    const state = { version: 1, run, letter, floor, page: 0, hp: NightEdit.relics.capacity(floor).words,
      turn: 0, round: 0, perks: [], powerFloors: [], relics: [], traces: NightEdit.relics.newLog() };
    if (hard) state.hard = true;
    state.seed = seed;
    state.stats = newStats();
    state.stats.losses = 0;
    return state;
  }

  // Уроки задают фиксированную позицию, независимо от кампании и её наград.
  function practice({ id, foes, perks = [], inventory = [null, null], angle = 0 }) {
    if (!id || !foes?.length || foes.some(f => f.kind === 'binder')) throw new TypeError('Нужен учебный лист');
    const state = initial(0, 0, 0, false);
    state.practice = id;
    state.foes = foes.map(f => ({ guard:false, ...f }));
    state.inventory = inventory.slice();
    state.perks = perks.slice();
    state.powerFloors = perks.map(() => 1);
    state.seal = perks.includes(NightEdit.perk.SEAL);
    state.angle = angle;
    state.phase = 'aim';
    state.encounters = [];
    return state;
  }

  function start(run = 0, letter = 0, seed = NightEdit.pages.next(), hard = false, clean = false) {
    const state = initial(run, letter, seed, hard);
    if(clean) state.clean=true;
    state.inventory = clean ? Array(NightEdit.relics.limits(state).items).fill(null) : NightEdit.inventory.start(NightEdit.pages.random(seed, 3), state.floor);
    state.audit = { start: state.inventory[0], offered: [], taken: [] };
    fillPage(state);
    return state;
  }

  // Меняем расстановку до первого выстрела. Сид, экипировка и письмо остаются.
  function setDifficulty(state, hard) {
    if (state.phase !== 'aim' || state.page || state.turn || state.rewound || state.practice || state.trial) return false;
    if (!!state.hard !== hard) {
      state.hard = hard;
      fillPage(state);
    }
    return true;
  }

  function restart(state, seed, hard = state.hard) {
    const letter = (state.letter + (state.hp === NightEdit.relics.limits(state).words ? 1 : 0)) % mail.length;
    return start(state.run + 1, letter, seed, hard, state.clean);
  }

  function replay(state, seed, repeat = false, clean = state.clean) {
    if (!Number.isInteger(seed) || seed < 0 || seed >= 1e9) return null;
    const fresh = start(state.run + 1, state.letter, seed, state.hard, clean);
    fresh.replay = true;
    fresh.relics = (state.relics || []).filter(id=>!clean || id!=='key');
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
    state.powerFloors = state.perks.map((_, i) => state.powerFloors?.[i] || state.floor || 1);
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
    return !!state.waxFreeze || state.perks.includes(FREEZE) && pageTurn(state) % 3 === 0;
  }

  // До конца анимации оставляем все кляксы на исходных местах.
  function beginShot(state, aim) {
    if (state.phase !== 'aim') return null;
    const { item } = aim;
    if (item && (state.clean || !item.ready || state.inventory[item.slot] !== item.id
        || NightEdit.itemUse.reason(state, item.slot))) return null;
    const freeze = isFrozen(state) || item?.id === 'candle' || item?.id === 'clock';
    const shot = NightEdit.enemies.planTurn(state.foes, aim.hits, freeze, aim.chilled, aim.wounds, aim.stripped,
      item?.id === 'clock', NightEdit.relics.ready(state, 'clip'));
    if (state.perks.includes(NightEdit.perk.FIRE)) {
      const spots = state.foes.filter((f, i) => f.kind === 'bomb' && Number.isFinite(aim.hits[i]));
      if (item?.id === 'ink') spots.push(item.target);
      shot.embers = spots.map(({ x, y }) => ({ x, y }));
    }
    shot.killed = aim.n;
    if (state.page === 2 && state.path?.[1] === '1' && state.round < 2) {
      shot.restored = state.foes.some((f, i) => f.kind === 'healer' && Number.isFinite(aim.hits[i]));
    }
    if (state.duel) {
      shot.stage = NightEdit.binder.phase(state.foes[0].hp, state.hard);
      NightEdit.binder.resolve(state, aim, shot);
    }
    shot.triggered = [];
    if (aim.rays.some(ray => ray.quill)) shot.triggered.push('quill');
    if (aim.rays[0].golden) shot.triggered.push('scarf');
    if (aim.shadow) shot.triggered.push('glass');
    if (shot.clipped >= 0 && !shot.victory) shot.triggered.push('clip');
    shot.autoCut = aim.sever;
    if (aim.wax) shot.lastEffect = Math.max(shot.lastEffect, aim.wax.at + 90);
    shot.saved = state.seal && shot.drops > 0 ? 1 : 0;
    shot.explosions = state.foes.filter((foe, i) => foe.kind === 'bomb' && Number.isFinite(aim.hits[i])).length
      + (item?.id === 'ink' ? 1 : 0);
    state.previous = NightEdit.history.capture(state, aim, shot);
    state.phase = 'flow';
    if (item) {
      state.inventory[item.slot] = null;
      if (!state.inventory.includes('clock')) state.previous = null;
      if (item.id === 'scroll') state.hp = Math.min(NightEdit.relics.limits(state).words, state.hp + 1);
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
    if (saved) state.waxFreeze = true;
    else delete state.waxFreeze;
    if (shot.embers?.length) state.embers = shot.embers;
    else delete state.embers;
    const lost = Math.min(state.hp, drops - saved);
    state.hp -= lost;
    NightEdit.relics.countShot(state, shot, lost);
    const stats = state.stats;
    if (state.audit) stats.losses += lost;
    stats.killed += shot.killed;
    stats.best = Math.max(stats.best, shot.killed);
    stats.blocks += shot.blocks;
    stats.explosions += shot.explosions;
    if (shot.used) stats.used.push(shot.used);
    if (state.trial && NightEdit.trials.byId(state.trial).limit) {
      NightEdit.trials.finish(state);
      if (state.phase==='flow') state.phase='aim';
      return;
    }
    if (state.hp === 0) state.phase = state.previous && state.inventory.includes('clock') ? 'chance' : 'end';
    else if (state.foes.length) state.phase = 'aim';
    else if (state.practice || state.page === 3) state.phase = 'end';
    else {
      state.phase = 'pick';
      if (state.page === 2) {
        if (state.workshop && state.hp < NightEdit.relics.limits(state).words) {
          state.hp++;
          state.mended = true;
        }
        NightEdit.inventory.offer(state, null);
      }
    }
    if (!['aim', 'chance'].includes(state.phase)) state.previous = null;
  }

  return { start, practice, setDifficulty, restart, replay, acceptLoss, choosePower, aimAt, beginShot, finishShot, pageTurn, isFrozen, newStats };
})();
