'use strict';

// Открытие меню само по себе не выбирает письмо и не расходует сид.
// Текущий забег остаётся в памяти вкладки, пока открыт отдельный черновик.
NightEdit.createSession = function createSession({ pages, profile, chronicles, relicBook }) {
  let active = null;
  let lesson = null;
  let screen = 'menu';

  function play(state) {
    if (!state || state.practice || state.trial) throw new TypeError('Нужно состояние письма');
    active = state;
    lesson = null;
    screen = 'run';
    return active;
  }
  function start({ run = 0, seed, hard = profile.hard(), letter, clean = false } = {}) {
    const state = chronicles.start(run, seed ?? pages.next(), hard, letter, clean);
    relicBook.apply(state);
    return play(state);
  }
  function practice(spec) {
    const draft = NightEdit.game.practice(spec);
    lesson = spec;
    screen = 'lesson';
    return draft;
  }
  function menu() {
    lesson = null;
    screen = 'menu';
  }
  return {
    start, play, practice, menu, get screen() { return screen; },
    repeat: () => lesson && practice(lesson),
    resume: () => active && play(active),
  };
};
