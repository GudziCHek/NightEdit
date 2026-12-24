'use strict';

NightEdit.bindInput = function bindInput(ui, actions) {
  const { scene, slider, fire, again } = ui;
  let pointer = null;
  let hold, repeat, prev, angle;
  const keys = slider.closest('.controls').querySelectorAll('[data-step]');
  function release(){
    slider.closest('.controls').classList.remove('precise');
    pointer=null;
    clearTimeout(hold);
    clearInterval(repeat);
  }
  window.addEventListener('blur',release);
  for (const key of keys) {
    const nudge=()=>{
      if(actions.canAim())actions.aimAt(Number(slider.value)+Number(key.dataset.step)*.5);
    };
    key.onpointerdown=e=>{
      if(pointer!==null || !actions.canAim() || e.button!==0)return;
      e.preventDefault();
      pointer=e.pointerId;
      key.setPointerCapture(pointer);
      nudge();
      hold=setTimeout(()=>{repeat=setInterval(nudge,90);},420);
    };
    key.onpointerup=key.onpointercancel=key.onlostpointercapture=e=>{
      if(pointer!==e.pointerId)return;
      release();
      actions.save();
    };
    key.onclick=e=>{
      if(!e.detail && actions.canAim() && pointer===null){nudge();actions.save();}
    };
  }
  // Собственная шкала не даёт бегунку прыгнуть при захвате за край.
  slider.addEventListener('pointerdown', e=>{
    if(!actions.canAim()||pointer!==null||e.button!==0)return;
    e.preventDefault();
    slider.focus({preventScroll:true});
    pointer=e.pointerId;
    slider.setPointerCapture(pointer);
    const rect=slider.getBoundingClientRect();
    prev=e.clientX;
    angle=Number(slider.value);
    const offset=prev-rect.left;
    if(Math.abs(offset-(angle+62)*rect.width/124)>Math.min(14,rect.width*.12)){
      angle=NightEdit.clamp(offset*124/rect.width-62,-62,62);
      actions.aimAt(angle);
    }
  });
  slider.addEventListener('pointermove',e=>{
    if(pointer!==e.pointerId||!actions.canAim())return;
    const rect=slider.getBoundingClientRect();
    const fine=e.clientY<rect.top-12;
    slider.closest('.controls').classList.toggle('precise',fine);
    angle=NightEdit.clamp(angle+(e.clientX-prev)*124/rect.width*(fine ? .14 : 1),-62,62);
    prev=e.clientX;
    actions.aimAt(angle);
  });
  for (const name of ['pointerup','pointercancel','lostpointercapture']) slider.addEventListener(name,e=>{
    if(pointer!==e.pointerId)return;
    release();
    actions.save();
  });

  function point(event, confirm = false) {
    const rect = scene.getBoundingClientRect();
    const x = (event.clientX - rect.left) * 320 / rect.width - 160;
    const y = 168 - (event.clientY - rect.top) * 198 / rect.height;
    if (actions.targeting()) {
      actions.target(x + 160, 168 - y, confirm);
      return;
    }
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
        if (actions.targeting()) {
          if (name === 'pointerup') point(event, true);
          else actions.retarget();
        } else actions.save();
      }
    });
  }

  document.addEventListener('keydown', event => {
    if (!actions.canAim() || event.altKey || event.ctrlKey || event.metaKey || pointer !== null) return;
    const { key } = event;
    if (key === '1' || key === '2' || key === 'Escape') {
      event.preventDefault();
      if (event.repeat) return;
      if (key === 'Escape') actions.cancel();
      else actions.slot(Number(key) - 1);
    }
  });

  scene.addEventListener('keydown', event => {
    if (!actions.canAim() || !actions.targeting()) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' '].includes(event.key)) {
      event.preventDefault();
      actions.targetKey(event.key, event.shiftKey);
    }
  });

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
    reset: release,
  };
};
