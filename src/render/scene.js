'use strict';

NightEdit.createScene = function createScene(canvas) {
  const g = canvas.getContext('2d');
  const { box, dot, line, oval, glow, glint, sprite } = NightEdit.createPixels(g);
  const { ink, brass, butter, light, ice } = NightEdit.palette;
  const { WIDE, PIERCE } = NightEdit.perk;
  const { round } = Math;

  const paper = document.createElement('canvas');
  paper.width = 320;
  paper.height = 198;
  NightEdit.drawLibrary(paper.getContext('2d'));

  function enemy(foe, hot, alpha = 1) {
    const x = round(foe.x);
    const y = round(foe.y);
    g.save();
    g.globalAlpha = alpha;
    oval(x, y + 9, 10, 2, '#100d2090');
    if (hot) glow(x, y, 19, '#ffbf642e');
    const colors = foe.style === 0
      ? { k: '#180e29', d: '#591c51', m: '#b52e61', l: '#f65b74', w: '#ffaf86' }
      : { k: '#140d28', d: '#3f1e65', m: '#7e38a2', l: '#b76be0', w: '#ffacd4' };

    if (foe.guard) {
      sprite(x, y, [
        '.........k.........',
        '..k.....kgk.....k..',
        '.kgkkkkkgygkkkkkgk.',
        '.kygghhhhyhhhhggyk.',
        '.kgyygggggggggyygk.',
        '..kgdkbbbbbbbkdgk..',
        '..kgkbbtttttbbkgk..',
        '..kgkbttkkkttbkgk..',
        '...kgkttkykttkgk...',
        '...kgkbttkttbkgk...',
        '....kgkbbtbbkgk....',
        '.....kgkkkkkgk.....',
        '......kgyyygk......',
        '.......kgygk.......',
        '........kgk........',
        '.........k.........'
      ], { k: ink, y: butter, h: light, g: brass, d: '#914635', b: '#32325b', t: '#68bec5' });
    } else {
      sprite(x, y, [
        '....k.........k....',
        '...klk...k...klk...',
        '...klmkkkmkkkmlk...',
        '....klllwlllllk....',
        '...klwwllmmmlllk...',
        '..klwlmmmmmmmmmlk..',
        '..kllmmdddddddmkk..',
        '.klmmddkkkkkkkdmkk.',
        '.klmdkkkkkkkkkkdmk.',
        '.kmmkkkkkkkkkkkdmk.',
        'kmmddkkkkkkkkkdddmk',
        'kdmdddddkkkdddddddk',
        '.kkdmdddddddddmdkk.',
        '...kmmdkkkkkddmk...',
        '..kdmkk.....kkmdk..',
        '...kk.........kk...'
      ], colors);
      for (const i of [-3, 3]) {
        box(x + i - 1, y, 2, 3, light);
        dot(x + i - 1, y + 3, butter);
      }
      dot(x - 10, y + 5, colors.l);
      dot(x + 10, y - 4, colors.m);
    }

    if (hot) {
      for (const h of [-1, 1]) {
        for (const v of [-1, 1]) {
          line(x + 11 * h, y + 10 * v, x + 8 * h, y + 10 * v, light);
          line(x + 11 * h, y + 10 * v, x + 11 * h, y + 7 * v, light);
        }
      }
    }
    g.restore();
  }

  function drawIdle(state) {
    g.drawImage(paper, 0, 0);
    state.foes.forEach(foe => enemy(foe, false));
  }

  function drawAim(state, aim) {
    g.drawImage(paper, 0, 0);
    for (const ray of aim.rays) {
      ray.legs.forEach(({ x, y, vx, vy, d }, j) => {
        const color = j || state.perks.includes(PIERCE) ? butter : ice;
        if (state.perks.includes(WIDE)) {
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
        for (let z = 1; z < d; z += 5) {
          box(x + vx * z - 1, y + vy * z - 1, 2, 2, color);
          dot(x + vx * z - 1, y + vy * z - 1, light);
        }
        if (j) {
          glow(x, y, 10, '#ffc5545e');
          glint(x, y, 3, light);
        }
      });
    }
    state.foes.forEach((foe, i) => enemy(foe, Number.isFinite(aim.hits[i])));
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

  function bolt(ray, distance, perks) {
    for (let i = 0; i < ray.legs.length; i++) {
      const { x, y, vx, vy, d, len } = ray.legs[i];
      const z = distance - len;
      const color = i || perks.includes(PIERCE) ? butter : ice;
      if (z < 0) break;
      if (i > 0 && z < 56) glint(x, y, Math.ceil(5 * (1 - z / 56)), light);
      for (let t = Math.max(0, z - 48); t <= Math.min(d, z); t++) {
        const alpha = 1 - (z - t) / 50;
        const w = round(alpha * (perks.includes(WIDE) ? 4 : 2));
        g.globalAlpha = alpha;
        box(x + vx * t - w, y + vy * t - w, w * 2 + 1, w * 2 + 1, color);
      }
      g.globalAlpha = 1;
      if (z <= d) {
        const h = x + vx * z;
        const k = y + vy * z;
        const radius = perks.includes(WIDE) ? 5 : 3;
        glow(h, k, 14, '#ffc78070');
        oval(h, k, radius, radius, light);
      }
    }
  }

  function drawShot(state, aim, shot, travel, progress) {
    g.drawImage(paper, 0, 0);
    state.foes.forEach((foe, i) => {
      const delta = travel - aim.hits[i];
      if (delta >= 0) {
        burst(foe, delta / 170);
        return;
      }
      const y = foe.y + (shot.freeze ? 0 : progress * 28);
      if (y < 168) enemy({ ...foe, y }, false, y > 157 ? (168 - y) / 11 : 1);
      else glow(foe.x, 166, 18, '#ff334d88');
    });
    aim.rays.forEach(ray => bolt(ray, travel, state.perks));
    if (shot.drops && progress > 0.7) box(34, 166, 253, 2, '#ff726d');
  }

  return { drawIdle, drawAim, drawShot };
};
