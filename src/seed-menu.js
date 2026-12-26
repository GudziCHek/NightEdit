'use strict';

// Обе попытки выполняются по клику. В открытом dialog остальная страница
// инертна, поэтому временное поле должно принадлежать этому же окну.
NightEdit.copyText = async function copyText(text, parent, valid = () => true) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* В локальных файлах доступ к Clipboard API может быть закрыт. */ }
  if (!valid() || typeof document === 'undefined' || !document.execCommand) return false;
  const previous = document.activeElement;
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;font-size:16px';
  try {
    (parent || document.body).append(field);
    field.focus({ preventScroll: true });
    field.select();
    field.setSelectionRange(0, text.length);
    return document.execCommand('copy') === true;
  } catch { return false; }
  finally {
    field.remove();
    previous?.focus?.({ preventScroll: true });
  }
};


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

  function clearCopy() {
    stamp++;
    clearTimeout(hideCopy);
    copy.textContent = 'Копировать';
    copy.classList.toggle('copied', false);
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
    const wear = q('.seed-wear');
    wear.replaceChildren(new Option('Без реликвии', ''));
    for (const id of actions.relicBook.earned) if(!actions.clean() || id!=='key') wear.add(new Option(NightEdit.relics.catalog[id].name, id));
    wear.value = (state.phase === 'end' ? actions.relicBook.selected() : state.relics)?.[0] || '';
    if(!wear.value) wear.value='';
    q('.seed-relic').hidden = !actions.relicBook.earned.size;
    q('.seed-warning').textContent = state.phase === 'aim' && (state.turn || state.rewound)
      ? 'Новый забег заменит текущий. Незаконченное письмо не попадёт в статистику.'
      : 'Повторятся стартовый предмет и поля выбранного пути. Сверь сложность и комнаты в итогах.';
    if(actions.clean()) q('.seed-warning').textContent='Чистый лист · без предметов. '+(state.phase==='aim'?'Этот забег заменит текущий.':'Сид повторит поля выбранного пути.');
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
    const id = q('.seed-wear').value;
    actions.replay(seed, false, id ? [id] : []);
  });

  repeat.addEventListener('click', () => {
    const state = actions.state();
    if (state.phase === 'end' && !state.legacy) actions.replay(state.seed, true);
  });

  const live = q('.copy-live');
  const current = q('.copy-current');
  let liveTimer, sequence = 0;
  function showCode(state) {
    sequence++;
    clearTimeout(liveTimer);
    const code = formatSeed(state.seed);
    live.textContent = 'Сид · ' + code;
    current.textContent = 'Копировать сид · ' + code;
    live.hidden = current.hidden = !!state.legacy;
  }
  for (const button of [live, current]) {
    button.addEventListener('click', async () => {
      const state = actions.state();
      const code = formatSeed(state.seed);
      const dialog = button.closest('dialog');
      showCode(state);
      const id = sequence;
      const valid = () => id === sequence && actions.state() === state && (!dialog || dialog.open);
      const done = await NightEdit.copyText(code, dialog, valid);
      if (!valid()) return;
      clearTimeout(liveTimer);
      button.textContent = done ? '✓ Сид скопирован' : code;
      if (!done) {
        const range = document.createRange();
        range.selectNodeContents(button);
        window.getSelection()?.removeAllRanges();
        window.getSelection()?.addRange(range);
        if (dialog) q('.mode-message').textContent = 'Браузер заблокировал копирование. Сид выделен.';
      }
      liveTimer = setTimeout(() => showCode(state), done ? 2000 : 6500);
    });
  }
  copy.addEventListener('click', async () => {
    const state = actions.state();
    clearCopy();
    const request = stamp;
    const code = formatSeed(state.seed);
    let message;
    const copied = await NightEdit.copyText(code, null, () => stamp === request && actions.state() === state);
    if (copied) {
      message = 'Сид скопирован';
    } else {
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
    copy.textContent = copied ? '✓ Скопировано' : 'Скопируй вручную';
    copy.classList.toggle('copied', copied);
    if (copied) {
      hideCopy = setTimeout(clearCopy, 2000);
    }
  });

  function refresh(state) {
    clearCopy();
    showCode(state);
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
