'use strict';

// Необязательная интеграция исходного прототипа с виджетом ChatGPT.
NightEdit.widget = (() => {
  function save(state) {
    if (state.practice || state.trial) return;
    if (!window.openai?.setWidgetState || state.phase === 'flow') return;
    window.openai.setWidgetState({
      modelContent: {
        page: state.page + 1,
        words: state.hp,
        upgrades: state.perks.map(i => NightEdit.content.powers[i][0]),
        turns: state.turn,
        seed: state.seed,
        relics: (state.relics || []).map(id => NightEdit.relics.catalog[id].name),
        items: state.inventory.map(id => id ? NightEdit.items.catalog[id].name : null),
      },
      privateContent: { nocturne: JSON.parse(JSON.stringify(state)) },
    })?.catch(() => {});
  }

  function validFoes(foes, page, duel, won = false, hard = false) {
    const kinds = ['plain', 'bomb', 'split', 'small', 'swift', 'healer'];
    if (!Array.isArray(foes) || foes.length > 21) return false;
    if (page === 3) {
      kinds.push('binder');
      if (!NightEdit.binder.valid(duel, foes, won, hard)) return false;
    } else if (duel) return false;
    return foes.every(foe =>
      Number.isFinite(foe?.x) && Number.isFinite(foe.y)
      && (foe.mark === undefined || (hard && page < 3 && typeof foe.mark === 'string'
        && NightEdit.enemies.accepts(foe, foe.mark)
        && (foe.hp ?? 1) === (foe.mark === 'lasting' ? 2 : 1)))
      && (foe.quick === undefined || (foe.mark === 'rush' && typeof foe.quick === 'boolean'))
      && (foe.hp === undefined || (Number.isSafeInteger(foe.hp) && foe.hp > 0))
      && (foe.coldSpent === undefined || typeof foe.coldSpent === 'boolean')
      && (foe.kind === undefined || kinds.includes(foe.kind)));
  }

  function validItems(state) {
    const { ids } = NightEdit.items;
    const { inventory, previous, reward, rewound } = state;
    if (inventory !== undefined && (!Array.isArray(inventory) || inventory.length !== NightEdit.relics.limits(state).items
      || inventory.some(id => id !== null && !ids.includes(id)))) return false;
    if (rewound !== undefined && typeof rewound !== 'boolean') return false;
    if (previous != null && (!NightEdit.history.available(state) || !inventory?.includes('clock')
      || !validFoes(previous.foes, state.page, previous.duel, false, state.hard) || !Number.isFinite(previous.angle)
      || ![1, 2, 3].includes(previous.hp) || !Array.isArray(previous.steps)
      || previous.steps.length !== previous.foes.length
      || previous.steps.some(n => ![null, 0, 1, 2].includes(n)))) return false;
    if (state.phase !== 'loot') return reward == null;
    const powerOK = state.page === 2 ? reward?.power === null && !state.foes.length && state.hp > 0
      : state.page < 2 && NightEdit.inventory.group(state.page).includes(reward?.power);
    const size = state.clean ? 0 : !state.page && NightEdit.relics.has(state, 'key') ? 4 : 3;
    return powerOK
      && Array.isArray(reward.choices) && reward.choices.length === size
      && new Set(reward.choices).size === size && reward.choices.every(id => ids.includes(id));
  }

  function validCounters(stats) {
    return ['killed', 'best', 'explosions', 'blocks'].every(key => Number.isSafeInteger(stats?.[key]) && stats[key] >= 0);
  }

  function read(data) {
    const v = data?.privateContent?.nocturne;
    if (!v || v.trial !== undefined || v.practice !== undefined || v.version !== 1 || !['aim', 'pick', 'loot', 'fork', 'chance', 'end'].includes(v.phase)) return null;
    if (![0, 1, 2, 3].includes(v.page) || !Number.isInteger(v.letter) || !NightEdit.content.mail[v.letter]) return null;
    if (v.floor !== undefined && v.floor !== 1) return null;
    if (v.relics !== undefined && !NightEdit.relics.valid(v.relics, v.floor)) return null;
    if (!Number.isInteger(v.hp) || v.hp < 0 || v.hp > NightEdit.relics.limits(v).words) return null;
    if (v.path !== undefined) {
      const validPath = path => typeof path === 'string' && /^[01]{0,2}$/.test(path)
        && !path.slice(v.branches).includes('1');
      if (![0, 1, 2].includes(v.branches) || !validPath(v.path) || v.path.length !== Math.min(2, v.page)
          || (v.follow !== undefined && (!v.replay || !validPath(v.follow)))) return null;
    } else if (v.follow !== undefined || v.branches !== undefined) return null;
    if (v.phase === 'fork') {
      if (!(v.page < v.branches) || v.page > 1 || v.foes?.length || !v.hp
          || !NightEdit.blank.offers(v).includes(v.pendingPower)) return null;
    } else if (v.pendingPower !== undefined) return null;
    if ([v.workshop, v.mended, v.previous?.workshop].some(flag => flag !== undefined && typeof flag !== 'boolean')
        || ((v.workshop || v.mended || v.previous?.workshop) && v.path?.[1] !== '1')) return null;
    if (v.clean !== undefined && (v.clean !== true || !Array.isArray(v.inventory) || v.inventory.some(Boolean)
      || v.stats?.used?.length || v.relics?.includes('key') || v.previous || v.refreshed || v.rewound
      || v.audit?.start!==null || v.audit?.offered?.length || v.audit?.taken?.length
      || (v.phase==='loot' && v.page!==2))) return null;
    if (v.revised!==undefined && (!v.clean || v.revised!==true || v.page===0 || v.path?.[0]!=='0')) return null;
    if (v.refreshed !== undefined && (v.refreshed !== true || v.path?.[0] !== '0')) return null;
    if (v.exchange !== undefined) {
      const i = v.exchange?.index;
      if (v.path?.[1] !== '0' || ![0, 1].includes(i) || !NightEdit.inventory.group(i).includes(v.exchange.before)
        || v.exchange.before === (v.exchange.after ?? v.perks?.[i])
        || !NightEdit.inventory.group(i).includes(v.exchange.after ?? v.perks?.[i])) return null;
    }
    if (v.academy !== undefined) {
      const i = v.academy?.index;
      if (!NightEdit.relics.has(v, 'academy') || ![0, 1].includes(i) || !NightEdit.inventory.group(i).includes(v.academy.before)
          || v.academy.after !== NightEdit.inventory.hiddenPower(i, v.seed) || v.academy.before === v.academy.after) return null;
    }
    if (v.originals !== undefined && (!Array.isArray(v.originals) || v.originals.length !== 2
        || !v.originals.every((id, i) => NightEdit.inventory.group(i).includes(id)))) return null;
    if (v.powerFloors !== undefined && (!Array.isArray(v.powerFloors) || v.powerFloors.length > NightEdit.relics.limits(v).powers
        || v.powerFloors.some(n => n !== 1))) return null;
    if (v.relics?.length && !v.traces) return null;
    for (const data of [v, v.previous]) {
      if (data?.clipUsed !== undefined && typeof data.clipUsed !== 'boolean') return null;
      if (data?.traces !== undefined && !validTraces(data.traces, v.relics)) return null;
    }
    const ids = NightEdit.items.ids;
    const entries = (list, max) => Array.isArray(list) && list.length <= max && list.every(id => ids.includes(id));
    const natural = n => Number.isSafeInteger(n) && n >= 0;
    if (v.audit !== undefined && (!v.audit || !(v.clean && v.audit?.start===null) && !ids.includes(v.audit?.start)
      || !entries(v.audit.offered, NightEdit.relics.has(v, 'key') ? 13 : 12) || !entries(v.audit.taken, 3) || !natural(v.stats?.losses))) return null;
    if (v.previous?.losses !== undefined && !natural(v.previous.losses)) return null;
    for (const data of [v, v.previous]) {
      if (data?.waxFreeze !== undefined && typeof data.waxFreeze !== 'boolean') return null;
      if (data?.embers !== undefined && (!Array.isArray(data.embers) || data.embers.length > 21 ||
          data.embers.some(p => !Number.isFinite(p?.x) || !Number.isFinite(p.y)))) return null;
    }
    if (!Number.isInteger(v.turn) || !Number.isInteger(v.run) || !Number.isInteger(v.round)) return null;
    if (v.hard !== undefined && typeof v.hard !== 'boolean') return null;
    if (!Number.isFinite(v.angle) || !validFoes(v.foes, v.page, v.duel, v.phase === 'end' && v.hp > 0, v.hard) || !validItems(v)) return null;
    // В сохранениях до 0.2.2 истории встреч на листе нет.
    if (v.encounters !== undefined && (!Array.isArray(v.encounters)
      || v.encounters.length > NightEdit.bestiary.kinds.length
      || v.encounters.some(kind => !NightEdit.bestiary.kinds.includes(kind)))) return null;
    if (!Array.isArray(v.perks) || v.perks.length !== Math.min(v.page, 2)) return null;
    if (v.perks.some((n, i) => !NightEdit.inventory.group(i).includes(n))) return null;
    if (v.seed !== undefined && (!Number.isInteger(v.seed) || v.seed < 0 || v.seed >= 1e9)) return null;
    if (v.seal !== undefined && typeof v.seal !== 'boolean') return null;
    if (v.previous?.seal !== undefined && typeof v.previous.seal !== 'boolean') return null;
    if (v.previous?.counters !== undefined && !validCounters(v.previous.counters)) return null;
    if (v.stats !== undefined && (!validCounters(v.stats) || !Array.isArray(v.stats.used)
      || v.stats.used.length > (v.page === 3 ? 4 : 3) || v.stats.used.some(id => !NightEdit.items.ids.includes(id)))) return null;
    if (v.awards !== undefined && (!Array.isArray(v.awards) || v.awards.length > 3
      || v.awards.some(id => !['shot', 'speed', 'streak'].includes(id)))) return null;
    if (v.winStreak !== undefined && (!Number.isSafeInteger(v.winStreak) || v.winStreak < 0)) return null;
    if (v.replay !== undefined && typeof v.replay !== 'boolean') return null;
    if (v.phase === 'chance' && (v.hp !== 0 || !v.previous || !v.inventory?.includes('clock'))) return null;
    if (v.phase === 'pick' && v.page >= 2) return null;
    if (['metBinder', 'wonBinder'].some(k => v[k] !== undefined && typeof v[k] !== 'boolean')) return null;
    if (v.page === 3 && (v.seed === undefined || !v.inventory || !v.stats)) return null;
    const state = JSON.parse(JSON.stringify(v));
    // Не теряем само письмо, даже если повредился необязательный снимок.
    for(const frame of [state,state.previous]){
      if(!frame)continue;
      if(frame.imprint!==undefined && !NightEdit.impressions.read(frame.imprint)) delete frame.imprint;
      if(frame.ink!==undefined && (!frame.ink || typeof frame.ink!=='object' || Array.isArray(frame.ink)))delete frame.ink;
    }
    // Не выдаём новую случайную вещь при каждом восстановлении старого забега.
    state.inventory ??= [null, null];
    state.previous ??= null;
    state.reward ??= null;
    state.rewound ??= false;
    // Для уже начатого в 0.3.0 письма известна только часть истории.
    if (state.seed === undefined) {
      state.seed = 0;
      state.legacy = true;
    }
    state.stats ??= NightEdit.game.newStats();
    state.seal ??= false;
    state.floor ??= 1;
    state.powerFloors ??= state.perks.map(() => 1);
    state.relics ??= [];
    return state;
  }

  function validTraces(t, worn) {
    const ok = n => Number.isSafeInteger(n) && n >= 0;
    return Array.isArray(t?.phases) && t.phases.length === 3 && t.phases.every(ok)
      && ['thread', 'foes', 'feather', 'rewind', 'stop'].every(key => ok(t[key]))
      && t.used && typeof t.used === 'object' && !Array.isArray(t.used)
      && Object.entries(t.used).every(([id, n]) => worn?.includes(id) && ok(n));
  }

  function subscribe(onState) {
    window.addEventListener('openai:set_globals', event => {
      const data = event.detail?.globals?.widgetState;
      if (data) onState(data);
    });
  }

  return { save, read, subscribe, initial: () => read(window.openai?.widgetState) };
})();
