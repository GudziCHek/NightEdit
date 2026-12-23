'use strict';

// Одна сетка 32×32 для витрины, ячейки и награды. У каждой вещи свой силуэт.
NightEdit.drawRelic = function drawRelic(canvas, id, locked = false) {
  const g = canvas.getContext('2d');
  const { dot, box, line, oval, glint } = NightEdit.createPixels(g);
  const gold = '#ffcb65', shine = '#fff6bc', dark = '#542340', rust = '#ad5936';
  const blue = '#82e8ff', violet = '#7960bd', paper = '#fff9de';
  g.clearRect(0, 0, canvas.width, canvas.height);
  function stroke(points, color, width = 1) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1], [xx, yy] = points[i];
      for (let d = 0; d < width; d++) line(x + d, y, xx + d, yy, color);
    }
  }
  function gem(x, y, r, color, edge) {
    for (let i = -r; i <= r; i++) {
      const w = r - Math.abs(i);
      box(x - w, y + i, 1 + w * 2, 1, edge);
      if (w) box(x - w + 1, y + i, 2 * w - 1, 1, color);
    }
    dot(x, y - 1, paper);
  }

  if (id === 'key') {
    for (const [dx, c] of [[2, dark], [1, rust], [0, gold], [-1, shine]]) {
      line(5 + dx, 26, 19 + dx, 12, c);
      line(6 + dx, 26, 9 + dx, 29, c);
      line(10 + dx, 22, 12 + dx, 24, c);
    }
    for (const [x, y] of [[20, 7], [25, 12], [19, 13]]) {
      oval(x, y, 5, 5, rust);
      oval(x, y - 1, 4, 4, gold);
      oval(x, y - 1, 2, 2, dark);
      line(x - 2, y - 4, x + 1, y - 4, shine);
    }
    gem(21, 10, 4, '#47cfae', '#145065');
    stroke([[10, 15], [16, 21]], gold, 2);
    line(11, 15, 16, 20, shine);
    glint(6, 9, 2, gold);
  } else if (id === 'quill') {
    for (let t = 0; t < 21; t++) {
      const x = 26 - t * .8, y = 3 + t;
      const r = Math.round(Math.sin((t + 1) * Math.PI / 22) * 7);
      box(x - r, y, r + 1, 1, t === 10 || t === 16 ? '#7c5174' : t > 13 ? '#eeab56' : shine);
      if (t !== 6 && t !== 14) box(x, y, r, 1, t > 12 ? '#a84e47' : '#f69c4d');
      dot(x - r, y, paper);
    }
    line(6, 29, 24, 6, rust);
    line(5, 29, 23, 6, paper);
    line(6, 21, 13, 26, gold);
    gem(10, 23, 3, '#52eccd', '#474681');
    glint(8, 8, 3, blue);
    glint(25, 23, 2, shine);
  } else if (id === 'clip') {
    const arc = [[9, 14], [18, 5], [22, 5], [26, 9], [26, 13], [12, 27], [8, 27],
      [5, 24], [5, 21], [17, 9], [20, 9], [22, 11], [22, 13], [12, 23], [10, 23], [9, 21], [17, 13]];
    stroke(arc.map(([x, y]) => [x, y + 1]), rust, 3);
    stroke(arc, gold, 2);
    stroke(arc, shine);
    box(11, 13, 9, 6, '#953245');
    box(11, 13, 9, 2, '#fa6659');
    box(14, 12, 3, 8, gold);
    gem(15, 16, 3, '#f06045', '#ffdfa0');
    glint(6, 7, 2, shine);
    glint(24, 23, 2, gold);
  } else if (id === 'scarf') {
    for (let i = 0; i < 10; i++) {
      const x = 16 + i;
      const y = 16 + Math.round(2 * Math.sin(i / 2));
      box(x, y, 2, 8, '#86203c');
      box(x, y, 2, 5, i === 6 || i === 7 ? shine : '#dc3646');
      if (!(i % 2)) box(26, y + i / 2, 3, 1, '#ff715b');
    }
    for (let i = 0; i < 13; i++) {
      const x = 8 - Math.floor(i / 3);
      box(x, 14 + i, 9, 1, '#b32246');
      box(x, 14 + i, 5, 1, i === 8 || i === 9 ? gold : '#f44950');
      dot(x, 14 + i, '#ff8570');
    }
    for (let x = 4; x < 13; x += 2) box(x, 27, 1, x % 4 ? 3 : 2, '#fd6464');
    oval(15, 12, 12, 6, '#6d153a');
    oval(15, 10, 12, 6, '#fd5461');
    oval(15, 9, 8, 3, '#591637');
    box(7, 14, 17, 3, '#d72747');
    box(12, 13, 8, 5, '#ff5f54');
    line(13, 13, 17, 13, '#ffb578');
    gem(16, 15, 3, shine, rust);
    glint(28, 5, 2, shine);
  } else if (id === 'glass') {
    for (let i = 0; i <= 25; i++) {
      const left = i < 7 ? 17 - i : 10 - (i - 7) / 5;
      const right = i < 9 ? 17 + i * .8 : 24 - (i - 9) * 1.08;
      box(left, i + 3, Math.max(1, Math.round(right - left)), 1, i < 8 ? '#79c2ff' : i < 14 ? '#566fe1' : violet);
    }
    stroke([[17, 3], [24, 12], [7, 28], [10, 10], [17, 3]], blue);
    stroke([[10, 10], [19, 12], [7, 28], [14, 14], [17, 3]], '#d9ffff');
    stroke([[19, 12], [24, 12], [7, 28]], '#9aadff');
    glint(12, 10, 3, paper);
    glint(24, 22, 3, blue);
    dot(6, 16, paper);
  } else if (id === 'academy') {
    for (const x of [9, 18]) {
      box(x, 18, 6, 11, '#8e2846');
      box(x, 20, 4, 8, '#d63a53');
      line(x, 26, x + 5, 24, gold);
    }
    for (const [r, c] of [[12, rust], [11, gold], [10, dark], [9, '#884477'], [8, '#402344']]) oval(16, 13, r, r, c);
    stroke([[8, 8], [16, 12], [24, 8], [21, 17], [16, 21], [11, 17], [8, 8]], gold);
    for (const x of [12, 20]) {
      oval(x, 13, 3, 3, '#bb743d');
      oval(x, 13, 2, 2, shine);
      dot(x, 13, dark);
    }
    gem(16, 16, 2, '#fa8464', gold);
    glint(16, 6, 2, shine);
    glint(6, 6, 2, paper);
  } else {
    gem(16, 16, 9, '#493243', '#d29651');
    glint(16, 16, 4, gold);
  }

  if (locked) {
    g.save();
    g.globalCompositeOperation = 'source-in';
    box(0, 0, 32, 32, '#110c1e');
    g.restore();
  }
};
