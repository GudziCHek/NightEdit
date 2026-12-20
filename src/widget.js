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
      },
      privateContent: { nocturne: JSON.parse(JSON.stringify(state)) },
    })?.catch(() => {});
  }

  function read(data) {
    const v = data?.privateContent?.nocturne;
    if (!v || v.version !== 1 || !['aim', 'pick', 'end'].includes(v.phase)) return null;
    if (![0, 1, 2].includes(v.page) || ![0, 1, 2].includes(v.letter)) return null;
    if (![0, 1, 2, 3].includes(v.hp)) return null;
    if (!Number.isInteger(v.turn) || !Number.isInteger(v.run) || !Number.isInteger(v.round)) return null;
    if (!Number.isFinite(v.angle) || !Array.isArray(v.foes) || v.foes.length > 21) return null;
    const kinds = ['plain', 'bomb', 'split', 'small', 'swift', 'healer'];
    if (!v.foes.every(foe => Number.isFinite(foe?.x) && Number.isFinite(foe.y)
      && (foe.kind === undefined || kinds.includes(foe.kind)))) return null;
    if (!Array.isArray(v.perks) || v.perks.length !== v.page) return null;
    if (v.perks.some(n => ![0, 1, 2, 3].includes(n))) return null;
    if (v.phase === 'pick' && v.page === 2) return null;
    return JSON.parse(JSON.stringify(v));
  }

  function subscribe(onState) {
    window.addEventListener('openai:set_globals', event => {
      const data = event.detail?.globals?.widgetState;
      if (data) onState(data);
    });
  }

  return { save, read, subscribe, initial: () => read(window.openai?.widgetState) };
})();
