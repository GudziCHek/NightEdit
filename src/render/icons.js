'use strict';

NightEdit.icons = (() => {
  const { ink, brass, butter, light, ice, garnet } = NightEdit.palette;
  const { MIRROR, WIDE, PIERCE, FREEZE } = NightEdit.perk;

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

  function seals(canvas, count) {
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
        ? { a: '#822d43', b: '#d74455', c: '#f88352', d: '#ffdb87' }
        : { a: '#86758b', b: '#a69a9e', d: '#958796' });
    }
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

  return { stamp, seals, reward };
})();
