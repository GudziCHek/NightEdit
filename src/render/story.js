'use strict';

// Одна палитра для миниатюры на развилке, полок в зале и иллюстраций книги.
NightEdit.storyArt = (() => {
  const { ink, brass, butter, light, ice } = NightEdit.palette;
  const { sin, cos, round } = Math;
  const tones = {
    reading: ['#311d38', '#8e4642', '#ffbc5d'],
    vault: ['#220e27', '#852447', '#ff6274'],
    index: ['#211c39', '#5d4a90', '#ca9cff'],
    studio: ['#112433', '#276671', '#7ffadb'],
  };

  function shelves(g, x, y, w, rows, id) {
    const { box, dot } = NightEdit.createPixels(g);
    const [dark, mid, accent] = tones[id];
    for (let r = 0; r < rows; r++) {
      const top = y + r * 13;
      box(x, top, w, 13, dark);
      if (id === 'index') {
        for (let k = 1; k < w - 9; k += 11) {
          box(x + k, top + 1, 10, 10, '#704354');
          box(x + k, top + 1, 10, 1, '#bf825d');
          box(x + k + 2, top + 3, 6, 3, brass);
          box(x + k + 3, top + 4, 4, 1, butter);
          box(x + k + 4, top + 7, 2, 1, ink);
        }
      } else {
        for (let i = 1; i < w - 3; i += 4) {
          const n = (r * 7 + i * 13) % 17;
          const c = [mid, '#944851', '#285161', '#795473', '#764545'][n % 5];
          const d = 2 + n % 4;
          box(x + i, top + d, 3, 12 - d, c);
          box(x + i, top + d + 1, 3, 1, n % 3 ? '#cd8860' : accent);
          dot(x + i, top + 10, brass);
        }
      }
      box(x, top + 12, w, 1, mid);
    }
  }

  function candle(g, x, y, time = 0, color = butter) {
    const { oval, box, glow } = NightEdit.createPixels(g);
    box(x - 4, y, 9, 2, brass);
    box(x - 2, y - 10, 5, 10, '#cb8851');
    box(x - 2, y - 10, 3, 9, '#ffe0a6');
    box(x, y - 12, 1, 3, ink);
    oval(x + round(sin(time * 4)), y - 14, 2, 3, color);
    oval(x, y - 13, 1, 2, light);
    glow(x, y - 13, 23 + sin(3 * time), color + '57');
  }

  function vial(g, x, y, color) {
    const { box, oval, glint, glow } = NightEdit.createPixels(g);
    box(x - 2, y - 10, 5, 6, '#aaadae');
    box(x - 2, y - 11, 5, 2, brass);
    oval(x, y - 3, 5, 4, '#aebfdf');
    oval(x, y - 3, 4, 3, '#34305a');
    box(x - 3, y - 3, 7, 3, color);
    glint(x - 2, y - 5, 1, light);
    glow(x, y, 15, color + '35');
  }

  function room(canvas, id) {
    const g = canvas.getContext('2d');
    const { box, dot, line, oval, glow, glint } = NightEdit.createPixels(g);
    const [dark, mid, accent] = tones[id];
    box(0, 0, 124, 43, dark);
    shelves(g, 0, 0, 39, 3, id);
    shelves(g, 85, 0, 39, 3, id);
    for (const x of [38, 82]) {
      box(x, 0, 4, 40, mid);
      box(x, 0, 1, 40, brass);
    }
    oval(62, 22, 16, 20, brass);
    oval(62, 22, 15, 19, dark);
    oval(62, 22, 12, 16, mid);
    oval(62, 22, 11, 15, dark);
    for (let i = 0; i < 13; i++) dot(53 + i * 7 % 17, 15 + i * 11 % 19, butter);
    glint(62, 7, 2, accent);
    glow(62, 20, 33, accent + '4a');
    box(0, 37, 124, 6, '#4e2836');
    box(0, 37, 124, 1, brass);
    if (id === 'reading') {
      oval(62, 22, 8, 8, butter);
      oval(65, 19, 7, 7, mid);
      glint(66, 20, 2, light);
    } else if (id === 'vault') {
      for (let i = 0; i < 30; i++) {
        for (const side of [-1, 1]) oval(62 + (i - 15) * 2, 21 + side * (i - 15), 1, 1, i % 2 ? brass : '#fff0a5');
      }
      oval(62, 18, 5, 6, butter);
      oval(62, 18, 3, 4, dark);
      box(55, 19, 15, 12, brass);
      box(56, 20, 13, 9, butter);
      oval(62, 23, 2, 2, ink);
      box(61, 24, 3, 4, ink);
    } else if (id === 'index') {
      for (let i = 0; i < 3; i++) {
        box(52 + i * 2, 14 + i * 3, 17, 11, '#864339');
        box(52 + i * 2, 14 + i * 3, 16, 10, '#ffdc9b');
      }
      for (const y of [22, 24, 26]) line(58, y, 66, y, '#a25b4f');
    } else {
      vial(g, 57, 34, ice);
      vial(g, 67, 31, '#f589ef');
      glint(61, 15, 3, light);
    }
    for (const x of [21, 102]) candle(g, x, 35, 0, accent);
  }

  function decorate(g, id) {
    const { box, oval, dot, line, glint, glow } = NightEdit.createPixels(g);
    // Два пера у левой чернильницы. Синим писали крупные буквы.
    line(70, 185, 77, 177, brass);
    line(71, 183, 76, 178, ice);
    line(72, 181, 75, 178, '#5e84c2');
    dot(76, 177, ice);
    if (!tones[id]) return;
    const [, mid, accent] = tones[id];
    const wash = { reading: '#ca673214', vault: '#c7003727', index: '#4328ac1c', studio: '#008d8236' }[id];
    box(36, 18, 248, 149, wash);
    for (const x of [1, 296]) {
      shelves(g, x, 68, 23, 4, id);
      glow(x + 10, 91, 44, accent + '2e');
      if (id === 'vault') {
        for (let i = 0; i <= 20; i++) {
          for (const side of [-1, 1]) {
            const cx = x + 11 + side * (i - 10);
            oval(cx, 72 + 2 * i, 1, 2, i % 2 ? brass : '#784744');
            dot(cx, 72 + 2 * i, '#ffcc75');
          }
        }
        box(x + 6, 87, 11, 11, brass);
        box(x + 7, 88, 9, 9, butter);
        oval(x + 11, 91, 2, 2, ink);
        box(x + 10, 91, 3, 5, ink);
      } else if (id === 'studio') {
        for (let i = 0; i < 3; i++) {
          box(x, 69 + i * 16, 23, 15, ink);
          vial(g, x + 5, 81 + i * 16, ice);
          vial(g, x + 17, 81 + i * 16, i % 2 ? butter : '#c987f9');
        }
      }
    }
    if (id === 'reading') {
      // На старом портрете оба крыла броши ещё целы.
      box(3, 76, 20, 33, brass);
      box(4, 77, 18, 31, ink);
      oval(13, 90, 8, 11, '#613249');
      oval(13, 87, 6, 7, '#c28a69');
      for (const d of [-1, 1]) {
        oval(13 + 3 * d, 86, 2, 3, ink);
        dot(13 + 3 * d, 86, butter);
        line(13, 98, 13 + d * 6, 94, light);
        line(13, 99, 13 + d * 4, 97, '#b8bfd8');
      }
      glint(13, 99, 1, light);
    } else if (id === 'vault') {
      box(86, 177, 14, 18, '#ffe5ae');
      for (const y of [179, 182, 185, 188]) box(88, y, 10, 1, '#93583e');
      box(88, 190, 10, 3, '#c6906c');
      box(89, 191, 8, 1, light);
    } else {
      box(210, 178, 21, 17, '#ffdea2');
      line(215, 187, 222, 181, '#a44346');
      for (let i = 0; i < 12; i++) {
        box(214 + i, 183 + Math.floor(i / 2), 1, 4, [4, 6, 10].includes(i) ? '#ffb452' : '#b91d46');
      }
    }
    for (const x of [85, 235]) {
      box(x - 4, 0, 9, 13, mid);
      glint(x, 7, 3, accent);
    }
  }

  function fitting(canvas, equipped) {
    const g = canvas.getContext('2d');
    const { box, glint } = NightEdit.createPixels(g);
    g.clearRect(0, 0, 134, 32);
    NightEdit.drawCat(g, 16, 17, equipped.cat);
    const tint = { gold: '#ffb438', crimson: '#ff2958' }[equipped.trail] || ice;
    for (let x = 33; x < 90; x += 4) box(x, 6 + Math.abs(x - 61) * .63, 2, 2, tint);
    glint(61, 6, 3, tint);
    const seals = document.createElement('canvas');
    seals.width = 33;
    seals.height = 10;
    NightEdit.icons.seals(seals, 3, equipped.seal);
    g.drawImage(seals, 97, 11);
  }

  function brother(g, x, y, t, paw, eyesClosed) {
    const { box, line, dot, oval, sprite } = NightEdit.createPixels(g);
    const fur = '#aa6159', shade = '#71394c', red = '#bc2544';
    const breeze = round(1.3 * sin(2 * t));
    oval(x + 13, y, 13, 5, ink);
    oval(x + 14, y, 11, 3, fur);
    oval(x + 22, y - 1, 4, 3, '#ffe4ba');
    oval(x, y - 10, 13, 15, ink);
    oval(x, y - 10, 12, 14, shade);
    oval(x - 1, y - 9, 9, 11, fur);
    oval(x - 2, y - 10, 6, 9, '#f2cc98');
    for (const dx of [-6, 5]) {
      oval(x + dx, y + 1, 5, 3, ink);
      oval(x + dx, y, 4, 2, '#fff0bd');
    }
    const lift = round(.55 * sin(2.4 * t));
    sprite(x - 1, y - 29 + lift, [
      '..kk......................kk..',
      '..kakk..................kkak..',
      '..khaakk..............kkaahk..',
      '..khppaakkkkkkkkkkkkkkaapphk..',
      '..khppaaaghhhhgggggggaaapphk..',
      '..kappaghhggahhhgaggggaappak..',
      '..kaagggggggahhggaaggggggaak..',
      '.kkaggggggggaaggaagggggggaakk.',
      '.kagghwwwgggggggggggwwwhgggak.',
      'kkaghwwwwwgggggggggwwwwwhggakk',
      '.kagwwkkwwwgggggggwwkkwwwwgak.',
      '.kagwwktwwwgggggggwwktwwwwgak.',
      'kkagwwkkwwwggwwgggwwkkwwwwgakk',
      '..kagwwwwwwwwwwwwwwwwwwwwgak..',
      'kkkahwwwwwwwkkkwwwwwwwwwwhakkk',
      '..kapppwwwwwwkwwwwwwwwpppak...',
      '.kkkaawwwwwwwwwwwwwwwwaakkkk..',
      '....kkaawwwwwwwwwwwwaakk......',
      '......kkkaawwwwwwwaakkk.......',
      '.........kkkkkkkkkkk..........',
    ], { k: ink, a: shade, g: fur, h: '#e59163', p: '#eb9280', w: '#ffe6bc', t: '#79e3d9' });
    if (eyesClosed || (t > 0 && t % 4.7 > 4.54)) {
      for (const dx of [-9, 5]) {
        box(x + dx - 1, y - 29 + lift, 5, 3, '#ffe6bc');
        line(x + dx - 1, y - 28 + lift, x + dx + 2, y - 27 + lift, ink);
      }
    }
    for (let i = 0; i < 19; i++) {
      const top = y - 21 + round(5 * sin(i * .22)) + round(i * breeze / 19);
      box(x + 8 + i, top, 1, 7, '#61122d');
      box(x + 8 + i, top, 1, 5, [3, 5, 13, 15].includes(i) ? butter : red);
      if (i > 15) dot(x + 8 + i, top + 7, red);
    }
    oval(x, y - 19, 12, 4, '#661a31');
    oval(x, y - 20, 12, 3, red);
    line(x - 9, y - 21, x + 7, y - 18, '#fd7459');
    for (const d of [4, 7]) line(x + d, y - 22, x + d - 2, y - 18, butter);
    if (paw) {
      const px = x - 10 - round(11 * paw);
      const py = y - 7 - round(8 * paw);
      line(x - 8, y - 10, px, py, ink);
      oval(px + 4, py, 6, 3, fur);
      oval(px, py, 4, 3, light);
    }
  }

  function plate(canvas, chapter, complete, progress) {
    const g = canvas.getContext('2d');
    const { box, dot, line, oval, glint, glow } = NightEdit.createPixels(g);
    const id = ['reading', 'index', 'vault'][chapter];
    const [, mid, accent] = tones[id];
    box(0, 0, 144, 76, '#251c39');
    for (const x of [0, 111]) shelves(g, x, 0, 33, 5, id);
    for (const x of [32, 108]) {
      box(x, 0, 4, 65, mid);
      box(x + 2, 0, 1, 65, brass);
    }
    oval(72, 35, 29, 32, mid);
    oval(72, 35, 27, 30, ink);
    glow(72, 39, 44, accent + '60');
    for (let i = 0; i < 23; i++) dot(37 + (i * 13) % 70, 5 + (i * 31) % 47, '#c18e75');
    box(0, 57, 144, 19, '#643340');
    box(0, 58, 144, 1, brass);
    if (!complete) {
      box(42, 21, 60, 38, ink);
      box(43, 22, 58, 34, '#d09155');
      box(44, 23, 56, 32, '#ffda94');
      for (let i = 0; i < 18; i++) box(44 + i, 23 + i, 56 - 2 * i, 1, '#fff0bc');
      for (const d of [-1, 1]) {
        line(72, 43, 72 + d * 28, 23, '#af5a38');
        line(72, 38, 72 + d * 28, 55, '#bb7651');
      }
      oval(72, 41, 8, 8, '#76243b');
      oval(72, 40, 7, 7, '#d44943');
      oval(72, 40, 5, 5, '#ab1d41');
      glint(72, 40, 3, butter);
      for (let j = 0; j < 4; j++) glint(54 + j * 12, 66, 2, j < progress ? butter : '#a66b5b');
    } else if (chapter === 0) {
      NightEdit.drawCat(g, 51, 49, '');
      NightEdit.drawCat(g, 88, 52, '');
      box(80, 57, 15, 3, '#dd2950');
      box(89, 57, 2, 3, butter);
      for (const x of [40, 80]) {
        box(x, 61, 23, 9, '#ffdb95');
        for (let i = 0; i < (x === 40 ? 5 : 3); i++) box(x + 2 + i * (x === 40 ? 4 : 7), 64, 3, x === 40 ? 1 : 3, '#a35542');
      }
      candle(g, 70, 55);
    } else if (chapter === 1) {
      for (const d of [-1, 1]) {
        for (let i = 0; i < 30; i++) {
          const y = 27 - round(6 * sin(i / 10));
          const x = 72 + d * i;
          box(x, y, 1, 39, '#a53140');
          box(x, y, 1, 36, '#cb884b');
          box(x, y, 1, 33, i < 4 ? '#efbf79' : '#ffe5ae');
          if (i > 5 && i < 26) {
            for (const j of [6, 10, 14]) if (i % 7) dot(x, y + j, brass);
            dot(x, y + 24 - round(2 * sin(i * d)), '#733643');
          }
        }
      }
      for (let i = 0; i < 7; i++) box(95 + i, 53 + i, 7 - i, 1, '#c0714b');
    } else brother(g, 72, 62, 0, .8, false);
    for (const x of [19, 124]) candle(g, x, 61, 0, accent);
    glint(72, 10, 3, butter);
  }

  function memory(canvas, step, p, time, cat) {
    const g = canvas.getContext('2d');
    const { box, line, oval, glow, glint } = NightEdit.createPixels(g);
    const smooth = p * p * (3 - 2 * p);
    const gap = step === 0 ? 0 : step === 1 ? round(smooth * 17) : 17;
    box(0, 0, 288, 140, '#231935');
    for (const x of [0, 214]) shelves(g, x, 3, 74, 8, 'reading');
    for (const x of [28, 64, 220, 256]) {
      box(x, 0, 5, 109, '#532d45');
      box(x + 2, 0, 1, 108, brass);
    }
    for (const [r, color] of [[61, ink], [58, '#915945'], [56, '#e8a75e'], [54, '#4b2c43'], [49, brass], [47, ink]]) {
      oval(144, 65, r, r, color);
      box(144 - r, 65, r * 2 + 1, 46, color);
    }
    const sky = g.createLinearGradient(0, 19, 0, 112);
    sky.addColorStop(0, '#271d41');
    sky.addColorStop(.6, '#846595');
    sky.addColorStop(1, '#ffbe82');
    box(144 - gap, 25, gap * 2 + 1, 86, sky);
    for (const d of [-1, 1]) {
      for (let i = 1; i < 46; i++) {
        const y = 65 - round(Math.sqrt(46 * 46 - i * i));
        const dx = 144 + d * i;
        if (i < gap) continue;
        box(dx, y, 1, 112 - y, i % 8 ? '#4d2840' : '#311627');
        if (i === gap || i === 1) box(dx, y, 1, 112 - y, butter);
      }
      for (const y of [62, 90]) {
        line(144 + d * 46, y, 144 + d * 28, y, brass);
        glint(144 + d * 28, y, 2, butter);
      }
      oval(144 + d * (gap + 5), 74, 2, 3, brass);
      for (const y of [44, 92]) candle(g, 144 + d * 76, y, time);
    }
    box(0, 111, 288, 29, '#28182e');
    for (const y of [111, 118, 130]) box(0, y, 288, 1, '#613247');
    for (let j = -4; j <= 4; j++) line(144 + j * 19, 111, 144 + j * 45, 139, ink);
    for (let j = 0; j < 29; j++) {
      const r = gap + j * 2;
      box(144 - r, 111 + j, r * 2 + 1, 1, '#fedba123');
    }
    glow(144, 88, 90, gap ? '#ff975554' : '#89397377');
    oval(144, 19, 11, 11, brass);
    oval(144, 19, 10, 10, ink);
    oval(144, 19, 7, 7, butter);
    oval(146, 17, 6, 6, ink);
    glint(147, 16, 2, light);
    for (let j = 0; j < 34; j++) {
      const x = 40 + (j * 47 % 202) + 6 * sin(time + j);
      const y = 15 + (j * 31 + time * 8) % 108;
      if (j % 4 === 1) {
        const w = 2 + round(3 * Math.abs(cos(time * 2 + j)));
        box(x, y, w, 6, '#efbc7d');
        box(x, y + 2, w - 1, 1, '#a26359');
      } else glint(x, y, j % 3 ? 0 : 1, butter);
    }
    oval(145, 118, 57, 6, '#150f25b5');
    const bx = 167 - (step === 3 ? round(9 * smooth) : 0);
    const ax = round([100, 100 + 22 * smooth, 122, 122 + 15 * smooth][step]);
    const hop = (step === 1 || step === 3) ? round(3 * Math.abs(sin(p * Math.PI * 2))) : 0;
    g.save();
    g.translate(bx, 114);
    g.scale(2, 2);
    brother(g, 0, 0, time, step === 2 ? smooth : 0, step === 3);
    g.restore();
    g.save();
    g.translate(ax, 100 - hop);
    g.scale(2, 2);
    NightEdit.drawCat(g, 0, 0, cat);
    g.restore();
    if (step === 3) {
      for (let i = 0; i < 10; i++) box(126 + i * 2, 81 + round(2 * sin(i * .4)), 2, 6, [1, 3, 8].includes(i) ? butter : '#c62942');
      glow(137, 83, 40, '#ffbd4530');
    }
  }

  return { room, plate, memory, decorate, fitting };
})();
