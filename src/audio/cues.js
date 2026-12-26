'use strict';

// Времена вычисляются по пройденному пути луча, как в drawShot.
// Ни обновление прицела, ни повторная отрисовка не создают звук.
NightEdit.cues = (() => {
  const limits = { champion:1, pop: 4, bounce: 5, bomb: 3, break: 3, block: 3 };
  function group(events, reduced = false) {
    const sounds = [];
    const last = new Map();
    const counts = new Map();
    for (const e of events.sort((a, b) => a.at - b.at)) {
      const prior = last.get(e.id);
      if (prior && (reduced || e.at - prior.at < (e.id === 'bounce' ? 45 : 67))) {
        prior.x = (prior.x + e.x) / 2;
        prior.gain = Math.min(1.15, prior.gain * 1.07);
        continue;
      }
      const n = counts.get(e.id) || 0;
      if (n >= (limits[e.id] || 2)) continue;
      counts.set(e.id, n + 1);
      last.set(e.id, e);
      sounds.push(e);
    }
    if (reduced) {
      // Сохраняем ключевые подсказки без длинного отложенного залпа.
      return sounds.filter(e => !['bounce', 'swift'].includes(e.id))
        .map((e, i) => ({ ...e, at: Math.min(160, i * 27) }));
    }
    return sounds;
  }

  function shot(state, aim, plan, duration, moveAt, wait, reduced) {
    const events = [];
    const ms = distance => distance * duration / aim.length;
    const add = (id, at = 0, x = 160, gain = 1) => events.push({ id, at, x, gain });
    add('shot', 0, 160, plan.used === 'eraser' ? .26 : plan.used ? .63 : 1);
    if (plan.used) add(plan.used, 0, aim.item.target?.x);
    for (const ray of aim.rays) {
      for (const leg of ray.legs.slice(1)) add('bounce', ms(leg.len), leg.x, ray.thin ? .46 : .78);
      if (ray.stopped) add('absorbed', ms(ray.len), ray.stopped.x);
    }
    if (plan.scar) add('absorbed', moveAt + wait * .7, plan.scar.x);
    if (plan.cut) add('cut', ms(aim.cutAt), state.duel.thread.x);
    state.foes.forEach((f, i) => {
      const at = Math.min(aim.hits[i], aim.wounds[i], i === 0 ? aim.unlockAt : Infinity);
      if (Number.isFinite(aim.blocked[i])) {
        add(i === aim.stripped ? 'break' : 'block', ms(aim.blocked[i]), f.x);
        if (aim.chilled[i]) add('frost', ms(aim.blocked[i]) + 25, f.x);
      }
      if (Number.isFinite(at)) {
        if (plan.used === 'eraser' && aim.item.target.index === i) return;
        const id = Number.isFinite(aim.wounds[i]) && f.mark === 'lasting' ? 'block'
          : f.kind === 'binder' ? f.guard ? 'unlock' : 'wound'
          : f.kind === 'bomb' ? 'bomb' : f.kind === 'split' ? 'split' : f.guard ? 'break' : 'pop';
        if(f.mark) add('champion',ms(at)+24,f.x,.64);
        add(id, ms(at), f.x, id === 'pop' ? .69 : 1);
      } else if (plan.steps[i] === 2) add('swift', moveAt, f.x);
    });
    if (plan.freeze && !plan.victory) add('frost', moveAt, 160, .77);
    if (plan.shields.length) add('heal', moveAt + wait * .52, plan.shields[0].source.x);
    if (plan.summoned) add('summon', moveAt, plan.remaining.at(-1).x);
    for (const id of ['thread', 'wall']) {
      if (plan.duel?.[id]) add(id, moveAt + wait * .68, plan.duel[id].x);
    }
    if (plan.cursed) add('curse', moveAt + wait * .58, plan.cursed.x);
    if (plan.transformed) add('transform', moveAt + wait * .92);
    if (plan.saved) add('seal', moveAt + wait * .69);
    if (plan.drops > plan.saved) add('loss', moveAt + wait * .78);
    return group(events, reduced);
  }

  function scene(kind) {
    const sequence = {
      enter: [['enter', 0], ['creak', 940], ['lock', 2112]],
      opened: [['opened', 0], ['creak', 440], ['lock', 1740]],
      victory: [['unlock', 0], ['creak', 610], ['lock', 1120], ['pages', 1470], ['seal', 2850]],
    };
    return sequence[kind].map(([id, at]) => ({ id, at, x: 160, gain: .88 }));
  }
  return { shot, scene };
})();
