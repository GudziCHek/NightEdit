'use strict';

NightEdit.createUI = function createUI(root, actions) {
  const { powers, mail } = NightEdit.content;
  const { PIERCE, FREEZE } = NightEdit.perk;
  const q = selector => root.querySelector(selector);
  const scene = q('.scene');
  const slider = q('input');
  const fire = q('.fire');
  const cover = q('.cover');
  const again = q('.again');
  const options = q('.relics');
  const count = q('.count');
  const hint = q('.power');
  const archive = NightEdit.createArchive(q);
  const pack = NightEdit.createPack(q, actions);
  const slip = q('.slip');
  const lootBack = q('.loot-back');
  let pending = null;

  NightEdit.icons.stamp(q('.stamp'));
  q('.loot-skip').addEventListener('click', () => actions.take(null));
  lootBack.addEventListener('click', () => {
    pending = null;
    showLoot(actions.state());
    options.firstElementChild.focus({ preventScroll: true });
  });

  function resultText(state, shot) {
    if (!shot) return '';
    const events = [];
    if (shot.used === 'clock') return 'Ход возвращён. Повторный выстрел без предметов.';
    if (shot.used === 'scroll') events.push('Восстановлено слово');
    if (shot.freeze) events.push('Заморозка');
    const { blocks } = shot;
    if (blocks) events.push(blocks === 1 ? 'Броня выдержала удар' : 'Ударов по броне · ' + blocks);
    if (shot.drops) events.push('Потеряно слов · ' + shot.drops);
    return events.length ? 'Итог хода ' + state.round + ' · ' + events.join(' · ') : '';
  }

  function showAim(state, aim) {
    slider.value = state.angle;
    count.textContent = state.angle + '° · В прицеле ' + aim.n + ' из ' + state.foes.length;
    fire.disabled = !!aim.item && !aim.item.ready;
    if (aim.item) {
      hint.textContent = aim.item.ready ? NightEdit.items.catalog[aim.item.id].name : 'Выбери цель';
    } else if (state.perks.includes(FREEZE)) {
      hint.textContent = NightEdit.game.isFrozen(state) ? '❄ Кляксы замрут' : 'Заморозка на ' + (NightEdit.game.pageTurn(state) + 1) + '-м ходу';
    } else if (state.perks.includes(PIERCE)) hint.textContent = 'Луч пробивает броню';
    else if (archive.studied.has('guard') && state.page) hint.textContent = 'По броне рикошетом';
    else hint.textContent = '';
    slider.setAttribute('aria-valuetext', state.angle + '°. Под ударом ' + aim.n + ' из ' + state.foes.length);
  }

  function lock(index) {
    slider.disabled = fire.disabled = archive.open.disabled = true;
    pack.lock(index);
  }

  function showShot(aim, state) {
    lock(aim.item?.slot);
    const blocked = aim.blocked.some(Number.isFinite);
    count.textContent = aim.n ? 'Попаданий · ' + aim.n : blocked ? 'Броня выдержала' : 'Мимо';
    const extra = aim.n - aim.direct.filter(Number.isFinite).length;
    if (aim.item) hint.textContent = NightEdit.items.catalog[aim.item.id].name;
    else if (extra) hint.textContent = 'От взрыва · ' + extra;
    if (aim.item?.id === 'scroll') {
      const seals = q('.letters');
      NightEdit.icons.seals(seals, state.hp);
      if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        seals.animate?.([{ filter: 'brightness(3)' }, { filter: 'none' }], 620);
      }
    }
  }

  function showPage(state, shot) {
    const playing = state.phase === 'aim';
    q('.level').textContent = 'Лист ' + (state.page + 1) + ' / 3';
    const frozen = playing && NightEdit.game.isFrozen(state);
    q('.turn').textContent = (frozen ? '❄ ' : '') + 'Ход ' + NightEdit.game.pageTurn(state);
    q('.turn').classList.toggle('frozen', frozen);
    NightEdit.icons.seals(q('.letters'), state.hp);
    archive.open.disabled = false;
    archive.update(state, shot?.used);
    pack.refresh(state);
    pack.message(resultText(state, shot));
    cover.hidden = playing;
    q('.stage').inert = !playing;
    slider.disabled = fire.disabled = !playing;
  }

  function showLoot(state) {
    const replacing = pending !== null;
    const full = !state.inventory.includes(null);
    options.replaceChildren();
    lootBack.hidden = !replacing;
    options.classList.toggle('three', !replacing);
    q('.overline').textContent = 'Лист ' + (state.page + 1) + ' · ' + powers[state.reward.power][0];
    q('.line').textContent = replacing ? 'Что заменить?' : 'Выбери предмет';
    q('.note').textContent = replacing
      ? '«' + NightEdit.items.catalog[pending].name + '» займёт выбранную ячейку. Прежний предмет исчезнет.'
      : full ? 'Обе ячейки заняты. После выбора укажи, что заменить.' : 'Предмет останется с тобой до применения или конца забега.';
    const ids = replacing ? state.inventory : state.reward.choices;
    ids.forEach((id, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'relic';
      pack.decorate(button, id);
      const detail = document.createElement('span');
      button.disabled = replacing && pending === id;
      if (button.disabled) detail.textContent = 'Уже в этой ячейке';
      else detail.textContent = replacing ? 'Заменить в ячейке ' + (i + 1) : NightEdit.items.catalog[id].action;
      button.append(detail);
      button.addEventListener('click', () => {
        if (replacing) actions.take(pending, i);
        else if (!full) actions.take(id);
        else {
          pending = id;
          showLoot(state);
          lootBack.focus({ preventScroll: true });
        }
      });
      options.appendChild(button);
    });
  }

  function showPowers(state) {
    q('.overline').textContent = 'Лист ' + (state.page + 1) + ' очищен';
    q('.line').textContent = 'Выбери усиление';
    q('.note').textContent = state.page === 0
      ? 'За следующей страницей слышен тихий звон металла.'
      : 'Впереди последний лист. Оба усиления работают вместе.';

    const choices = NightEdit.inventory.powers(state.page);
    for (const index of choices) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'relic';
      const icon = document.createElement('canvas');
      icon.width = icon.height = 24;
      icon.setAttribute('aria-hidden', 'true');
      NightEdit.icons.reward(icon, index);
      const title = document.createElement('strong');
      const detail = document.createElement('span');
      title.textContent = powers[index][0];
      detail.textContent = powers[index][1];
      button.append(icon, title, detail);
      button.addEventListener('click', () => actions.choosePower(index));
      options.appendChild(button);
    }
  }

  function plural(n) {
    if (n % 10 === 1 && n !== 11) return 'ход';
    if (n % 10 >= 2 && n % 10 <= 4 && (n < 12 || n > 14)) return 'хода';
    return 'ходов';
  }

  function showEnding({ letter, hp, turn }) {
    const note = mail[letter];
    const line = note[0].slice(3 - hp).join(' ');
    const result = hp === 0 ? 'Письмо стёрто' : hp < 3 ? 'Уцелел обрывок' : 'Письмо спасено';
    q('.overline').textContent = result + ' · ' + turn + ' ' + plural(turn);
    q('.line').textContent = hp
      ? '«' + (hp < 3 ? '… ' : '') + line[0].toUpperCase() + line.slice(1) + '»'
      : 'Чернила добрались до последнего слова';
    q('.note').textContent = hp
      ? note[hp]
      : 'В следующий раз попробуй сначала выбить кляксы у красной черты.';
    again.textContent = hp === 3 ? 'Следующее письмо' : 'Спасти все слова';
  }

  function showCover(state, focus) {
    const loot = state.phase === 'loot';
    const end = state.phase === 'end';
    pending = null;
    options.replaceChildren();
    options.hidden = end;
    options.classList.remove('three');
    again.hidden = !end;
    q('.loot-actions').hidden = !loot;
    slip.classList.toggle('wide-slip', loot);
    if (loot) showLoot(state);
    else if (end) showEnding(state);
    else showPowers(state);
    if (focus) (end ? again : options.firstElementChild).focus({ preventScroll: true });
  }

  return { scene, slider, fire, again, pack, lock, showAim, showShot, showPage, showCover };
};
