'use strict';

(() => {
  const { game, widget, clamp } = NightEdit;
  const ui = NightEdit.createUI(document.getElementById('nocturne-letters'), choosePower);
  const scene = NightEdit.createScene(ui.scene);
  let state = widget.initial() || game.start();
  let aim;
  let animation = 0;
  let shotId = 0;

  const input = NightEdit.bindInput(ui, {
    canAim: () => state.phase === 'aim',
    aimAt, shoot, restart, save,
  });

  function save() {
    widget.save(state);
  }

  function aimAt(angle) {
    aim = game.aimAt(state, angle);
    ui.showAim(state, aim);
    scene.drawAim(state, aim);
  }

  function show(focus = false) {
    cancelAnimationFrame(animation);
    shotId++;
    ui.showPage(state);
    if (state.phase === 'aim') {
      aimAt(state.angle);
      if (focus) ui.slider.focus({ preventScroll: true });
    } else {
      scene.drawIdle(state);
      ui.showCover(state, focus);
    }
  }

  function choosePower(index) {
    if (state.phase !== 'pick') return;
    game.choosePower(state, index);
    show(true);
    save();
  }

  function restart() {
    if (state.phase !== 'end') return;
    state = game.restart(state);
    show(true);
    save();
  }

  function shoot() {
    if (state.phase !== 'aim' || input.dragging()) return;
    const hadFocus = document.activeElement === ui.slider || document.activeElement === ui.fire;
    const thisShot = ++shotId;
    const shot = game.beginShot(state, aim);
    const startTime = performance.now();
    const length = aim.rays[0].len;
    const duration = clamp(length * 1.25, 340, 715);
    const moveAt = duration * Math.max(1, shot.lastEffect / length);
    const wait = shot.shields.length ? 520 : shot.steps.includes(2) ? 340 : 260;
    ui.showShot(aim);

    function finish() {
      game.finishShot(state, shot);
      show(hadFocus);
      save();
      if (state.phase === 'aim' && shot.drops) ui.showDrops(shot.drops);
    }

    function frame(time) {
      if (shotId !== thisShot) return;
      const age = time - startTime;
      if (age >= moveAt + wait) {
        finish();
        return;
      }
      const travel = age / duration * length;
      const step = clamp((age - moveAt) / wait, 0, 1);
      const progress = step * step * (3 - 2 * step);
      scene.drawShot(state, aim, shot, travel, progress);
      animation = requestAnimationFrame(frame);
    }

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) finish();
    else animation = requestAnimationFrame(frame);
  }

  show();
  widget.subscribe(data => {
    if (state.phase === 'flow' || input.dragging()) return;
    const next = widget.read(data);
    if (next && JSON.stringify(state) !== JSON.stringify(next)) {
      state = next;
      input.reset();
      show();
    }
  });
})();
