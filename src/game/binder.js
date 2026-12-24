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
  const limits = [4, 6, 8];
  const minimum = [1, 2, 4];
  const scarRadius = 8;
  const capacity = (hp, hard) => hard ? limits[phase(hp, true) - 1] : 4;

  function combination(seed, seq, hp, scars = [], beat = 0, streak = 0) {
    const roll = NightEdit.pages.random(pattern(seed), 400 + seq);
    const stage = phase(hp, true);
    const x = roll() < .5 ? 36 : 284;
    // У иглы своя область над зоной постоянных разрывов.
    const angle = 42 + Math.floor(roll() * (stage === 3 ? 11 : 14));
    const thread = { kind: 'thread', x, y: Math.round(168 - 124 / Math.tan(angle * Math.PI / 180)) };
    const wall = { kind: 'wall', x: 320 - x, y: 44 + Math.floor(roll() * 5) * 16 };
    const low = minimum[stage - 1];
    const count = low + Math.floor(roll() * (limits[stage - 1] - low + 1));
    const column = Math.floor(roll() * 7);
    const types = [];
    // В большой волне Бомбы дают возможность расчистить сразу несколько клеток.
    for (let i = 0; i < count; i++) {
      const kind = ['plain', 'guard', 'plain', 'swift', 'bomb'][Math.floor(roll() * 5)];
      types.push(count > 1 && i % 3 === 1 ? 'bomb' : i === 0 && stage === 3 ? 'plain' : kind);
    }
    const summon = { kind: 'summon', column, types };
    if (stage === 3) {
      // После двух исполненных Нитей даём ход на расчистку. Разрыв имеет свой срок.
      if (streak >= 2 && !(scars.length < 2 && beat % 2 === 1)) return [summon, { kind: 'curse' }, wall];
      if (beat % 4 === 0) return [summon, { kind: 'curse' }, thread];
      if (scars.length < 2 && beat % 2 === 1) {
        const side = scars.length ? 320 - scars[0].x : x;
        const scar = { kind: 'scar', x: side, y: 87 + Math.floor(roll() * 3) * 4 };
        return [summon, scar, { ...wall, x: 320 - side }];
      }
      return beat % 4 === 2 ? [thread, wall, { kind: 'curse' }] : [summon, thread, wall];
    }
    if (seq % 4 === 1) return [thread, wall];
    if (seq % 4 === 3) return stage > 1 ? [summon, thread, wall] : [summon, thread];
    return [summon, wall];
  }

  function summon(intent, foes, hard, hp) {
    const limit = capacity(hp, hard);
    let added = 0;
    // Семь колонок, поэтому для восьмой цели и неподвижных волн нужен ещё один ряд.
    for (const y of hard ? [90, 118] : [90]) {
      const busy = new Set(foes.filter(f => f.y === y).map(f => f.x));
      for (let i = 0; i < 7 && foes.length <= limit && added < intent.types.length; i++) {
        const col = (intent.column + i) % 7;
        const x = 64 + col * 32;
        if (busy.has(x)) continue;
        const type = intent.types[added++];
        const guard = type === 'guard';
        foes.push({ x, y, guard, kind: guard ? 'plain' : type, style: col % 2 });
      }
    }
    return added;
  }

  // Одна геометрия для прицела, отрисовки и сохранений. Без span действует
  // короткая Запретная правка, в том числе в старых незавершённых боях.
  const wallRadius = 18;
  function wallBounds(wall) {
    if (wall.span === 'full') return [18, 168];
    if (wall.span === 'upper') return [18, 93];
    if (wall.span === 'lower') return [93, 168];
    return [wall.y - wallRadius, wall.y + wallRadius];
  }

  function prepare(state, duel, hp) {
    duel.combo = combination(state.seed, duel.seq, hp, duel.scars, duel.beat, duel.streak);
    const wall = duel.combo.find(a => a.kind === 'wall');
    const stage = phase(hp, true);
    if (wall && stage >= 2) {
      // Не накладываем полный запрет во время появления разрыва или сразу
      // после полного запрета. Игла всегда на противоположной стороне.
      const full = stage === 3 && duel.wall?.span !== 'full' && !duel.combo.some(a => a.kind === 'scar');
      const span = full ? 'full' : wall.y < 76 ? 'upper' : 'lower';
      const next = { ...wall, span };
      const needle = duel.combo.find(a => a.kind === 'thread');
      const scars = (duel.scars || []).concat(duel.combo.filter(a => a.kind === 'scar'));
      if (NightEdit.canReflect(next, scars, needle)) wall.span = span;
    }
    duel.intent = duel.combo[0];
  }

  function enter(state) {
    state.page = 3;
    state.round = 0;
    delete state.clipUsed;
    delete state.embers;
    delete state.waxFreeze;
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
      state.duel.streak = 0;
      state.duel.beat = 0;
      state.duel.scars = [];
      prepare(state, state.duel, hp);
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
    const stop = aim.item?.id === 'clock';
    if (!stop || shot.cut) duel.thread = null;
    if (!stop) duel.wall = null;
    if (hit && !unlocking && foe.hp === 1) {
      // Последний удар завершает бой до движения врагов.
      shot.victory = true;
      shot.drops = 0;
      shot.steps.fill(0);
      duel.intent = duel.wall = duel.thread = null;
      duel.scars = [];
      delete duel.combo;
      shot.remaining = [];
      return;
    }
    if (!stop && state.duel.thread && !shot.cut) {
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
    if (state.hard && shot.opened) duel.beat = 0;
    if (stop) {
      shot.stopped = true;
      if (state.hard && shot.opened) prepare(state, duel, next.hp);
      return;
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
      if (action.kind === 'summon') shot.summoned = summon(action, shot.remaining, state.hard, foe.hp);
      else if (action.kind === 'scar') {
        shot.scar = { x: action.x, y: action.y };
        duel.scars = [...(duel.scars || []), shot.scar];
      }
      else if (action.kind === 'curse') {
        const victim = shot.remaining.slice(1).reverse().find(f => f.kind === 'plain' && !f.guard && !f.curse);
        if (victim) {
          victim.curse = 2;
          shot.cursed = victim;
        }
      } else {
        const mark = { x: action.x, y: action.y };
        if (action.kind === 'wall' && action.span) mark.span = action.span;
        duel[action.kind] = mark;
      }
    }
    if (state.hard) duel.streak = actions(duel).some(a => a.kind === 'thread') ? (duel.streak || 0) + 1 : 0;
    duel.seq++;
    if (state.hard) {
      // В начатом до 0.4.4 бою могло остаться больше прислужников, чем разрешает фаза.
      // Дожидаемся освобождения мест, не стирая цели из сохранения.
      if (!shot.opened && (duel.beat !== undefined || shot.remaining.length <= 1 + capacity(next.hp, true))) {
        duel.beat = (duel.beat ?? 0) + 1;
      }
      prepare(state, duel, next.hp);
    } else duel.intent = announce(state.seed, duel.seq, next.hp, duel.intent.kind, shot.opened);
  }

  function mark(value) {
    return value && [36, 284].includes(value.x) && Number.isInteger(value.y)
      && value.y >= 28 && value.y <= 115;
  }

  function validWall(wall, hard) {
    return mark(wall) && (wall.span === undefined || hard && ['upper', 'lower', 'full'].includes(wall.span));
  }

  function validAction(action, hard = false) {
    if (action?.kind === 'summon') {
      return Number.isInteger(action.column) && action.column >= 0 && action.column <= 6
        && Array.isArray(action.types) && action.types.length > 0 && action.types.length <= (hard ? 8 : 2)
        && action.types.every(id => ['plain', 'guard', 'bomb', 'swift'].includes(id));
    }
    if (action?.kind === 'scar') return hard && mark(action) && [87, 91, 95].includes(action.y);
    if (action?.kind === 'wall') return validWall(action, hard);
    return action?.kind === 'curse' || action?.kind === 'thread' && mark(action);
  }

  function valid(duel, foes, ended, hard = false) {
    if (!duel || !['locks', 'threads', 'slain', 'seq'].every(id =>
      Number.isSafeInteger(duel[id]) && duel[id] >= 0) || duel.locks > (hard ? 3 : 2)) return false;
    const { intent, wall, thread, combo } = duel;
    if ((wall && thread && (!hard || wall.x === thread.x))
      || (wall !== null && !validWall(wall, hard)) || (thread !== null && !mark(thread))) return false;
    if (duel.streak !== undefined && (!hard || ![0, 1, 2].includes(duel.streak)
        || (duel.streak === 2 && Array.isArray(combo) && combo.some(a => a?.kind === 'thread')))) return false;
    if (duel.beat !== undefined && (!hard || !Number.isSafeInteger(duel.beat) || duel.beat < 0)) return false;
    const scars = duel.scars ?? [];
    if (!Array.isArray(scars) || scars.length > (hard ? 2 : 0) || !scars.every(s => mark(s) && [87, 91, 95].includes(s.y))
        || new Set(scars.map(s => s.x)).size !== scars.length) return false;
    if (ended) return foes.length === 0 && !intent && !wall && !thread && !combo;
    if (hard) {
      if (!Array.isArray(combo) || ![2, 3].includes(combo.length) || !combo.every(action => validAction(action, true))
        || new Set(combo.map(a => a.kind)).size !== combo.length
        || JSON.stringify(intent) !== JSON.stringify(combo[0])) return false;
      if (duel.beat !== undefined) {
        const stage = phase(foes[0]?.hp, true);
        const wave = combo.find(a => a.kind === 'summon');
        const scar = combo.find(a => a.kind === 'scar');
        if (stage === 1 && combo.length !== 2 || stage === 3 && combo.length !== 3
          || stage !== 3 && (scars.length || scar || combo.some(a => a.kind === 'curse'))
          || scar && scars.some(s => s.x === scar.x)
          || wave && (wave.types.length < minimum[stage - 1] || wave.types.length > limits[stage - 1])
          || foes.length > 1 + limits[stage - 1]) return false;
      }
      const stage = phase(foes[0]?.hp, true);
      const barrier = combo.find(a => a.kind === 'wall');
      if (stage === 1 && (wall?.span || barrier?.span)
        || stage !== 3 && (wall?.span === 'full' || barrier?.span === 'full')
        || wall?.span === 'full' && barrier?.span === 'full') return false;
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

  return { maxHP, health, phase, actions, position, pattern, enter, resolve, valid, capacity, scarRadius, wallRadius, wallBounds };
})();
