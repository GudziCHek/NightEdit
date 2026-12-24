'use strict';

// Фон рисуется один раз. Порядок вызовов roll определяет узор плиток и книг.
NightEdit.drawLibrary = function drawLibrary(g, cat) {
  const { box, dot, line, oval, glow, glint } = NightEdit.createPixels(g);
  const { ink, brass, butter, light } = NightEdit.palette;
  let seed = 8462;
  function roll(n) {
    seed = seed * 16807 % 2147483647;
    return Math.floor(seed / 2147483647 * n);
  }

  const shelves = ['#623249', '#85414b', '#4a4660', '#725040', '#3a4960', '#295457', '#5b3e50', '#453254'];

  // Каменная кладка и плитка
  box(0, 0, 320, 198, ink);
  for (let y = 0; y < 198; y += 25) {
    for (let x = 0; x < 320; x += 32) {
      box(x, y, 31, 24, ['#201930', '#231b33', '#241b31', '#221930'][roll(4)]);
      box(x + 1, y + 1, 30, 1, '#302238');
    }
  }
  box(26, 9, 268, 169, '#0f1020');
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 11; c++) {
      const x = 23 + c * 26, y = 11 + r * 24, tone = ['#2a2845', '#272844', '#252640', '#272744', '#262942'][roll(5)];
      box(x + 1, y + 1, 25, 23, tone);
      box(x + 1, y + 1, 25, 1, '#34334f');
      box(x + 1, y + 1, 1, 23, '#302f4c');
      box(x + 1, y + 23, 25, 1, '#1c1c35');
      box(x + 25, y + 3, 1, 20, '#202038');
      for (let j = 0; j < 12; j++) {
        box(x + 2 + roll(20), y + 3 + roll(18), 1 + roll(3), 1, roll(2) ? '#33314d' : '#21223d');
      }
      if (roll(2) === 0) {
        let a = x + 7 + roll(12);
        for (let j = y + 2; j < y + 12; j++) {
          dot(a, j, '#1b1b32');
          a += roll(3) - 1;
        }
      }
    }
  }

  // Тень и лунная печать
  const shade = g.createLinearGradient(0, 0, 0, 175);
  shade.addColorStop(0, '#0b081bae');
  shade.addColorStop(.5, '#14082210');
  shade.addColorStop(1, '#0c081c77');
  g.fillStyle = shade;
  g.fillRect(23, 10, 277, 168);
  const em = '#48405d', dim = '#3e3854';
  for (const r of [37, 40, 52]) {
    for (let a = 0; a < 6.284; a += .012) {
      dot(160 + Math.sin(a) * r, 94 + Math.cos(a) * r, dim);
    }
  }
  for (let j = 0; j < 8; j++) {
    const a = j * Math.PI / 4, b = a + Math.PI / 4;
    const X = d => 160 + Math.sin(a) * d;
    const Y = d => 94 + Math.cos(a) * d;
    line(X(49), Y(49), 160 + Math.sin(b) * 18, 94 + Math.cos(b) * 18, dim);
    line(X(18), Y(18), 160 + Math.sin(b) * 49, 94 + Math.cos(b) * 49, dim);
    glint(X(52), Y(52), 2, em);
    line(X(33), Y(33), X(39), Y(39), em);
  }
  oval(160, 94, 14, 14, dim);
  oval(160, 94, 12, 12, '#24243e');
  oval(164, 90, 10, 10, em);
  oval(167, 87, 9, 9, '#24243e');
  glint(154, 99, 3, em);

  // Стеллажи и свечи
  for (let side = 0; side < 2; side++) {
    g.save();
    if (side) {
      g.translate(320, 0);
      g.scale(-1, 1);
    }
    box(0, 0, 34, 198, '#130f21');
    box(1, 1, 30, 195, '#301c2c');
    for (let j = 0; j < 8; j++) {
      const y = j * 24 + 5;
      box(2, y, 25, 20, '#130f1f');
      for (let x = 3; x < 25; ) {
        let w = 2 + roll(3), h = 10 + roll(8), c = shelves[roll(shelves.length)];
        box(x, y + 17 - h, w, h, c);
        box(x, y + 18 - h, 1, h - 2, '#ffb85421');
        box(x, y + 17 - h, w, 2, '#160d164f');
        box(x, y + 19 - h, w, 1, '#ffda7440');
        box(x, y + 14, w, 1, '#ffd38240');
        if (w >= 3) box(x + 1, y + 21 - h, 1, 3, '#fec48350');
        x += w + 1;
      }
      box(0, y + 17, 28, 5, '#3f2431');
      box(1, y + 17, 27, 1, '#986141');
      box(0, y + 20, 26, 2, '#21152a');
    }
    box(26, 0, 6, 181, '#442738');
    box(27, 0, 1, 181, '#714137');
    box(30, 0, 1, 181, '#935739');
    box(33, 16, 2, 155, '#56364c');
    box(35, 16, 1, 152, '#ae805e');
    box(36, 16, 3, 152, '#25192d');
    for (let i = 0; i < 6; i++) glint(35, 22 + i * 28, 2, brass);
    for (let y of [48, 131]) {
      box(17, y + 5, 18, 4, ink);
      box(19, y + 6, 15, 1, brass);
      box(24, y + 9, 4, 6, ink);
      box(25, y + 10, 2, 3, '#ab6544');
      for (let i of [-5, 0, 5]) {
        let a = 26 + i, b = y + (i ? 0 : -4);
        box(a - 1, b - 2, 3, y + 8 - b, '#c08755');
        box(a - 1, b - 2, 2, y + 7 - b, butter);
        oval(a, b - 5, 2, 3, '#ff792f');
        oval(a, b - 5, 1, 2, light);
        dot(a + 1, b - 9, butter);
      }
      glow(26, y - 3, 35, '#f87b353b');
      glow(26, y - 5, 16, '#f6913748');
    }
    for (let y of [11, 84, 156]) {
      box(23, y, 10, 6, '#251927');
      box(23, y + 1, 10, 3, '#75402f');
      box(24, y + 2, 8, 1, brass);
    }
    g.restore();
  }

  // Верхняя полка и часы
  box(0, 0, 320, 16, '#231727');
  for (let x = 0; x < 319; ) {
    const w = 2 + roll(4);
    box(x, 0, w, 9, shelves[roll(shelves.length)]);
    box(x, 5, w, 1, '#c6835155');
    x += w + 1;
  }
  box(0, 9, 320, 1, '#9b5b40');
  box(0, 10, 320, 4, '#532c3c');
  box(0, 15, 320, 2, '#82513d');
  box(36, 17, 249, 1, '#b68b65');
  for (const x of [20, 85, 235, 300]) {
    box(x - 6, 0, 13, 14, '#32162a');
    box(x - 5, 0, 11, 13, '#823144');
    box(x - 3, 0, 7, 13, '#65233e');
    for (let n = 0; n < 6; n++) box(x - 5 + n, 13 + n, 11 - 2 * n, 1, brass);
    for (let n = 0; n < 5; n++) box(x - 4 + n, 12 + n, 9 - 2 * n, 1, '#823144');
    glint(x, 7, 3, butter);
  }
  for (const x of [139, 181]) {
    line(x, 10, 160, 20, brass);
    line(x, 17, 160, 8, brass);
    glint(x, 13, 2, butter);
  }
  oval(160, 11, 12, 11, ink);
  oval(160, 11, 10, 10, brass);
  oval(160, 11, 9, 9, '#54314a');
  oval(160, 11, 8, 8, ink);
  oval(160, 11, 6, 6, butter);
  oval(162, 9, 5, 5, ink);
  glint(164, 9, 2, light);

  // Граница листа и рабочий стол
  for (let x = 35; x < 284; x += 6) box(x, 167, 4, 1, '#e45758');
  box(34, 169, 252, 4, '#a22b493b');
  box(0, 173, 320, 25, '#271a29');
  box(0, 174, 320, 1, '#965342');
  box(0, 176, 320, 2, '#492b32');
  for (let x = 42; x <= 278; x += 29) glint(x, 167, 1, '#f78a68');
  for (let j = 0; j < 2; j++) {
    g.save();
    if (j) {
      g.translate(320, 0);
      g.scale(-1, 1);
    }
    for (let n = 0; n < 5; n++) {
      const y = 193 - n * 5, x = 15 + roll(9), w = 28 + roll(7);
      box(x - 1, y - 1, w + 2, 6, '#160f20');
      box(x, y, w, 4, shelves[roll(shelves.length)]);
      box(x + 1, y + 1, w - 5, 2, '#bd8860');
      box(x + 4, y + 1, 1, 2, '#71504d');
    }
    box(81, 182, 32, 14, '#4e2a31');
    box(82, 181, 30, 13, '#986348');
    box(83, 182, 28, 11, '#d39259');
    for (let x = 85; x < 109; x += 13) {
      for (let y = 184; y <= 190; y += 2) box(x, y, 4 + roll(5), 1, '#905140');
    }
    box(65, 185, 9, 8, ink);
    box(67, 182, 5, 4, ink);
    box(67, 186, 5, 3, '#4d4376');
    for (let i = 0; i < 10; i++) box(68 - i, 181 - i, 3, i > 4 ? 5 : 3, i > 5 ? '#97698e' : '#df9887');
    line(59, 172, 70, 185, butter);
    g.restore();
  }

  // Кот и раскрытая книга
  oval(160, 195, 31, 4, ink);
  glow(160, 181, 46, '#99533232');
  NightEdit.drawCat(g, 160, 184, cat);
  for (let i = 0; i < 2; i++) {
    g.save();
    if (i) {
      g.translate(321, 0);
      g.scale(-1, 1);
    }
    for (let x = 0; x < 17; x++) {
      let y = 186 + Math.floor(x / 6);
      box(144 + x, y, 1, 9, '#993e42');
      box(144 + x, y, 1, 7, butter);
      box(144 + x, y, 1, 4, light);
      if (x > 2 && x < 13) dot(144 + x, y + 2, brass);
    }
    g.restore();
  }
  glint(160, 193, 2, brass);
};

