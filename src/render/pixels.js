'use strict';

NightEdit.palette = {
  ink: '#160f24',
  plum: '#362138',
  brass: '#d58c45',
  butter: '#ffdb83',
  light: '#fff4c4',
  ice: '#82f6f0',
  garnet: '#cf4054',
};

// Каждый набор примитивов рисует только на своём Canvas.
NightEdit.createPixels = function createPixels(g) {
  const { round } = Math;

  function box(x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(round(x), round(y), w, h);
  }

  function dot(x, y, color) {
    box(x, y, 1, 1, color);
  }

  function line(x, y, tx, ty, color) {
    const n = Math.max(Math.abs(round(tx - x)), Math.abs(round(ty - y)), 1);
    for (let i = 0; i <= n; i++) {
      dot(x + (tx - x) * i / n, y + (ty - y) * i / n, color);
    }
  }

  function oval(x, y, rx, ry, color) {
    for (let j = -ry; j <= ry; j++) {
      const h = Math.floor(rx * Math.sqrt(1 - j * j / (ry * ry)));
      box(x - h, y + j, 2 * h + 1, 1, color);
    }
  }

  function glow(x, y, r, color) {
    const gradient = g.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'transparent');
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = gradient;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
    g.restore();
  }

  function glint(x, y, r, color) {
    box(x - r, y, 2 * r + 1, 1, color);
    box(x, y - r, 1, 2 * r + 1, color);
    if (r >= 4) {
      box(x - 1, y - 1, 3, 3, color);
      dot(x, y, NightEdit.palette.light);
    }
  }

  function sprite(cx, cy, map, colors) {
    const x = round(cx - map[0].length / 2);
    const y = round(cy - map.length / 2);
    map.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const color = colors[row[i]];
        if (color) dot(x + i, y + j, color);
      }
    });
  }

  return { box, dot, line, oval, glow, glint, sprite };
};
