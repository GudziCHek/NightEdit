'use strict';

NightEdit.bindInput = function bindInput(ui, actions) {
  const { scene, slider, fire, again } = ui;
  let pointer = null;

  function point(event) {
    const rect = scene.getBoundingClientRect();
    const x = (event.clientX - rect.left) * 320 / rect.width - 160;
    const y = 168 - (event.clientY - rect.top) * 198 / rect.height;
    if (y > 0 || Math.abs(x) > 8) {
      actions.aimAt(Math.atan2(x, Math.max(3, y)) * 180 / Math.PI);
    }
  }

  scene.addEventListener('pointerdown', event => {
    if (!actions.canAim() || pointer !== null || event.button !== 0) return;
    pointer = event.pointerId;
    scene.setPointerCapture?.(pointer);
    point(event);
  });

  scene.addEventListener('pointermove', event => {
    if (actions.canAim() && event.pointerId === pointer) point(event);
  });

  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    scene.addEventListener(name, event => {
      if (pointer === event.pointerId) {
        pointer = null;
        actions.save();
      }
    });
  }

  slider.addEventListener('input', () => {
    if (actions.canAim()) actions.aimAt(Number(slider.value));
  });
  slider.addEventListener('change', actions.save);
  slider.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) actions.shoot();
    }
  });
  fire.addEventListener('click', actions.shoot);
  again.addEventListener('click', actions.restart);

  return {
    dragging: () => pointer !== null,
    reset() { pointer = null; },
  };
};
