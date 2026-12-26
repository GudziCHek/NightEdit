'use strict';

NightEdit.start = function start() {
  const { game, widget, clamp, itemUse, inventory, items, history } = NightEdit;
  const root = document.getElementById('nocturne-letters');
  if (!NightEdit.view.mount(root)) throw new Error('Поле не поместилось в рамку');
  let storage;
  try { storage = window.localStorage; } catch { /* Вкладка без хранилища. */ }
  const audio = NightEdit.createAudio(root, storage);
  const pages = NightEdit.pages.createHistory(storage);
  const records = NightEdit.createRecords(storage);
  const profile = NightEdit.createProfile(storage);
  const chronicles = NightEdit.createChronicles(storage);
  const relicBook = NightEdit.createRelicBook(storage, profile, chronicles, records);
  const folio = NightEdit.createFolio(storage);
  const collection = NightEdit.createCollections(root,folio,records,audio);
  const memory = NightEdit.createMemory(root, audio, profile.equipped);
  const session = NightEdit.createSession({ pages, profile, chronicles, relicBook });
  const previous = widget.initial();
  let state = previous ? session.play(previous) : null;
  // Архив и выбор сида доступны и до первого письма.
  const context = () => state || { phase: 'end', hard: profile.hard(), floor: 1, relics: [], run: -1 };
  const clean=()=>session.screen==='menu' && context().phase==='end'
    ? root.querySelector('.clean-check').checked : !!state?.clean;
  let currentPage;
  let aim;
  let choice = null;
  let targeting = false;
  let animation = 0;
  let shotId = 0;
  let cinema = false;
  const reduce = () => NightEdit.reduced();

  const ui = NightEdit.createUI(root, {
    slot, cancel, retarget, rewind, choosePower, take, replay, acceptLoss, mode, state: context,
    collection, clean, revise(){if(NightEdit.blank.revise(state)){audio.ui('page');show(true);save();}},
    resume: () => { if (state && session.screen === 'menu') resume(); },
    chronicles, enterRoom, revisit, memory, renew, exchange, stopClock, sound: audio.ui, relicBook, save,
    onDiscovery: () => audio.ui('discovery'),
  }, records, profile);
  const scene = NightEdit.createScene(ui.scene, profile.equipped);
  root.querySelector('.archive-panel').addEventListener('close', () => {
    if (session.screen !== 'run') return foyer.redraw();
    ui.refreshLook(state);
    if (canAim()) aimAt(state.angle);
    else if (!cinema && state.phase !== 'flow') scene.drawIdle(state);
  });
  const input = NightEdit.bindInput(ui, {
    canAim, aimAt, shoot, restart, save, slot, cancel, retarget, target, targetKey,
    targeting: () => targeting,
  });

  function canAim() {
    return session.screen === 'run' && !foyer.busy() && !cinema && state?.phase === 'aim' && !root.querySelector('dialog[open]');
  }

  function save() {
    if (state) widget.save(state);
  }

  function aimAt(angle) {
    aim = game.aimAt(state, angle, choice);
    ui.showAim(state, aim);
    if (choice?.id === 'feather') ui.pack.select(aim.item);
    if (targeting) ui.fire.disabled = true;
    scene.drawAim(state, aim, reduce() ? 0 : performance.now() / 1000);
  }

  function setTargeting(active) {
    targeting = active;
    ui.scene.tabIndex = active ? 0 : -1;
    ui.scene.classList.toggle('choosing', active);
  }

  function floatBook() {
    if (NightEdit.reduced()) return;
    let last = -Infinity;
    function frame(time) {
      if (state.phase !== 'aim' || reduce()) return;
      if (time - last >= (NightEdit.eco?160:state.duel?40:76) && canAim()) {
        last = time;
        scene.drawAim(state, aim, time / 1000);
        ui.paintDetails(time/1000);
      }
      animation = requestAnimationFrame(frame);
    }
    animation = requestAnimationFrame(frame);
  }

  function show(focus = false, shot = null) {
    foyer.close();
    cancelAnimationFrame(animation);
    shotId++;
    choice = null;
    setTargeting(false);
    const pageKey = [state.run, state.replay, state.seed, state.page, state.path, state.letter].join('/');
    const changed = pageKey !== currentPage;
    const previousPage = currentPage;
    if (changed) {
      if (state.page < 3 && !state.practice && !state.legacy && !state.replay) pages.remember(state.seed, state.page);
      currentPage = pageKey;
    }
    audio.sync(state);
    ui.showPage(state, shot);
    if (changed && previousPage) {
      audio.ui('page');
      if (state.page === 1 || state.page === 2) {
        audio.schedule([{ id: NightEdit.pages.room(state).id, at: 110 }], 'room');
      }
    }
    if (shot && state.phase === 'end') {
      if (relicBook.rewards(state).length) audio.ui('relic');
      else if (profile.rewards(state).length) audio.ui('reward');
      else if (state.awards?.length) audio.ui('record');
    }
    if (state.phase === 'aim') {
      aimAt(state.angle);
      floatBook();
      if (focus) ui.slider.focus({ preventScroll: true });
    } else {
      scene.drawIdle(state);
      ui.showCover(state, focus);
    }
    if (previousPage && !reduce()) {
      if (changed || state.phase !== 'aim') {
        const layer = root.querySelector(state.phase === 'aim' ? '.stage' : '.slip');
        layer.animate?.([{ opacity: .15 }, { opacity: 1 }], 220);
      }
    }
  }

  function choosePower(index) {
    if (!inventory.offer(state, index)) return;
    audio.ui('reward');
    show(true);
    save();
  }

  function take(id, index) {
    if (!inventory.take(state, id, index)) return;
    if (id) audio.ui('reward');
    show(!state.duel);
    save();
    if (state.duel) vignette('enter', state.foes, () => show(true));
  }

  function renew() {
    if (!inventory.refresh(state)) return;
    audio.ui('page');
    show(true);
    save();
  }

  function exchange(index, power, study) {
    if (!inventory.swap(state, index, power, study)) return;
    audio.ui('reward');
    show(true);
    save();
  }

  function enterRoom(index) {
    if (!inventory.enterRoom(state, index)) return;
    show(true);
    save();
  }

  function revisit(i) {
    if (cinema || input.dragging() || !['aim', 'end'].includes(context().phase) || !NightEdit.content.mail[NightEdit.content.sequence[i]] || i > chronicles.best.length) return;
    input.reset();
    audio.cancel('shot');
    const hard = context().phase === 'end' ? profile.hard() : state.hard;
    const enter = () => {
      state = session.start({ clean:clean(), run:context().run + 1, hard, letter:NightEdit.content.sequence[i] });
      show(true);
      save();
    };
    if (session.screen==='menu') foyer.launch(enter);
    else enter();
  }

  function nextLetter(hard) {
    return session.start({ clean:clean(), run:state.run + 1, hard, letter:state.hp ? undefined : state.letter });
  }

  function mode(hard) {
    if (cinema || input.dragging() || !profile.select(state, hard)) return;
    if (state.phase === 'end') state = nextLetter(hard);
    input.reset();
    show(true);
    save();
  }

  function restart() {
    if (cinema || state.phase !== 'end') return;
    audio.cancel('shot');
    state = nextLetter(state.hard);
    show(true);
    save();
  }

  function replay(seed, repeat, worn) {
    if (cinema || !['aim', 'end'].includes(context().phase) || input.dragging()) return;
    const base = !state ? chronicles.start(-1, seed, profile.hard())
      : session.screen === 'menu' && state.phase === 'end' ? { ...state, hard: profile.hard() } : state;
    const fresh = game.replay(base, seed, repeat, repeat?base.clean:clean());
    if (!fresh) return;
    if (!repeat) {
      if (fresh.path !== undefined) fresh.branches = chronicles.branches();
      if (!relicBook.apply(fresh, worn)) return;
    }
    audio.cancel('shot');
    input.reset();
    const enter = () => {
      state = session.play(fresh);
      show(true);
      save();
    };
    if (session.screen==='menu') foyer.launch(enter);
    else enter();
  }

  function acceptLoss() {
    if (!game.acceptLoss(state)) return;
    records.finish(state);
    show(true);
    save();
  }

  function cancel() {
    if (!canAim() || input.dragging()) return;
    choice = null;
    setTargeting(false);
    ui.pack.select(null);
    aimAt(state.angle);
    ui.slider.focus({ preventScroll: true });
  }

  function stopClock(index) {
    if (!canAim() || state.inventory[index] !== 'clock' || itemUse.reason(state, index)) return;
    choice = { id: 'clock', slot: index, stop: true };
    aimAt(state.angle);
    ui.pack.select(aim.item);
    ui.slider.focus({ preventScroll: true });
  }

  function slot(index) {
    if (!canAim() || input.dragging()) return;
    audio.ui('select');
    if (choice?.slot === index) return cancel();
    const id = state.inventory[index];
    const reason = itemUse.reason(state, index);
    if (choice) cancel();
    if (reason) return ui.pack.explain(reason);
    if (id === 'clock') return ui.pack.askClock(index);
    choice = { id, slot: index };
    if (items.catalog[id].target) return retarget();
    aimAt(state.angle);
    ui.pack.select(aim.item);
    ui.slider.focus({ preventScroll: true });
  }

  function retarget() {
    if (!choice || !canAim() || !items.catalog[choice.id].target) return;
    setTargeting(true);
    choice.point = null;
    aimAt(state.angle);
    ui.pack.select(aim.item);
    ui.scene.focus({ preventScroll: true });
  }

  function target(x, y, confirm) {
    if (!targeting || !canAim()) return;
    choice.point = itemUse.targetAt(state, choice.id, x, y);
    aimAt(state.angle);
    if (confirm && aim.item.ready) {
      setTargeting(false);
      ui.fire.disabled = false;
      ui.slider.focus({ preventScroll: true });
    }
    ui.pack.select(aim.item, targeting);
  }

  function targetKey(key, fine) {
    if (key === 'Enter' || key === ' ') {
      if (choice.point) target(choice.point.x, choice.point.y, true);
      return;
    }
    const last = choice.point;
    if (choice.id === 'eraser') {
      const foes = state.foes.filter(itemUse.erasable);
      const current = foes.findIndex(foe => foe.x === last?.x && foe.y === last?.y);
      const step = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1;
      const next = foes[current < 0 ? 0 : (current + step + foes.length) % foes.length];
      target(next.x, next.y, false);
    } else {
      const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
      const step = fine ? 1 : 4;
      target(clamp((last?.x ?? 160) + step * dx, 36, 284), clamp((last?.y ?? 90) + step * dy, 18, 168), false);
    }
  }

  function animate(frame, finish) {
    cancelAnimationFrame(animation);
    if (NightEdit.reduced()) return finish();
    const id = ++shotId;
    const start = performance.now();
    function tick(time) {
      if (id !== shotId) return;
      if (frame(Math.max(0, time - start))) animation = requestAnimationFrame(tick);
      else finish();
    }
    animation = requestAnimationFrame(tick);
  }

  function vignette(kind, foes, done) {
    const won = kind === 'victory';
    audio.sync(state);
    if (!reduce()) audio.schedule(NightEdit.cues.scene(kind), 'scene');
    else audio.schedule([{ id: won ? 'pages' : kind }]);
    if (reduce() && !won) return done();
    const reveal = chronicles.result(state)?.reveal;
    const [title, subtitle, duration] = {
      enter: ['Переплётчик', chronicles.complete() && NightEdit.relics.has(state, 'scarf') ? '«Ты всё ещё носишь его?..»'
        : chronicles.complete() ? '«Покажи, что готов»' : state.hard ? 'Проклятый переплёт' : 'Хранитель запрещённых исправлений', 3200],
      opened: state.hard && foes[0].hp === 4
        ? ['III · Последняя редакция', chronicles.complete() ? '«Покажи, как ты справишься без меня»' : '«Я уже однажды позволил тебе пройти дальше. Больше я не совершу этой ошибки»', 3300]
        : ['Вторая фаза', '«Ты уже изменил слишком многое»', 2500],
      victory: reveal ? ['Он тебя узнал', 'Среди страниц мелькнула полоска красной шерсти.', 3500]
        : ['Переплётчик повержен', chronicles.complete() ? '«Ты готов»' : 'Страницы снова свободны', 3500],
    }[kind];
    const panel = root.querySelector('.vignette');
    const skip = root.querySelector('.skip-scene');
    root.querySelector('.chapter').textContent = title;
    root.querySelector('.subtitle').textContent = subtitle;
    skip.textContent = reveal ? 'К двери' : 'Пропустить';
    panel.classList.toggle('triumph', won);
    cinema = true;
    ui.showTransition(state, kind);
    if (won) save();
    panel.hidden = false;
    ui.lock();
    skip.focus({ preventScroll: true });
    function finish() {
      if (!cinema) return;
      cinema = false;
      audio.cancel('scene');
      skip.removeEventListener('click', finish);
      panel.hidden = true;
      cancelAnimationFrame(animation);
      if (reveal) memory.open(done);
      else done();
    }
    skip.addEventListener('click', finish);
    // В ожидании подтверждения не продвигаем забег и не запускаем новый ход.
    function rest() {
      if (!won) return finish();
      skip.textContent = 'Продолжить';
      let last = -Infinity;
      function gold(time) {
        if (!cinema) return;
        if (time - last > 50) {
          scene.drawVignette(kind, foes, 1, time / 1000);
          last = time;
        }
        animation = requestAnimationFrame(gold);
      }
      if (reduce()) scene.drawVignette(kind, foes, 1);
      else animation = requestAnimationFrame(gold);
    }
    animate(age => {
      scene.drawVignette(kind, foes, Math.min(1, age / duration));
      return age < duration;
    }, rest);
  }

  function rewind(index) {
    const last = state.previous;
    const rescue = state.phase === 'chance';
    if (!history.rewind(state, index)) return;
    if (rescue) root.querySelector('.cover').hidden = true;
    state.phase = 'flow';
    ui.lock(index);
    audio.cancel('shot');
    audio.schedule([{ id: 'clock' }]);
    audio.sync(state);
    animate(age => {
      scene.drawRewind(last, Math.min(1, age / 540));
      return age < 540;
    }, () => {
      state.phase = 'aim';
      show(true, { used: 'clock' });
      save();
    });
  }

  function shoot() {
    if (!canAim() || input.dragging() || targeting) return;
    const hadFocus = document.activeElement === ui.slider || document.activeElement === ui.fire;
    const shot = game.beginShot(state, aim);
    if (!shot) return;
    NightEdit.impressions.capture(state,aim,shot,profile.equipped);
    const length = aim.length;
    const duration = clamp(length * 1.25, 340, 715);
    const moveAt = duration * Math.max(1, shot.lastEffect / length);
    const wait = shot.shields.length ? 520 : shot.freeze ? 420 : shot.steps.includes(2) ? 340 : 260;
    ui.showShot(aim, state);
    audio.schedule(NightEdit.cues.shot(state, aim, shot, duration, moveAt, wait, reduce()), 'shot');
    animate(age => {
      if (age >= moveAt + wait) return false;
      const travel = age / duration * length;
      const step = clamp((age - moveAt) / wait, 0, 1);
      const progress = step * step * (3 - 2 * step);
      scene.drawShot(state, aim, shot, travel, progress, performance.now() / 1000);
      return true;
    }, () => {
      const before = state.foes;
      game.finishShot(state, shot);
      records.finish(state);
      if(folio.finish(state).length) audio.ui('impress');
      if (shot.victory) chronicles.finish(state);
      else chronicles.cleared(state);
      const conclude = () => {
        show(hadFocus || state.phase === 'chance' || !!shot.victory, shot);
        save();
      };
      if (shot.victory) {
        const fading = before.filter((_, i) => i === 0 || !Number.isFinite(aim.hits[i]));
        vignette('victory', fading, conclude);
      }
      else if (shot.opened && state.phase === 'aim') vignette('opened', state.foes, conclude);
      else conclude();
    });
  }

  function resume() {
    state = session.resume();
    show(true);
  }

  function home() {
    if (cinema || input.dragging() || state?.phase === 'flow') return;
    root.querySelector('.run-menu').close();
    cancelAnimationFrame(animation);
    audio.cancel('shot');
    input.reset();
    session.menu();
    foyer.open();
  }

  const foyer = NightEdit.createFoyer(root, {
    session, profile, chronicles, storage, audio, collection, state: context,
    resume,
    start() {
      state = session.start({ clean:clean(), run: context().run + 1 });
      show(true);
      save();
    },
  });
  NightEdit.createTrials(root,audio,folio,profile,foyer);
  root.querySelector('.home-run').onclick = home;
  root.querySelector('.home-result').onclick = home;
  if (state) show();
  else home();
  widget.subscribe(data => {
    if (cinema || foyer.busy() || session.screen === 'lesson' || state?.phase === 'flow' || input.dragging() || root.querySelector('dialog[open]')) return;
    const next = widget.read(data);
    if (next && JSON.stringify(state) !== JSON.stringify(next)) {
      state = session.play(next);
      input.reset();
      show();
    }
  });
};
