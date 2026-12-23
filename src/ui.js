'use strict';

NightEdit.createUI = function createUI(root, actions, records, profile) {
  const { powers, mail } = NightEdit.content;
  const { PIERCE, FREEZE, COLD, FIRE } = NightEdit.perk;
  const q = selector => root.querySelector(selector);
  const scene = q('.scene');
  const slider = q('.angle-slider');
  const fire = q('.fire');
  const cover = q('.cover');
  const again = q('.again');
  const options = q('.relics');
  const count = q('.count');
  const hint = q('.power');
  const archive = NightEdit.createArchive(q, records, actions.onDiscovery, profile, actions);
  const { chronicles } = actions;
  const numberOf = state => NightEdit.content.sequence.indexOf(state.letter) + 1;
  q('.open-entry').addEventListener('click', () => archive.readLetter(numberOf(actions.state()) - 1));
  const mode = NightEdit.createModeMenu(q, actions, profile);
  const seeds = NightEdit.createSeedMenu(q, actions);
  const pack = NightEdit.createPack(q, actions);
  const slip = q('.slip');
  const lootBack = q('.loot-back');
  let pending = null;

  NightEdit.icons.stamp(q('.stamp'));
  NightEdit.icons.wax(q('.wax'));
  NightEdit.drawItem(q('.sand'), 'clock');
  const rescue = q('.rescue');
  rescue.addEventListener('click', () => {
    const state = actions.state();
    if (state.phase === 'chance') actions.rewind(state.inventory.indexOf('clock'));
  });
  q('.surrender').addEventListener('click', actions.acceptLoss);
  const details = q('.results');
  q('.details-open').addEventListener('click', () => {
    details.showModal();
    details.scrollTop = 0;
  });
  q('.results-close').addEventListener('click', () => details.close());
  q('.loot-skip').addEventListener('click', () => actions.take(null));
  lootBack.addEventListener('click', () => {
    pending = null;
    showLoot(actions.state());
    options.firstElementChild.focus({ preventScroll: true });
  });

  const refreshLoot = q('.renew-loot');
  const swap = q('.change-power');
  const exchange = q('.exchange');
  refreshLoot.addEventListener('click', actions.renew);
  q('.exchange-back').addEventListener('click', () => exchange.close());
  const study = q('.study-power');
  swap.addEventListener('click', () => exchangeDialog(false));
  study.addEventListener('click', () => exchangeDialog(true));

  function exchangeDialog(academy) {
    q('#exchange-title').textContent = academy ? 'Печать древней Академии' : 'Картотека';
    q('.exchange p').textContent = academy ? 'Открой одно из пропущенных усилений. Печать сработает один раз за забег.'
      : 'Замени одну карту на другую из той же группы. Обмен доступен один раз.';
    const list = q('.exchange-list');
    list.replaceChildren();
    actions.state().perks.forEach((current, page) => {
      const hidden = NightEdit.inventory.hiddenPower(page, actions.state().seed);
      if (academy && current === hidden) return;
      const title = document.createElement('h3');
      title.textContent = 'Заменить «' + powers[current][0] + '»';
      list.append(title);
      for (const id of NightEdit.inventory.group(page)) {
        if (id === current || (academy && id !== hidden)) continue;
        const button = document.createElement('button');
        const art = document.createElement('canvas');
        art.width = art.height = 24;
        art.setAttribute('aria-hidden', 'true');
        NightEdit.icons.reward(art, id);
        const label = document.createElement('strong');
        label.textContent = powers[id][0];
        const description = document.createElement('span');
        description.textContent = powers[id][1];
        button.type = 'button';
        button.append(art, label, description);
        button.addEventListener('click', () => {
          exchange.close();
          actions.exchange(page, id, academy);
        });
        list.append(button);
      }
    });
    exchange.showModal();
    exchange.scrollTop = 0;
  }

  function resultText(state, shot) {
    if (!shot) {
      const remembers = state.duel && state.phase === 'aim' && !state.round && chronicles.complete()
        && NightEdit.relics.has(state, 'scarf') && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      return remembers ? 'Переплётчик · «Ты всё ещё носишь его?..»' : '';
    }
    const events = [];
    if (shot.used === 'clock' && !shot.stopped && !shot.steps) return state.duel
      ? 'Ход и действие Переплётчика восстановлены. Повторный выстрел без предметов.'
      : 'Ход возвращён. Повторный выстрел без предметов.';
    if (shot.used === 'clock') events.push('Время остановлено');
    if (shot.triggered?.includes('clip')) events.push('Скрепка задержала Стрелу');
    if (shot.triggered?.includes('scarf')) events.push('Шарф вернул отскок');
    if (shot.autoCut && shot.cut) events.push('Перо перерезало нить');
    if (shot.scar) events.push('Стена испорчена до конца боя');
    if (shot.summoned) events.push('Призвано · ' + shot.summoned);
    if (shot.unlocked) events.push('Замок снят · теперь бей по книге');
    if (shot.cursed) events.push('Проклятие · 2 хода');
    if (shot.transformed) events.push('Появилась Стрела в броне');
    if (shot.cut && !shot.autoCut) events.push('Нить перерезана');
    if (shot.torn) events.push('Нить затянулась');
    if (shot.delayed) events.push('Действие босса отложено');
    if (shot.opened && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) events.push('«Ты уже изменил слишком многое»');
    if (shot.used === 'scroll') events.push('Восстановлено слово');
    if (shot.freeze) events.push('Заморозка');
    const { blocks } = shot;
    if (blocks) events.push(blocks === 1 ? 'Броня выдержала удар' : 'Ударов по броне · ' + blocks);
    if (shot.chilled.some((frozen, i) => frozen && (!state.duel || i > 0))) events.push('Лёд сковал броню');
    if (shot.saved) events.push('Печать спасла слово · кляксы замрут на ход');
    if (shot.drops > shot.saved) events.push('Потеряно слов · ' + (shot.drops - shot.saved));
    return events.length ? 'Итог хода ' + state.round + ' · ' + events.join(' · ') : '';
  }

  function showAim(state, aim) {
    slider.value = state.angle;
    const preview = NightEdit.words.preview(state, aim);
    showWords(state, preview);
    count.textContent = state.angle + '° · В прицеле ' + aim.n + ' из ' + state.foes.length;
    fire.disabled = !!aim.item && !aim.item.ready;
    if (aim.item?.id === 'feather' || state.perks.includes(PIERCE)) {
      const shields = 'Пробито щитов · ' + aim.pierced.length;
      hint.textContent = aim.item?.needsShard ? 'Нет цели для осколка'
        : aim.item && aim.item.id !== 'feather'
          ? (aim.item.ready ? NightEdit.items.catalog[aim.item.id].name : 'Выбери цель') + ' · ' + shields
          : shields + (aim.shard ? ' · Осколок +1' : '');
    } else if (aim.item) {
      hint.textContent = aim.item.ready ? NightEdit.items.catalog[aim.item.id].name : 'Выбери цель';
    } else if (state.perks.includes(FREEZE)) {
      hint.textContent = NightEdit.game.isFrozen(state) ? '❄ Кляксы замрут' : 'Закладка · ход ' + (state.round + 3 - state.round % 3);
    } else if (state.perks.includes(COLD) && aim.chilled.some(Boolean)) hint.textContent = '❄ Первый блок остановит кляксу';
    else if (state.perks.includes(FIRE)) hint.textContent = 'Радиус взрыва +50%';
    else if (archive.studied.has('guard') && state.page) hint.textContent = 'По броне рикошетом';
    else hint.textContent = '';
    if (state.duel) {
      const locked = state.foes[0].guard;
      hint.textContent = aim.bossHit ? locked ? 'Снимет замок · 0 урона' : 'Переплётчик −1'
        : Number.isFinite(aim.blocked[0]) ? 'Замок · нужен рикошет' : 'Босс вне прицела';
      if (aim.chilled[0]) hint.textContent += ' · ❄ Задержка';
      if (aim.rays.some(ray => ray.stopped)) hint.textContent += ' · Луч погаснет';
      if (aim.item?.needsShard) hint.textContent = 'Нет цели для осколка';
      const danger = q('.danger');
      if (state.duel.thread) {
        const { hp, win } = preview;
        const word = mail[state.letter][0][NightEdit.relics.limits(state).words - hp];
        const safe = Number.isFinite(aim.cutAt);
        danger.classList.toggle('safe', safe || win);
        danger.textContent = safe ? '✦ Нить будет перерезана · «' + word + '»'
          : win ? '✦ Последний удар оборвёт нить'
          : 'Попади в иглу · ' + (state.seal ? 'печать примет удар' : 'нить сотрёт «' + word + '»');
        if (state.duel.wall) danger.textContent += state.duel.wall.x === 36 ? ' · Стена слева' : ' · Стена справа';
      }
    }
    if (aim.stripped >= 0) hint.textContent = 'Расколет первый щит';
    if (aim.rays[0].golden) hint.textContent = 'Шарф вернёт отскок';
    if (preview.clipped >= 0) hint.textContent = 'Скрепка задержит Стрелу';
    if (aim.sever) hint.textContent = 'Перо перережет нить';
    if (aim.item?.id === 'clock') {
      hint.textContent = 'Время замрёт';
      if (state.duel?.thread && !Number.isFinite(aim.cutAt)) {
        q('.danger').textContent = 'Нить подождёт ещё один ход';
        q('.danger').classList.add('safe');
      }
    }
    if (preview.wax && !state.duel) hint.textContent = 'Печать спасёт слово №' + (NightEdit.relics.limits(state).words + 1 - preview.hp);
    slider.setAttribute('aria-valuetext', state.angle + '°. Под ударом ' + aim.n + ' из ' + state.foes.length + '. ' + hint.textContent);
  }

  function lock(index) {
    slider.disabled = fire.disabled = archive.open.disabled = true;
    const socket = q('.relic-socket');
    if (socket) socket.disabled = true;
    seeds.lock();
    mode.open.disabled = true;
    pack.lock(index);
  }

  function showShot(aim, state) {
    lock(aim.item?.slot);
    const blocked = aim.blocked.some(Number.isFinite);
    count.textContent = aim.n ? 'Попаданий · ' + aim.n : blocked ? 'Броня выдержала' : 'Мимо';
    const extra = aim.hits.filter((at, i) => Number.isFinite(at) && !Number.isFinite(aim.direct[i])).length;
    if (aim.item) hint.textContent = NightEdit.items.catalog[aim.item.id].name;
    else if (extra) hint.textContent = 'От взрыва · ' + extra;
    if (aim.item?.id === 'scroll') {
      showWords(state);
      const seals = q('.letters');
      NightEdit.icons.seals(seals, state.hp, profile.equipped.seal);
      if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        seals.animate?.([{ filter: 'brightness(3)' }, { filter: 'none' }], 620);
      }
    }
  }

  function showWords(state, { hp = state.hp, thread = false, wax = false } = {}) {
    const battle = q('.battle-line');
    const fighting = !!state.duel && state.phase !== 'end';
    battle.hidden = !fighting;
    const title = fighting ? battle : q('.address .manuscript');
    const words = NightEdit.words.slots(state, hp);
    const key = [state.letter, JSON.stringify(words), wax, thread, state.hp].join('/');
    if (key === title.dataset.words) return;
    title.dataset.words = key;
    title.replaceChildren();
    words.forEach((word, i) => {
      const slot = document.createElement('span');
      const focus = i === words.length - hp;
      const note = focus && wax ? 'Восковая печать спасёт' : focus && thread ? 'Нить сотрёт'
        : i < words.length - state.hp && focus ? 'Рукопись вернёт' : '';
      slot.className = word === null ? 'stain' : !word ? 'concealed' : 'written';
      if (focus && (wax || thread || hp > state.hp)) slot.classList.add(wax ? 'protected' : thread ? 'tethered' : 'restoring');
      slot.textContent = word || (word === null ? '✹' : '· · ·');
      slot.title = (note ? note + ' · ' : '') + (word === null ? 'Стёрто' : word || 'Слово ' + (i + 1) + ' пока скрыто');
      slot.setAttribute('aria-label', slot.title);
      title.append(slot);
    });
  }

  function letterHeading(state) {
    const repeat = numberOf(state) <= chronicles.best.length && state.phase !== 'end';
    q('.where').textContent = NightEdit.pages.room(state).name + (repeat ? ' · Повтор №' : ' · Письмо ') + numberOf(state) + ' / 12';
    const row = q('.known-powers');
    row.replaceChildren();
    for (const id of state.perks) {
      const icon = document.createElement('canvas');
      icon.width = icon.height = 26;
      icon.title = powers[id][0];
      icon.setAttribute('role', 'img');
      icon.setAttribute('aria-label', icon.title);
      NightEdit.icons.reward(icon, id);
      row.append(icon);
    }
    if (!state.perks.length) row.textContent = '✦';
  }

  function workshop(state) {
    const flask = q('.flask');
    flask.hidden = !(state.phase === 'aim' && state.page === 2 && state.path?.[1] === '1');
    if (flask.hidden) return;
    const g = flask.getContext('2d');
    const { box, oval, glint, glow } = NightEdit.createPixels(g);
    const fresh = state.workshop;
    const stage = Math.min(2, state.round);
    const fill = fresh ? '#ccffff' : ['#62f2bb', '#ffbc55', '#382747'][stage];
    g.clearRect(0, 0, 18, 22);
    glow(9, 14, 9, fill + '84');
    oval(9, 14, 6, 6, '#cbadce');
    oval(9, 14, 5, 5, '#423358');
    box(6, 3, 6, 8, '#d4c6de');
    box(7, 4, 4, 7, '#483059');
    box(5, 2, 8, 3, '#db994e');
    oval(9, stage && !fresh ? 16 : 14, 4, stage && !fresh ? 2 : 4, fill);
    box(5, 12, 1, 3, '#fff6db');
    if (fresh) glint(13, 8, 3, '#fffdd8');
  }

  function showBoss(state) {
    workshop(state);
    showWords(state);
    const panel = q('.opponent');
    panel.hidden = !state.duel || !state.foes.length || state.phase === 'end';
    const danger = q('.danger');
    danger.hidden = false;
    q('.leaf-heading').hidden = !panel.hidden;
    if (panel.hidden) {
      letterHeading(state);
      danger.className = 'danger neutral';
      danger.textContent = state.phase === 'end' ? state.hp ? 'Письмо спасено' : 'Письмо утрачено'
        : state.phase === 'chance' ? 'Последний шанс'
        : state.foes.length ? 'Клякс на листе · ' + state.foes.length + '     ✦     Уничтожено за забег · ' + state.stats.killed
        : 'Лист очищен';
      if (state.phase === 'aim' && state.page === 0 && !state.turn) {
        danger.textContent = 'Очисти лист, чтобы прочесть первое слово';
      }
      if (state.phase === 'aim' && state.page === 2 && state.path?.[1] === '1') {
        danger.textContent = state.workshop ? 'Чернила спасены · после очистки вернётся одно потерянное слово'
          : ['Уничтожь Целителя за два хода, пока чернила свежие', 'Чернила сохнут · последний ход, чтобы уничтожить Целителя',
            'Чернила высохли. Восстановление в Мастерской невозможно.'][Math.min(2, state.round)];
      }
      return;
    }
    danger.className = 'danger';
    if (!state.duel.thread && !state.duel.wall) {
      danger.classList.add('neutral');
      danger.textContent = 'За выстрел Переплётчик теряет не больше одной жизни';
    }
    if (state.duel.wall) {
      danger.classList.remove('safe');
      danger.textContent = 'Запретная правка · красный участок стены поглощает луч';
    }
    const { hp, guard } = state.foes[0];
    const stage = NightEdit.binder.phase(hp, state.hard);
    const total = NightEdit.binder.health(state.hard);
    const second = stage > 1;
    panel.classList.toggle('last-edit', stage === 3);
    panel.classList.toggle('cursed', !!state.hard);
    panel.classList.toggle('open-book', second);
    NightEdit.binderPortrait(q('.boss-face'), hp, guard, state.hard);
    q('.boss-phase').textContent = (state.hard ? '☠ ' : '') + 'Фаза ' + ['I', 'II', 'III'][stage - 1];
    q('.boss-hp').textContent = hp + ' / ' + total;
    const gems = q('.life-gems');
    gems.replaceChildren();
    for (let i = 0; i < total; i++) {
      const gem = document.createElement('i');
      if (i < hp) gem.className = 'charged';
      gems.append(gem);
    }
    const tools = state.perks.includes(PIERCE) ? 'Перо' : 'Рикошет, взрыв или перо';
    q('.lock-state').textContent = guard ? 'Замок · ' + tools : 'Книга открыта';
    const icons = q('.intent-icons');
    icons.replaceChildren();
    const names = NightEdit.binder.actions(state.duel).map(intent => {
      const icon = document.createElement('canvas');
      icon.className = 'intent-icon';
      icon.width = icon.height = 28;
      NightEdit.drawAbility(icon, intent.kind);
      icons.append(icon);
      const side = intent.x === 36 ? 'слева' : 'справа';
      const label = intent.kind === 'summon' ? 'Призыв · ' + intent.types.map(id => NightEdit.bestiary.entries[id].name).join(' + ')
        : intent.kind === 'scar' ? 'Последняя редакция · стена ' + side + ' испортится до конца боя'
        : intent.kind === 'curse' ? 'Чернильное проклятие'
          : (intent.kind === 'wall' ? 'Запретная правка ' : 'Красная нить ') + side;
      icon.title = label;
      if (!state.hard) return label;
      if (intent.kind === 'summon') return 'Призыв до ' + intent.types.length;
      if (intent.kind === 'curse') return 'Проклятие';
      if (intent.kind === 'scar') return 'Разрыв ' + (intent.x === 36 ? '←' : '→');
      return (intent.kind === 'thread' ? 'Нить' : 'Стена') + (intent.x === 36 ? ' ←' : ' →');
    });
    q('.intent').textContent = 'Далее · ' + names.join(' · ');
    q('.intent').title = [...icons.children].map(c => c.title).join(' / ');
    if (!state.duel.wall && !state.duel.thread) {
      danger.textContent = guard ? 'Замок поглотит весь залп. Следующий удар нанесёт урон.'
        : state.foes.some(f => f.curse) ? 'Сотри отмеченную кляксу до превращения в Стрелу'
          : 'За выстрел Переплётчик теряет не больше одной жизни';
    }
    const scar = NightEdit.binder.actions(state.duel).find(a => a.kind === 'scar');
    if (scar && !state.duel.thread) {
      danger.className = 'danger';
      danger.textContent = 'После выстрела стена ' + (scar.x === 36 ? 'слева' : 'справа') + ' потеряет отскок в отмеченном месте';
    }
  }

  function showTransition(state, kind) {
    if (kind === 'opened') showBoss(state);
    if (kind === 'victory') {
      archive.update(state);
      q('.lock-state').textContent = 'Книга побеждена';
      q('.boss-hp').textContent = '0 / ' + NightEdit.binder.health(state.hard);
      for (const gem of q('.life-gems').children) gem.className = '';
      q('.intent-icons').replaceChildren();
      q('.intent').textContent = 'Письмо спасено';
    }
    if (kind === 'victory') showWords({ ...state, phase: 'flow' });
    const bar = q('.danger');
    bar.className = 'danger neutral';
    bar.textContent = kind === 'enter' ? 'Четвёртый лист'
      : kind === 'opened' ? 'Переплётчик ставит новый замок' : 'Заклинание рассеялось';
  }

  function showPage(state, shot) {
    showBoss(state);
    const playing = state.phase === 'aim';
    q('.level').textContent = 'Лист ' + (state.page + 1) + (state.page === 2 && state.phase === 'end' && state.hp ? ' / 3' : ' / 4');
    const frozen = playing && NightEdit.game.isFrozen(state);
    q('.turn').textContent = (frozen ? '❄ ' : '') + 'Ход ' + NightEdit.game.pageTurn(state);
    q('.turn').classList.toggle('frozen', frozen);
    NightEdit.icons.seals(q('.letters'), state.hp, profile.equipped.seal);
    q('.wax').hidden = !state.seal;
    seeds.refresh(state);
    mode.refresh(state);
    archive.open.disabled = false;
    archive.update(state, shot?.used, shot?.triggered);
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
    refreshLoot.hidden = replacing || state.page !== 1 || state.path !== '0' || state.refreshed;
    refreshLoot.disabled = !NightEdit.inventory.canRefresh(state);
    refreshLoot.textContent = refreshLoot.disabled ? 'Все варианты на столе' : 'Обновить выбор';
    swap.hidden = replacing || !NightEdit.inventory.canSwap(state);
    study.hidden = replacing || !NightEdit.inventory.canStudy(state) ||
      state.perks.every((id, i) => id === NightEdit.inventory.hiddenPower(i, state.seed));
    options.classList.toggle('four-gifts', !replacing && state.reward.choices.length === 4);
    options.classList.toggle('three', !replacing);
    q('.overline').textContent = state.page === 2
      ? (state.mended ? '✦ Мастерская вернула слово' : 'Лист 3 очищен') + ' · Впереди Переплётчик'
      : 'Лист ' + (state.page + 1) + ' · ' + powers[state.reward.power][0];
    q('.line').textContent = replacing ? 'Что заменить?' : 'Выбери предмет';
    q('.note').textContent = replacing
      ? '«' + NightEdit.items.catalog[pending].name + '» займёт выбранную ячейку. Прежний предмет исчезнет.'
      : full ? 'Обе ячейки заняты. После выбора укажи, что заменить.' : 'Предмет останется с тобой до применения или конца забега.';
    if (state.reward.choices.length === 4) q('.overline').textContent = '✦ Ключ архивариуса · четыре предмета на выбор';
    if (!replacing && (state.exchange || state.academy)) q('.note').textContent =
      'Перед боем · ' + state.perks.map(i => powers[i][0]).join(' + ');
    if (!replacing && state.page === 2 && state.path?.[1] === '1') {
      q('.overline').textContent = state.mended ? '✦ Мастерская вернула слово' : state.workshop
        ? 'Чернила спасены · все слова целы' : 'Чернила высохли · слово не восстановлено';
    }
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

  function showFork(state) {
    q('.overline').textContent = 'Библиотека Академии  ·  Лист ' + (state.page + 2);
    q('.line').textContent = 'Куда направимся?';
    q('.note').textContent = state.page ? 'Оба пути ведут к Переплётчику.' : 'За каждой дверью тебя ждёт новый лист.';
    NightEdit.pages.rooms[state.page + 1].forEach((room, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'relic doorway ' + room.id;
      const art = document.createElement('canvas');
      art.width = 124;
      art.height = 43;
      art.setAttribute('aria-hidden', 'true');
      NightEdit.storyArt.room(art, room.id);
      const name = document.createElement('strong');
      name.textContent = room.name;
      const note = document.createElement('span');
      note.textContent = room.note;
      const gift = document.createElement('small');
      gift.textContent = room.gift;
      button.append(art, name, note, gift);
      button.addEventListener('click', () => actions.enterRoom(i));
      options.append(button);
    });
  }

  function showPowers(state) {
    q('.overline').textContent = 'Лист ' + (state.page + 1) + ' очищен';
    q('.line').textContent = 'Выбери усиление';
    q('.note').textContent = state.page === 0
      ? 'За следующей страницей слышен тихий звон металла.'
      : 'Теперь оба усиления работают вместе до конца забега.';

    options.classList.add('three');
    const choices = NightEdit.inventory.powers(state.page, state.seed);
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

  function showEnding({ letter, hp, turn, duel }) {
    const note = mail[letter];
    const line = note[0].slice(note[0].length - hp).join(' ');
    const result = hp === 0 ? 'Письмо стёрто' : hp < note[0].length ? 'Уцелел обрывок' : '✦ Идеальная победа';
    q('.overline').textContent = result + ' · ' + turn + ' ' + plural(turn);
    q('.line').textContent = hp
      ? '«' + (hp < note[0].length ? '… ' : '') + line[0].toUpperCase() + line.slice(1) + '»'
      : duel ? 'Переплётчик забрал последнее слово' : 'Чернила добрались до последнего слова';
    q('.note').textContent = hp
      ? note[hp]
      : duel ? 'Книга захлопнулась. В следующий раз следи за иглой на стене. Одним лучом можно перерезать нить и попасть в книгу.'
        : 'В следующий раз попробуй сначала выбить кляксы у красной черты.';
    again.textContent = !hp ? 'Попробовать снова' : chronicles.complete() ? 'Случайное письмо' : 'Следующее письмо';
  }

  function showStats(state) {
    const { stats, hp, page, turn, perks } = state;
    const total = NightEdit.binder.health(state.hard);
    const names = {
      shot: 'клякс за выстрел · ' + stats.best,
      speed: 'победа за ' + turn + ' ' + plural(turn),
      streak: 'побед подряд · ' + state.winStreak,
    };
    const medals = Array.isArray(state.awards) ? state.awards.map(id => names[id]).filter(Boolean) : [];
    q('.honors').hidden = !medals.length;
    const header = medals.length === 1 ? 'Новый рекорд' : 'Новые рекорды';
    q('.honors').textContent = medals.length ? '✦ ' + header + ' — ' + medals.join(' / ') : '';
    archive.relicView.prize(state);
    const gifts = profile.rewards(state);
    q('.heritage-toast').hidden = !gifts.length;
    q('.heritage-toast').textContent = gifts.length ? '✦ Новое в Наследии · ' + gifts.join(' · ') : '';
    const list = q('.run-stats');
    list.replaceChildren();
    for (const [label, value] of [
      ['Сложность', state.hard ? 'Проклятый переплёт' : 'Обычный'],
      ['Письмо', numberOf(state) + ' / 12'],
      ['Маршрут', Array.from(state.path || '', (choice, i) => NightEdit.pages.rooms[i + 1][choice].name).join(' → ') || 'Вестибюль'],
      ['Правила', 'v0.4.5'],
      ['Реликвия', NightEdit.relics.list(state)],
      ...(state.traces && state.relics?.length ? [['Срабатываний', Object.values(state.traces.used).reduce((a, b) => a + b, 0)]] : []),
      ...(state.academy ? [['Печать Академии', powers[state.academy.before][0] + ' → ' + powers[state.academy.after][0]]] : []),
      ...(state.refreshed ? [['Читальный зал', 'Выбор обновлён']] : []),
      ...(state.exchange ? [['Картотека', powers[state.exchange.before][0] + ' → ' + powers[state.exchange.after ?? state.perks[state.exchange.index]][0]]] : []),
      ...(state.path?.[1] === '1' ? [['Мастерская', state.mended ? 'Возвращено слово' : state.workshop ? 'Цель выполнена' : 'Цель не выполнена']] : []),
      ['Пройдено листов', (page + (hp ? 1 : 0)) + (page === 2 && hp ? ' / 3' : ' / 4')],
      ['Сохранено слов', hp + ' / ' + NightEdit.relics.limits(state).words],
      ['Выстрелов', turn],
      ['Клякс уничтожено', stats.killed],
      ['Рекорд за выстрел', stats.best],
      ['Взрывов', stats.explosions],
      ['Предметов использовано', stats.used.length],
      ['Ударов по броне', stats.blocks],
      ...(state.duel ? [
        ['Урон Переплётчику', (total - (state.foes[0]?.hp ?? 0)) + ' / ' + total],
        ['Ходов в бою с боссом', state.round],
        ...(state.traces ? [['Ходов по фазам', state.traces.phases.slice(0, state.hard ? 3 : 2).join(' / ')]] : []),
        ['Нитей перерезано', state.duel.threads],
        ['Замков разбито', state.duel.locks],
        ['Прислужников уничтожено', state.duel.slain],
      ] : []),
    ]) {
      const term = document.createElement('dt');
      const number = document.createElement('dd');
      term.textContent = label;
      number.textContent = value;
      list.append(term, number);
    }
    const record = q('.record');
    record.replaceChildren();
    for (const [title, ids, draw, name] of [
      ['Усиления', perks, NightEdit.icons.reward, id => powers[id][0]],
      ['Предметы', stats.used, NightEdit.drawItem, id => NightEdit.items.catalog[id].name],
    ]) {
      const header = document.createElement('strong');
      header.textContent = title;
      record.append(header);
      if (!ids.length) record.append('—');
      for (const id of ids) {
        const tag = document.createElement('span');
        const icon = document.createElement('canvas');
        icon.width = icon.height = draw === NightEdit.drawItem ? 26 : 24;
        icon.setAttribute('aria-hidden', 'true');
        draw(icon, id);
        tag.append(icon, name(id));
        record.append(tag);
      }
    }
    if (state.legacy) record.append('Часть статистики доступна только с момента обновления.');
  }

  function showChance() {
    q('.overline').textContent = 'Песочные часы';
    q('.line').textContent = 'Последний шанс';
    q('.note').textContent = 'Последнее слово исчезает. Но песок ещё не закончился… Часы вернут ход. Потраченные вещи не вернутся. Повторный выстрел пройдёт без предметов.';
  }

  function showCover(state, focus) {
    cover.scrollTop = 0;
    const loot = state.phase === 'loot';
    const end = state.phase === 'end';
    pending = null;
    options.replaceChildren();
    const chance = state.phase === 'chance';
    const perfect = end && state.hp === NightEdit.relics.limits(state).words;
    slip.classList.toggle('perfect', perfect);
    slip.classList.toggle('rescue-card', chance);
    q('.last-chance').hidden = q('.sand').hidden = !chance;
    q('.honors').hidden = q('.heritage-toast').hidden = true;
    options.hidden = end || chance;
    options.classList.remove('three', 'four-gifts');
    q('.relic-prize').hidden = true;
    again.hidden = !end;
    q('.loot-actions').hidden = !loot;
    q('.summary').hidden = !end;
    const entry = q('.open-entry');
    const saved = chronicles.result(state);
    entry.hidden = !end || !saved;
    if (end) {
      showStats(state);
      if (saved) {
        const tag = saved.unlock ? 'Открыто · ' + saved.unlock : saved.first ? 'Спасено писем · ' + chronicles.best.length + '/12'
          : saved.improved ? 'Строка дополнена' : 'Запись сохранена';
        entry.textContent = tag + '  ›  Хроники';
      }
    }
    options.classList.toggle('fork', state.phase === 'fork');
    slip.classList.toggle('wide-slip', !end && !chance);
    if (chance) showChance();
    else if (state.phase === 'fork') showFork(state);
    else if (loot) showLoot(state);
    else if (end) showEnding(state);
    else showPowers(state);
    if (focus) (chance ? rescue : end ? again : options.firstElementChild).focus({ preventScroll: true });
  }

  return { scene, slider, fire, again, pack, lock, showAim, showShot, showPage, showTransition, showCover };
};
