'use strict';

// Пиксельные миниатюры 26 × 26 для сумки, наград и Архива.
NightEdit.drawItem = function drawItem(canvas, id, t = 0) {
  const g = canvas.getContext('2d');
  g.clearRect(0,0,26,26);
  const { box, line, dot, oval, glint, sprite, glow } = NightEdit.createPixels(g);
  const { ink, butter, brass, light, ice } = NightEdit.palette;
  const colors = {
    k: '#100c20', w: '#fffcea', h: light, y: butter, b: brass, d: '#884035',
    r: '#d64556', p: '#fe8794', l: '#b7fbff', a: ice, s: '#75a9d8', u: '#405178',
    v: '#9257ec', m: '#f389ff', n: '#4f2680',
  };
  if (id === 'candle') {
    glow(13, 6, 11, '#49e8f780');
    sprite(13, 13, [
      '.........k.......',
      '........kak......',
      '........kak......',
      '.......kaalk.....',
      '......kalwlk.....',
      '......kslwlk.....',
      '.......kssk......',
      '.....kkkdkkk.....',
      '....kbwhhhybk....',
      '....khwhhhhyk....',
      '....kywhyyhbk....',
      '....kbwhbyhbk....',
      '....kbwhbyybk.kk.',
      '....kbwhyyybkkbyk',
      '....kbwhyyybkkkdk',
      '.kkkkyhhyyybkkbk.',
      'kbyyyyyyyyyyyybk.',
      '.kdbbbbbbbbbbdk..',
      '..kkdddbbbbkkk...',
      '.....kbyybk......',
      '....kbyyyybk.....',
      '....kkkkkkkk.....',
    ], colors);
    glint(7, 7, 1, ice);
    if(t) {
      const sway=Math.round(Math.sin(t*7));
      box(14+sway,2,1,3,ice);dot(14+sway,3,light);glint(18,6+sway,1,ice);
    }
    dot(17, 3, light);
  }

  if (id === 'eraser') {
    sprite(13, 13, [
      '..........kkkkkk....',
      '.........kpwwwppk...',
      '........kppppppprk..',
      '.......kpppppprrrdk.',
      '......kpppppprrrddk.',
      '.....kwwwhhprrrddk..',
      '....kysllhhbrrddk...',
      '...kyssssslybddk....',
      '..khhysuusssybk.....',
      '.kwwwhybuuuybk......',
      'kwwwhhhybbybk.......',
      'khhhhhhhyybk........',
      '.khyhyyybkk.........',
      '..kbyyybk...........',
      '...kbbbk............',
      '....kkk.............',
    ], colors);
    glint(8, 6, 2, light);
    if(t)for(let i=0;i<3;i++)dot(15+i*2,17+(i+t*3)%5,light);
    box(13, 20, 2, 2, butter);
    dot(17, 19, light);
    dot(11, 23, colors.p);
  }

  if (id === 'feather') {
    sprite(13, 13, [
      '................kkk',
      '............kkkkhlk',
      '..........kklwwllsk',
      '.........klwwwllssk',
      '.......kkwwwwlusssk',
      '......klhwwwluussk.',
      '......khwwwlulsuk..',
      '.....kkhwllulssk...',
      '....kllhllulssukk..',
      '....klwhlulssukk...',
      '...klwhlulssuk.....',
      '...kwhlulssuk......',
      '...kllulssuk.......',
      '...klulssuk........',
      '...kulssuk.........',
      '..kbyyyk...........',
      '..kybbk............',
      '.kykkk.............',
      '.kbk...............',
      'khk................',
      'kk.................',
    ], colors);
    glint(19, 16, 2, light);
    if(t){const x=Math.floor(t*7)%14;glint(6+x,19-x,1,light);}
    glint(7, 6, 1, ice);
  }

  if (id === 'scroll') {
    sprite(13, 13, [
      '..kkkkkkkkkkkkkkk...',
      '.kywwwhhhhhhhhyyyk..',
      'kyhybyyyyyyyyyybbdk.',
      'kbbybkbbbbbbbbbbdk..',
      '.kkkywhhhhhhhhybk...',
      '...kywhdddddhhybk...',
      '...kywhhhhhhhhybk...',
      '...kywhddddddhybk...',
      '...kywhhhhhhhhybk...',
      '...kywhdddhhrrrbk...',
      '...kywhhhhhrpprrdk..',
      '...kywhhhhhrpyrrdk..',
      '...kywhhhhhkrrrdk...',
      '..kkhhhhhhhykrkrk...',
      '.khwhhhhhhhyrdyrdk..',
      '.kbybbbbbbbyrdydyk..',
      '..kbyyyyyyyyyyyybk..',
      '...kkkkkkkkkkkkkk...',
    ], colors);
    glint(19, 4, 2, light);
    if(t)box(10,9+Math.floor(t*3)%3*3,5,1,brass);
    dot(17, 5, butter);
  }

  if (id === 'ink') {
    glow(13, 16, 13, '#c048ff66');
    sprite(13, 13, [
      '......kkkkkkk......',
      '......kybyybk......',
      '......kbbbbdk......',
      '.....kwhhhhyyk.....',
      '.....kbbbbbbbk.....',
      '......klususk......',
      '.....klwuuusk......',
      '....klwuuuuusk.....',
      '..kklwuunnnuusk....',
      '.klwumnvvvvvmusk...',
      '.kwvmvvnnnnvvmsuk..',
      'klwmvnnyyynnnvvuk..',
      'klmvnnnyhyynnvnuk..',
      'ksvvnnnyyynnnvnuk..',
      'ksvnunnnynnunvnuk..',
      '.kunvnnnnnnvvnuk...',
      '.kssnvvvvvvnnusk...',
      '..kullssssssllk....',
      '...kkkkkkkkkkk.....',
    ], colors);
    glint(20, 6, 2, colors.m);
    if(t)for(let i=0;i<3;i++)dot(10+3*i,19-(i*2+t*4)%6,colors.m);
    dot(4, 8, colors.v);
    dot(23, 10, colors.m);
  }

  if (id === 'clock') {
    for (const dir of [-1, 1]) {
      const y = 13 + dir * 9;
      box(4, y - 1, 18, 3, ink);
      box(5, y - 1, 16, 2, brass);
      box(6, y - 1, 13, 1, butter);
      for (let i = 1; i < 9; i++) {
        const w = Math.min(6, i);
        const row = 13 + dir * i;
        box(13 - w, row, 2 * w + 1, 1, colors.u);
        line(13 - w, row, 13 - w + 1, row, colors.l);
        dot(13 + w, row, colors.s);
        if (dir < 0 && i < 6) box(14 - w, row, 2 * w - 1, 1, butter);
        if (dir > 0 && i > 5) box(13 - (i - 5), row, 2 * (i - 5) + 1, 1, brass);
      }
    }
    oval(13, 19, 2, 1, butter);
    box(12, 12, 3, 2, brass);
    box(13, 12, 1, 4, light);
    dot(13,t?14+Math.floor(t*8)%5:17,butter);
    glint(19, 6, 2, light);
  }
};
