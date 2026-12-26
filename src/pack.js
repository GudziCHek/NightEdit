'use strict';

// Сумка урока и сумка забега используют одни и те же ячейки.
NightEdit.packSlots = function packSlots(slots) {
  const { catalog, tiers } = NightEdit.items;
  function decorate(button, id) {
    const item = catalog[id];
    const icon = document.createElement('canvas');
    icon.width = icon.height = 26;
    icon.setAttribute('aria-hidden', 'true');
    icon.dataset.item=id;
    NightEdit.drawItem(icon, id);
    const title = document.createElement('strong');
    title.textContent = item.name;
    const tier = document.createElement('small');
    tier.textContent = tiers[item.tier].name;
    button.dataset.tier = item.tier;
    button.append(icon, title, tier);
  }

  function refresh(state) {
    slots.forEach((button, i) => {
      const id = state.inventory[i];
      const key = document.createElement('kbd');
      key.textContent = i + 1;
      key.className = 'desk';
      button.replaceChildren(key);
      button.classList.remove('spent', 'unavailable');
      const useful = id === 'feather' && state.duel?.thread
        || id === 'eraser' && state.foes.some(f => f.curse && NightEdit.itemUse.erasable(f));
      button.classList.toggle('thread-ready', !!useful && !NightEdit.itemUse.reason(state, i));
      button.setAttribute('aria-pressed', 'false');
      button.disabled = !id || state.phase !== 'aim';
      button.dataset.tier = '';
      if (!id) {
        button.append('Пусто');
        button.title = 'Ячейка ' + (i + 1) + ' пуста';
      } else {
        decorate(button, id);
        const reason = NightEdit.itemUse.reason(state, i);
        button.title = [catalog[id].name, catalog[id].action, reason].filter(Boolean).join(' ');
        button.classList.toggle('unavailable', !!reason);
      }
      button.setAttribute('aria-label', (i + 1) + '. ' + button.title);
    });
  }

  return { decorate, refresh };
};

NightEdit.createPack = function createPack(q, actions) {
  const { catalog } = NightEdit.items;
  const slots = [q('.slot-one'), q('.slot-two')];
  const guide = q('.guide');
  const feedback = q('.feedback');
  const cancel = q('.cancel-item');
  const change = q('.retarget');
  const confirm = q('.clock-panel');
  let clockSlot, timeout;
  const info = q('.pack-info');
  function explain(text) {
    message(text);
    info.classList.add('notice');
    timeout = setTimeout(() => message(), 3400);
  }

  function message(text = '', active = false, changeable = false) {
    guide.hidden = !!text;
    clearTimeout(timeout);
    info.classList.remove('notice');
    info.classList.toggle('using', active);
    if (feedback.textContent !== text) {
      feedback.textContent = text;
      feedback.scrollTop = 0;
      if (text && !NightEdit.reduced()) {
        feedback.animate?.([{ opacity: .25 }, { opacity: 1 }], 160);
      }
    }
    cancel.hidden = !active;
    change.hidden = !changeable;
  }

  const { decorate, refresh } = NightEdit.packSlots(slots);

  function select(item, targeting = false) {
    slots.forEach((button, i) => button.setAttribute('aria-pressed', String(i === item?.slot)));
    if (!item) return message();
    const { id, target } = item;
    let text = catalog[id].action;
    if (id === 'eraser') text = 'Выбери обычную кляксу без брони, чтобы стереть её.';
    if (item.needsShard) text = 'Измени угол, чтобы осколок достал соседнюю кляксу, или отмени предмет.';
    if (id === 'clock') text = 'Время замрёт на один выстрел. Можно отменить выбор.';
    if (id === 'ink') text = 'Укажи центр взрыва. Потяни по полю для точного выбора.';
    if (target) text = item.ready ? 'Цель выбрана. Направь луч и нажми «Выстрел».' : 'В круге нет целей. Выбери другую точку.';
    if (targeting && item.ready) text = 'Отпусти или нажми Enter для выбора цели.';
    if (!targeting && item.ready && !target) text += ' Нажми «Выстрел».';
    message(text, true, !!target && !targeting);
  }

  function lock(spent) {
    slots.forEach((button, i) => {
      button.disabled = true;
      if (i === spent) button.classList.add('spent');
    });
    message();
  }

  slots.forEach((button, i) => button.addEventListener('click', () => actions.slot(i)));
  cancel.addEventListener('click', actions.cancel);
  change.addEventListener('click', actions.retarget);
  q('.back-clock').addEventListener('click', () => confirm.close());
  q('.use-clock').addEventListener('click', () => {
    confirm.close();
    actions.rewind(clockSlot);
  });

  q('.stop-clock').addEventListener('click', () => {
    confirm.close();
    actions.stopClock(clockSlot);
  });

  function askClock(slot) {
    const canUndo = NightEdit.history.available(actions.state());
    q('.use-clock').disabled = !canUndo;
    q('.clock-tip').textContent = canUndo ? 'Или верни предыдущий ход. Потраченные вещи не вернутся. Повторный выстрел пройдёт без предмета.'
      : 'Вернуть ход можно после первого выстрела на листе.';
    clockSlot = slot;
    confirm.showModal();
  }

  return { refresh, decorate, message, explain, select, lock, askClock };
};
