'use strict';

(() => {
  const { game, widget, clamp, itemUse, inventory, items, history } = NightEdit;
  const root = document.getElementById('nocturne-letters');
  let storage;
  try { storage = window.localStorage; } catch { /* Вкладка без хранилища. */ }
  const pages = NightEdit.pages.createHistory(storage);
  const records = NightEdit.createRecords(storage);
  let state = widget.initial() || game.start(0, 0, pages.next());
  let currentPage;
  let aim;
  let choice = null;
  let targeting = false;
  let animation = 0;
  let shotId = 0;
  let cinema = false;
  const ui = NightEdit.createUI(root, {
    slot, cancel, retarget, rewind, choosePower, take, replay, acceptLoss, state: () => state,
  }, records);
  const scene = NightEdit.createScene(ui.scene);
  const input = NightEdit.bindInput(ui, {
    canAim, aimAt, shoot, restart, save, slot, cancel, retarget, target, targetKey,
    targeting: () => targeting,
  });

  function canAim() {
    return !cinema && state.phase === 'aim' && !root.querySelector('dialog[open]');
  }

  function save() {
    widget.save(state);
  }

  function aimAt(angle) {
    aim = game.aimAt(state, angle, choice);
    ui.showAim(state, aim);
    if (choice?.id === 'feather') ui.pack.select(aim.item);
    if (targeting) ui.fire.disabled = true;
    scene.drawAim(state, aim);
  }

  function setTargeting(active) {
    targeting = active;
    ui.scene.tabIndex = active ? 0 : -1;
    ui.scene.classList.toggle('choosing', active);
  }

  function floatBook() {
    if (!state.duel || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let last = -Infinity;
    function frame(time) {
      if (state.phase !== 'aim' || !state.duel) return;
      if (time - last >= 40 && canAim()) {
        last = time;
        scene.drawAim(state, aim, time / 1000);
      }
      animation = requestAnimationFrame(frame);
    }
    animation = requestAnimationFrame(frame);
  }

  function show(focus = false, shot = null) {
    cancelAnimationFrame(animation);
    shotId++;
    choice = null;
    setTargeting(false);
    const pageKey = [state.run, state.replay, state.seed, state.page].join('/');
    if (pageKey !== currentPage) {
      if (state.page < 3 && !state.legacy && !state.replay) pages.remember(state.seed, state.page);
      currentPage = pageKey;
    }
    ui.showPage(state, shot);
    if (state.phase === 'aim') {
      aimAt(state.angle);
      floatBook();
      if (focus) ui.slider.focus({ preventScroll: true });
    } else {
      scene.drawIdle(state);
      ui.showCover(state, focus);
    }
  }

  function choosePower(index) {
    if (!inventory.offer(state, index)) return;
    show(true);
    save();
  }

  function take(id, index) {
    if (!inventory.take(state, id, index)) return;
    show(!state.duel);
    save();
    if (state.duel) vignette('enter', state.foes, () => show(true));
  }

  function restart() {
    if (state.phase !== 'end') return;
    state = game.restart(state, pages.next());
    show(true);
    save();
  }

  function replay(seed) {
    if (!['aim', 'end'].includes(state.phase) || input.dragging()) return;
    const fresh = game.replay(state, seed);
    if (!fresh) return;
    input.reset();
    state = fresh;
    show(true);
    save();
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

  function slot(index) {
    if (!canAim() || input.dragging()) return;
    if (choice?.slot === index) return cancel();
    const id = state.inventory[index];
    const reason = itemUse.reason(state, index);
    if (choice) cancel();
    if (reason) return ui.pack.message(id ? items.catalog[id].action + ' ' + reason : reason);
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
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return finish();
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
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return done();
    const [title, subtitle, duration] = {
      enter: ['Переплётчик', 'Хранитель запрещённых исправлений', 2400],
      opened: ['Вторая фаза', '«Ты уже изменил слишком многое»', 1450],
      victory: ['Переплётчик повержен', 'Страницы снова свободны', 1800],
    }[kind];
    const panel = root.querySelector('.vignette');
    const skip = root.querySelector('.skip-scene');
    root.querySelector('.chapter').textContent = title;
    root.querySelector('.subtitle').textContent = subtitle;
    cinema = true;
    ui.showTransition(state, kind);
    panel.hidden = false;
    ui.lock();
    skip.focus({ preventScroll: true });
    function finish() {
      if (!cinema) return;
      cinema = false;
      skip.removeEventListener('click', finish);
      panel.hidden = true;
      done();
    }
    skip.addEventListener('click', finish);
    animate(age => {
      scene.drawVignette(kind, foes, Math.min(1, age / duration));
      return age < duration;
    }, finish);
  }

  function rewind(index) {
    const last = state.previous;
    const rescue = state.phase === 'chance';
    if (!history.rewind(state, index)) return;
    if (rescue) root.querySelector('.cover').hidden = true;
    state.phase = 'flow';
    ui.lock(index);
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
    const length = aim.length;
    const duration = clamp(length * 1.25, 340, 715);
    const moveAt = duration * Math.max(1, shot.lastEffect / length);
    const wait = shot.shields.length ? 520 : shot.freeze ? 420 : shot.steps.includes(2) ? 340 : 260;
    ui.showShot(aim, state);
    animate(age => {
      if (age >= moveAt + wait) return false;
      const travel = age / duration * length;
      const step = clamp((age - moveAt) / wait, 0, 1);
      const progress = step * step * (3 - 2 * step);
      scene.drawShot(state, aim, shot, travel, progress);
      return true;
    }, () => {
      const before = state.foes;
      game.finishShot(state, shot);
      records.finish(state);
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

  show();
  widget.subscribe(data => {
    if (cinema || state.phase === 'flow' || input.dragging() || root.querySelector('dialog[open]')) return;
    const next = widget.read(data);
    if (next && JSON.stringify(state) !== JSON.stringify(next)) {
      state = next;
      input.reset();
      show();
    }
  });
})();
