'use strict';

// Одна сетка для знаков в Архиве и на панели следующего действия.
NightEdit.drawAbility = function drawAbility(canvas, kind) {
  const g = canvas.getContext('2d');
  const { dot, box, line, oval, glint, glow } = NightEdit.createPixels(g);
  const { butter, ice, light, ink } = NightEdit.palette;
  const cold = kind === 'cold';
  const shield = kind === 'locks';
  const edge = cold ? '#6cbef5' : shield ? '#d69a58' : '#bc455b';
  const rim = cold ? '#cfedff' : shield ? butter : '#ff9878';
  const ruby = '#ed244a';
  g.clearRect(0, 0, 28, 28);
  box(2, 0, 24, 28, edge);
  box(0, 2, 28, 24, edge);
  box(1, 1, 26, 26, ink);
  box(2, 2, 24, 24, cold ? '#15203c' : shield ? '#3d2232' : '#351633');
  for (const x of [2, 25]) {
    for (const y of [2, 25]) glint(x, y, 1, rim);
  }
  glow(14, 14, 14, cold ? '#427de980' : '#dc384936');

  if (shield || cold) {
    if (shield) {
      box(6, 4, 16, 20, '#ed9445');
      box(5, 5, 16, 17, '#6d1532');
      box(6, 6, 14, 15, '#bd2c41');
      box(8, 6, 1, 15, '#82112f');
      box(7, 22, 14, 1, light);
      box(11, 23, 3, 3, ruby);
      for (const y of [6, 19]) box(18, y, 3, 2, butter);
    }
    const mid = cold ? '#368ac6' : '#cb6520';
    const high = cold ? ice : '#ffca50';
    box(10, 7, 9, 8, high);
    box(11, 6, 7, 1, rim);
    box(12, 9, 5, 6, ink);
    box(8, 12, 13, 9, ink);
    box(9, 12, 11, 8, mid);
    box(10, 12, 9, 7, high);
    box(10, 12, 9, 1, light);
    box(13, 14, 3, 2, ink);
    box(14, 16, 1, 2, ink);
    glint(10, 8, 2, light);
    if (cold) {
      for (const x of [6, 9, 13, 17, 21]) {
        const h = 2 + x % 4;
        line(x, 19, x, 19 + h, '#6bdaff');
        dot(x, 19 + h, '#d7fdff');
      }
      for (const x of [6, 22]) {
        line(x - 2, 9, x + 2, 13, ice);
        line(x - 2, 13, x + 2, 9, ice);
        glint(x, 11, 3, '#d5faff');
      }
    }
  } else if (kind === 'scar') {
    for (let i = 0; i < 4; i++) {
      box(6, 5 + i * 5, 16, 3, '#a84759');
      box(6, 5 + i * 5, 16, 1, '#f3967c');
    }
    for (let i = 0; i < 2; i++) {
      line(17 - i, 3, 11 - i, 14, butter);
      line(11 - i, 14, 17 - i, 12, light);
      line(17 - i, 12, 12 - i, 24, butter);
    }
    glint(16, 9, 3, light);
  } else if (kind === 'summon') {
    oval(14, 19, 10, 4, '#a546df');
    oval(14, 19, 8, 3, '#f586fa');
    oval(14, 19, 7, 2, ink);
    for (const x of [8, 18]) {
      box(x, 8, 2, 6, '#773baa');
      dot(x, 7, '#ec96ff');
    }
    oval(14, 15, 7, 6, '#793eb4');
    oval(14, 14, 5, 5, '#be67ee');
    oval(14, 16, 5, 4, ink);
    for (const x of [11, 16]) box(x, 14, 2, 3, light);
    box(8, 19, 13, 2, ink);
    line(12, 22, 17, 22, '#ffbefe');
    glint(19, 7, 2, light);
    glint(5, 15, 1, '#ffaefe');
  } else if (kind === 'thread') {
    const strand = [[3, 21], [9, 22], [15, 20], [20, 17], [20, 14], [16, 12], [7, 13], [6, 9], [10, 6], [18, 7], [24, 11]];
    for (let i = 1; i < strand.length; i++) {
      const [x, y] = strand[i - 1], [xx, yy] = strand[i];
      line(x, y + 1, xx, yy + 1, '#a01540');
      line(x, y, xx, yy, '#ff4265');
    }
    line(7, 23, 20, 5, '#85a5df');
    line(7, 22, 20, 4, '#f0f4ff');
    line(14, 14, 21, 5, '#c6eaff');
    oval(19, 7, 2, 3, '#f7d8c4');
    line(18, 8, 20, 6, ink);
    line(17, 7, 20, 9, ruby);
    line(11, 16, 14, 18, ruby);
    glint(12, 15, 1, light);
    glint(22, 5, 2, light);
  } else if (kind === 'curse') {
    for (const d of [-1, 1]) {
      line(14, 3, 14 + 10 * d, 14, '#ff8170');
      line(14, 24, 14 + 10 * d, 14, '#c9456a');
    }
    oval(14, 15, 6, 6, '#970e41');
    for (let i = 0; i < 9; i++) box(14 - (i >> 1), 6 + i, 1 + (i >> 1) * 2, 1, ruby);
    line(14, 10, 14, 16, butter);
    glint(14, 19, 1, light);
    glint(7, 9, 2, light);
  } else if (kind === 'wall') {
    for (let j = 0; j < 5; j++) {
      for (let x = 5; x < 23; x++) {
        if ((x + (j % 2) * 4) % 8 === 0) continue;
        box(x, 5 + j * 4, 1, 3, '#644765');
        dot(x, 5 + j * 4, '#93708c');
      }
    }
    oval(14, 14, 8, 8, '#980e33');
    oval(14, 14, 7, 7, ruby);
    oval(14, 14, 5, 5, '#520e29');
    for (const d of [-1, 1]) {
      line(10, 14 + 4 * d, 18, 14 - 4 * d, '#ff6b58');
      line(11, 14 + 3 * d, 17, 14 - 3 * d, '#ffc58f');
    }
    glint(14, 14, 1, light);
    glint(21, 10, 2, '#fff0bd');
  }
};
