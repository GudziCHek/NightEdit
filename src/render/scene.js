'use strict';

NightEdit.createScene = function createScene(canvas, equipped = {}) {
  const g = canvas.getContext('2d');
  const { box, dot, line, oval, glow, glint } = NightEdit.createPixels(g);
  const { brass, butter, light, ice } = NightEdit.palette;
  const { WIDE, PIERCE } = NightEdit.perk;
  const { round } = Math;
  const binding = NightEdit.createBinderArt(g);
  const sprites = NightEdit.createSprites(g);
  const life=NightEdit.createLife(g,sprites);
  let clock=0;
  const rules = NightEdit.enemies;
  const effects = NightEdit.createEffects(g);

  const paper = document.createElement('canvas');
  paper.width = 320;
  paper.height = 198;
  let lastCat = null;
  let lastRoom;
  function drawPaper(state,time=0,firing=false) {
    clock=NightEdit.reduced()?0:time;
    const room = state?.trial==='mirror'?'vault':state ? NightEdit.pages.room(state).id : lastRoom;
    if (lastCat !== equipped.cat || lastRoom !== room) {
      const background = paper.getContext('2d');
      NightEdit.drawLibrary(background, equipped.cat);
      NightEdit.storyArt.decorate(background, room);
      if(room)NightEdit.rooms.decorate(background, room);
      lastRoom = room;
      lastCat = equipped.cat;
    }
    g.drawImage(paper, 0, 0);
    if(state)life.stage(room,clock,state,equipped.cat,firing);
    if (state?.embers?.length) {
      g.save();
      g.beginPath();
      g.rect(36, 18, 248, 150);
      g.clip();
      for (const { x, y } of state.embers) {
        life.fire(x,y,clock,rules.radius);
      }
      g.restore();
    }
  }

  function enemy(foe, hot, alpha = 1, splash = false, ignore = false) {
    const x = round(foe.x);
    const y = round(foe.y);
    const small = foe.kind === 'small';
    g.save();
    g.globalAlpha = alpha;
    if (foe.kind === 'binder') {
      binding.book(foe, 0, hot);
      g.restore();
      return;
    }
    oval(x, y + (small ? 7 : 9), small ? 6 : 10, 2, '#100d2090');
    if (hot) glow(x, y, 19, '#ffbf642e');
    const armoredArrow = foe.kind === 'swift' && foe.guard;
    life.actor(NightEdit.bestiary.kindOf(foe),x,y,foe.style,clock,foe.mark,ignore);
    if (armoredArrow) {
      for (const d of [-1, 1]) {
        line(x, y - 10, x + d * 11, y - 7, butter);
        line(x + d * 11, y - 7, x + d * 8, y + 4, brass);
        line(x + d * 8, y + 4, x, y + 12, butter);
      }
    }
    if (foe.curse) {
      glow(x, y - 7, 17, '#ff153899');
      box(x - 6, y - 15, 13, 6, '#760726');
      for (const side of [-1, 1]) {
        line(x + side * 13, y - 6, x + side * 13, y + 5, '#ff4570');
        line(x + side * 13, y + 5, x + side * 10, y + 8, '#ff4570');
      }
      for (let i = 0; i < 2; i++) glint(x + i * 6 - 3, y - 12, 2, i < foe.curse ? butter : '#af4460');
    }

    if (hot) {
      const color = splash === 'shard' ? '#b5d8ff' : splash ? '#ff8b38' : light;
      const w = small ? 7 : 11;
      const hgt = small ? 8 : 10;
      for (const h of [-1, 1]) {
        for (const v of [-1, 1]) {
          line(x + w * h, y + hgt * v, x + (w - 3) * h, y + hgt * v, color);
          line(x + w * h, y + hgt * v, x + w * h, y + (hgt - 3) * v, color);
        }
      }
    }
    g.restore();
  }

  // Ледяная кромка остаётся видимой при отключённых анимациях.
  function frost({ x, y, kind }, strength, pulse = 0) {
    const w = kind === 'small' ? 6 : 10;
    const base = y + (kind === 'small' ? 6 : 8);
    g.save();
    g.globalAlpha = strength;
    glow(x, y, 16, '#6ddfff66');
    line(x - w, base + 1, x + w, base + 1, '#3476b8');
    line(x - w + 1, base, x + w - 1, base, ice);
    for (const dir of [-1, 1]) {
      const edge = x + w * dir;
      for (let j = 0; j < 5; j++) {
        const height = [6, 4, 2, 3, 1][j];
        box(edge - dir * j, base - height, 1, height, j % 2 ? '#40bde4' : ice);
        dot(edge - dir * j, base - height, '#efffff');
      }
    }
    glint(x, base, 2, light);
    if (pulse > 0) {
      for (const dir of [-1, 1]) {
        const edge = x + w * dir;
        const top = base - round(pulse * (w + 5));
        line(edge, base, edge, top, ice);
        line(edge - dir, base, edge - dir, top + 2, '#56c5e0');
        glint(edge, top, round(3 * pulse), light);
      }
    }
    g.restore();
  }

  function block({ x, y }, t) {
    // Щит вспыхивает в момент контакта, а не при выдаче брони Целителем.
    g.save();
    g.globalAlpha = 1 - t * t;
    glow(x, y, 22, '#ffbe3ba0');
    for (const dir of [-1, 1]) {
      const edge = x + dir * 10;
      line(x, y - 10, edge, y - 7, butter);
      line(edge, y - 7, edge, y + 2, light);
      line(edge, y + 2, x, y + 11, butter);
      const reach = 9 + round(t * 7);
      glint(x + dir * reach, y + 5 - round(11 * t), 2, light);
      dot(x + dir * (reach - 3), y + 9 + round(3 * t), brass);
    }
    glint(x, y + 9, 2 + round(4 * (1 - t)), light);
    g.restore();
  }

  function drawIdle(state) {
    drawPaper(state);
    state.foes.forEach(foe => enemy(foe, false));
  }

  function waxRing(wax, travel) {
    if (!wax) return;
    const { x, y, at, radius } = wax;
    const preview = travel === undefined;
    const t = preview ? 0 : (travel - at) / 90;
    if (t < 0 || t >= 1) return;
    g.save();
    g.beginPath();
    g.rect(35, 17, 250, 152);
    g.clip();
    const r = preview ? radius : radius * Math.min(1, t * 1.65);
    g.globalAlpha = preview ? .8 : 1 - t;
    glow(x, y, radius + 3, preview ? '#ff7a343d' : '#ff8930e6');
    for (let i = 0; i < 80; i++) {
      if (preview && i % 2) continue;
      const a = i * Math.PI / 40;
      box(x + r * Math.cos(a), y + r * Math.sin(a), i % 4 ? 1 : 2, 1, i % 4 ? '#ff894d' : '#ffe792');
    }
    g.restore();
    glint(x, y, preview ? 3 : 5, '#ffc55c');
  }

  function moonShadow(x) {
    g.save();
    g.translate(x, 46);
    glow(0, 0, 30, '#78cfff42');
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 20; i++) {
        const y = -8 - Math.round(Math.sin(i * Math.PI / 22) * 4);
        box(i * dir, y, 1, 18, '#7fdcfc45');
        dot(i * dir, y, '#a7f0ff');
        dot(i * dir, y + 18, '#a7f0ff');
        if (i % 3 === 0) dot(20 * dir, y + i, '#b7ebfc');
      }
    }
    line(0, -8, 0, 10, '#7ad6ec');
    oval(8, -2, 5, 5, '#b3f2ff');
    oval(10, -4, 4, 4, '#46618c');
    glint(-14, -4, 2, light);
    glint(18, -10, 3, '#cbfaff');
    g.restore();
  }

  function drawAim(state, aim, time = 0) {
    drawPaper(state,time);
    if (state.duel) binding.arena(state.foes[0], time);
    if (aim.shadow) moonShadow(aim.shadow);
    waxRing(aim.wax);
    for (let r = aim.rays.length - 1; r >= 0; r--) {
      const ray = aim.rays[r];
      ray.legs.forEach(({ x, y, vx, vy, d }, j) => {
        const reflected = j || state.perks.includes(PIERCE);
        const color = ray.quill ? '#ffdf74' : aim.item?.id === 'feather' ? '#e2efff'
          : r ? (reflected ? '#ffb573' : '#c5acff') : reflected ? butter : ice;
        if (!ray.thin && state.perks.includes(WIDE)) {
          g.save();
          g.globalAlpha = 0.085;
          g.lineWidth = 17;
          g.strokeStyle = color;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + d * vx, y + d * vy);
          g.stroke();
          g.restore();
        }
        for (let z = 1 + r; z < d; z += ray.thin ? 4 : 5) {
          if (r) box(x + vx * z - 1, y + vy * z - 1, 3, 3, '#170f2bbf');
          if (ray.thin) {
            dot(x + vx * z, y + vy * z, color);
            continue;
          }
          box(x + vx * z - 1, y + vy * z - 1, 2, 2, color);
          dot(x + vx * z - 1, y + vy * z - 1, light);
        }
        if (j) {
          glow(x, y, 10, '#ffc5545e');
          glint(x, y, 3, light);
        }
      });
    }
    if (state.duel) binding.marks(state, aim, time);
    const gold = aim.rays[0].golden;
    if (gold) {
      glow(gold.x, gold.y, 20, '#ffaa23cf');
      glint(gold.x, gold.y, 6, '#ffd257');
      glint(gold.x + (gold.x === 36 ? 6 : -6), gold.y - 5, 2, light);
    }
    const frozen = NightEdit.game.isFrozen(state) || aim.item?.id === 'candle' || aim.item?.id === 'clock';
    if(frozen)clock=0;
    state.foes.forEach((foe, i) => {
      if (foe.kind === 'binder') {
        binding.book(foe, time, aim.bossHit);
        if (Number.isFinite(aim.blocked[i])) glint(foe.x, foe.y + 7, 4, aim.chilled[i] ? ice : butter);
        return;
      }
      const hit = Number.isFinite(aim.hits[i]);
      enemy(foe, hit, 1, aim.shard?.target === i ? 'shard' : !Number.isFinite(aim.direct[i]),
        !hit && foe.mark==='mirror' && life.reflected(foe,aim,state.perks.includes(WIDE)));
      if (Number.isFinite(aim.wounds[i])) {
        line(foe.x - 4, foe.y - 8, foe.x + 4, foe.y - 16, light);
        glint(foe.x, foe.y + 7, 3, butter);
      }
      if (aim.doubleSteps?.includes(i)) {
        for (const d of [-1, 1]) for (const y of [8, 11]) {
          line(foe.x + d * 3, foe.y + y, foe.x, foe.y + y + 2, '#ff997c');
        }
      }
      if (aim.pierced.includes(i)) glint(foe.x, foe.y - 9, 3, aim.item?.id === 'feather' ? '#cee6ff' : butter);
      if (aim.shard?.target === i) {
        const { x, y } = foe;
        glow(x, y, 18, '#b1ccff55');
        for (const d of [-1, 1]) {
          line(x - 4, y + d * 13, x, y + d * 10, '#b5d8ff');
          line(x + 4, y + d * 13, x, y + d * 10, '#ffffff');
        }
      }
      if ((frozen || aim.chilled[i]) && !hit) frost(foe, 0.9);
      if (foe.guard && foe.coldSpent) glint(foe.x, foe.y - 7, 3, ice);
      if (aim.stripped === i) line(foe.x - 4, foe.y + 3, foe.x + 4, foe.y - 5, butter);
      if (Number.isFinite(aim.blocked[i])) glint(foe.x, foe.y + 6, 3, butter);
    });
    effects.preview(state.foes, aim.item);
    glow(160, 168, 12, '#50e5ff86');
    oval(160, 168, 4, 4, '#23627e');
    oval(160, 168, 3, 3, ice);
    oval(160, 167, 2, 2, light);
  }

  function burst(foe, t) {
    if (t > 1) return;
    glow(foe.x, foe.y, round(16 - 8 * t), '#fe8c532e');
    const colors = [butter, foe.guard ? ice : '#ef608a', light, '#ae63e8'];
    for (let j = 0; j < 10; j++) {
      const a = 2.4 * j;
      const d = (5 + 14 * t) * (0.6 + (j % 4) / 7);
      box(foe.x + d * Math.cos(a), foe.y + d * Math.sin(a) + t * t * 6,
        t < 0.5 ? 3 : 2, t < 0.5 ? 3 : 2, colors[j % 4]);
    }
    if (t < 0.55) glint(foe.x, foe.y, round(8 * (1 - t)), light);
  }

  function shatter({ x, y }, delta, silver) {
    if (delta > 170) return;
    const t = delta / 170;
    const edge = silver ? '#a4ceff' : '#ffae36';
    const flash = silver ? '#f2fbff' : light;
    g.save();
    g.globalAlpha = 1 - t * t;
    glow(x, y, 23 + 6 * t, silver ? '#87baffbd' : '#ffc248cf');
    for (const dir of [-1, 1]) {
      const px = x + dir * (2 + 13 * t);
      const py = y - 10 * t + 16 * t * t;
      line(px, py - 7, px + dir * 7, py - 5, edge);
      line(px + dir * 7, py - 5, px + dir * 5, py + 3, flash);
      line(px + dir * 5, py + 3, px + dir, py + 7, edge);
      line(px, py - 5, px + dir * 2, py, flash);
      glint(px + dir * 5, py - 10 * t, 3, flash);
      glint(px - dir, py + 9 * t, 2, edge);
    }
    g.restore();
  }

  function splinter(foes, shard, travel) {
    const { source, target, at, end } = shard;
    const from = foes[source];
    const to = foes[target];
    if (travel < at || travel > end) return;
    const t = (travel - at) / (end - at);
    const x = from.x + t * (to.x - from.x);
    const y = from.y + t * (to.y - from.y);
    line(from.x, from.y, x, y, '#a7c7ff');
    glow(x, y, 12, '#aacdffdf');
    glint(x, y, 4, '#ffffff');
  }

  function blast(foe, delta, reach) {
    if (delta > 170) return;
    const age = delta / 170;
    const radius = reach * Math.min(1, delta / rules.delay);
    g.save();
    g.globalAlpha = 1 - age;
    glow(foe.x, foe.y, 24 + radius, '#ff631f88');
    oval(foe.x, foe.y, 1 + round(14 * (1 - age)), 1 + round(14 * (1 - age)), '#fff3a4');
    // Пиксельное кольцо доходит до соседей в момент цепной реакции.
    for (let j = 0; j < 80; j++) {
      const a = j * Math.PI / 40;
      const r = radius + (j % 4) * age * 6;
      const x = foe.x + Math.cos(a) * r;
      const y = foe.y + Math.sin(a) * r;
      if (j % 8 === 0) glint(x, y, 3, light);
      else box(x, y, 2, 2, j % 3 ? '#ff8a32' : '#ffe992');
    }
    g.restore();
  }

  function shieldPulse({ source, target }, t) {
    const x = round(source.x + t * (target.x - source.x));
    const y = round(source.y + t * (target.y - source.y));
    g.save();
    g.globalAlpha = Math.sin(t * Math.PI);
    line(source.x, source.y, x, y, '#8efac3');
    glow(x, y, 18, '#65eab88b');
    glint(x, y, 4, light);
    if (t > 0.55) {
      glow(target.x, target.y, 24, '#ffe585b0');
      glint(target.x - 7, target.y - 7, 3, butter);
      glint(target.x + 7, target.y + 7, 2, butter);
    }
    g.restore();
  }

  function bolt(ray, distance, perks, silver) {
    const trail = equipped.trail === 'gold' ? '#ffb438' : equipped.trail === 'crimson' ? '#f92958' : null;
    for (let i = 0; i < ray.legs.length; i++) {
      const { x, y, vx, vy, d, len } = ray.legs[i];
      const z = distance - len;
      const color = silver ? '#d3e2ff' : ray.quill ? '#ffd67a' : trail || (i || perks.includes(PIERCE) ? butter : ice);
      if (z < 0) break;
      if (i > 0 && z < 56) glint(x, y, Math.ceil(5 * (1 - z / 56)), light);
      for (let t = Math.max(0, z - 48); t <= Math.min(d, z); t++) {
        const alpha = 1 - (z - t) / 50;
        const w = round(alpha * (ray.thin ? 1 : perks.includes(WIDE) ? 4 : 2));
        g.globalAlpha = alpha;
        box(x + vx * t - w, y + vy * t - w, w * 2 + 1, w * 2 + 1, color);
        if (Math.floor(t)%12===0 && !NightEdit.eco) {
          const side=Math.floor(t)%24?-1:1;
          const flank=x+vx*t+side*vy*5, edge=y+vy*t-side*vx*5;
          if(perks.includes(NightEdit.perk.COLD)) glint(flank,edge,1,ice);
          if(perks.includes(NightEdit.perk.FIRE)) box(flank,edge-1,1,2,'#ff793d');
          if(perks.includes(PIERCE)) dot(x+vx*t,y+vy*t,light);
          if(perks.includes(NightEdit.perk.MIRROR) || ray.thin) dot(flank,edge,'#ebadff');
        }
        if (trail && !ray.thin && Math.floor(t) % 8 === 0) {
          const offset = Math.floor(t) % 16 ? 5 : -5;
          glint(x + vx * t + vy * offset, y + vy * t - vx * offset, 1, silver ? trail : light);
        }
      }
      g.globalAlpha = 1;
      if (z <= d) {
        const h = x + vx * z;
        const k = y + vy * z;
        const radius = ray.thin ? 2 : perks.includes(WIDE) ? 5 : 3;
        glow(h, k, 14, silver ? '#b5cfff99' : '#ffc78070');
        if (silver) glint(h - 5 * vx + 4, k - 5 * vy, 3, '#fff');
        oval(h, k, radius, radius, light);
      }
    }
  }

  function drawShot(state, aim, shot, travel, progress, time) {
    drawPaper(state,time,progress<.45);
    if(shot.freeze)clock=0;
    if (state.duel) {
      binding.arena(state.foes[0], time);
      binding.marks(state, aim, time, travel);
    }
    const movement = shot.shields.length ? Math.min(1, progress * 2) : progress;
    state.foes.forEach((foe, i) => {
      if (foe.kind === 'binder') {
        binding.flight(foe, shot, aim, travel, movement, time);
        const age = travel - aim.unlockAt;
        if (foe.guard && age >= 0) shatter({ x: foe.x, y: foe.y + 8 }, age, shot.used === 'feather');
        return;
      }
      const delta = travel - aim.hits[i];
      if (delta >= 0) {
        if (shot.used === 'eraser' && aim.item.target.index === i) effects.erase(foe, delta / 185);
        else if (foe.kind === 'bomb') blast(foe, delta, aim.radius);
        else if (foe.guard) shatter(foe, delta, shot.used === 'feather' && aim.pierced.includes(i));
        else burst(foe, delta / 170);
        return;
      }
      const y = foe.y + shot.steps[i] * rules.row * movement;
      if (shot.steps[i] === 2 && movement > 0 && movement < 1) {
        for (const dx of [-5, 0, 5]) {
          line(foe.x + dx, Math.max(foe.y, y - 18), foe.x + dx, y, '#70dbff8c');
        }
      }
      const wounded = foe.mark === 'lasting' && travel >= aim.wounds[i];
      if (y < rules.line) enemy({ ...foe, y, mark:wounded ? undefined : foe.mark }, false, y > 157 ? (rules.line - y) / 11 : 1);
      else glow(foe.x, 166, 18, '#ff334d88');
      if (wounded) {
        const age = (travel - aim.wounds[i])/120;
        if (age<1) {
          glow(foe.x,y,16,'#ffb74a54');
          for(const d of [-1,1]) glint(foe.x+d*(3+age*10),y-11-age*4,2,butter);
        }
      }
    });
    if (shot.summoned && progress > 0) {
      for (const minion of shot.remaining.slice(-shot.summoned)) {
        const y = minion.y - 12 * (1 - progress);
        glow(minion.x, y, 18, '#e44a8880');
        enemy({ ...minion, y }, false, progress);
      }
    }
    for (const { child, dx, at } of shot.births) {
      if (travel < at) continue;
      const t = Math.min(1, (travel - at) / 155);
      enemy({ ...child, x: child.x - dx * (1 - t), y: child.y - Math.sin(Math.PI * t) * 7 }, false, t);
    }
    if (progress > 0.5) {
      for (const shield of shot.shields) shieldPulse(shield, progress * 2 - 1);
    }
    waxRing(aim.wax, travel);
    const gold = aim.rays[0].golden;
    if (gold && Math.abs(travel - gold.at) < 50) glint(gold.x, gold.y, 7, '#ffd769');
    effects.apply(aim.item, travel);
    if (aim.shard) splinter(state.foes, aim.shard, travel);
    aim.rays.forEach(ray => bolt(ray, travel, state.perks, shot.used === 'feather'));
    const pulse = Math.sin(progress * Math.PI);
    state.foes.forEach((foe, i) => {
      if (travel >= aim.hits[i]) return;
      const age = (travel - aim.blocked[i]) / 195;
      if (aim.stripped === i && age >= 0) shatter(foe, age * 195, false);
      if (age >= 0 && age < 1) block(foe, age);
      if (foe.kind === 'binder') return;
      if (shot.freeze || (shot.chilled[i] && age >= 0)) {
        frost(foe, 0.65 + 0.35 * pulse, pulse);
        if (shot.chilled[i]) glint(foe.x, foe.y - 7, 3, ice);
      }
    });
    if (shot.drops && progress > 0.7) {
      box(34, 166, 253, 2, shot.saved ? butter : '#ff726d');
      if (shot.saved) glint(160, 166, 6, light);
    }
  }

  function drawRewind(last, t) {
    drawPaper();
    if (last.duel) {
      binding.arena(last.foes[0], t);
      binding.marks(last, { cutAt: Infinity, rays: [] }, t);
    }
    effects.rewind(last, t, enemy);
  }

  function drawVignette(kind, foes, t, time = 0) {
    drawPaper();
    binding.vignette(kind, foes, t, enemy, time);
  }

  return { drawIdle, drawAim, drawShot, drawRewind, drawVignette };
};
