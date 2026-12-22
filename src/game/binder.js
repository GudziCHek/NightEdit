'use strict';

// Переплётчик всегда первый в списке целей. Здоровье и замок живут в самой
// цели, а счётчики и намерения — в duel. Сид задаёт позиции после попаданий.
NightEdit.binder = (() => {
  const maxHP = 6;
  const health = hard => hard ? 12 : maxHP;
  const phase = (hp, hard = false) => hard ? 3 - Math.floor((hp - 1) / 4) : hp > 3 ? 1 : 2;
  const actions = duel => duel.combo || [duel.intent];
  const pattern = seed => seed % 100;

  function position(seed, hp, hard = false) {
    const roll = NightEdit.pages.random(pattern(seed), 9);
    let slot = Math.floor(roll() * 3);
    for (let i = health(hard); i > hp; i--) slot = (slot + 1 + Math.floor(roll() * 2)) % 3;
    return 96 + 64 * slot;
  }

  // Решение объявлено до выстрела. Промахи, предметы и Часы не бросают
  // жребий заново. Номер действия меняется только при его исполнении.
  function announce(seed, seq, hp, previous, opened) {
    const roll = NightEdit.pages.random(pattern(seed), 10 + seq);
    const side = roll() < .5 ? 36 : 284;
    let kind = previous === 'summon' ? 'thread' : 'summon';
    if (phase(hp) === 2) {
      if (opened || (previous !== 'wall' && roll() < .3)) kind = 'wall';
      else if (previous === 'wall' && roll() < .5) kind = 'thread';
    }
    if (kind === 'thread') {
      // Каждая игла достижима прямым лучом с обычного ползунка.
      const angle = 42 + Math.floor(roll() * 14);
      const y = Math.round(168 - 124 / Math.tan(angle * Math.PI / 180));
      return { kind, x: side, y };
    }
    if (kind === 'wall') return { kind, x: side, y: 44 + Math.floor(roll() * 5) * 16 };
    const pool = ['plain', 'plain', 'guard', 'bomb', 'swift'];
    const types = [pool[Math.floor(roll() * pool.length)]];
    if (phase(hp) === 2) types.push(types[0] === 'bomb' ? 'plain' : 'bomb');
    return { kind, types, column: Math.floor(roll() * 7) };
  }

  // В одной связке игла и стена занимают разные стороны. Для иглы
  // всегда остаётся прямой выстрел. Порядок задаётся сидом и номером хода.
  function combination(seed, seq, hp) {
    const roll = NightEdit.pages.random(pattern(seed), 400 + seq);
    const stage = phase(hp, true);
    const x = roll() < .5 ? 36 : 284;
    const angle = 42 + Math.floor(roll() * 14);
    const thread = { kind: 'thread', x, y: Math.round(168 - 124 / Math.tan(angle * Math.PI / 180)) };
    const wall = { kind: 'wall', x: 320 - x, y: 44 + Math.floor(roll() * 5) * 16 };
    const type = ['plain', 'bomb', 'plain', 'guard', 'swift'][Math.floor(roll() * 5)];
    const types = [type];
    if (stage > 1 && seq % 2 === 0) types.push(type === 'bomb' ? 'plain' : 'bomb');
    const summon = { kind: 'summon', column: Math.floor(roll() * 7), types };
    if (stage === 3 && seq % 3 === 1) {
      return [{ ...summon, types: ['plain', 'bomb'] }, { kind: 'curse' }, seq % 2 ? thread : wall];
    }
    if (seq % 4 === 1) return [thread, wall];
    if (seq % 4 === 3) return stage > 1 ? [summon, thread, wall] : [summon, thread];
    return [summon, wall];
  }

  function summon(intent, foes, hard) {
    const busy = new Set(foes.filter(f => f.y === 90).map(f => f.x));
    let added = 0;
    for (let i = 0; i < 7 && foes.length < (hard ? 9 : 5) && added < intent.types.length; i++) {
      const col = (intent.column + i) % 7;
      const x = 64 + col * 32;
      if (busy.has(x)) continue;
      const type = intent.types[added++];
      const guard = type === 'guard';
      foes.push({ x, y: 90, guard, kind: guard ? 'plain' : type, style: col % 2 });
    }
    return added;
  }

  function enter(state) {
    state.page = 3;
    state.round = 0;
    state.phase = 'aim';
    state.seal = state.perks.includes(NightEdit.perk.SEAL);
    state.previous = state.reward = null;
    state.rewound = false;
    state.encounters = [];
    state.duel = {
      locks: 0, threads: 0, slain: 0, seq: 0,
      thread: null, wall: null, intent: announce(state.seed, 0, maxHP),
    };
    const hp = health(state.hard);
    if (state.hard) {
      state.duel.combo = combination(state.seed, 0, hp);
      state.duel.intent = state.duel.combo[0];
    }
    const x = position(state.seed, hp, state.hard);
    state.foes = [{ kind: 'binder', x, y: 46, guard: true, hp, coldSpent: false, ...(state.hard ? { hard: true } : {}) }];
    state.angle = Math.sign(x - 160) * 28;
  }

  function resolve(state, aim, shot) {
    const foe = state.foes[0];
    const duel = shot.duel = { ...state.duel };
    const hit = aim.bossHit;
    shot.killed -= Number(hit);
    duel.slain += shot.killed;
    const unlocking = Number.isFinite(aim.unlockAt);
    if (unlocking) {
      shot.unlocked = true;
      duel.locks++;
      shot.lastEffect = Math.max(shot.lastEffect, aim.unlockAt + 95);
    }
    if (duel.thread && Number.isFinite(aim.cutAt)) {
      duel.threads++;
      shot.cut = true;
    }
    duel.thread = duel.wall = null;
    if (hit && !unlocking && foe.hp === 1) {
      // Последний удар завершает бой до движения врагов.
      shot.victory = true;
      shot.drops = 0;
      shot.steps.fill(0);
      duel.intent = null;
      delete duel.combo;
      shot.remaining = [];
      return;
    }
    if (state.duel.thread && !shot.cut) {
      shot.torn = true;
      shot.drops++;
    }
    const next = shot.remaining[0];
    if (unlocking) {
      next.guard = false;
      next.coldSpent = false;
    } else if (hit) {
      shot.opened = phase(next.hp, state.hard) !== phase(foe.hp, state.hard);
      next.guard = shot.opened;
      next.coldSpent = false;
      next.x = position(state.seed, next.hp, state.hard);
      shot.lastEffect = Math.max(shot.lastEffect, aim.wounds[0] + 85);
    }
    for (const f of shot.remaining) {
      if (f.curse && --f.curse === 0) {
        delete f.curse;
        f.kind = 'swift';
        f.guard = true;
        shot.transformed = true;
      }
    }
    // Лёд задерживает намерение один раз на каждый замок. Уже наложенный
    // эффект длится один выстрел независимо от заморозки.
    if (aim.chilled[0]) {
      shot.delayed = true;
      return;
    }
    for (const action of actions(duel)) {
      if (action.kind === 'summon') shot.summoned = summon(action, shot.remaining, state.hard);
      else if (action.kind === 'curse') {
        const victim = shot.remaining.slice(1).reverse().find(f => f.kind === 'plain' && !f.guard && !f.curse);
        if (victim) {
          victim.curse = 2;
          shot.cursed = victim;
        }
      } else duel[action.kind] = { x: action.x, y: action.y };
    }
    duel.seq++;
    if (state.hard) {
      duel.combo = combination(state.seed, duel.seq, next.hp);
      duel.intent = duel.combo[0];
    } else duel.intent = announce(state.seed, duel.seq, next.hp, duel.intent.kind, shot.opened);
  }

  function mark(value) {
    return value && [36, 284].includes(value.x) && Number.isInteger(value.y)
      && value.y >= 28 && value.y <= 115;
  }

  function validAction(action) {
    if (action?.kind === 'summon') {
      return Number.isInteger(action.column) && action.column >= 0 && action.column <= 6
        && Array.isArray(action.types) && [1, 2].includes(action.types.length)
        && action.types.every(id => ['plain', 'guard', 'bomb', 'swift'].includes(id));
    }
    return action?.kind === 'curse' || ['thread', 'wall'].includes(action?.kind) && mark(action);
  }

  function valid(duel, foes, ended, hard = false) {
    if (!duel || !['locks', 'threads', 'slain', 'seq'].every(id =>
      Number.isSafeInteger(duel[id]) && duel[id] >= 0) || duel.locks > (hard ? 3 : 2)) return false;
    const { intent, wall, thread, combo } = duel;
    if ((wall && thread && (!hard || wall.x === thread.x))
      || (wall !== null && !mark(wall)) || (thread !== null && !mark(thread))) return false;
    if (ended) return foes.length === 0 && !intent && !wall && !thread && !combo;
    if (hard) {
      if (!Array.isArray(combo) || ![2, 3].includes(combo.length) || !combo.every(validAction)
        || new Set(combo.map(a => a.kind)).size !== combo.length
        || JSON.stringify(intent) !== JSON.stringify(combo[0])) return false;
      const needle = combo.find(a => a.kind === 'thread');
      if (needle && combo.some(a => a.kind === 'wall' && a.x === needle.x)) return false;
    } else if (combo || !validAction(intent) || intent.kind === 'curse') return false;
    const book = foes[0];
    return book?.kind === 'binder' && !!book.hard === hard
      && Number.isInteger(book.hp) && book.hp >= 1 && book.hp <= health(hard)
      && [96, 160, 224].includes(book.x) && book.y === 46 && typeof book.guard === 'boolean'
      && foes.length <= (hard ? 9 : 5) && foes.slice(1).every(f => ['plain', 'bomb', 'swift'].includes(f?.kind)
        && (f.curse === undefined || hard && f.kind === 'plain' && !f.guard && [1, 2].includes(f.curse))
        && [64, 96, 128, 160, 192, 224, 256].includes(f.x) && [90, 118, 146].includes(f.y));
  }

  return { maxHP, health, phase, actions, position, pattern, enter, resolve, valid, wallRadius: 18 };
})();
