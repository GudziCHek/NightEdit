'use strict';

// Необязательная интеграция исходного прототипа с виджетом ChatGPT.
NightEdit.widget = (() => {
  function save(state) {
    if (!window.openai?.setWidgetState || state.phase === 'flow') return;
    window.openai.setWidgetState({
      modelContent: {
        page: state.page + 1,
        words: state.hp,
        upgrades: state.perks.map(i => NightEdit.content.powers[i][0]),
        turns: state.turn,
        items: state.inventory.map(id => id ? NightEdit.items.catalog[id].name : null),
      },
      privateContent: { nocturne: JSON.parse(JSON.stringify(state)) },
    })?.catch(() => {});
  }

  function validFoes(foes) {
    const kinds = ['plain', 'bomb', 'split', 'small', 'swift', 'healer'];
    return Array.isArray(foes) && foes.length <= 21 && foes.every(foe =>
      Number.isFinite(foe?.x) && Number.isFinite(foe.y)
      && (foe.kind === undefined || kinds.includes(foe.kind)));
  }

  function validItems(state) {
    const { ids } = NightEdit.items;
    const { inventory, previous, reward, rewound } = state;
    if (inventory !== undefined && (!Array.isArray(inventory) || inventory.length !== 2
      || inventory.some(id => id !== null && !ids.includes(id)))) return false;
    if (rewound !== undefined && typeof rewound !== 'boolean') return false;
    if (previous != null && (!NightEdit.history.available(state) || !inventory?.includes('clock')
      || !validFoes(previous.foes) || !Number.isFinite(previous.angle)
      || ![1, 2, 3].includes(previous.hp) || !Array.isArray(previous.steps)
      || previous.steps.length !== previous.foes.length
      || previous.steps.some(n => ![null, 0, 1, 2].includes(n)))) return false;
    if (state.phase !== 'loot') return reward == null;
    return state.page < 2 && NightEdit.inventory.powers(state.page).includes(reward?.power)
      && Array.isArray(reward.choices) && reward.choices.length === 3
      && new Set(reward.choices).size === 3 && reward.choices.every(id => ids.includes(id));
  }

  function read(data) {
    const v = data?.privateContent?.nocturne;
    if (!v || v.version !== 1 || !['aim', 'pick', 'loot', 'end'].includes(v.phase)) return null;
    if (![0, 1, 2].includes(v.page) || ![0, 1, 2].includes(v.letter)) return null;
    if (![0, 1, 2, 3].includes(v.hp)) return null;
    if (!Number.isInteger(v.turn) || !Number.isInteger(v.run) || !Number.isInteger(v.round)) return null;
    if (!Number.isFinite(v.angle) || !validFoes(v.foes) || !validItems(v)) return null;
    // В сохранениях до 0.2.2 истории встреч на листе нет.
    if (v.encounters !== undefined && (!Array.isArray(v.encounters)
      || v.encounters.length > NightEdit.bestiary.kinds.length
      || v.encounters.some(kind => !NightEdit.bestiary.kinds.includes(kind)))) return null;
    if (!Array.isArray(v.perks) || v.perks.length !== v.page) return null;
    if (v.perks.some(n => ![0, 1, 2, 3].includes(n))) return null;
    if (v.phase === 'pick' && v.page === 2) return null;
    const state = JSON.parse(JSON.stringify(v));
    // Не выдаём новую случайную вещь при каждом восстановлении старого забега.
    state.inventory ??= [null, null];
    state.previous ??= null;
    state.reward ??= null;
    state.rewound ??= false;
    return state;
  }

  function subscribe(onState) {
    window.addEventListener('openai:set_globals', event => {
      const data = event.detail?.globals?.widgetState;
      if (data) onState(data);
    });
  }

  return { save, read, subscribe, initial: () => read(window.openai?.widgetState) };
})();
