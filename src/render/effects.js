'use strict';

NightEdit.createEffects = function createEffects(g) {
  const { dot, box, line, oval, glint, glow } = NightEdit.createPixels(g);
  const { butter, light, ice } = NightEdit.palette;
  const { delay, row } = NightEdit.enemies;

  function ring(x, y, r, color, dashed) {
    for (let i = 0; i < 144; i++) {
      if (dashed && i % 6 > 3) continue;
      const a = i * Math.PI / 72;
      box(x + r * Math.cos(a), y + r * Math.sin(a), 2, 2, color);
    }
  }

  function preview(foes, item) {
    if (!item) return;
    const { id, target, radius } = item;
    if (id === 'eraser') {
      foes.forEach((foe, i) => {
        if (!NightEdit.itemUse.erasable(foe)) return;
        if (!target) {
          oval(foe.x, foe.y - 12, 3, 2, '#4d2849');
          glint(foe.x, foe.y - 12, 2, '#ffb8d2');
        } else if (target.index === i) {
          ring(foe.x, foe.y, 13, '#ffb8d2', true);
          line(foe.x - 7, foe.y + 7, foe.x + 7, foe.y - 7, light);
        }
      });
    }
    if (id === 'ink' && target) {
      const { x, y } = target;
      const color = item.ready ? '#e6a3ff' : '#ff827a';
      oval(x, y, radius, radius, '#bf5ffd2a');
      ring(x, y, radius, color, true);
      glint(x, y, 4, color);
      for (const dir of [-1, 1]) {
        glint(x + radius * dir, y, 2, light);
        glint(x, y + radius * dir, 2, light);
      }
    }
  }

  function erase(foe, t) {
    if (t > 1) return;
    for (let i = 0; i < 16; i++) {
      const x = foe.x + (i % 5 - 2) * (3 + 5 * t);
      const y = foe.y + i % 7 - 3 - (8 + i) * t;
      box(x, y, t < 0.6 ? 2 : 1, 2, i % 2 ? '#fff' : '#ffe3f1');
    }
    if (t < 0.55) glint(foe.x + 14 * t - 4, foe.y, 4, light);
  }

  function apply(item, travel) {
    if (!item) return;
    g.save();
    const t = Math.min(1, travel / 270);
    g.globalAlpha = 1 - t * t;
    if (item.id === 'ink') {
      const { x, y } = item.target;
      const r = item.radius * Math.min(1, travel / delay);
      glow(x, y, 28 + r, '#bd43ff99');
      ring(x, y, r, '#d994ff', false);
      for (let i = 0; i < 18; i++) {
        const d = r * (0.65 + (i % 6) / 12) + 10 * t;
        const a = i * Math.PI / 9;
        glint(x + d * Math.cos(a), y + d * Math.sin(a), i % 3 ? 1 : 3, '#facbff');
      }
    }
    if (item.id === 'candle') {
      glow(160, 164, 40, '#64eaffbf');
      for (let i = -10; i <= 10; i++) {
        const h = Math.round((13 - Math.abs(i)) * (1.7 + Math.sin(i + 15 * t)));
        box(160 + i, 166 - h, 1, h, Math.abs(i) < 4 ? '#ecffff' : '#65cfff');
        dot(160 + i * 2, 160 - h - 24 * t, ice);
      }
    }
    if (item.id === 'scroll') {
      for (let i = 0; i < 14; i++) {
        const u = Math.max(0, t * 1.4 - i / 35);
        glint(160 + 108 * u + 9 * Math.sin(i + u * 5), 170 - 160 * u,
          i % 3 ? 1 : 3, i % 2 ? light : butter);
      }
    }
    g.restore();
  }

  function rewind(last, t, enemy) {
    const ease = t * t * (3 - 2 * t);
    last.foes.forEach((foe, i) => {
      const steps = last.steps[i];
      const y = Math.min(168, foe.y + (steps ?? 0) * row * (1 - ease));
      enemy({ ...foe, y }, false, steps === null ? ease : 1);
      if (steps === null) {
        const d = 23 * (1 - ease);
        for (let j = 0; j < 5; j++) dot(foe.x + d * Math.cos(5 * j), y + d * Math.sin(5 * j), butter);
      }
    });
    const sweep = 190 - 200 * t;
    glow(160, sweep, 75, '#ffce584d');
    for (let i = 0; i < 60; i++) {
      const y = sweep + 6 * Math.sin(i / 6 + 8 * t);
      const x = 40 + i * 4;
      if (i % 9 === 0) glint(x, y, 2, light);
      else box(x, y, 3, 1, butter);
    }
  }

  return { preview, erase, apply, rewind };
};
