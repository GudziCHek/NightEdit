'use strict';

NightEdit.createUI = function createUI(root, choosePower) {
  const { powers, mail } = NightEdit.content;
  const { MIRROR, WIDE, PIERCE, FREEZE } = NightEdit.perk;
  const q = selector => root.querySelector(selector);
  const scene = q('.scene');
  const slider = q('input');
  const fire = q('.fire');
  const cover = q('.cover');
  const again = q('.again');
  const options = q('.relics');
  const count = q('.count');
  const hint = q('.power');

  NightEdit.icons.stamp(q('.stamp'));

  function showAim(state, aim) {
    slider.value = state.angle;
    count.textContent = 'В прицеле ' + aim.n + ' из ' + state.foes.length;
    if (state.page === 0) hint.textContent = 'Ход ' + (state.turn + 1);
    else if (state.perks.includes(PIERCE)) hint.textContent = 'Луч пробивает броню';
    else if (state.perks.includes(FREEZE) && state.round % 2) hint.textContent = 'Кляксы замерли';
    else hint.textContent = 'По броне рикошетом';
    slider.setAttribute('aria-valuetext', state.angle + '°. Под ударом ' + aim.n + ' из ' + state.foes.length);
  }

  function showShot(aim) {
    slider.disabled = fire.disabled = true;
    count.textContent = aim.n ? 'Попаданий · ' + aim.n : 'Мимо';
  }

  function showDrops(drops) {
    hint.textContent = 'Потеряно слов · ' + drops;
  }

  function showPage(state) {
    const playing = state.phase === 'aim';
    q('.level').textContent = 'Лист ' + (state.page + 1) + ' / 3';
    NightEdit.icons.seals(q('.letters'), state.hp);
    cover.hidden = playing;
    q('.stage').inert = !playing;
    slider.disabled = fire.disabled = !playing;
  }

  function showPowers(state) {
    q('.overline').textContent = 'Лист ' + (state.page + 1) + ' очищен';
    q('.line').textContent = 'Выбери усиление';
    q('.note').textContent = state.page === 0
      ? 'На следующем листе появится золотая броня. Её пробивает луч после отскока.'
      : 'Впереди последний лист. Оба усиления работают вместе.';

    const choices = state.page === 0 ? [MIRROR, WIDE] : [PIERCE, FREEZE];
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
      button.addEventListener('click', () => choosePower(index));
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
    const pick = state.phase === 'pick';
    options.replaceChildren();
    options.hidden = !pick;
    again.hidden = pick;
    if (pick) showPowers(state);
    else showEnding(state);
    if (focus) (pick ? options.firstElementChild : again).focus({ preventScroll: true });
  }

  return { scene, slider, fire, again, showAim, showShot, showDrops, showPage, showCover };
};
