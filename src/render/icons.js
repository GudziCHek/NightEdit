'use strict';

NightEdit.icons = (() => {
  const { ink, brass, butter, light, ice, garnet } = NightEdit.palette;
  const { MIRROR, WIDE, PIERCE, FREEZE, TRIPLE, SEAL, FIRE, COLD } = NightEdit.perk;

  function stamp(canvas) {
    const { sprite } = NightEdit.createPixels(canvas.getContext('2d'));
    sprite(8, 7, [
      '.......a........',
      '......aba.......',
      '.......a........',
      '..ccc......ccc..',
      'cdffdcc..ccdffdc',
      'cdfefddccddfefdc',
      'cdfffdfccfdfffdc',
      'cdeefdfccfdcefdc',
      'cdfffdfccfdfffdc',
      'cdeefdfccfdeefdc',
      'cddddddccddddddc',
      'cccccddccddccccc',
      '.....cccccc.....',
      '.......cc.......'
    ], { a: brass, b: butter, c: '#7e4051', d: '#d69a58', e: '#bb7941', f: '#ffeba5' });
  }

  function seals(canvas, count, silver) {
    canvas.setAttribute('aria-label', 'Сохранено слов из трёх — ' + count);
    const g = canvas.getContext('2d');
    const { sprite } = NightEdit.createPixels(g);
    g.clearRect(0, 0, 33, 10);
    for (let k = 0; k < 3; k++) {
      const active = k >= 3 - count;
      sprite(k * 11 + 5, 5, [
        '..aaaaa..',
        '.abbcbba.',
        'abddddcba',
        'abdcccdba',
        'acbdcdbca',
        'abdbbbdba',
        'abddddcba',
        '.abbcbba.',
        '.a.a.a.a.'
      ], active
        ? silver ? { a: '#677fc3', b: '#d9eeff', c: '#ffffff', d: '#6aa1e8' }
          : { a: '#822d43', b: '#d74455', c: '#f88352', d: '#ffdb87' }
        : { a: '#86758b', b: '#a69a9e', d: '#958796' });
      if (silver && active) {
        const { glint } = NightEdit.createPixels(g);
        glint(k * 11 + 8, 2, 2, '#ffffff');
      }
    }
  }

  function wax(canvas) {
    const { sprite } = NightEdit.createPixels(canvas.getContext('2d'));
    sprite(7, 7, [
      '......y......',
      '..yyyyhyyyy..',
      'yyhrrrrrrrhyy',
      'brrrwwwwrrrrb',
      'brrwryyrwrrrb',
      '.brwryyrwrrb.',
      '.brrwyywrrrb.',
      '..brrwwrrrb..',
      '...brrrrrb...',
      '....brrrb....',
      '.....byb.....',
      '......b......',
    ], { y: butter, b: brass, r: garnet, h: light, w: '#ffb296' });
  }

  function reward(canvas, id) {
    const g = canvas.getContext('2d');
    const { box, line, oval, glint } = NightEdit.createPixels(g);
    g.clearRect(0, 0, 24, 24);
    oval(12, 12, 11, 11, brass);
    oval(12, 12, 10, 10, ink);

    if (id === MIRROR) {
      for (const j of [-1, 1]) {
        for (let x = 0; x < 3; x++) line(11 + x, 18, 11 + x + 5 * j, 7, ice);
        glint(12 + 5 * j, 7, 3, butter);
      }
    }
    if (id === WIDE) {
      for (let i = -2; i <= 2; i++) {
        line(6, 15 + i, 17, 7 + i, butter);
        line(7, 16 + i, 18, 8 + i, brass);
      }
      glint(16, 14, 3, light);
    }
    if (id === PIERCE) {
      for (let i = 0; i < 9; i++) box(9 + i, 12 - i, 7 - Math.floor(i / 2), Math.min(7, 12 - i), butter);
      line(7, 18, 18, 7, brass);
      line(6, 18, 12, 12, light);
      glint(6, 7, 2, ice);
    }
    if (id === TRIPLE) {
      for (const dir of [-1, 0, 1]) {
        const x = 12 + dir * 6;
        const y = dir ? 9 : 6;
        line(12, 19, x, y, dir ? ice : butter);
        glint(x, y, 2, light);
      }
      box(11, 16, 3, 3, butter);
    }
    if (id === SEAL) {
      oval(12, 12, 7, 7, brass);
      oval(12, 12, 6, 6, garnet);
      for (const d of [-1, 1]) {
        line(12, 8, 12 + d * 4, 9, light);
        line(12 + d * 4, 9, 12 + d * 3, 13, butter);
        line(12 + d * 3, 13, 12, 16, butter);
      }
      glint(12, 11, 1, light);
    }
    if (id === FIRE) {
      oval(12, 14, 6, 5, garnet);
      for (let x = 8; x <= 16; x++) {
        const h = [6, 5, 6, 8, 10, 7, 5, 4, 6][x - 8];
        box(x, 15 - h, 1, h, '#ff7142');
      }
      oval(12, 15, 3, 3, butter);
      glint(12, 14, 2, light);
      glint(16, 7, 1, butter);
    }
    if (id === COLD) {
      for (const d of [-1, 1]) {
        line(12, 5, 12 + d * 7, 8, ice);
        line(12 + d * 7, 8, 12 + d * 5, 15, '#568bc4');
        line(12 + d * 5, 15, 12, 19, ice);
        line(9, 12 + d * 3, 15, 12 - d * 3, light);
      }
      glint(12, 12, 4, ice);
    }
    if (id === FREEZE) {
      box(8, 5, 9, 10, garnet);
      box(8, 5, 9, 2, butter);
      for (let i = 0; i < 4; i++) {
        box(8, 15 + i, 4 - i, 1, garnet);
        box(13 + i, 15 + i, 4 - i, 1, garnet);
      }
      glint(12, 11, 3, light);
    }
  }

  function gift(canvas, id) {
    const g = canvas.getContext('2d');
    const { box, line, oval, glint } = NightEdit.createPixels(g);
    if (id === 'keeper' || id === 'supreme') {
      NightEdit.drawCat(g, 13, 15, id);
    } else if (id === 'silver') {
      for (const sign of [-1, 1]) {
        for (let i = 0; i < 9; i++) box(11 + sign * (3 + Math.floor(i / 3)), 15 + i, 5, 1, '#7485c9');
      }
      oval(13, 11, 9, 9, '#6678b5');
      oval(13, 11, 8, 8, '#dcebff');
      oval(13, 11, 7, 7, '#7898c9');
      oval(13, 11, 5, 5, '#abddff');
      glint(13, 11, 4, '#ffffff');
      glint(6, 6, 2, '#fff');
    } else if (id === 'hard') {
      oval(13, 11, 9, 8, '#e56972');
      oval(13, 10, 8, 7, '#ffc79d');
      box(8, 15, 11, 6, '#ffb49a');
      for (const x of [6, 15]) box(x, 9, 5, 5, '#520e29');
      for (const x of [10, 13, 16]) line(x, 18, x, 20, '#520e29');
      glint(17, 10, 2, '#ff3756');
    } else {
      const color = id === 'gold' ? '#ffa631' : '#f23361';
      for (let i = 0; i < 17; i++) {
        const d = Math.floor(i / 6);
        box(3 + i, 21 - i - d, 1, 1 + d * 2, color);
      }
      line(11, 13, 19, 5, light);
      glint(19, 6, 5, id === 'gold' ? butter : '#ffadb6');
      glint(8, 10, 2, color);
      glint(16, 16, 2, light);
      glint(6, 22, 1, color);
    }
  }

  return { stamp, seals, wax, reward, gift };
})();