NightEdit.drawCat = function drawCat(g, x, y, cat) {
  const { sprite, dot, line, box } = NightEdit.createPixels(g);
  const { ink, butter, light } = NightEdit.palette;
  if (cat === 'kitten') {
    sprite(x, y, [
      '..kk...........kk..',
      '..kak.........kak..',
      '..kpakkkkkkkkkapk..',
      '..kpagaagagaagapk..',
      '..kggggagggaggggk..',
      '.kggwwwwgggwwwwggk.',
      '.kgwwkwwwgwwwkwwgk.',
      'kkgwwtwwwwwwwtwwgkk',
      '.kgwwwwwwkwwwwwwgk.',
      'kkagwwwwwwwwwwwgakk',
      '..kkaarrrrrraraak..',
      '..krrrrrrrryrryrk..',
      '..kddrrrrryrryrdk..',
      '...kwwkdddddkwwk...',
      '....kk.......kk....',
    ], { k:ink, a:'#71394c', p:'#ef9980', g:'#aa6159', w:'#ffe6bc', t:'#79e3d9', r:'#d43349', d:'#84182e', y:butter });
    return;
  }
  const colors = cat === 'keeper'
    ? { k: ink, a: '#56569a', g: '#8489d8', h: '#abefff', w: '#edfaff', p: '#fc8f9f', t: '#803b91' }
    : cat === 'supreme'
      ? { k: ink, a: '#b14b65', g: '#602744', h: butter, w: '#fcdeb2', p: '#fa8171', t: '#ca2151' }
      : { k: ink, a: '#b95d38', g: '#f39646', h: butter, w: '#ffe6ad', p: '#ea7250', t: '#318b93' };
  sprite(x, y, [
    '...kk...........kk...',
    '...kak.........kak...',
    '...kaakkkkkkkkkaak...',
    '...kaagggggggggaak...',
    '...kagghhgaghhggak...',
    '..kaggagggggggagggk..',
    '..kagwwwwgggwwwwgak..',
    '..kawwkwwwgwwwkwwak..',
    '..kawwkwwwwwwwkwwak..',
    '..kawwkwgggggwkwwak..',
    'kkkaapwwwwkwwwwpaakkk',
    '..kkaawwwwwwwwwaakk..',
    '.k..kkktttttttkkk..k.',
    '...kattthhhtttttak...',
    '...katttthttttttak...',
    '...kkwwkktttkkwwkk...'
  ], colors);
  if (cat === 'keeper') {
    for (const side of [-1, 1]) {
      box(x + side * 4 - 2, y - 2, 5, 4, '#43365c');
      box(x + side * 4 - 1, y - 2, 3, 3, '#6dd5ed');
      dot(x + side * 4, y - 2, light);
    }
    line(x - 1, y - 1, x + 1, y - 1, butter);
  } else if (cat === 'supreme') {
    for (const d of [-4, 0, 4]) {
      const h = d ? 3 : 5;
      line(x + d, y - 6, x + d, y - 6 - h, butter);
      dot(x + d, y - 6 - h, light);
    }
    box(x - 4, y - 8, 9, 3, '#ef9c41');
    line(x - 4, y - 6, x + 4, y - 6, butter);
    dot(x, y - 7, '#c61849');
  }
};
