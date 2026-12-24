'use strict';

// Пиксельный рисунок на той же сетке, что у библиотеки и клякс.
NightEdit.createBinderArt = function createBinderArt(g) {
  const { dot, box, line, oval, glint, glow } = NightEdit.createPixels(g);
  const { butter, light, ice } = NightEdit.palette;
  const dark = '#100a1b', trim = '#7f3b2b', gold = '#e49038', red = '#b62044';
  const sides = [-1, 1];
  const { round, sin, cos } = Math;

  function mirror(draw) {
    for (const dir of sides) {
      g.save();
      g.scale(dir, 1);
      draw(dir);
      g.restore();
    }
  }

  function ribbon(dir, t, angry) {
    const rate = angry ? 1.65 : 1;
    const wave = i => 7 * sin(i * .145 + t * rate + dir) + 2 * cos(i * .3 - t);
    const start = angry ? 23 : 17;
    const points = [];
    for (let i = 0; i <= 30; i++) {
      const x = start + i * .65 + 3 * sin(i * .19);
      const y = 5 + i * .33 + wave(i);
      points.push([round(x), round(y)]);
    }
    for (const [x, y] of points) box(x - 1, y - 3, 3, 8, dark);
    points.forEach(([x, y], i) => {
      const h = i > 26 ? 4 : 6;
      box(x, y - 2, 1, h, wave(i) > 0 ? '#951433' : '#dc2c43');
      dot(x, y - 2, '#ff7361');
      box(x, y + 2, 1, 2, '#620e2d');
      if (i === 24 || i === 26) box(x, y - 2, 1, 6, butter);
    });
  }

  function cover() {
    // Кожаные крышки с тиснением, две пары уголков и позолоченный срез.
    box(-22, -16, 44, 32, dark);
    box(-24, -14, 48, 28, dark);
    box(-23, -13, 46, 26, '#650e2e');
    box(-21, -15, 42, 30, '#98213a');
    box(-20, -14, 40, 26, '#bd2c41');
    box(-20, -13, 40, 24, '#8a1536');
    box(-19, -12, 38, 22, '#59112c');
    box(-18, -11, 36, 20, '#831632');
    box(-20, 12, 40, 2, '#e58d50');
    box(-19, 12, 38, 1, '#ffe4a0');
    mirror(() => {
      for (const sy of sides) {
        g.save();
        g.scale(1, sy);
        box(14, 12, 8, 3, trim);
        box(19, 7, 4, 7, trim);
        box(14, 13, 8, 2, gold);
        box(21, 7, 2, 7, gold);
        line(13, 14, 21, 6, gold);
        line(15, 14, 22, 7, butter);
        dot(20, 12, light);
        box(18, 11, 2, 2, trim);
        dot(18, 11, light);
        line(3, 10, 13, 10, '#c2583c');
        dot(9, 9, butter);
        g.restore();
      }
      box(2, -15, 2, 27, '#420e27');
      box(4, -15, 1, 24, gold);
      line(5, -12, 11, -6, trim);
      line(11, -6, 16, -11, gold);
    });
    box(-2, -14, 4, 25, '#c42a36');
    box(-1, -14, 1, 24, '#ff7051');
    for (let y = -14; y < -7; y += 4) box(-3, y, 6, 2, butter);
  }

  function spread(dir, t) {
    // Слои страниц расходятся от корешка, верхний край колышется.
    for (let x = 0; x < 30; x++) {
      const curl = sin(x / 29 * Math.PI);
      const edge = round(-10 - 6 * curl + sin(t * 3 + x / 7 + dir) * curl * 1.5);
      const base = round(15 - 5 * curl);
      box(x, edge - 2, 1, base - edge + 6, dark);
      box(x, edge - 1, 1, base - edge + 3, '#891332');
      dot(x, base + 1, '#f83b48');
      if (x > 26) continue;
      box(x, edge, 1, base - edge, '#ac5437');
      box(x, edge, 1, base - edge - 2, '#e89552');
      box(x, edge, 1, base - edge - 4, x < 4 ? '#b44138' : x < 8 ? '#ec8050' : '#ffd28a');
      dot(x, edge, '#fff3bd');
      dot(x, base - 2, '#ffe297');
      if (x > 7 && x < 25) {
        for (let j = 0; j < 5; j++) {
          if ((x + j * 3) % 7) dot(x, edge + 3 + j * 3, j % 2 ? '#c36540' : '#9a3737');
        }
      }
    }
    for (let j = 0; j < 3; j++) {
      const x = 9 + j * 6;
      line(x, -15, x + 2, -10 + j, '#62132e');
      line(x + 2, -10 + j, x - 1, -8 + j, '#af4230');
    }
    // Такой же сгиб останется на карточках из Хроник.
    if (dir > 0) {
      for (let j = 0; j < 6; j++) box(21 + j, 4 + j, 6 - j, 1, '#a45d40');
      line(21, 4, 26, 9, light);
    }
    glint(28, -10, 3, butter);
    glint(28, 14, 2, gold);
  }

  function clasp() {
    box(-4, 3, 8, 8, dark);
    box(-3, 2, 6, 6, gold);
    box(-2, 3, 4, 5, dark);
    box(-6, 6, 12, 9, dark);
    box(-4, 14, 8, 3, dark);
    box(-5, 7, 10, 7, '#c66a29');
    box(-4, 7, 8, 6, '#ffd45a');
    box(-3, 13, 6, 2, gold);
    box(-4, 7, 8, 1, light);
    box(-1, 9, 3, 2, dark);
    box(0, 10, 1, 3, dark);
    glint(-4, 7, 2, light);
  }

  function book(foe, t = 0, hot = false, portrait = false) {
    const { x, y, guard, hp } = foe;
    const stage = NightEdit.binder.phase(hp, foe.hard);
    const angry = stage > 1;
    g.save();
    g.translate(round(x), round(y) + (portrait ? 0 : round(1.4 * sin(t * 1.9))));
    const aura = angry ? '#ff304cb0' : '#ff872d63';
    if (!portrait) {
      glow(0, 0, 44, aura);
      oval(0, 24, 23, 3, '#10091a80');
      mirror(dir => ribbon(dir, t, angry));
      for (let i = 0; i < 5; i++) {
        const f = (i * .27 + t * .58) % 1;
        const bx = (i - 2) * 7;
        box(bx, 12, 2, 3 + i % 3, dark);
        box(bx, 14 + f * 15, f > .85 ? 1 : 2, 3, dark);
        dot(bx, 14 + f * 15, '#923655');
      }
    }
    if (angry) mirror(dir => spread(dir, t));
    else cover();
    // Чернильное лицо проступает сквозь переплёт.
    oval(0, -1, 15, 7, '#410b29');
    oval(0, -1, 14, 6, dark);
    mirror(() => {
      for (let i = 0; i < 3; i++) {
        line(9, -1 + i * 2, 18 - i, -7 + i * 4, dark);
        line(9, i * 2, 18 - i, -6 + i * 4, dark);
      }
      const blink = !portrait && t % 3.9 > 3.75;
      glow(7, -1, 9, angry ? '#ff213bcc' : '#ff8d3380');
      line(3, -2, 11, -5, '#ff583e');
      line(3, -1, 10, -4, '#ffe097');
      if (!blink) {
        box(4, -1, 6, 3, angry ? '#ff374e' : '#ff9e38');
        box(6, -2, 3, 4, '#fff9b8');
        dot(7, 1, '#ff8c43');
        dot(10, -2, light);
      }
    });
    if (stage === 3) {
      // Золотая застёжка и багровые ленты остаются различимы в портрете.
      glow(0, -8, 24, '#ff34296e');
      mirror(() => {
        for (let j = 0; j < 3; j++) {
          const x = 7 + j * 7;
          line(x, -12, x + 3, -18, gold);
          line(x + 3, -18, x + 5, -12, butter);
          line(x + 3, -17, x + 4, -13, red);
        }
        line(1, -11, 26, -14, butter);
        line(1, 15, 20, 10, gold);
        glint(25, -14, portrait ? 2 : 2 + round(sin(t * 3)), light);
      });
      oval(0, -11, 4, 5, gold);
      oval(0, -11, 2, 4, red);
      glint(0, -11, 2, light);
    }
    if (guard) clasp();
    else {
      line(-5, 4, 0, 6, '#f57556');
      line(5, 4, 0, 6, '#f57556');
      glint(0, 10, 2, '#ff4051');
    }
    if (hot) mirror(() => {
      for (const sy of sides) {
        const w = angry ? 31 : 25;
        line(w - 5, sy * 18, w, sy * 18, light);
        line(w, sy * 18, w, sy * 13, light);
      }
    });
    g.restore();
  }

  function arena(foe, t) {
    const stage = NightEdit.binder.phase(foe.hp, foe.hard);
    const angry = stage > 1;
    if (stage === 3) {
      glow(160, 94, 72 + 9 * sin(t * 2), '#fd1a3254');
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6 + t * .17;
        const b = a + Math.PI * 5 / 6;
        const x = 160 + 51 * cos(a), y = 94 + 51 * sin(a);
        line(x, y, 160 + 51 * cos(b), 94 + 51 * sin(b), '#ff805b3d');
        glint(x, y, 2, i % 3 ? '#ff4b668c' : '#ffc45fa8');
      }
    }
    glow(160, 94, 92, angry ? '#bd17374a' : '#ff98201c');
    for (const r of [37, 52]) {
      const color = angry ? '#ff445553' : '#ffc66940';
      for (let i = 0; i < 320; i++) {
        const a = i * Math.PI / 160;
        dot(160 + r * cos(a), 94 + r * sin(a), color);
        if (i % 40 === 0) glint(160 + r * cos(a), 94 + r * sin(a), 2, color);
      }
    }
    for (let i = 0; i < 18; i++) {
      const x = 46 + (i * 73) % 230;
      const y = 159 - ((i * 19 + t * 9) % 133);
      dot(x + sin(t + i) * 3, y, angry ? '#ff5861ad' : '#ffce7277');
    }
  }

  function marks(state, aim, t, travel = null) {
    const { wall, thread, scars = [] } = state.duel;
    if (wall) {
      const { x } = wall;
      const [top, bottom] = NightEdit.binder.wallBounds(wall);
      const y = (bottom + top) / 2;
      const half = (bottom - top) / 2;
      const dir = x === 36 ? 1 : -1;
      box(x - 3, y - half, 7, half * 2 + 1, '#360a24');
      box(x - 1, y - half, 3, half * 2 + 1, '#9d0f36');
      for (let h = -half + 3; h < half; h += 5) {
        line(x - dir * 2, y + h - 2, x + dir * 2, y + h + 1, '#ff5460');
      }
      for (const end of sides) {
        glow(x, y + end * half, 14, '#ff004695');
        glint(x, y + end * half, 3, '#ffab92');
      }
    }
    // Тонкий пунктир предупреждает о следующей стене. Активная полоса сплошная.
    const warning = state.duel.combo?.find(a => a.kind === 'wall' && a.span);
    if (warning) {
      const [top, bottom] = NightEdit.binder.wallBounds(warning);
      const x = warning.x + (warning.x === 36 ? -6 : 6);
      for (let h = top; h <= bottom; h += 5) box(x, h, 2, 3, '#ff9972');
    }
    const halfScar = NightEdit.binder.scarRadius;
    for (const { x, y } of scars) {
      glow(x, y, 22, '#fa106281');
      box(x - 3, y - halfScar, 7, halfScar * 2 + 1, '#1b0e28');
      for (let dy = -halfScar; dy < halfScar; dy += 4) {
        line(x - 2, y + dy, x + 2, y + dy + 2, '#fa2155');
        dot(x, y + dy, '#ffc5b4');
      }
    }
    const mark = state.duel.combo?.find(a => a.kind === 'scar');
    if (mark) {
      const { x, y } = mark;
      for (let h = -halfScar; h <= halfScar; h += 4) box(x - 1, y + h, 3, 2, '#ffca76');
      for (const d of sides) glint(x, y + d * halfScar, 3, '#ff7d67');
    }
    for (const ray of aim.rays) {
      if (!ray.stopped || (travel !== null && Math.abs(travel - ray.len) > 65)) continue;
      const { x, y } = ray.stopped;
      glow(x, y, 13, '#ff153ebd');
      for (const d of sides) line(x - 3, y - 3 * d, x + 3, y + 3 * d, light);
    }
    if (!thread) return;
    const { x, y } = thread;
    const hp = travel === null && aim.item?.id === 'scroll' ? Math.min(3, state.hp + 1) : state.hp;
    const end = 160 + (2 - hp) * 9;
    const cut = travel === null ? Number.isFinite(aim.cutAt) : travel >= aim.cutAt;
    const color = cut ? ice : '#ff4858';
    const dir = x === 36 ? 1 : -1;
    const age = travel === null || !cut ? 0 : (travel - aim.cutAt) / 140;
    if (age >= 1) return;
    g.save();
    g.globalAlpha = 1 - age;
    const count = 150;
    let px = x, py = y;
    for (let i = 1; i <= count; i++) {
      const u = i / count;
      const dx = x + (end - x) * u;
      const dy = y + (188 - y) * u + (10 + 3 * sin(u * 11 + t * 3)) * sin(Math.PI * u);
      if (u > age) {
        line(px, py + 1, dx, dy + 1, '#500d2e');
        line(px, py, dx, dy, i % 16 === 0 ? '#fff1be' : color);
      }
      px = dx;
      py = dy;
    }
    glint(end, 188, 3, color);
    glow(x, y, 16, cut ? '#4affebb6' : '#ff0029cd');
    for (const h of [-1, 0, 1]) line(x - 4 * dir, y - 9 + h, x + 4 * dir, y + 9 + h, dark);
    line(x - 4 * dir, y - 9, x + 4 * dir, y + 9, '#f3e7dd');
    oval(x, y, 6, 6, dark);
    oval(x, y, 5, 5, color);
    oval(x, y, 3, 3, '#481529');
    glint(x, y, cut ? 4 : 2, light);
    if (age > 0) glint(x, y, round(10 * (1 - age)), ice);
    g.restore();
  }

  function flight(foe, shot, aim, travel, progress, t) {
    const next = shot.remaining[0];
    const hit = Math.min(aim.hits[0], aim.wounds[0], aim.unlockAt);
    const delta = travel - hit;
    const x = next ? foe.x + (next.x - foe.x) * progress : foe.x;
    const y = foe.y - (next && next.x !== foe.x ? 7 * sin(progress * Math.PI) : 0);
    book({ ...(delta >= 0 && next ? next : foe), x, y }, t);
    if (delta >= 0 && delta < 155) {
      const u = delta / 155;
      g.save();
      g.globalAlpha = 1 - u;
      glow(x, y, 33, '#ffea9ded');
      for (let i = 0; i < 10; i++) {
        const d = 8 + u * (12 + i % 4 * 3);
        glint(x + d * cos(i * 2.4), y + d * sin(i * 2.4), i % 2 ? 2 : 1, foe.guard ? butter : light);
      }
      g.restore();
    }
  }

  function leaves(x, y, t, n) {
    // Листы разлетаются веером. Переворот виден по смене ширины и оттенка.
    for (let i = 0; i < n; i++) {
      const a = i * 2.4;
      const speed = 42 + (i * 43) % 115;
      const spin = i + t * (7 + i % 8);
      const px = x + sin(a) * speed * t + sin(spin) * 5;
      const py = y - (35 + cos(a) * 65) * t + (115 + i % 4 * 18) * t * t;
      const width = 1 + round(Math.abs(6 * cos(spin)));
      const tilt = sin(spin) * 3;
      for (let j = 0; j < 8; j++) {
        const left = px + (j / 8 - .5) * tilt;
        box(left, py + j, width, 1, cos(spin) > 0 ? '#ffe5ae' : '#cf8c63');
        if (j % 2 === 0 && j > 0 && width > 3) box(left + 1, py + j, width - 2, 1, '#a35b4f');
      }
    }
  }

  function afterglow(time, strength) {
    g.save();
    g.globalAlpha = strength;
    const cx = 160, cy = 94;
    glow(cx, cy, 73, '#f481355e');
    oval(cx, cy, 24, 24, '#ffe396');
    oval(cx + 6, cy - 6, 21, 21, '#302438');
    glint(cx + 11, cy - 5, 5, light);
    for (let i = 0; i < 96; i++) {
      const a = i * Math.PI / 48 + time * .04;
      const x = cx + 36 * cos(a), y = cy + 36 * sin(a);
      if (i % 12 === 0) glint(x, y, 2, butter);
      else dot(x, y, '#ed9864');
    }
    for (let i = 0; i < 32; i++) {
      const x = 46 + i * 87 % 223 + sin(i + time) * 4;
      const y = 158 - ((i * 23 + time * (5 + i % 5)) % 130);
      if (i % 6 === 0) {
        const w = 1 + round(3 * Math.abs(cos(time + i)));
        box(x, y, w, 5, '#d99c67');
        box(x + 1, y + 1, w, 3, '#ffe1a3');
      } else glint(x, y, i % 5 ? 0 : 1, butter);
    }
    for (const x of [26, 294]) {
      for (const y of [41, 124]) glow(x, y, 24, '#ffb33370');
    }
    g.restore();
  }

  function vignette(kind, foes, t, enemy, time) {
    const intro = kind === 'enter';
    const won = kind === 'victory';
    const foe = foes[0];
    const ease = u => u * u * (3 - 2 * u);
    const part = (start, end) => ease(NightEdit.clamp((t - start) / (end - start), 0, 1));
    const darkness = intro ? part(0, .2) : won ? 1 - part(.78, 1) : .86;
    g.save();
    g.globalAlpha = darkness;
    box(0, 0, 320, 198, '#0c061e91');
    for (const x of [26, 294]) {
      for (const y of [41, 124]) {
        oval(x, y, 10, 7, '#211326b0');
      }
    }
    glow(160, 94, 86, '#ed10465c');
    oval(160, 94, 25, 25, '#a81743');
    oval(166, 87, 22, 22, '#201629');
    glint(175, 83, 4, '#ff8170');
    g.restore();

    if (won) {
      afterglow(time, part(.78, 1));
      if (t >= 1) return;
    }
    if (!intro) {
      for (const f of foes.slice(1)) {
        if (won) {
          const u = part(.17, .43);
          enemy(f, false, 1 - u);
          if (u > 0 && u < 1) {
            for (let i = 0; i < 9; i++) {
              dot(f.x + sin(i * 6.8) * (4 + 8 * u), f.y - (12 + i * 2) * u, butter);
            }
          }
        } else enemy(f, false);
      }
    }
    const slide = intro ? part(.73, 1) : 1 - part(0, .3) + (won ? 0 : part(.72, 1));
    const x = 160 + (foe.x - 160) * slide;
    const y = 72 - 26 * slide + (intro ? 34 * (1 - part(.08, .45)) : 0);
    const appear = intro ? part(.03, .4) : won ? 1 - part(.41, .5) : 1;
    g.save();
    g.globalAlpha = appear;
    glow(x, y, 70, won ? '#ffd168b2' : '#ff364f9f');
    const reveal = intro ? t > .35 && t < .66 : !won || t < .32;
    const scale = 1 + (1 - slide) * .32;
    g.translate(round(x), round(y));
    g.scale(scale, scale);
    const last = foe.hard && !intro && foe.hp <= 4 && reveal;
    book({ x: 0, y: 0, guard: !won && (!intro || t >= .66),
      hard: !!last, hp: last ? 4 : reveal ? 3 : 6 }, t * 3);
    g.restore();
    if (won) {
      const u = part(0, .35);
      for (const dir of sides) {
        const a = x + dir * (3 + 30 * u);
        const b = y + 9 - 60 * u + 125 * u * u;
        if (u < 1) {
          box(a - 2, b, 5, 7, gold);
          line(a, b - 3, a + 3 * dir, b, butter);
          glint(a, b, 3, light);
        }
      }
      if (t > .42) {
        g.save();
        g.globalAlpha = 1 - part(.74, .89);
        leaves(x, y, (t - .42) / .43, 34);
        g.restore();
      }
    } else if (!intro || (t > .33 && t < .74)) {
      g.save();
      const f = intro ? (t - .33) / .41 : t;
      g.globalAlpha = 1 - f;
      leaves(x, y, f, 13);
      g.restore();
    }
    if (!intro && !won && t > .75) {
      glow(foe.x, foe.y, 36, '#f625475e');
    }
  }

  return { book, arena, flight, marks, vignette };
};

NightEdit.binderPortrait = function binderPortrait(canvas, hp, guard, hard = false) {
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, canvas.width, canvas.height);
  NightEdit.createBinderArt(g).book({ x: 36, y: 25, hp, guard, hard }, 0, false, true);
};
