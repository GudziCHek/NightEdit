'use strict';

// Переплётчик всегда первый в списке целей. Здоровье и замок живут в самой
// цели, а счётчики и намерения — в duel. Сид задаёт позиции после попаданий.
NightEdit.binder = (() => {
  const maxHP = 6;
  const phase = hp => hp > 3 ? 1 : 2;
  const pattern = seed => seed % 100;

  function position(seed, hp) {
    const roll = NightEdit.pages.random(pattern(seed), 9);
    let slot = Math.floor(roll() * 3);
    for (let i = maxHP; i > hp; i--) slot = (slot + 1 + Math.floor(roll() * 2)) % 3;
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

  function summon(intent, foes) {
    const busy = new Set(foes.filter(f => f.y === 90).map(f => f.x));
    let added = 0;
    for (let i = 0; i < 7 && foes.length < 5 && added < intent.types.length; i++) {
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
    const x = position(state.seed, maxHP);
    state.foes = [{ kind: 'binder', x, y: 46, guard: true, hp: maxHP, coldSpent: false }];
    state.angle = Math.sign(x - 160) * 28;
  }

  function resolve(state, aim, shot) {
    const foe = state.foes[0];
    const duel = shot.duel = { ...state.duel };
    const hit = aim.bossHit;
    shot.killed -= Number(hit);
    duel.slain += shot.killed;
    if (hit && foe.guard) duel.locks++;
    if (duel.thread && Number.isFinite(aim.cutAt)) {
      duel.threads++;
      shot.cut = true;
    }
    duel.thread = duel.wall = null;
    if (hit && foe.hp === 1) {
      // Последний удар завершает бой до движения врагов.
      shot.victory = true;
      shot.drops = 0;
      shot.steps.fill(0);
      duel.intent = null;
      shot.remaining = [];
      return;
    }
    if (state.duel.thread && !shot.cut) {
      shot.torn = true;
      shot.drops++;
    }
    const next = shot.remaining[0];
    if (hit) {
      shot.opened = next.hp === 3;
      next.guard = shot.opened;
      next.coldSpent = false;
      next.x = position(state.seed, next.hp);
      shot.lastEffect = Math.max(shot.lastEffect, aim.wounds[0] + 85);
    }
    // Лёд задерживает намерение один раз на каждый замок. Уже наложенный
    // эффект длится один выстрел независимо от заморозки.
    if (aim.chilled[0]) {
      shot.delayed = true;
      return;
    }
    const action = duel.intent;
    if (action.kind === 'summon') shot.summoned = summon(action, shot.remaining);
    else duel[action.kind] = { x: action.x, y: action.y };
    duel.seq++;
    duel.intent = announce(state.seed, duel.seq, next.hp, action.kind, shot.opened);
  }

  function mark(value) {
    return value && [36, 284].includes(value.x) && Number.isInteger(value.y)
      && value.y >= 28 && value.y <= 115;
  }

  function valid(duel, foes, ended) {
    if (!duel || !['locks', 'threads', 'slain'].every(id =>
      Number.isSafeInteger(duel[id]) && duel[id] >= 0) || duel.locks > 2) return false;
    const { intent, wall, thread, seq } = duel;
    if (!Number.isSafeInteger(seq) || seq < 0 || (wall && thread)
      || (wall !== null && !mark(wall)) || (thread !== null && !mark(thread))) return false;
    if (ended) return foes.length === 0 && !intent && !wall && !thread;
    if (intent?.kind === 'summon') {
      if (!Number.isInteger(intent.column) || intent.column < 0 || intent.column > 6
        || !Array.isArray(intent.types) || ![1, 2].includes(intent.types.length)
        || intent.types.some(id => !['plain', 'guard', 'bomb', 'swift'].includes(id))) return false;
    } else if (!['thread', 'wall'].includes(intent?.kind) || !mark(intent)) return false;
    const book = foes[0];
    return book?.kind === 'binder' && Number.isInteger(book.hp) && book.hp >= 1 && book.hp <= maxHP
      && [96, 160, 224].includes(book.x) && book.y === 46 && typeof book.guard === 'boolean'
      && foes.length <= 5 && foes.slice(1).every(f => ['plain', 'bomb', 'swift'].includes(f?.kind)
        && [64, 96, 128, 160, 192, 224, 256].includes(f.x) && [90, 118, 146].includes(f.y));
  }

  return { maxHP, phase, position, pattern, enter, resolve, valid, wallRadius: 18 };
})();
