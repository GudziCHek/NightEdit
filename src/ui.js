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
  const guide = q('.guide');

  const journal = q('.journal');
  const open = q('.journal-open');
  const news = q('.news');
  const { entries, kinds, createJournal } = NightEdit.bestiary;
  let storage;
  try { storage = window.localStorage; } catch { /* Закрытый контекст браузера. */ }
  const { seen, observe } = createJournal(storage);
  let fresh = [];

  NightEdit.icons.stamp(q('.stamp'));
  NightEdit.icons.stamp(open.querySelector('canvas'));

  function portrait(kind) {
    const icon = document.createElement('canvas');
    icon.width = icon.height = 26;
    icon.setAttribute('aria-hidden', 'true');
    NightEdit.createSprites(icon.getContext('2d'))[kind](13, 13);
    return icon;
  }

  function showJournal() {
    q('.journal-progress').textContent = 'Встречено видов · ' + seen.size + ' из ' + kinds.length;
    const list = q('.entries');
    list.replaceChildren();
    for (const kind of kinds) {
      const row = document.createElement('li');
      const info = document.createElement('div');
      const title = document.createElement('strong');
      const status = document.createElement('span');
      row.classList.toggle('met', seen.has(kind));
      title.textContent = entries[kind].name;
      status.textContent = fresh.includes(kind) ? 'Впервые' : seen.has(kind) ? '✓ Знакомый вид' : 'Ещё не встречался';
      title.append(status);
      info.append(title, entries[kind].detail);
      row.append(portrait(kind), info);
      list.append(row);
    }
  }

  open.addEventListener('click', () => {
    showJournal();
    journal.showModal();
    journal.scrollTop = 0;
  });
  q('.journal-close').addEventListener('click', () => journal.close());

  function showNews(result = '') {
    news.classList.toggle('discovery', fresh.length > 0);
    const names = fresh.map(kind => entries[kind].name);
    const discovery = names.length ? 'Впервые · ' + names.join(', ') : '';
    news.textContent = [discovery, result].filter(Boolean).join(' · ')
      || 'Белые уголки — луч, оранжевые — взрыв';
  }

  function resultText(state, shot) {
    if (!shot) return '';
    const events = [];
    if (shot.freeze) events.push('Заморозка');
    const { blocks } = shot;
    if (blocks) events.push(blocks === 1 ? 'Броня выдержала удар' : 'Ударов по броне · ' + blocks);
    if (shot.drops) events.push('Потеряно слов · ' + shot.drops);
    return events.length ? 'Итог хода ' + state.round + ' · ' + events.join(' · ') : '';
  }

  function showAim(state, aim) {
    slider.value = state.angle;
    count.textContent = state.angle + '° · В прицеле ' + aim.n + ' из ' + state.foes.length;
    if (state.perks.includes(FREEZE)) {
      hint.textContent = NightEdit.game.isFrozen(state) ? '❄ Кляксы замрут' : 'Заморозка на ' + (NightEdit.game.pageTurn(state) + 1) + '-м ходу';
    } else if (state.perks.includes(PIERCE)) hint.textContent = 'Луч пробивает броню';
    else hint.textContent = state.page ? 'По броне рикошетом' : '';
    slider.setAttribute('aria-valuetext', state.angle + '°. Под ударом ' + aim.n + ' из ' + state.foes.length);
  }

  function showShot(aim) {
    slider.disabled = fire.disabled = open.disabled = true;
    const blocked = aim.blocked.some(Number.isFinite);
    count.textContent = aim.n ? 'Попаданий · ' + aim.n : blocked ? 'Броня выдержала' : 'Мимо';
    const extra = aim.n - aim.direct.filter(Number.isFinite).length;
    if (extra) hint.textContent = 'От взрыва · ' + extra;
  }

  function showPage(state, shot) {
    const playing = state.phase === 'aim';
    q('.level').textContent = 'Лист ' + (state.page + 1) + ' / 3';
    const frozen = playing && NightEdit.game.isFrozen(state);
    q('.turn').textContent = (frozen ? '❄ ' : '') + 'Ход ' + NightEdit.game.pageTurn(state);
    q('.turn').classList.toggle('frozen', frozen);
    NightEdit.icons.seals(q('.letters'), state.hp);
    open.disabled = false;
    fresh = observe(state.foes);
    q('.tally').textContent = seen.size + '/' + kinds.length;
    showNews(resultText(state, shot));
    if (journal.open) showJournal();
    cover.hidden = playing;
    q('.stage').inert = !playing;
    slider.disabled = fire.disabled = !playing;
    if (guide.dataset.page !== String(state.page)) showGuide(state.page);
  }

  function showGuide(page) {
    const onPage = new Set(Object.values(NightEdit.content.layouts[page].types));
    guide.dataset.page = page;
    guide.replaceChildren();
    for (const [kind, { name, hint }] of Object.entries(entries)) {
      if (!onPage.has(kind)) continue;
      const item = document.createElement('div');
      const icon = portrait(kind);
      const text = document.createElement('span');
      const label = document.createElement('strong');
      label.textContent = name;
      text.append(label, page === 0 && kind === 'bomb'
        ? 'Взрывает соседей и другие бомбы. Оранжевые уголки отмечают цели взрыва.'
        : hint);
      item.append(icon, text);
      guide.appendChild(item);
    }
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

  return { scene, slider, fire, again, showAim, showShot, showPage, showCover };
};
