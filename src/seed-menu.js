'use strict';

NightEdit.createSeedMenu = function createSeedMenu(q, actions) {
  const { parseSeed, formatSeed } = NightEdit.pages;
  const panel = q('.seed-panel');
  const input = q('#seed-input');
  const error = q('.seed-error');
  const open = q('.seed-open');
  const copy = q('.copy-seed');
  const repeat = q('.repeat-seed');
  const status = q('.copy-status');

  let hideCopy;
  let stamp = 0;
  let fade;

  function clearCopy() {
    stamp++;
    clearTimeout(hideCopy);
    fade?.cancel();
    status.hidden = true;
    status.textContent = '';
  }

  function reset() {
    input.removeAttribute('aria-invalid');
    error.hidden = true;
  }

  open.addEventListener('click', () => {
    const state = actions.state();
    if (!['aim', 'end'].includes(state.phase)) return;
    reset();
    input.value = '';
    q('.seed-warning').textContent = state.phase === 'aim' && (state.turn || state.rewound)
      ? 'Новый забег заменит текущий. Незаконченное письмо не попадёт в статистику.'
      : 'Поля и стартовый предмет повторятся. Находки в Архиве сохранятся.';
    panel.showModal();
    input.focus();
  });
  input.addEventListener('input', reset);
  q('.seed-close').addEventListener('click', () => panel.close());
  q('.seed-form').addEventListener('submit', event => {
    event.preventDefault();
    const seed = parseSeed(input.value);
    if (seed === null) {
      input.setAttribute('aria-invalid', 'true');
      error.hidden = false;
      error.textContent = 'Нужны ровно 9 цифр. Сохрани нули в начале сида.';
      input.focus();
      return;
    }
    panel.close();
    actions.replay(seed);
  });

  repeat.addEventListener('click', () => {
    const state = actions.state();
    if (state.phase === 'end' && !state.legacy) actions.replay(state.seed);
  });

  copy.addEventListener('click', async () => {
    const state = actions.state();
    clearCopy();
    const request = stamp;
    const code = formatSeed(state.seed);
    let message;
    let copied = false;
    try {
      await navigator.clipboard.writeText(code);
      copied = true;
      message = 'Сид скопирован';
    } catch {
      if (stamp !== request || actions.state() !== state) return;
      // При открытии с диска браузер может запретить доступ к буферу.
      const selection = window.getSelection?.();
      if (selection) {
        const range = document.createRange();
        range.selectNodeContents(q('.seed-number'));
        selection.removeAllRanges();
        selection.addRange(range);
      }
      message = 'Скопируй девять цифр вручную';
    }
    if (stamp !== request || actions.state() !== state) return;
    status.hidden = false;
    status.textContent = message;
    if (copied) {
      if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        fade = status.animate?.([{ opacity: 1 }, { opacity: 0 }], { delay: 1700, duration: 300, fill: 'forwards' });
      }
      hideCopy = setTimeout(clearCopy, 2000);
    }
  });

  function refresh(state) {
    clearCopy();
    open.disabled = !['aim', 'end'].includes(state.phase);
    open.textContent = state.replay ? 'Повтор · ' + formatSeed(state.seed) : 'По сиду';
    open.classList.toggle('is-replay', !!state.replay);
    if (state.phase !== 'end') return;
    const label = state.replay ? 'Повтор · ' : 'Сид · ';
    const digits = document.createElement('span');
    digits.className = 'seed-number';
    digits.textContent = formatSeed(state.seed);
    const line = q('.seed');
    if (state.legacy) line.textContent = 'Забег из 0.3.0';
    else line.replaceChildren(label, digits);
    q('.result-code').textContent = line.textContent;
    copy.hidden = repeat.hidden = !!state.legacy;
  }

  return { refresh, lock() { open.disabled = true; } };
};
